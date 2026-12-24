import { chipFS, plainVS } from './boulder-shaders'

export interface GlProgram {
  program: WebGLProgram
  /** Every uniform by name. An array goes by its plain name. */
  at: Partial<Record<string, WebGLUniformLocation>>
}
export function glProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string): GlProgram {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    // A lost context makes nothing. It is all made again once it is back.
    if (!shader) throw Error('The graphics context is lost.')
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const logs = (gl.getAttachedShaders(program) ?? []).map(s => gl.getShaderInfoLog(s))
    throw Error([gl.getProgramInfoLog(program), ...logs].filter(Boolean).join('\n') || 'A shader did not link.')
  }
  const at: GlProgram['at'] = {}, count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(program, i)?.name.replace('[0]', '')
    if (name) at[name] = gl.getUniformLocation(program, name) ?? undefined
  }
  return { program, at }
}

/** One triangle that covers the whole picture, at attribute 0. */
export function screenQuad(gl: WebGL2RenderingContext) {
  const quad = gl.createVertexArray()
  gl.bindVertexArray(quad)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  return quad
}

/** The grain that every stone and all the water is drawn with. */
export function noiseTexture(gl: WebGL2RenderingContext, unit: number) {
  const n = 256, grain = new Uint8Array(n * n), data = new Uint8Array(4 * n * n)
  let s = 7
  for (let i = 0; i < grain.length; i++) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    grain[i] = s >>> 24
  }
  // The second channel is the first, shifted, so that one look finds two layers.
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x
    data[4 * i] = grain[i]!
    data[4 * i + 1] = grain[((y - 239 + n) % n) * n + (x - 37 + n) % n]!
    data[4 * i + 3] = 255
  }
  gl.activeTexture(unit)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
}

/** A block of chipped stone, worked out once on the graphics card and only
 * looked up after that. */
export function chippedStone(gl: WebGL2RenderingContext, unit: number, quad: WebGLVertexArrayObject, levels = 1) {
  const n = 96, { program, at } = glProgram(gl, plainVS, chipFS), frame = gl.createFramebuffer(), block = gl.createTexture()
  gl.activeTexture(unit)
  gl.bindTexture(gl.TEXTURE_3D, block)
  gl.texStorage3D(gl.TEXTURE_3D, levels, gl.RGBA8, n, n, n)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT)
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
  gl.useProgram(program)
  gl.viewport(0, 0, n, n)
  gl.uniform2f(at.size!, n, n)
  gl.bindVertexArray(quad)
  gl.disable(gl.DEPTH_TEST)
  gl.disable(gl.BLEND)
  for (let i = 0; i < n; i++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, block, 0, i)
    gl.uniform1f(at.z!, (i + .5) / n)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteFramebuffer(frame)
  gl.deleteProgram(program)
  if (levels > 1) gl.generateMipmap(gl.TEXTURE_3D)
}
