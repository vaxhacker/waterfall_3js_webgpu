import type { Settings } from '../../../simulation/settings/settings'
import { headerLength, sphereAnchor, sphereFloats, sphereStride, type SuspendedField } from '../../../simulation/water/spheres/suspended'
import { copyFragment, formVertex, liquidFragment, paperFragment, shadowFragment, wholeVertex } from './sleeve-shaders'
import type { Frame, Sleeve } from './spheres-layout'

const rows = (sphereFloats - headerLength) / sphereStride
const near = 32
const tau = 2 * Math.PI
type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }

/** Paints the orbs over the printed sleeve. The paper is drawn once for each
 * size, and a frame costs only the pixels the orbs and their shadows cover. */
export class SleevePainter {
  private readonly paperPaint: Program
  private readonly copy: Program
  private readonly shadow: Program
  private readonly liquid: Program
  private readonly paper: WebGLTexture
  private readonly dropTable: WebGLTexture
  private readonly formTable: WebGLTexture
  private readonly target: WebGLFramebuffer
  private readonly parallel: KHR_parallel_shader_compile | null
  private readonly waiting: Program[]
  private readonly drops = new Float32Array(rows * 16)
  private readonly forms = new Float32Array(rows * 8)
  private readonly large = new Float32Array(near * 4)
  private readonly shade = new Float32Array(24)
  private last = new Float32Array(0)
  private printed = ''
  private shown = ''
  /** Frames painted, for the cost checks. */
  frames = 0

