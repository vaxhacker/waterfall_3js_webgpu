import type { Shore } from '@waterfallsim/studio/ui/chart-land'
import { type Box, type FlowLines, linePoints, lineRoom, lineStride, threadRoom, type PoolView } from '@waterfallsim/studio/ui/flow-lines'
import { drawName, nameWidth } from '@waterfallsim/studio/ui/flow-name'
import { lineFragment, lineVertex, waterFragment, waterVertex } from '@waterfallsim/studio/ui/flow-shaders'

export interface WaterState {
  whirl: readonly [x: number, z: number, radius: number, speed: number]
  funnel: readonly [depth: number, pull: number, foam: number, arms: number]
  /** How far the wrinkles have come, and the clock of their bends. */
  places: readonly number[]
  time: number
  foot: readonly [number, number, number, number]
  landing: number
  /** The middle of the lip, then half the width of the falls there and at the pool. */
  lip: readonly [x: number, z: number, above: number, below: number]
}

/** Where the name lies in a picture of this size. */
export function namePlace({ width, height }: Box, shore?: Shore) {
  const right = shore?.side === 'right' ? shore.wide : 0, bottom = shore?.side === 'bottom' ? shore.wide : 0
  const room = width - right, edge = room < 500 ? 26 : 38, wide = Math.min(420, room * .68)
  return { left: (room - wide) / 2, foot: height - bottom - edge, wide, tall: 100 * wide / nameWidth }
}

/** Paints the water and the lines on it, straight onto a canvas of the page. A
 * bitmap handed over from a shared one held up the scene at every picture. */
export class FlowPainter {
  private readonly gl: WebGL2RenderingContext
  private readonly water: WebGLProgram
  private readonly line: WebGLProgram
  private readonly places = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>()
  private readonly parallel: KHR_parallel_shader_compile | null
  private checked = false
  private lettered = ''

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
    if (!gl) throw new Error('WebGL 2 is unavailable')
    this.gl = gl
    // Plain water until the shaders are there.
    gl.clearColor(.79, .89, .93, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    this.parallel = gl.getExtension('KHR_parallel_shader_compile')
    this.water = this.program(waterVertex, waterFragment)
    this.line = this.program(lineVertex, lineFragment)
    this.texture(0)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, linePoints, lineRoom + threadRoom)
    this.texture(1)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }
  /** A page may only have so many contexts at once. */
  release() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
  private texture(unit: number) {
    const { gl } = this
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, unit ? gl.LINEAR : gl.NEAREST)
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE)
  }
  private program(vertex: string, fragment: string) {
    const { gl } = this, program = gl.createProgram()
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    return program
  }
  /** Whether the shaders are there. Asking earlier would hold up the scene until they are. */
  get ready() {
    const { gl, parallel, checked } = this, programs = [this.water, this.line]
    if (checked) return true
    if (parallel && !programs.every((program) => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) return false
    for (const program of programs) if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const notes = (gl.getAttachedShaders(program) ?? []).map((shader) => gl.getShaderInfoLog(shader))
      throw new Error(notes.join('') || gl.getProgramInfoLog(program) || 'No program')
    }
    this.checked = true
    return true
  }
  private at(program: WebGLProgram, name: string) {
    const known = this.places.get(program) ?? new Map<string, WebGLUniformLocation | null>()
    this.places.set(program, known)
    if (!known.has(name)) known.set(name, this.gl.getUniformLocation(program, name))
    return known.get(name)!
  }
  /** Only another size draws the letters again. */
  private letter(box: Box, shore: Shore | undefined, sharp: number, width: number, height: number) {
    const key = `${width} ${height} ${shore?.side} ${shore?.wide}`, { gl } = this
    if (this.lettered === key) return
    this.lettered = key
    const page = new OffscreenCanvas(width, height), ctx = page.getContext('2d')!, { left, foot, wide } = namePlace(box, shore)
    ctx.scale(sharp, sharp)
    drawName(ctx, left, foot, wide)
    gl.activeTexture(gl.TEXTURE1)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page)
    // The points of the lines are numbers, not colours.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  }
  paint(lines: FlowLines, view: PoolView, box: Box, shore: Shore | undefined, state: WaterState) {
    const { gl, canvas, water, line } = this, sharp = Math.min(2, devicePixelRatio || 1)
    const width = Math.round(box.width * sharp), height = Math.round(box.height * sharp)
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    this.letter(box, shore, sharp, width, height)
    gl.viewport(0, 0, width, height)
    gl.useProgram(water)
    gl.uniform1i(this.at(water, 'letters'), 1)
    gl.uniform4f(this.at(water, 'view'), view.left, view.top, 1 / view.scale, sharp)
    gl.uniform1f(this.at(water, 'height'), height)
    gl.uniform4fv(this.at(water, 'whirl'), state.whirl)
    gl.uniform4fv(this.at(water, 'funnel'), state.funnel)
    gl.uniform4fv(this.at(water, 'places'), state.places.slice(0, 4))
    gl.uniform2f(this.at(water, 'clock'), (state.places[4] ?? 0) % 1, state.time)
    gl.uniform4fv(this.at(water, 'foot'), state.foot)
    gl.uniform1f(this.at(water, 'landing'), state.landing)
    gl.uniform4fv(this.at(water, 'lip'), state.lip)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    gl.activeTexture(gl.TEXTURE0)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, linePoints, lines.count, gl.RGBA, gl.FLOAT, lines.points.subarray(0, lineStride * lines.count))
    gl.useProgram(line)
    gl.uniform1i(this.at(line, 'points'), 0)
    gl.uniform1i(this.at(line, 'letters'), 1)
    const name = namePlace(box, shore)
    // The second time only the letters are left, so only their strip is drawn.
    gl.scissor(Math.floor(name.left * sharp), Math.floor((box.height - name.foot) * sharp), Math.ceil(name.wide * sharp) + 1, Math.ceil(name.tall * sharp) + 1)
    for (const [inside, wide] of [[0, 1], [1, 2]] as const) {
      if (inside) gl.enable(gl.SCISSOR_TEST)
      gl.uniform1f(this.at(line, 'inside'), inside)
      gl.uniform4f(this.at(line, 'box'), box.width, box.height, sharp, wide)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * linePoints, lines.count)
    }
    gl.disable(gl.SCISSOR_TEST)
  }
}
