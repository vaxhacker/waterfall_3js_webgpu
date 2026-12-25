import { html, LitElement, type PropertyValues } from 'lit'
import { bulge, spread } from '../controls/lettering/lettering'
import styles from './warp-title.css'

const font = 'italic 900 100px "Arial Black", "Helvetica Neue", Arial, sans-serif'
// The flat line, in its own pixels: capitals, and some room for a tail.
const capital = 74, line = 100

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width))
  canvas.height = Math.max(1, Math.ceil(height))
  return { canvas, pen: canvas.getContext('2d') }
}

/** A line of lettering with a bulge in it. It springs into shape when it
 * appears, and the fullest point follows the pointer. The host says what it
 * reads as. */
export class WarpTitle extends LitElement {
  static override properties = { text: {} }
  static override styles = styles
  declare text: string
  private bend = 1
  private peak = 0
  private aim = 0
  private frame = 0
  private flat: HTMLCanvasElement | undefined
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resized = new ResizeObserver(() => this.draw())

  constructor() {
    super()
    this.text = ''
    this.addEventListener('pointermove', ({ clientX, pointerType }) => {
      const { left, width } = this.getBoundingClientRect()
      if (pointerType !== 'touch' && width) this.toward(((clientX - left) / width * 2 - 1) * 0.5)
    })
    this.addEventListener('pointerleave', () => this.toward(0))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('role', 'img')
    this.resized.observe(this)
    if (!this.still.matches) this.spring()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resized.disconnect()
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.bend = 1
    this.peak = this.aim = 0
  }
  /** The fullest point goes after the pointer, a little behind it. */
  private toward(aim: number) {
    if (this.still.matches) return
    this.aim = aim
    // The spring has the frame until it is done.
    if (!this.frame) this.follow()
  }
  private readonly follow = () => {
    const gap = this.aim - this.peak
    this.peak = Math.abs(gap) < 0.004 ? this.aim : this.peak + gap * 0.14
    this.draw()
    this.frame = this.peak === this.aim ? 0 : requestAnimationFrame(this.follow)
  }
  private spring() {
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.max(0, now - start) / 900
      this.bend = t >= 1 ? 1 : 1 - Math.exp(-5 * t) * Math.cos(9 * t)
      this.draw()
      if (t < 1) this.frame = requestAnimationFrame(step)
      else this.follow()
    }
    this.bend = 0
    this.frame = requestAnimationFrame(step)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('text')) return
    this.setAttribute('aria-label', this.text)
    this.flat = this.lettering()
  }
  protected override updated() {
    this.draw()
  }
  /** The line before it bends, with the shine already on it, so that the
   * shine bends too. */
  private lettering() {
    const ruler = surface(1, 1).pen
    if (!ruler) return
    ruler.font = font
    const { canvas, pen } = surface(ruler.measureText(this.text).width + 14, line)
    if (!pen) return
    const shine = pen.createLinearGradient(0, 0, 0, capital)
    for (const [at, color] of [[0, '#ffffff'], [0.46, '#bfe6ff'], [0.54, '#3f9fe8'], [0.78, '#8ed8ff'], [1, '#f2fdff']] as const)
      shine.addColorStop(at, color)
    pen.font = font
    pen.fillStyle = shine
    pen.fillText(this.text, 2, capital)
    return canvas
  }
  private draw() {
    const { flat } = this
    const canvas = this.renderRoot.querySelector('canvas')
    const pen = canvas?.getContext('2d')
    const { clientWidth, clientHeight } = this
    if (!flat || !canvas || !pen || !clientWidth || !clientHeight) return
    const scale = Math.min(3, devicePixelRatio || 1)
    const width = Math.round(clientWidth * scale), height = Math.round(clientHeight * scale)
    const side = 3 * scale
    // As large as fits both ways, with its shape at rest deciding, so that
    // the spring does not change the size.
    const fullest = bulge(0.5, 1), tall = fullest.bottom - fullest.top
    const unit = Math.min((height - side * 2) / tall, (width - side * 3) / flat.width * capital * 1.12)
    const columns = Math.round(Math.min(width - side * 2, unit / capital * flat.width * 1.12))
    const base = side + unit * -fullest.top
    const bent = surface(width, height)
    if (!bent.pen) return
    const edges = spread(columns, this.bend, this.peak)
    for (let i = 0; i < columns; i++) {
      const { top, bottom } = bulge((i + 0.5) / columns, this.bend, this.peak)
      const from = (edges[i] ?? 0) * flat.width, to = (edges[i + 1] ?? 1) * flat.width
      bent.pen.drawImage(flat, from, 0, to - from, line,
        side + i, base + top * unit, 1, (bottom - top) * unit * line / capital)
    }
    const shade = surface(width, height)
    if (!shade.pen) return
    shade.pen.drawImage(bent.canvas, 0, 0)
    shade.pen.globalCompositeOperation = 'source-in'
    shade.pen.fillStyle = '#071246'
    shade.pen.fillRect(0, 0, width, height)
    canvas.width = width
    canvas.height = height
    // A solid side going down and to the right, a dark edge, then the face.
    for (let step = side; step > 0; step -= 0.5) pen.drawImage(shade.canvas, step, step)
    for (let i = 0; i < 8; i++)
      pen.drawImage(shade.canvas, Math.cos(i * Math.PI / 4) * scale * 1.1, Math.sin(i * Math.PI / 4) * scale * 1.1)
    pen.drawImage(bent.canvas, 0, 0)
  }
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas>`
  }
}
customElements.define('warp-title', WarpTitle)
