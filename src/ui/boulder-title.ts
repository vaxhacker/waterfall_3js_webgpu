import { html, LitElement } from 'lit'
import styles from './styles/boulder-title.css'
import { TitlePainter, titleShape } from './title-painter'
import { VisibleMeter } from './visible-meter'

/** BOULDER in stacked stones, with water running over them. The picture has
 * room above and below the letters for splashes and drips. */
export class BoulderTitle extends LitElement {
  static override styles = styles
  static override properties = { flow: { type: Number }, running: { type: Boolean } }
  /** 0 for dry stones to 1. */
  declare flow: number
  declare running: boolean
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private painter: TitlePainter | null | undefined
  private canvas: HTMLCanvasElement | undefined
  private time = 40
  private last = 0
  private timer = 0
  private readonly watch = new ResizeObserver(() => {
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.paint(), 60)
  })
  constructor() {
    super()
    this.flow = 1
    this.running = true
    new VisibleMeter(this, 33, () => this.running && this.flow > 0 && !this.reduced.matches, () => this.tick(), () => { this.last = 0 })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watch.disconnect()
    clearTimeout(this.timer)
    this.painter?.destroy()
    this.canvas?.remove()
    this.canvas = this.painter = undefined
  }
  private tick() {
    const now = performance.now()
    if (this.last) this.time += Math.min(.2, (now - this.last) / 1000)
    this.last = now
    this.paint()
  }
  private paint() {
    const width = Math.round(this.clientWidth * Math.min(2, devicePixelRatio || 1)), box = this.renderRoot.querySelector('.stones')
    if (width < 40 || !box || !this.isConnected) return
    if (!this.canvas) {
      this.canvas = document.createElement('canvas')
      this.canvas.setAttribute('aria-hidden', 'true')
      this.canvas.addEventListener('webglcontextlost', () => {
        this.canvas?.remove()
        this.canvas = this.painter = undefined
        this.timer = window.setTimeout(() => this.paint(), 500)
      }, { once: true })
      this.painter = TitlePainter.make(this.canvas)
      this.toggleAttribute('plain', !this.painter)
      box.append(this.canvas)
    }
    this.painter?.paint(width, Math.round(width / titleShape), this.time, this.flow, Math.min(1, Math.max(0, (this.clientWidth - 720) / 700)))
  }
  protected override updated() {
    this.paint()
  }
  protected override render() {
    return html`<div class="stones" role="img" aria-label="Boulder" style=${`aspect-ratio:${titleShape}`}><b aria-hidden="true">BOULDER</b></div>`
  }
}
customElements.define('boulder-title', BoulderTitle)
