import { poolHall } from '../../../renderer/buildings/halls/liminal'
import { galleryData } from '../../../simulation/light/beams/ballast'
import { hallTerrain } from '../../../simulation/buildings/halls/liminal'
import { OpticalClock } from '../../../simulation/camera/lens/optics'
import { draftFrame } from '../../../simulation/core/frames'
import type { Settings } from '../../../simulation/settings/settings'
import { roomVertex, roomFragment, screenVertex, screenFragment } from './hall-shaders'

type Context = WebGL2RenderingContext

// The slider starts just inside the end wall and stops before the falls.
const setback = 0.22
export const travel = (s: Settings) => Math.max(0, s.hallBays * s.hallLength - setback - 2.55)
const eyeZ = (s: Settings, walk: number) => s.hallBays * s.hallLength - setback - walk * travel(s)

function program(gl: Context, vertex: string, fragment: string) {
  const id = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) throw Error('Could not prepare gallery shader')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(id, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(id)
  return id
}
function check(gl: Context, id: WebGLProgram) {
  if (gl.getProgramParameter(id, gl.LINK_STATUS)) return
  const log = gl
    .getAttachedShaders(id)
    ?.map((s) => gl.getShaderInfoLog(s))
    .join('\n')
  throw Error(log || 'Could not build the gallery preview')
}

function locations(gl: Context, id: WebGLProgram) {
  const slots = new Map<string, WebGLUniformLocation | null>()
  return (name: string) => {
    if (!slots.has(name)) slots.set(name, gl.getUniformLocation(id, name))
    return slots.get(name) ?? null
  }
}

// One small, independent pool-level camera. The mesh only changes when the
// building changes. Walk, tile and tube edits just change uniforms.
export class HallView {
  private readonly room: WebGLProgram
  private readonly screen: WebGLProgram
  private readonly mesh: WebGLBuffer
  private readonly surface: WebGLFramebuffer
  private readonly color: WebGLTexture
  private readonly depth: WebGLRenderbuffer
  private readonly clock = new OpticalClock()
  private readonly roomSlot: ReturnType<typeof locations>
  private readonly screenSlot: ReturnType<typeof locations>
  private readonly progress: KHR_parallel_shader_compile | null
  private linked = false
  private fence: WebGLSync | null = null
  private geometry?: Settings
  private count = 0
  private width = 0
  private height = 0
  private vertices = new Float32Array(60000)

