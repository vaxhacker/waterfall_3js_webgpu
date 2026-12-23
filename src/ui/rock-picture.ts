import { shapeOutline } from '../gpu/placed-rocks'
import { LitElement, html } from 'lit'
import { rockMaterials, type RockMaterial } from '../sim/placed-rocks'
import { rockForms, type RockShape } from '../sim/rock-shapes'
import { StoneBench } from './stone-bench'
import styles from './styles/rock-picture.css'

const pictures = new Map<string, HTMLCanvasElement>()
const wide = 176, high = 120
// One context draws every picture. Browsers allow few at a time.
let studio: { canvas: OffscreenCanvas; bench: StoneBench } | undefined
function open() {
  if (studio) return studio
  const canvas = new OffscreenCanvas(2 * wide, 2 * high), gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true })
  if (!gl) return
  canvas.addEventListener('webglcontextlost', () => { studio = undefined }, { once: true })
  return studio = { canvas, bench: new StoneBench(gl) }
}

/** The shape's own mesh, seen a little from above and lit from the left. */
function draw(shape: RockShape, material: RockMaterial, tilt: number) {
  const key = [shape, material, tilt].join()
  const known = pictures.get(key)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = wide
  canvas.height = high
  const context = canvas.getContext('2d')!, flat = rockForms[shape][1], lean = flat < .3 ? .52 : .36, room = open()
  context.fillStyle = '#000b'
  context.filter = 'blur(5px)'
  context.beginPath()
  context.ellipse(wide / 2 + 3, high / 2 + 16 + 34 * flat, 68, 11, 0, 0, 2 * Math.PI)
  context.fill()
  context.filter = 'none'
  if (room) {
    room.bench.draw([{ shape, material, x: wide, y: high - 4, wide: 158, tilt, yaw: .42, pitch: lean, front: 0, grain: 158 }], 2 * wide, 2 * high)
    context.drawImage(room.canvas, 0, 0, wide, high)
  } else {
    context.fillStyle = rockMaterials[material].color
    context.beginPath()
    for (const [x, y] of shapeOutline(shape)) context.lineTo(wide / 2 + 79 * x, high / 2 - 79 * y)
    context.fill()
  }
  if (pictures.size > 160) pictures.clear()
  pictures.set(key, canvas)
  return canvas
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
