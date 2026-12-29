import { html, LitElement, type PropertyValues } from 'lit'
import styles from '../styles/figure-canvas.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'

export type Paint = (ink: Ink, seconds: number) => void
const still = matchMedia('(prefers-reduced-motion: reduce)')

/** A drawing on a fixed grid of units, sharp at any size. It repaints when
 * its paint changes. While `running` it also repaints with the clock, and
 * only when the picture is on screen and motion is welcome. `advance` is set
 * for as long as someone has pressed Play. That is a request to see it move,
 * so it runs either way. */
export class FigureCanvas extends LitElement {
  static override styles = styles
  static override properties = {
    width: { type: Number },
    height: { type: Number },
    paint: { attribute: false },
    running: { type: Boolean },
    advance: { attribute: false },
    label: {},
  }
  declare width: number
  declare height: number
  declare paint?: Paint
  declare running: boolean
  /** Moves the model on by the seconds that have passed. */
  declare advance?: ((seconds: number) => void) | undefined
  /** What the picture shows, for people who cannot see it. */
  declare label: string
  private seconds = 4
  private last = 0
  /** The page has been laid out. Asking for the width before would do that early, only to draw twice. */
  private placed = false
  private readonly resize = new ResizeObserver(() => {
    this.placed = true
    this.draw()
  })
  private readonly loop = new VisibleMeter(
    this,
    33,
    () => this.moving,
    () => {
      const now = performance.now()
      const passed = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      this.seconds += passed
      this.advance?.(passed)
      this.draw()
    },
  )

  constructor() {
    super()
    this.width = 640
    this.height = 400
    this.running = false
    this.label = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    still.addEventListener('change', this.motion)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    still.removeEventListener('change', this.motion)
    this.resize.disconnect()
    this.placed = false
  }
  private get moving() { return !!this.advance || (this.running && !still.matches) }
  private readonly motion = () => this.requestUpdate()
  protected override updated(changed: PropertyValues) {
    // A moving picture takes up its new paint on the next tick.
    const paint = changed.has('paint') && !(this.moving && this.loop.shown)
    if (this.placed && (paint || changed.has('width') || changed.has('height'))) this.draw()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas')
    const wide = canvas?.clientWidth
    if (!canvas || !wide || !this.paint) return
    const density = Math.min(2, devicePixelRatio)
    const w = Math.round(wide * density)
    const h = Math.round((w * this.height) / this.width)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const ink = canvas.getContext('2d')
    if (!ink) return
    ink.setTransform(w / this.width, 0, 0, h / this.height, 0, 0)
    ink.clearRect(0, 0, this.width, this.height)
    this.paint(ink, this.seconds)
  }
  protected override render() {
    return html`<canvas role="img" aria-label=${this.label}></canvas>`
  }
}
customElements.define('figure-canvas', FigureCanvas)
