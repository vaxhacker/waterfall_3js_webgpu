import { boulderShapes, type BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import { channelFor, leaveAt } from '@waterfallsim/studio/scene/boulder-runoff'
import type { StoneWater } from '@waterfallsim/studio/scene/rock-view'
import { rockMaterialNames, type RockMaterial } from '@waterfallsim/studio/scene/placed-rocks'
import { rockMesh } from '@waterfallsim/studio/scene/rock-shapes'
import { dropFS, dropVS, plainVS, rockFS, rockVS, skyFS, stillFS } from '@waterfallsim/studio/ui/boulder-shaders'
import { eye, type View } from '@waterfallsim/studio/ui/boulder-view'
import { GlBuild } from '@waterfallsim/studio/ui/gl-build'
import { chippedStone, chipProgram, glProgram, noiseTexture, readUniforms, screenQuad, type GlProgram } from '@waterfallsim/studio/ui/stone-gl'

type Vec3 = [number, number, number]
type Vec4 = readonly [number, number, number, number]
const bins = 16

interface Frame extends View { w: number; h: number; dpr: number }

/** A boulder's place in the drawing. `cut` runs from the low shape to the tall one. */
export interface Pose { shape: BoulderShape; at: Vec3; by: Vec3; yaw: number; cut: number }
/** How one boulder is drawn. */
export interface Drawn extends Pose {
  material: RockMaterial
  lean?: number
  fade?: number
  seed?: number
  /** Order among occupied places, before sorting for depth. */
  standing?: number
  /** Width of the line around it, in pixels, or 0. */
  chosen?: number
  /** Out of the water: on the ledge, or on its way there. */
  dry?: boolean
  /** Too far in front of the falls to catch any water. */
  away?: boolean
  /** How far back it stands, 0 to 1, and how wet it looks. */
  back?: number
  damp?: number
}
interface Reach {
  left: number; right: number; top: number; deep: number; crown: Float32Array
  wet: Float32Array; outlets: Float32Array; level: number; got: number
}
type Seated = Drawn & Reach
/** A splash: across, out, strength and when. */
export type Ring = Vec4

/** What the cliffs look like. All but the seed are around 1, or from 0 to 1. */
export interface CliffLook {
  height: number; width: number; tilt: number; layers: number
  streaks: number; crystals: number; reach: number; glint: number; seed: number
}
export interface Picture {
  rocks: readonly Drawn[]
  /** With a scene, use its actual contacts. A standalone drawing has none. */
  water?: readonly StoneWater[] | undefined
  flowing?: boolean | undefined
  /** Free places, shown as the boulder in the hand would stand there. */
  ghosts: readonly Drawn[]
  rings: readonly Ring[]
  cliffs: CliffLook
  /** Fewer drops, for a drawing that doesn't move. */
  still: boolean
}

interface Outline { X: readonly [number, number]; Y: readonly [number, number]; Z: readonly [number, number]; crown: Float32Array }
const outlines = new Map<string, Outline>()
/** Outline of a shape at a turn, in halves of its box, with its top in sixteen columns. */
export function outline(shape: BoulderShape, tall: boolean, yaw: number) {
  const step = ((Math.round(yaw / 6) % 60) + 60) % 60, key = shape + tall + step, known = outlines.get(key)
  if (known) return known
  const { vertices: v } = rockMesh(`${tall ? 'tall' : 'low'} ${shape}`), a = step * Math.PI / 30, c = Math.cos(a), s = Math.sin(a)
  const xs: number[] = [], ys: number[] = [], zs: number[] = []
  for (let i = 0; i < v.length; i += 8) {
    xs.push(c * v[i]! + s * v[i + 2]!)
    ys.push(v[i + 1]!)
    zs.push(c * v[i + 2]! - s * v[i]!)
  }
  const span = (list: number[]) => list.reduce<[number, number]>(([a, b], q) => [Math.min(a, q), Math.max(b, q)], [Infinity, -Infinity])
  const X = span(xs), crown = new Float32Array(bins).fill(-9)
  xs.forEach((x, i) => {
    const u = (x - X[0]) / (X[1] - X[0]) * (bins - 1)
    for (const b of [Math.floor(u), Math.ceil(u)]) crown[b] = Math.max(crown[b]!, ys[i]!)
  })
  const made = { X, Y: span(ys), Z: span(zs), crown }
  outlines.set(key, made)
  return made
}

const mix = (a: number, b: number, f: number) => a + (b - a) * f
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Where water goes: each strand meets the first boulder below it, runs over
 * its front or off its shoulder, and falls on to the next or the pool. */
function route(rocks: readonly Seated[], wide = 2.72, lanes = 56) {
  const crown = (r: Seated, x: number) => {
    const u = Math.min(bins - 1.001, Math.max(0, (x - r.left) / (r.right - r.left) * (bins - 1))), i = Math.floor(u)
    return mix(r.crown[i]!, r.crown[i + 1]!, u - i)
  }
  for (let lane = 0; lane < lanes; lane++) {
    let x = mix(-wide, wide, (lane + .5) / lanes), y = 99
    for (let hop = 0; hop <= rocks.length; hop++) {
      let next: Seated | undefined, top = -.02
      for (const r of rocks) if (!r.away && x > r.left && x < r.right) {
        const c = crown(r, x)
        if (c < y - .01 && c > top) {
          next = r
          top = c
        }
      }
      if (!next) break
      next.got++
      for (let b = 0; b < bins; b++) next.wet[b] = Math.max(next.wet[b]!, smooth(.3, .08, Math.abs(mix(next.left, next.right, b / (bins - 1)) - x)))
      x = leaveAt(channelFor(next.shape, next.yaw), x, next.left, next.right)
      const step = (next.right - next.left + .32) / (bins - 1)
      const q = (x - next.left + .16) / step, a = Math.floor(q), f = q - a, flow = 2 * wide / lanes / step
      next.outlets[a]! += flow * (1 - f)
      next.outlets[a + 1]! += flow * f
      y = top
    }
  }
}

const zero = new Float32Array(bins)
const gold: Vec4 = [1, .80, .27, 1]

/** The window's drawing in one WebGL2 view, to scale: cliffs, falls, pool,
 * boulders and the ledge with the shelf. Cliffs and ledge are painted once and
 * kept until they change. Only water and boulders are drawn each frame. */
export class BoulderPainter {
  view: Frame = { w: 1, h: 1, dpr: 1, scale: 1, foot: 0, floor: 0, brink: 0, across: 0 }
  /** The ledge: its ground line, and where the first shelf shape stands, how far apart and how wide they are. */
  ledge: Vec4 = [0, 0, 0, 0]
  private readonly gl: WebGL2RenderingContext
  private readonly sky: GlProgram
  private readonly still: GlProgram
  private readonly rock: GlProgram
  private readonly drop: GlProgram
  private readonly quad: WebGLVertexArrayObject
  private readonly empty: WebGLVertexArrayObject
  private readonly meshes: Partial<Record<BoulderShape, { vao: WebGLVertexArrayObject; count: number }>> = {}
  private readonly chips: GlProgram
  private readonly build: GlBuild
  private built = false
  private word: WebGLTexture | undefined
  private wordAt: Vec4 = [0, 0, 0, 0]
  private kept: { picture: WebGLTexture; frame: WebGLFramebuffer; size: string; key: string } | undefined

  /** Only asks for the programs. `ready` says when it can draw. */
  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' })
    if (!gl) throw Error('This drawing needs WebGL2.')
    this.gl = gl
    this.sky = glProgram(gl, plainVS, skyFS)
    this.still = glProgram(gl, plainVS, stillFS)
    this.rock = glProgram(gl, rockVS, rockFS)
    this.drop = glProgram(gl, dropVS, dropFS)
    this.chips = chipProgram(gl)
    this.build = new GlBuild(gl, this.programs.map(({ program }) => program))
    this.quad = screenQuad(gl)
    this.empty = gl.createVertexArray()
    noiseTexture(gl, gl.TEXTURE0)
    gl.bindVertexArray(null)
  }
  private get programs() { return [this.sky, this.still, this.rock, this.drop, this.chips] }
  /** Whether the driver has built everything. Until then nothing can be drawn,
   * and each look cuts one of the shapes. */
  get ready() {
    if (this.built) return true
    const { gl } = this, uncut = boulderShapes.filter(s => !this.meshes[s]), [next] = uncut
    if (next) this.meshes[next] = this.mesh(next)
    if (!this.build.ready || uncut.length > 1) return false
    for (const program of this.programs) readUniforms(gl, program)
    chippedStone(gl, this.chips, gl.TEXTURE1, this.quad, 6)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindVertexArray(null)
    this.built = true
    return true
  }
  /** Both cuts of a shape share one grid, so a boulder can grow from one into the other. */
  private mesh(shape: BoulderShape) {
    const { gl } = this, vao = gl.createVertexArray(), low = rockMesh(`low ${shape}`), tall = rockMesh(`tall ${shape}`)
    gl.bindVertexArray(vao)
    for (const [k, mesh] of [low, tall].entries()) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW)
      for (const n of [0, 1]) {
        gl.enableVertexAttribArray(2 * k + n)
        gl.vertexAttribPointer(2 * k + n, 3, gl.FLOAT, false, 32, 12 * n)
      }
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, low.indices, gl.STATIC_DRAW)
    return { vao, count: low.indices.length }
  }

  resize(w: number, h: number, view: View) {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1), cw = Math.round(w * dpr), ch = Math.round(h * dpr)
    this.view = { ...view, w, h, dpr }
    if (this.canvas.width !== cw) this.canvas.width = cw
    if (this.canvas.height !== ch) this.canvas.height = ch
  }
  /** The word, already painted, and its left, top, width and height. */
  setWord(picture: TexImageSource | undefined, at: Vec4) {
    this.wordAt = at
    if (!picture) return
    const { gl } = this
    this.word ??= gl.createTexture()
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, this.word)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0)
  }

  private common({ at }: GlProgram, t: number) {
    const { gl, view: v } = this
    gl.uniform1i(at.N!, 0)
    if (at.R) gl.uniform1i(at.R, 1)
    gl.uniform1f(at.T!, t)
    gl.uniform4f(at.V!, v.w, v.h, v.scale, v.foot)
    gl.uniform4f(at.V2!, v.across, v.floor, v.brink, v.dpr)
    gl.uniform2f(at.E!, eye.y, eye.far)
  }
  /** Cliffs and ledge change rarely, so they have a picture of their own. */
  private keep(c: CliffLook) {
    const { gl, canvas: { width: w, height: h } } = this, key = JSON.stringify([this.view, c, this.ledge]), size = `${w}x${h}`
    if (this.kept?.key === key) return
    gl.activeTexture(gl.TEXTURE2)
    if (this.kept?.size !== size) {
      gl.deleteTexture(this.kept?.picture ?? null)
      const picture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, picture)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h)
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
      this.kept = { picture, frame: this.kept?.frame ?? gl.createFramebuffer(), size, key }
    }
    const { kept } = this, { program, at } = this.still
    if (!kept) return
    kept.key = key
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, kept.picture, 0)
    gl.useProgram(program)
    this.common(this.still, 0)
    gl.uniform4f(at.cliff!, c.height, c.width, c.tilt, c.layers)
    gl.uniform4f(at.cliff2!, c.streaks, c.crystals, c.reach, c.glint)
    gl.uniform1f(at.seed!, c.seed)
    gl.uniform4f(at.ledge!, ...this.ledge)
    gl.bindVertexArray(this.quad)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE0)
  }

  /** `grow` is 0 for the boulder itself, a width in pixels for a line around it, or -1 for its plain outline. */
  private paint(r: Drawn & Partial<Reach>, grow: number, ink = gold) {
    const { gl } = this, { at } = this.rock, a = r.yaw * Math.PI / 180, lean = r.lean ?? 0, { vao, count } = this.meshes[r.shape]!
    gl.uniform3f(at.at!, ...r.at)
    gl.uniform3f(at.by!, ...r.by)
    gl.uniform4f(at.turn!, Math.cos(a), Math.sin(a), Math.cos(lean), Math.sin(lean))
    gl.uniform1f(at.cut!, r.cut)
    gl.uniform1i(at.bed!, rockMaterialNames.indexOf(r.material))
    gl.uniform1f(at.seed!, r.seed ?? 0)
    gl.uniform1f(at.hull!, grow)
    gl.uniform4f(at.ink!, ...ink)
    gl.uniform4f(at.span!, r.left ?? 0, r.right ?? 1, r.top ?? 0, r.dry ? 0 : 1)
    if (!grow) {
      gl.uniform1fv(at.wet!, r.wet ?? zero)
      gl.uniform1fv(at.crown!, r.crown ?? zero)
      gl.uniform1fv(at.outlets!, r.outlets ?? zero)
      const { drift, spread, lip } = channelFor(r.shape, r.yaw)
      gl.uniform4f(at.route!, drift, spread, lip, r.level ?? 0)
    }
    gl.uniform4f(at.look!, r.away || r.dry ? -99 : 0, 0, r.back ?? 0, r.damp ?? .55)
    gl.uniform1f(at.fade!, r.fade ?? 1)
    gl.bindVertexArray(vao)
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
  }
  /** A square cut from each stone, close up. */
  chip(material: RockMaterial, size: number) {
    const { gl } = this, picture = document.createElement('canvas')
    this.resize(size, size, { scale: size, foot: size / 2 + eye.y * size, floor: 9e3, brink: -9e3, across: size / 2 })
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    gl.cullFace(gl.BACK)
    gl.disable(gl.BLEND)
    gl.useProgram(this.rock.program)
    this.common(this.rock, 0)
    this.paint({ shape: 'Block', material, cut: 0, yaw: 24, at: [.06, eye.y - .40, 0], by: [.92, .98, .8], dry: true, damp: .35 }, 0)
    picture.width = picture.height = this.canvas.width
    picture.getContext('2d')?.drawImage(this.canvas, 0, 0)
    gl.disable(gl.CULL_FACE)
    return picture
  }

  /** How far each boulder in the water reaches, and how much lands on it. */
  private measure(rocks: readonly Drawn[], water?: readonly StoneWater[]) {
    const seated = rocks.filter(r => !r.dry).map((r): Seated => {
      const o = outline(r.shape, r.cut > .5, r.yaw), { at: [x, y], by: [wide, high, thick] } = r
      const actual = !r.away && r.standing !== undefined ? water?.[r.standing] : undefined
      const top = y + high * o.Y[1]
      return {
        ...r,
        left: x + wide * o.X[0], right: x + wide * o.X[1], top, deep: thick * (o.Z[1] - o.Z[0]) / 2,
        crown: o.crown.map(v => y + high * v), level: (actual?.level ?? 0) * top,
        wet: actual?.crown ?? new Float32Array(bins), outlets: actual?.outlets ?? new Float32Array(bins), got: actual?.left === undefined ? 0 : 1,
      }
    })
    if (!water) route(seated)
    return seated
  }

  draw(t: number, { rocks, rings, cliffs, ghosts, still, water, flowing = true }: Picture) {
    const { gl } = this, seated = this.measure(rocks, flowing ? water : [])
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    for (const k of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE]) gl.disable(k)
    this.keep(cliffs)
    const splash = new Float32Array(16).fill(-9)
    for (const [i, ring] of rings.slice(-4).entries()) splash.set(ring, 4 * i)
    this.water(t, seated, splash, flowing)
    this.stones(t, [...rocks.filter(r => r.dry), ...seated].sort((a, b) => a.at[2] - b.at[2]), ghosts)
    if (seated.length) this.drops(t, seated.slice(0, 9), splash, still)
    gl.bindVertexArray(null)
  }
  private water(t: number, seated: readonly Seated[], splash: Float32Array, flowing: boolean) {
    const { gl } = this, { program, at } = this.sky
    gl.useProgram(program)
    this.common(this.sky, t)
    gl.uniform1i(at.K!, 2)
    gl.uniform1i(at.L!, 3)
    gl.uniform4f(at.logoAt!, ...this.wordAt)
    gl.uniform1f(at.flowing!, +flowing)
    // Give each shoulder its own spill. A Wedge can leave one completely bare.
    const right = new Float32Array(9), shed = new Float32Array(36), sheds = seated.filter(r => r.got && r.top > .2).slice(0, 9)
    for (const [i, r] of sheds.entries()) {
      const q = r.outlets
      const edge = (j: number, d: number) => Math.min(1, q[j]! + q[j + d]! + .35 * q[j + d * 2]!)
      shed.set([r.left - .03, r.right + .03, r.top, edge(0, 1)], 4 * i)
      right[i] = edge(15, -1)
    }
    gl.uniform1fv(at.rightFlow!, right)
    gl.uniform4fv(at.shed!, shed)
    gl.uniform1i(at.sheds!, sheds.length)
    const feet = new Float32Array(32), pool = seated.filter(r => r.got && r.top > r.level && !r.away && r.at[1] - r.by[1] < .1).slice(0, 8)
    for (const [i, r] of pool.entries()) feet.set([(r.left + r.right) / 2, r.at[2], (r.right - r.left) / 2, r.deep], 4 * i)
    gl.uniform4fv(at.feet!, feet)
    gl.uniform1i(at.count!, pool.length)
    gl.uniform4fv(at.rings!, splash)
    gl.bindVertexArray(this.quad)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  /** Boulders, from the back to the front. */
  private stones(t: number, order: readonly (Drawn & Partial<Reach>)[], ghosts: readonly Drawn[]) {
    const { gl } = this
    gl.enable(gl.DEPTH_TEST)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.useProgram(this.rock.program)
    this.common(this.rock, t)
    gl.enable(gl.CULL_FACE)
    gl.enable(gl.STENCIL_TEST)
    gl.clearStencil(0)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE)
    // The free places, marked as on a grate.
    for (const g of ghosts) this.contour(g, 1.5, [.93, .98, 1, .75 * (g.fade ?? 1)], [.55, .78, .95, .13 * (g.fade ?? 1)])
    gl.clear(gl.STENCIL_BUFFER_BIT)
    for (const r of order) {
      // A soft shade on the boulders behind it, and on nothing else.
      if (!r.dry && (r.level ?? 0) < (r.top ?? 1)) {
        gl.stencilFunc(gl.EQUAL, 1, 1)
        gl.stencilMask(0)
        gl.disable(gl.DEPTH_TEST)
        gl.cullFace(gl.BACK)
        for (const px of [17, 13.5, 10.5, 8, 5.8, 3.8, 2]) this.paint(r, px * this.view.scale / 92, [0, .004, .007, .115])
        gl.stencilMask(1)
        gl.enable(gl.DEPTH_TEST)
      }
      if (r.chosen) {
        gl.stencilFunc(gl.ALWAYS, 0, 1)
        gl.cullFace(gl.FRONT)
        gl.depthMask(false)
        this.paint(r, r.chosen)
        gl.depthMask(true)
      }
      gl.stencilFunc(gl.ALWAYS, 1, 1)
      gl.cullFace(gl.BACK)
      this.paint(r, 0)
    }
    for (const r of order) if (r.chosen) this.contour(r, r.chosen, [1, .80, .27, .50])
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.STENCIL_TEST)
  }
  /** A line round the whole of a boulder, over whatever stands before it. */
  private contour(r: Drawn & Partial<Reach>, px: number, ink: Vec4, fill?: Vec4) {
    const { gl } = this, seen = !!fill
    gl.disable(gl.DEPTH_TEST)
    gl.depthMask(false)
    gl.cullFace(gl.BACK)
    gl.clear(gl.STENCIL_BUFFER_BIT)
    gl.stencilFunc(gl.ALWAYS, 1, 1)
    gl.colorMask(seen, seen, seen, false)
    this.paint(r, -1, fill ?? [0, 0, 0, 0])
    gl.colorMask(true, true, true, true)
    gl.stencilFunc(gl.NOTEQUAL, 1, 1)
    this.paint(r, px, ink)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
  }
  /** What the boulders throw. */
  private drops(t: number, list: readonly Seated[], splash: Float32Array, still: boolean) {
    const { gl } = this, { program, at } = this.drop
    const wet = new Float32Array(9 * bins), crown = new Float32Array(9 * bins), span = new Float32Array(36)
    for (const [i, r] of list.entries()) {
      wet.set(r.wet, i * bins)
      crown.set(r.crown, i * bins)
      span.set([r.left, r.right, r.at[2], r.deep], 4 * i)
    }
    gl.useProgram(program)
    this.common(this.drop, t)
    gl.depthMask(false)
    gl.uniform1fv(at.wet!, wet)
    gl.uniform1fv(at.crown!, crown)
    gl.uniform4fv(at.span!, span)
    gl.uniform1i(at.count!, list.length)
    gl.uniform4fv(at.rings!, splash)
    gl.bindVertexArray(this.empty)
    gl.drawArrays(gl.POINTS, 0, still ? 260 : 820 + 130 * list.length)
    gl.depthMask(true)
  }
}
