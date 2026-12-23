import { titleRoom, titleStones } from './boulder-letters'
import { Program } from './rock-painter'
import { screenVertex } from './rock-shaders'
import { StoneBench } from './stone-bench'
import { joinFragment, wetFragment } from './stone-shaders'

/** Paints BOULDER in stacked stones with water running over it. The stones
 * are laid once for each size. Only the water is drawn every time. */
export class TitlePainter {
  private readonly bench: StoneBench
  private readonly join: Program
  private readonly wet: Program
  private readonly joined: WebGLTexture
  private readonly map: WebGLTexture
  private large = -1

  static make(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true })
    return gl && new TitlePainter(canvas, gl)
  }
  private constructor(private readonly canvas: HTMLCanvasElement, private readonly gl: WebGL2RenderingContext) {
    this.bench = new StoneBench(gl)
    this.join = new Program(gl, screenVertex, joinFragment)
    this.wet = new Program(gl, screenVertex, wetFragment)
    this.joined = this.texture()
    this.map = this.texture()
  }
  private texture() {
    const { gl } = this, made = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, made)
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE)
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR)
    return made
  }
  private fill(texture: WebGLTexture, width: number, height: number, pixels: Uint8Array | null = null) {
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  }
  private bind(program: Program, textures: Readonly<Record<string, WebGLTexture>>) {
    const { gl } = this
    Object.entries(textures).forEach(([name, texture], i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      program.whole(name, i)
    })
    gl.activeTexture(gl.TEXTURE0)
  }

  private lay(width: number, height: number, large: number) {
    const { gl, canvas } = this, fine = 2, unit = width / titleStones.width
    canvas.width = width
    canvas.height = height
    const stone = this.texture(), facing = this.texture(), depth = gl.createRenderbuffer(), laid = gl.createFramebuffer(), done = gl.createFramebuffer()
    this.fill(stone, width * fine, height * fine)
    this.fill(facing, width * fine, height * fine)
    gl.bindFramebuffer(gl.FRAMEBUFFER, laid)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stone, 0)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, facing, 0)
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width * fine, height * fine)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    const scale = unit * fine
    this.bench.draw(titleStones.stones.map(s => ({
      ...s, x: s.x * scale, y: s.y * scale, wide: s.wide * scale, tall: s.tall * scale, front: s.front * 4 * scale, grain: 17 * scale,
    })), width * fine, height * fine)

    this.fill(this.joined, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, done)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.joined, 0)
    gl.viewport(0, 0, width, height)
    this.join.use({ uSize: [width, height], uUnit: unit, large, uHollow: titleStones.hollow })
    this.bind(this.join, { uStone: stone, uFacing: facing })
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const pixels = new Uint8Array(width * height * 4)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    this.fill(this.map, width, height, waterMap(pixels, width, height, unit))
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    for (const texture of [stone, facing]) gl.deleteTexture(texture)
    for (const frame of [laid, done]) gl.deleteFramebuffer(frame)
    gl.deleteRenderbuffer(depth)
  }

  /** `large` runs from 0 for a small title, which stays calm to be read, to 1. */
  paint(width: number, height: number, time: number, flow: number, large: number) {
    const { gl, canvas, wet } = this
    if (gl.isContextLost()) return
    if (canvas.width !== width || canvas.height !== height || this.large !== large) this.lay(width, height, large)
    this.large = large
    gl.viewport(0, 0, width, height)
    wet.use({ uSize: [width, height], uUnit: width / titleStones.width, uTime: time, uFlow: flow, large })
    this.bind(wet, { uJoined: this.joined, uMap: this.map })
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  destroy() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

/** Where water meets the stones, column by column: how far below a top, below
 * a foot and above the next top each point is, then how near to any stone.
 * `pixels` run from the bottom up, the map from the top down. */
export function waterMap(pixels: Uint8Array, width: number, height: number, unit: number) {
  const map = new Uint8Array(width * height * 4), solid = (x: number, y: number) => pixels[4 * ((height - 1 - y) * width + x) + 3]! > 127
  // Joints narrower than this neither catch the water nor let it drip.
  const joint = 5 * unit, byte = (value: number, full: number) => Math.min(255, Math.round(value / unit / full * 255))
  for (let x = 0; x < width; x++) {
    let top = -1, foot = -Infinity
    for (let y = 0; y < height; y++) {
      const i = 4 * (y * width + x)
      if (solid(x, y)) {
        if (top < 0) {
          if (y - foot > joint) top = y
          else top = Math.max(0, y - Math.round(64 * unit))
        }
        map[i] = byte(y - top, 64)
        foot = y
      } else {
        top = -1
        map[i + 1] = byte(y - foot, 40)
      }
    }
    let next = Infinity
    for (let y = height - 1; y >= 0; y--) {
      if (solid(x, y)) next = y
      map[4 * (y * width + x) + 2] = byte(next - y, 24)
    }
  }
  // A soft edge around the stones, from three passes each way.
  const near = Float32Array.from({ length: width * height }, (_, i) => +solid(i % width, Math.floor(i / width))), reach = Math.max(1, Math.round(3.2 * unit))
  for (let pass = 0; pass < 3; pass++) {
    smooth(near, width, height, 1, width, reach)
    smooth(near, height, width, width, 1, reach)
  }
  near.forEach((v, i) => { map[4 * i + 3] = Math.round(255 * v) })
  return map
}
/** A running mean along every line of `length` values, `step` apart. */
function smooth(values: Float32Array, length: number, lines: number, step: number, stride: number, reach: number) {
  const line = new Float32Array(length)
  for (let k = 0; k < lines; k++) {
    let sum = 0
    for (let i = 0; i < length; i++) line[i] = values[k * stride + i * step]!
    for (let i = -reach; i < length; i++) {
      sum += (line[i + reach] ?? 0) - (line[i - reach - 1] ?? 0)
      if (i >= 0) values[k * stride + i * step] = sum / (2 * reach + 1)
    }
  }
}
export const titleShape = titleStones.width / (titleRoom.above + 100 + titleRoom.below)
