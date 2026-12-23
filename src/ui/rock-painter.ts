import { rockMaterials, type Rock } from '../sim/placed-rocks'
import { rockMesh, type RockShape } from '../sim/rock-shapes'
import { cliffFragment, dropFragment, dropVertex, fallsFragment, rockFragment, rockSlots, rockVertex, screenVertex, slabFragment } from './rock-shaders'

/** One rock as it lies on the drawing, in CSS pixels. */
export interface DrawnRock extends Pick<Rock, 'shape' | 'material' | 'tilt'> {
  x: number
  y: number
  /** The rock's own size, and half of what its tilted outline takes up. */
  size: number
  wide: number
  tall: number
  /** Whether it is the one being edited, which the water never hides. */
  picked: boolean
}
/** Where the falls stand on the drawing, in CSS pixels. */
export interface FallsLayout {
  width: number
  height: number
  pool: number
  /** Middle and half width of the falls, at the pool and at the top. */
  foot: readonly [number, number]
  head: readonly [number, number]
  /** Detail size: 1 at the window's full width. */
  scale: number
}
/** Height, width, tilt and layers of the cliffs, and their number. */
export type CliffLook = readonly [number, number, number, number, number]

export const glossy: Partial<Record<Rock['material'], number>> = { Copper: 1, 'Brushed steel': 1, Obsidian: .4, Rubber: .3, Jade: .3, 'Glacial ice': .3 }
/** Wet stone is darker than its color says, and dark stone more so. */
const wetColor = (color: string) => [1, 3, 5].map(i => .55 * (parseInt(color.slice(i, i + 2), 16) / 255) ** 2.75)

/** A pair of shaders and the places of their values. */
export class Program {
  private readonly places = new Map<string, WebGLUniformLocation | null>()
  private readonly program: WebGLProgram
  constructor(private readonly gl: WebGL2RenderingContext, vertex: string, fragment: string) {
    this.program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(this.program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(this.program)
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS) && !gl.isContextLost())
      throw Error(gl.getAttachedShaders(this.program)?.map(s => gl.getShaderInfoLog(s)).join('\n') || 'The drawing could not start')
  }
  use(values: Record<string, number | readonly number[]>) {
    const { gl } = this
    gl.useProgram(this.program)
    for (const [name, value] of Object.entries(values)) {
      if (!this.places.has(name)) this.places.set(name, gl.getUniformLocation(this.program, name))
      const at = this.places.get(name)!
      if (typeof value === 'number') gl.uniform1f(at, value)
      else if (value.length === 2) gl.uniform2fv(at, value)
      else if (value.length === 3) gl.uniform3fv(at, value)
      else if (value.length === 9) gl.uniformMatrix3fv(at, false, value)
      else gl.uniform4fv(at, value)
    }
  }
  whole(name: string, value: number) {
    this.gl.uniform1i(this.gl.getUniformLocation(this.program, name), value)
  }
}

const setup = (canvas: HTMLCanvasElement | OffscreenCanvas) =>
  canvas.getContext('webgl2', { alpha: false, antialias: false }) as WebGL2RenderingContext | null

/** The slab behind the controls, drawn once onto a plain canvas. */
export function paintSlab(canvas: HTMLCanvasElement, width: number, height: number, dpr: number, scale: number) {
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const off = new OffscreenCanvas(canvas.width, canvas.height), gl = setup(off)
  if (!gl) return
  new Program(gl, screenVertex, slabFragment).use({ uSize: [width, height], uDpr: dpr, uScale: scale })
  gl.viewport(0, 0, off.width, off.height)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  canvas.getContext('2d')?.drawImage(off, 0, 0)
  // Browsers allow few of these at a time.
  gl.getExtension('WEBGL_lose_context')?.loseContext()
}

/** Paints the falls and the rocks in them. The cliffs and the stones are
 * worked out when they change. Only the water is drawn every time. */
export class RockPainter {
  private readonly gl: WebGL2RenderingContext
  private readonly programs
  private readonly cliffs: WebGLTexture
  private readonly stone: WebGLTexture
  private readonly facing: WebGLTexture
  private readonly behind: WebGLFramebuffer
  private readonly standing: WebGLFramebuffer
  private readonly depth: WebGLRenderbuffer
  private readonly meshes = new Map<RockShape, { array: WebGLVertexArrayObject; count: number }>()
  private made = { size: '', cliffs: '', rocks: '' }