  constructor(private readonly gl: Context) {
    // Match the unlit screen while the driver is still busy.
    gl.clearColor(0.031, 0.075, 0.071, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    this.progress = gl.getExtension('KHR_parallel_shader_compile')
    this.room = program(gl, roomVertex, roomFragment)
    this.screen = program(gl, screenVertex, screenFragment)
    this.roomSlot = locations(gl, this.room)
    this.screenSlot = locations(gl, this.screen)
    this.mesh = gl.createBuffer()
    this.surface = gl.createFramebuffer()
    this.color = gl.createTexture()
    this.depth = gl.createRenderbuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mesh)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
    gl.bindTexture(gl.TEXTURE_2D, this.color)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.surface)
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.color, 0)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth)
  }

  // Any other question about a program waits until the driver has built it.
  // The page and the falls would wait too. Without the extension, ask anyway.
  get ready() {
    if (this.linked) return true
    const { gl, room, screen, progress } = this
    const programs = [room, screen]
    if (progress && !programs.every((id) => gl.getProgramParameter(id, progress.COMPLETION_STATUS_KHR))) return false
    for (const id of programs) check(gl, id)
    this.linked = true
    return true
  }

  // A second renderer must not build a queue of stale frames on a
  // software device. Poll only when the next edit or ballast frame arrives.
  get busy() {
    if (!this.fence) return false
    const gl = this.gl
    if (gl.clientWaitSync(this.fence, 0, 0) === gl.TIMEOUT_EXPIRED) return true
    gl.deleteSync(this.fence)
    this.fence = null
    return false
  }

  private resize(width: number, height: number) {
    if (this.width === width && this.height === height) return
    const gl = this.gl
    gl.canvas.width = this.width = width
    gl.canvas.height = this.height = height
    gl.viewport(0, 0, width, height)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  }

  private build(s: Settings) {
    const last = this.geometry
    if (last && last.riverEnabled === s.riverEnabled && hallTerrain.every((key) => last[key] === s[key])) return
    this.geometry = s
    let n = 0
    const put = (x: number, y: number, z: number, finish: number) => {
      if (n === this.vertices.length) {
        const extended = new Float32Array(n * 2)
        extended.set(this.vertices)
        this.vertices = extended
      }
      this.vertices[n++] = x
      this.vertices[n++] = y
      this.vertices[n++] = z
      this.vertices[n++] = finish
    }
    // Trim the submerged ends of the piers here so fragment shading keeps
    // its early depth rejection through many layers of columns.
    poolHall(
      s.resortEnabled ? Object.assign(draftFrame(s), { resortEnabled: false }) : s,
      (a, b, c, material, finish) => {
        if (material === 4 || Math.max(a[1], b[1], c[1]) <= 0) return
        for (const p of [a, b, c]) put(p[0] + 0.72, Math.max(0, p[1]), p[2] + 3.26, finish)
      },
      true,
    )
    const lip = Math.min(s.hallWidth * 0.65, 2.33)
    for (let i = 0; i < 10; i++) {
      const curtain = (step: number, side: number) =>
        put(side * lip * (1 + step * 0.007), 6.46 * (1 - step ** 2 / 100), 0.15 + step * 0.115, 114)
      curtain(i, -1)
      curtain(i, 1)
      curtain(i + 1, 1)
      curtain(i, -1)
      curtain(i + 1, 1)
      curtain(i + 1, -1)
    }
    // Reflect the sky through an open roof as well as the solid surfaces.
    for (const [a, b, c] of [
      [-160, 35, -80],
      [160, 35, -80],
      [-160, 35, 120],
      [160, 35, 120],
      [-160, 35, 120],
      [160, 35, -80],
      [-160, 0, -80],
      [160, 0, -80],
      [160, 35, -80],
      [160, 35, -80],
      [-160, 35, -80],
      [-160, 0, -80],
    ] as const)
      put(a, b, c, 115)
    this.count = n / 4
    this.gl.bufferData(this.gl.ARRAY_BUFFER, this.vertices.subarray(0, n), this.gl.STATIC_DRAW)
  }

  paint(s: Settings, walk: number, heading: number, time: number, reduced: boolean, width: number, height: number) {
    const gl = this.gl
    this.resize(width, height)
    this.build(s)
    this.clock.tick(time, s)
    const data = galleryData(s, this.clock, reduced)
    const { hallBays: bays, hallWidth: radius, hallLength: length, hallHeight: roof, hallAisles: aisles } = s
    const extent = radius + 2.5 + aisles * length
    const skylight = (1 - s.hallCeiling) * extent
    const location = this.roomSlot
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.surface)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0.46, 0.62, 0.72, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.useProgram(this.room)
    const angle = (heading * Math.PI) / 180 + 0.134
    gl.uniform2f(location('heading'), Math.cos(angle), -Math.sin(angle))
    gl.uniform1f(location('aspect'), width / height)
    gl.uniform1f(location('time'), time)
    gl.uniform3f(location('eye'), -0.56 * radius, 1.85 + Math.max(0, s.hallDeck), eyeZ(s, walk))
    gl.uniform4f(location('hall'), bays, radius, length, roof)
    gl.uniform4f(location('ceiling'), s.hallBeam, aisles, skylight, s.hallMist)
    gl.uniform4f(location('ceramic'), s.tileWidth, s.tileGrout, (s.tileHue * Math.PI) / 180, s.tileTint)
    gl.uniform4f(location('glaze'), s.tileWear, s.tileGlaze, s.tileStripe, s.hallDeck)
    gl.uniform4f(location('lamps'), s.tubePower, s.tubeSoft, s.tubeThrow, s.tubeBounce)
    gl.uniform4f(location('spill'), s.tubeSpec, s.tubeBridge, s.tubeWear, s.exitGlow)
    gl.uniform3fv(location('average'), data, 8, 3)
    gl.uniform4fv(location('bank[0]'), data, 12, 96)
    gl.enableVertexAttribArray(0)
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.count, 2)
    gl.disableVertexAttribArray(0)
    gl.disable(gl.DEPTH_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.useProgram(this.screen)
    gl.uniform1f(this.screenSlot('time'), time)
    gl.uniform1f(this.screenSlot('brightness'), Math.sqrt(s.tubePower * (data[7] ?? 0)))
    gl.uniform1f(this.screenSlot('specular'), s.tubeSpec)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  }

  close() {
    const gl = this.gl
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(null)
    gl.deleteSync(this.fence)
    gl.deleteBuffer(this.mesh)
    gl.deleteFramebuffer(this.surface)
    gl.deleteTexture(this.color)
    gl.deleteRenderbuffer(this.depth)
    gl.deleteProgram(this.room)
    gl.deleteProgram(this.screen)
    gl.canvas.width = gl.canvas.height = 1
  }
}

// A dimensioned plan keeps the controls usable if WebGL2 is unavailable.
export function drawPlan(canvas: HTMLCanvasElement, s: Settings, walk: number, width: number, height: number) {
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')
  if (!c) return
  const length = s.hallLength * s.hallBays
  const extent = s.hallWidth + 2.5 + s.hallLength * s.hallAisles
  const scale = Math.min((height - 10) / length, (width - 10) / (2 * extent))
  c.translate(width / 2, (height - scale * length) / 2)
  c.scale(scale, scale)
  c.fillStyle = '#3a5554'
  c.fillRect(-extent, 0, extent * 2, length)
  c.fillStyle = '#12565c'
  c.fillRect(-s.hallWidth, 0, s.hallWidth * 2, length)
  for (const side of [-1, 1]) {
    for (let i = 0; i <= s.hallBays; i++) {
      for (let j = 0; j <= s.hallAisles; j++) {
        const x = side * (s.hallWidth + 0.24 + j * s.hallLength)
        const z = s.hallLength * i
        c.fillStyle = '#cee9d6'
        c.fillRect(x - s.hallBeam / 2, z - s.hallBeam / 2, s.hallBeam, s.hallBeam)
        if (i === s.hallBays) continue
        c.fillStyle = `rgba(163,255,238,${Math.min(1, s.tubePower / 2)})`
        c.fillRect(x - 0.08, z + s.hallLength * 0.26, 0.16, s.hallLength * 0.48)
      }
    }
  }
  const y = eyeZ(s, walk)
  c.fillStyle = '#ffe885'
  c.fillRect(-s.hallWidth, y, s.hallWidth * 2, 2 / scale)
}
