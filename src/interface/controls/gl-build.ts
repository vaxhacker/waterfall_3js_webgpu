/** Programs that the driver builds beside the page. Any other question about a
 * program waits until it is built, and the page and the falls would wait too. */
export class GlBuild {
  private readonly parallel: KHR_parallel_shader_compile | null
  private readonly waiting: WebGLProgram[]
  constructor(private readonly gl: WebGL2RenderingContext, programs: readonly WebGLProgram[]) {
    this.parallel = gl.getExtension('KHR_parallel_shader_compile')
    this.waiting = [...programs]
  }
  /** Whether all of them can be used without a wait. Without the extension
   * each look waits for one program. Throws the driver's words if one fails. */
  get ready() {
    const { gl, waiting, parallel } = this, [next] = waiting
    if (!next || gl.isContextLost()) return !next
    if (parallel && !waiting.every(program => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) return false
    const built = parallel ? waiting : [next]
    for (const program of built) {
      if (gl.getProgramParameter(program, gl.LINK_STATUS) || gl.isContextLost()) continue
      const logs = (gl.getAttachedShaders(program) ?? []).map(shader => gl.getShaderInfoLog(shader))
      throw new Error([gl.getProgramInfoLog(program), ...logs].filter(Boolean).join('\n') || 'A shader did not link.')
    }
    waiting.splice(0, built.length)
    return !waiting.length && !gl.isContextLost()
  }
}

/** Asks the driver for a program. `GlBuild` says when it can be used. */
export function askProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  // Chrome only notes when a build ends if this is switched on before it starts.
  // Without the note, even asking whether it is done waits.
  gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)
    // A lost context makes nothing. It is all made again once it is back.
    if (!shader) throw new Error('The graphics context is lost.')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  return program
}