  /** Only asks for the four programs. The driver builds them beside the page,
   * and `ready` says when they can be used without a wait. */
  constructor(private readonly gl: WebGL2RenderingContext) {
    this.parallel = gl.getExtension('KHR_parallel_shader_compile')
    this.paperPaint = this.build(wholeVertex, paperFragment)
    this.copy = this.build(wholeVertex, copyFragment)
    this.shadow = this.build(formVertex, shadowFragment)
    this.liquid = this.build(formVertex, liquidFragment)
    this.waiting = [this.paperPaint, this.copy, this.shadow, this.liquid]
    this.paper = gl.createTexture()!
    this.dropTable = this.table(4)
    this.formTable = this.table(2)
    this.target = gl.createFramebuffer()!
    gl.bindVertexArray(gl.createVertexArray())
  }
  /** One step towards the first picture. Without the extension each step waits
   * for one program. Throws the driver's words if a program fails. */
  ready() {
    const { gl, waiting, parallel } = this, [next] = waiting
    if (!next || gl.isContextLost()) return !next
    if (parallel && !waiting.every(({ program }) => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) return false
    for (const { program } of parallel ? waiting : [next]) {
      if (gl.getProgramParameter(program, gl.LINK_STATUS) || gl.isContextLost()) continue
      const log = gl.getAttachedShaders(program)?.map(shader => gl.getShaderInfoLog(shader)).join(' ')
      throw new Error(`Sleeve shader: ${log} ${gl.getProgramInfoLog(program)}`)
    }
    waiting.splice(0, parallel ? waiting.length : 1)
    return false
  }
  private build(vertex: string, fragment: string): Program {
    const { gl } = this, program = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    const places = new Map<string, WebGLUniformLocation | null>()
    return { program, at: name => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name))
      return places.get(name)!
    } }
  }
  private table(width: number) {
    const { gl } = this, texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, rows)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    return texture
  }

  /** The name along the first row of cells, as the sleeve prints it. */
  private letters(at: Sleeve, font: string) {
    const { gl } = this, canvas = new OffscreenCanvas(Math.round(at.side * 2), Math.round(at.cell * 2)), ctx = canvas.getContext('2d')!
    ctx.scale(2, 2)
    ctx.fillStyle = '#fff'
    ctx.textBaseline = 'alphabetic'
    const size = at.phone ? 18 : 22
    ctx.font = `700 ${size}px ${font}`
    Array.from('spheres', (letter, i) => ctx.fillText(letter, i * at.cell + (at.phone ? 5 : 7), size + 1))
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, canvas)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    return texture
  }
  private print(at: Sleeve, density: number, font: string) {
    const { gl } = this, { program, at: u } = this.paperPaint, width = gl.canvas.width, height = gl.canvas.height
    gl.activeTexture(gl.TEXTURE0)
    const letters = this.letters(at, font)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.paper)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.paper, 0)
    gl.disable(gl.BLEND)
    gl.viewport(0, 0, width, height)
    gl.useProgram(program)
    gl.uniform1i(u('letters'), 0)
    gl.uniform2f(u('size'), at.width, at.height)
    // A small sleeve has room for the orbs or for the pattern, not both.
    for (const [name, value] of [['density', density], ['spine', at.spine], ['side', at.side], ['cell', at.cell], ['quiet', at.phone ? .62 : 1]] as const) gl.uniform1f(u(name), value)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.deleteTexture(letters)
  }

  /** Sort the cluster into forms that each fit one quad, farthest first. */
  private arrange(field: SuspendedField, flying: number, s: Settings, travel: number, { x, y, scale }: Frame) {
    const { drops, forms } = this, d = field.data, a = sphereAnchor(s, travel)
    const total = field.count, solid = Math.min(total, Math.round(s.orbCount) + Math.round(s.orbSatellites)), hanging = total - flying
    const seat = (i: number) => headerLength + i * sphereStride
    const groups: { parts: number[]; soft: number[]; kind: number }[] = [], host = new Map<number, (typeof groups)[number]>()
    for (let i = 0; i < solid; i++) {
      const k = seat(i), mate = d[k + 8]!
      if (mate < 0) continue
      const group = { parts: [i], soft: [0], kind: i < field.ribbons ? 2 : 0 }
      groups.push(group)
      host.set(i, group)
      if (mate > 0) {
        group.parts.push(mate - 1)
        group.soft.push(d[k + 9]! * scale)
        host.set(mate - 1, group)
      }
    }
    // A bead on its neck is drawn out of the orb it hangs from.
    for (let i = solid; i < total; i++) {
      const k = seat(i)
      let best = -1, least = Infinity
      if (i < hanging) for (let n = field.ribbons; n < Math.round(s.orbCount); n++) {
        const p = seat(n), gap = Math.hypot(d[p]! - d[k]!, d[p + 1]! - d[k + 1]!, d[p + 2]! - d[k + 2]!) - Math.max(d[p + 3]!, d[p + 4]!)
        if (gap < least) { least = gap; best = n }
      }
      const group = host.get(best)
      if (group && least < d[k + 4]! * 3) {
        group.parts.push(i)
        group.soft.push(Math.max(2, d[k + 3]! * scale * 1.1))
      } else groups.push({ parts: [i], soft: [0], kind: 0 })
    }
    const depth = (group: (typeof groups)[number]) => d[seat(group.parts[0]!) + 2]!
    groups.sort((p, q) => depth(p) - depth(q))
    let row = 0
    groups.forEach(({ parts, soft, kind }, n) => {
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
      const start = row, most = Math.max(...soft)
      parts.forEach((i, j) => {
        const k = seat(i), cx = x + (d[k]! - a.x) * scale, cy = y - (d[k + 1]! - a.y) * scale, r = d[k + 3]! * scale, h = d[k + 4]! * scale, pad = most * .3 + 1.5
        left = Math.min(left, cx - r - pad)
        right = Math.max(right, cx + r + pad)
        top = Math.min(top, cy - h - pad)
        bottom = Math.max(bottom, cy + h + pad)
        drops.set([cx, cy, (d[k + 2]! - a.z) * scale, r, h, d[k + 5]!, d[k + 6]!, soft[j]!, ...(i < solid ? [d[k + 12]!, d[k + 13]!, d[k + 14]!, d[k + 15]!, d[k + 10]!] : [0, 0, 0, 0, 0]), d[k + 7]! * scale, 0, 0], row++ * 16)
      })
      forms.set([left, top, right, bottom, start, parts.length, kind || (parts.length > 1 ? 1 : 0), 0], n * 8)
    })
    // The largest forms are the ones worth seeing in each other.
    const order = Array.from({ length: row }, (_, i) => i).filter(i => drops[i * 16 + 3]! > 2).sort((p, q) => drops[q * 16 + 13]! - drops[p * 16 + 13]!).slice(0, near)
    this.large.fill(0)
    order.forEach((i, n) => { this.large.set([drops[i * 16]!, drops[i * 16 + 1]!, drops[i * 16 + 2]!, drops[i * 16 + 13]!], n * 4) })
    return { drops: row, forms: groups.length, nearby: order.length }
  }

  /** Paint a frame, unless it would match the one on show. */
  paint(field: SuspendedField, flying: number, s: Settings, time: number, travel: number, frame: Frame, at: Sleeve, density: number, font: string) {
    const { gl } = this, unit = at.side / 480 * .95, size = `${at.width} ${at.height} ${density}`
    if (this.printed !== size) {
      gl.canvas.width = Math.round(at.width * density)
      gl.canvas.height = Math.round(at.height * density)
      this.print(at, density, font)
      this.shown = ''
      const first = !this.printed
      this.printed = size
      if (first) return false
    }
    const count = this.arrange(field, flying, s, travel, frame), h = field.data
    this.shade.set([h[0]!, h[1]!, h[2]!, s.orbLocal, h[4]!, h[5]!, h[6]!, h[7]!, h[8]!, h[9]!, h[10]!, s.orbDispersion * 1.8, h[13]!, h[14]!, h[30]!, h[31]!,
      h[20]!, h[21]!, h[23]!, h[19]!, h[22]!, h[24]!, s.orbCaustic, s.orbRadius * frame.scale * .92 * Math.sqrt(s.orbRefraction / 4.2)])
    // Every wave below repeats after a whole number of turns at a tenth of its speed.
    const clock = s.orbRipple > 0 ? time % (tau * 10) : 0, glint = s.orbShimmer > 0 ? (time * s.orbShimmerHz * tau) % (tau * 10) : 0
    const used = count.drops * 16, now = new Float32Array(used + 27)
    now.set(this.drops.subarray(0, used))
    now.set(this.shade, used)
    now[used + 24] = clock
    now[used + 25] = frame.scale
    now[used + 26] = glint
    if (this.shown === size && now.length === this.last.length && now.every((value, i) => value === this.last[i])) return false
    this.last = now
    this.shown = size
    this.frames++

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.paper)
    gl.disable(gl.BLEND)
    gl.useProgram(this.copy.program)
    gl.uniform1i(this.copy.at('paper'), 1)
    gl.uniform1f(this.copy.at('tall'), gl.canvas.height)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!count.forms) return true
    for (const [unit, texture, width, data, tall] of [[2, this.dropTable, 4, this.drops, count.drops], [3, this.formTable, 2, this.forms, count.forms]] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, tall, gl.RGBA, gl.FLOAT, data)
    }
    gl.enable(gl.BLEND)
    const v = this.shade
    for (const { program, at: u } of [this.shadow, this.liquid]) {
      const cast = program === this.shadow.program
      gl.useProgram(program)
      gl.uniform1i(u('drops'), 2)
      gl.uniform1i(u('forms'), 3)
      gl.uniform2f(u('size'), at.width, at.height)
      const plain = { casting: cast ? 1 : 0, unit, spine: at.spine, edge: at.side + 16, density, clock, glint, scale: frame.scale, bandPhase: v[20]!, caustic: v[22]! / .64, gap: v[23]! }
      for (const [name, value] of Object.entries(plain)) gl.uniform1f(u(name), value)
      if (cast) gl.blendFunc(gl.ZERO, gl.SRC_COLOR)
      else {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.uniform1i(u('paper'), 1)
        gl.uniform1i(u('nearby'), count.nearby)
        gl.uniform4fv(u('near'), this.large)
        gl.uniform4f(u('liquid'), v[0]!, v[1]!, v[2]!, v[3]!)
        gl.uniform4f(u('hue'), v[4]!, v[5]!, v[6]!, v[7]!)
        gl.uniform4f(u('finish'), v[8]!, v[9]!, v[10]!, v[11]!)
        gl.uniform4f(u('film'), v[12]!, v[13]!, v[14]!, v[15]!)
        gl.uniform4f(u('band'), v[16]!, v[17]!, v[18]!, v[19]!)
        gl.uniform4f(u('turn'), v[21]!, h[25]!, h[26]!, h[27]!)
      }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cast ? count.drops : count.forms)
    }
    return true
  }
  owns(canvas: HTMLCanvasElement) { return this.gl.canvas === canvas }
  close() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
