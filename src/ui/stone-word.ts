import { plainVS } from './boulder-shaders'
import { chippedStone, glProgram, noiseTexture, screenQuad } from './stone-gl'
import { letterField, margin, tall, width, type StoneField } from './stone-letters'
import { wordFS } from './stone-word-shader'

/** Height of the word's picture over its width. */
export const wordRatio = .24
/** Where the stones' feet are in it, from the top. */
export const wordFeet = .872

let field: StoneField | undefined
let painted: { key: string; picture: HTMLCanvasElement } | undefined

/** BOULDER in fitted stones, `w` pixels wide. It is painted once at twice the
 * size and brought down for clean edges, then kept until the size changes. */
export function stoneWord(w: number, dpr: number) {
  const key = `${w}x${dpr}`
  if (painted?.key === key) return painted.picture
  field ??= letterField(4)
  const wide = Math.round(w * dpr), high = Math.round(w * wordRatio * dpr)
  const large = Object.assign(document.createElement('canvas'), { width: 2 * wide, height: 2 * high })
  const gl = large.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false })
  if (!gl) throw Error('This drawing needs WebGL2.')
  const quad = screenQuad(gl)
  chippedStone(gl, gl.TEXTURE1, quad)
  noiseTexture(gl, gl.TEXTURE2)
  gl.getExtension('OES_texture_float_linear')
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, field.w, field.h, 0, gl.RG, gl.FLOAT, field.data)
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  const { program, at } = glProgram(gl, plainVS, wordFS)
  gl.useProgram(program)
  gl.uniform1i(at.S!, 0)
  gl.uniform1i(at.R!, 1)
  gl.uniform1i(at.N!, 2)
  gl.uniform4fv(at.lean!, field.lean)
  gl.uniform2f(at.res!, large.width, large.height)
  gl.uniform2f(at.span!, width + 2 * margin, tall + 2 * margin)
  gl.uniform2f(at.cell!, margin, 0)
  gl.uniform4f(at.view!, width / 2 + 12, .16, 0, 0)
  gl.uniform1f(at.t!, 1)
  gl.viewport(0, 0, large.width, large.height)
  gl.enable(gl.SCISSOR_TEST)
  // In strips, so that no single draw keeps a small graphics card busy for long.
  for (let y = 0; y < large.height; y += 48) {
    gl.scissor(0, y, large.width, 48)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const picture = Object.assign(document.createElement('canvas'), { width: wide, height: high }), g = picture.getContext('2d')
  if (g) {
    g.imageSmoothingQuality = 'high'
    g.drawImage(large, 0, 0, wide, high)
  }
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  painted = { key, picture }
  return picture
}
