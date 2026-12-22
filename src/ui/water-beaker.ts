import { html, LitElement, type PropertyValues } from 'lit'
import { MovingPicture } from './moving-picture'
import styles from './styles/water-beaker.css'

/** Progress as water in a marked beaker. The level is in proportion, apart
 * from a few drops that show for anything above nothing. It takes the size
 * its styles give it. */
export class WaterBeaker extends LitElement {
  static override properties = {
    label: {}, max: { type: Number }, value: { type: Number }, description: {},
    marks: { type: Number }, pouring: { type: Boolean },
  }
  static override styles = styles
  declare label: string
  declare max: number
  declare value: number
  /** How to say the value, such as “2 of 3”. */
  declare description: string
  /** How many equal parts the scale has. */
  declare marks: number
  /** Water runs in from a ledge at the top left. */
  declare pouring: boolean
  private level = 0
  private at = 0
  private readonly picture = new MovingPicture(this, (pen, width, height, t) => this.paint(pen, width, height, t))

  constructor() {
    super()
    this.label = this.description = ''
    this.max = 1
    this.value = 0
    this.marks = 4
    this.pouring = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'progressbar')
    this.setAttribute('aria-valuemin', '0')
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('label')) this.setAttribute('aria-label', this.label)
    if (changed.has('max')) this.setAttribute('aria-valuemax', String(this.max))
    if (changed.has('value')) this.setAttribute('aria-valuenow', String(this.value))
    if (changed.has('description')) this.setAttribute('aria-valuetext', this.description)
  }
  private paint(pen: CanvasRenderingContext2D, width: number, height: number, t: number) {
    const share = this.max > 0 ? Math.max(0, Math.min(1, this.value / this.max)) : 0
    // The water rises to its level at the same pace at any frame rate.
    const passed = Math.min(0.1, Math.max(0, t - this.at))
    this.at = t
    this.level = this.picture.still ? share : this.level + (share - this.level) * (1 - Math.exp(-passed * 2.6))
    const head = this.pouring ? height * 0.2 : 2
    const left = this.pouring ? 11 : 4, right = width - 5, base = height - 4
    const brim = head + 5, room = base - brim - 4
    const top = base - (share > 0 ? Math.max(3, this.level * room) : 0)
    const slosh = (x: number) => top + (Math.sin(x * 0.21 + t * 2.6) + Math.sin(x * 0.13 - t * 1.7)) * (this.pouring ? 0.9 : 0.5)
    const inside = () => {
      pen.beginPath()
      pen.moveTo(left, brim)
      pen.lineTo(left, base - 5)
      pen.quadraticCurveTo(left, base, left + 5, base)
      pen.lineTo(right - 5, base)
      pen.quadraticCurveTo(right, base, right, base - 5)
      pen.lineTo(right, brim)
    }
    inside()
    pen.fillStyle = '#d8ecff24'
    pen.fill()
    if (this.pouring) {
      const fall = pen.createLinearGradient(0, 0, 0, top)
      fall.addColorStop(0, '#d9f6ff')
      fall.addColorStop(1, '#7fd6ff')
      pen.strokeStyle = fall
      pen.lineCap = 'round'
      pen.lineWidth = 4
      pen.beginPath()
      pen.moveTo(4, 5)
      pen.quadraticCurveTo(left + 8, 4, left + 10, brim + 3)
      pen.lineTo(left + 10, share > 0 ? top + 1 : base - 1)
      pen.stroke()
      pen.lineWidth = 1
      pen.strokeStyle = '#ffffffd0'
      pen.setLineDash([5, 6])
      pen.lineDashOffset = -t * 46
      pen.stroke()
      pen.setLineDash([])
      pen.fillStyle = '#2c437f'
      pen.beginPath()
      for (const [x, y] of [[0, 7], [7, 7], [9, 10], [5, 15], [3, 24], [0, 27]] as const) pen.lineTo(x, y)
      pen.fill()
    }
    if (share > 0) {
      pen.save()
      inside()
      pen.clip()
      const water = pen.createLinearGradient(0, top, 0, base)
      water.addColorStop(0, '#8fe3ff')
      water.addColorStop(0.18, '#39aef0')
      water.addColorStop(1, '#1257b8')
      pen.fillStyle = water
      pen.beginPath()
      pen.moveTo(left, base)
      for (let x = left; x <= right; x += 2) pen.lineTo(x, slosh(x))
      pen.lineTo(right, base)
      pen.fill()
      pen.strokeStyle = '#ffffffd9'
      pen.lineWidth = 1
      pen.beginPath()
      for (let x = left; x <= right; x += 2) pen.lineTo(x, slosh(x))
      pen.stroke()
      pen.fillStyle = '#ffffff99'
      for (let i = 0; i < 7; i++) {
        const age = (i * 0.37 + t * (0.3 + i * 0.05)) % 1
        const y = base - 2 - age * (base - top)
        if (y < top + 2) continue
        pen.beginPath()
        pen.arc(left + 6 + (i * 0.618 % 1) * (right - left - 12), y, 0.7 + (i % 3) * 0.4, 0, Math.PI * 2)
        pen.fill()
      }
      pen.restore()
    }
    // The scale, then the glass over everything.
    pen.lineWidth = 1
    pen.lineCap = 'butt'
    const parts = Math.max(1, Math.min(this.marks, Math.floor(room / 4)))
    for (let i = 1; i <= parts; i++) {
      const y = Math.round(base - i / parts * room) + 0.5, long = parts < 6 || i % 5 === 0
      pen.strokeStyle = '#ffffff'
      pen.beginPath()
      pen.moveTo(right - (long ? 13 : 8), y)
      pen.lineTo(right - 2, y)
      pen.stroke()
      pen.strokeStyle = '#1c2a5c80'
      pen.beginPath()
      pen.moveTo(right - (long ? 13 : 8), y + 1)
      pen.lineTo(right - 2, y + 1)
      pen.stroke()
    }
    inside()
    pen.strokeStyle = '#33467f'
    pen.lineWidth = 3
    pen.stroke()
    pen.strokeStyle = '#e8f5ff'
    pen.lineWidth = 1.4
    pen.stroke()
    // A rolled lip, with a spout.
    pen.beginPath()
    pen.moveTo(left - 3, brim - 2)
    pen.quadraticCurveTo(left, brim + 1, left + 4, brim)
    pen.lineTo(right + 2, brim)
    pen.strokeStyle = '#33467f'
    pen.lineWidth = 4
    pen.stroke()
    pen.strokeStyle = '#ffffff'
    pen.lineWidth = 2
    pen.stroke()
    pen.fillStyle = '#ffffff73'
    pen.fillRect(left + 3, brim + 5, 2, Math.max(0, base - brim - 14))
  }
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas>`
  }
}
customElements.define('water-beaker', WaterBeaker)