  static make(canvas: HTMLCanvasElement) {
    const gl = setup(canvas)
    return gl && new RockPainter(canvas, gl)
  }
  private constructor(private readonly canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl
    this.programs = {
      cliffs: new Program(gl, screenVertex, cliffFragment), rock: new Program(gl, rockVertex, rockFragment),
      falls: new Program(gl, screenVertex, fallsFragment), drops: new Program(gl, dropVertex, dropFragment),
    }
    const texture = () => {
      const made = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, made)
      for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE)
      for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR)
      return made
    }
    this.cliffs = texture()
    this.stone = texture()
    this.facing = texture()
    this.depth = gl.createRenderbuffer()
    this.behind = gl.createFramebuffer()
    this.standing = gl.createFramebuffer()
  }
  private resize(width: number, height: number, sharp: number) {
    const { gl } = this
    const size = (texture: WebGLTexture, w: number, h: number) => {
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    }
    this.canvas.width = width
    this.canvas.height = height
    size(this.cliffs, width, height)
    size(this.stone, width * sharp, height * sharp)
    size(this.facing, width * sharp, height * sharp)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.behind)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.cliffs, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.standing)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.stone, 0)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.facing, 0)
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width * sharp, height * sharp)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  }
  private mesh(shape: RockShape) {
    let mesh = this.meshes.get(shape)
    if (mesh) return mesh
    const { gl } = this, { vertices, indices } = rockMesh(shape), array = gl.createVertexArray()
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 32, 12 * i)
    }
    gl.bindVertexArray(null)
    mesh = { array, count: indices.length }
    this.meshes.set(shape, mesh)
    return mesh
  }
  private standRocks(rocks: readonly DrawnRock[], size: readonly number[], width: number, height: number) {
    const { gl } = this
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.standing)
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    // The picked rock comes last, so that no other hides it.
    ;[...rocks].sort((a, b) => +a.picked - +b.picked).forEach(rock => {
      const mesh = this.mesh(rock.shape)
      // A lower rock stands further out, so it covers what is above it.
      gl.clear(gl.DEPTH_BUFFER_BIT)
      this.programs.rock.use({
        uSize: size, uRock: [rock.x, rock.y, rock.size, rock.tilt * Math.PI / 180], uHalf: rock.tall / rock.size,
        uColor: wetColor(rockMaterials[rock.material].color), uGloss: glossy[rock.material] ?? 0,
        uOffset: rock.shape.length, uPicked: rock.picked ? 1 : 0,
      })
      gl.bindVertexArray(mesh.array)
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0)
    })
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST)
  }

  paint(layout: FallsLayout, rocks: readonly DrawnRock[], cliff: CliffLook, water: { time: number; flow: number; breaks: boolean }, dpr: number) {
    const { gl, programs, made } = this, { pool, foot, head, scale } = layout
    if (gl.isContextLost()) return
    const width = Math.round(layout.width * dpr), height = Math.round(layout.height * dpr), sharp = dpr < 1.5 ? 2 : 1
    const size = [layout.width, layout.height], lay = [pool, ...foot, scale]
    const now = { size: [width, height].join(), cliffs: [width, height, lay, cliff].join(), rocks: [width, height, pool, JSON.stringify(rocks)].join() }
    if (now.size !== made.size) this.resize(width, height, sharp)
    if (now.cliffs !== made.cliffs) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.behind)
      gl.viewport(0, 0, width, height)
      programs.cliffs.use({ uSize: size, uDpr: dpr, uLay: lay, uCliff: cliff.slice(0, 4), uSeed: (cliff[4] - 3841) * .37 })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    if (now.rocks !== made.rocks) this.standRocks(rocks, size, width * sharp, height * sharp)
    this.made = now
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    const boxes = [...rocks].sort((a, b) => a.y - b.y).flatMap(r => [r.x, r.y, r.wide, r.tall])
    const shared = {
      uSize: size, uDpr: dpr, uTime: water.time, uFlow: water.flow, uBreak: water.breaks ? 1 : 0, uLay: lay, uTop: head,
      uRocks: [...boxes, ...Array<number>(rockSlots * 4 - boxes.length).fill(0)],
    }
    programs.falls.use(shared)
    programs.falls.whole('uCount', rocks.length)
    ;([['uCliffs', this.cliffs], ['uStone', this.stone], ['uFacing', this.facing]] as const).forEach(([name, texture], i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      programs.falls.whole(name, i)
    })
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.activeTexture(gl.TEXTURE0)
    if (!water.flow) return
    programs.drops.use(shared)
    programs.drops.whole('uCount', rocks.length)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scale < 1 ? 2200 : 4200)
    gl.disable(gl.BLEND)
  }
  destroy() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
