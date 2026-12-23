import { LitElement, html } from 'lit'
import { rockMaterials, type RockMaterial } from '../sim/placed-rocks'
import { rockMesh, type RockShape } from '../sim/rock-shapes'
import styles from './styles/rock-picture.css'

const pictures = new Map<string, HTMLCanvasElement>()
const wide = 176, high = 120, reach = 82

/** The shape's own mesh, seen a little from above and lit from the left. */
function draw(shape: RockShape, material: RockMaterial, tilt: number) {
  const key = [shape, material, tilt].join()
  const known = pictures.get(key)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = wide
  canvas.height = high
  const context = canvas.getContext('2d')!, image = context.createImageData(wide, high), depth = new Float32Array(wide * high).fill(-9)
  const { vertices, indices } = rockMesh(shape), count = vertices.length / 8, at = new Float32Array(count * 3), light = new Float32Array(count * 2)
  const a = tilt * Math.PI / 180, [ca, sa] = [Math.cos(a), Math.sin(a)], [cy, sy] = [Math.cos(.42), Math.sin(.42)], [cx, sx] = [Math.cos(.38), Math.sin(.38)]
  const turn = (x: number, y: number, z: number) => {
    const X = x * cy + z * sy, Z = z * cy - x * sy, Y = y * cx - Z * sx
    return [ca * X + sa * Y, ca * Y - sa * X, y * sx + Z * cx] as const
  }
  for (let i = 0; i < count; i++) {
    const [x, y, z] = turn(vertices[i * 8]!, vertices[i * 8 + 1]!, vertices[i * 8 + 2]!)
    const [nx, ny, nz] = turn(vertices[i * 8 + 3]!, vertices[i * 8 + 4]!, vertices[i * 8 + 5]!)
    at.set([wide / 2 + x * reach, high / 2 - y * reach, z], i * 3)
    const lit = Math.max(0, -.5 * nx + .7 * ny + .5 * nz)
    light.set([.14 + 1.02 * lit * lit + .14 * lit, 74 * Math.max(0, -.28 * nx + .48 * ny + .83 * nz) ** 14], i * 2)
  }
  const base = rockMaterials[material].color, color = [1, 3, 5].map(i => Math.max(34, parseInt(base.slice(i, i + 2), 16)))
  for (let k = 0; k < indices.length; k += 3) {
    const [p, q, r] = [indices[k]!, indices[k + 1]!, indices[k + 2]!]
    const [x0, y0, x1, y1, x2, y2] = [at[p * 3]!, at[p * 3 + 1]!, at[q * 3]!, at[q * 3 + 1]!, at[r * 3]!, at[r * 3 + 1]!]
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
    if (!area) continue
    const left = Math.max(0, Math.floor(Math.min(x0, x1, x2))), right = Math.min(wide - 1, Math.ceil(Math.max(x0, x1, x2)))
    const top = Math.max(0, Math.floor(Math.min(y0, y1, y2))), low = Math.min(high - 1, Math.ceil(Math.max(y0, y1, y2)))
    for (let y = top; y <= low; y++) for (let x = left; x <= right; x++) {
      const v = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / area, w = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / area, u = 1 - v - w
      if (u < 0 || v < 0 || w < 0) continue
      const z = u * at[p * 3 + 2]! + v * at[q * 3 + 2]! + w * at[r * 3 + 2]!, i = y * wide + x
      if (z <= depth[i]!) continue
      depth[i] = z
      const lit = u * light[p * 2]! + v * light[q * 2]! + w * light[r * 2]!, shine = u * light[p * 2 + 1]! + v * light[q * 2 + 1]! + w * light[r * 2 + 1]!
      image.data.set([color[0]! * lit + shine, color[1]! * lit + shine, color[2]! * lit + shine, 255], i * 4)
    }
  }
  context.putImageData(image, 0, 0)
  // A soft shadow under it, drawn behind.
  context.globalCompositeOperation = 'destination-over'
  context.fillStyle = '#0009'
  context.filter = 'blur(4px)'
  context.beginPath()
  context.ellipse(wide / 2 + 4, high / 2 + rockBottom(at) + 4, 66, 10, 0, 0, 2 * Math.PI)
  context.fill()
  if (pictures.size > 160) pictures.clear()
  pictures.set(key, canvas)
  return canvas
}
function rockBottom(at: Float32Array) {
  let low = 0
  for (let i = 1; i < at.length; i += 3) low = Math.max(low, at[i]! - high / 2)
  return Math.min(low, high / 2 - 14)
}

/** A small picture of a rock, drawn from its real shape. */
export class RockPicture extends LitElement {
  static override styles = styles
  static override properties = { shape: {}, material: {}, tilt: { type: Number } }
  declare shape: RockShape
  declare material: RockMaterial
  declare tilt: number
  constructor() {
    super()
    this.shape = 'Cobble'
    this.material = 'Slate'
    this.tilt = 0
  }
  protected override render() {
    return html`<canvas width=${wide} height=${high} aria-hidden="true"></canvas>`
  }
  protected override updated() {
    const context = this.renderRoot.querySelector('canvas')!.getContext('2d')!
    context.clearRect(0, 0, wide, high)
    context.drawImage(draw(this.shape, this.material, this.tilt), 0, 0)
  }
}
customElements.define('rock-picture', RockPicture)
