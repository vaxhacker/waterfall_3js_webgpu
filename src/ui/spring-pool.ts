/** The pool of AUDIOWARMER with its two needles. It only shows: the drive dial
 * below it takes the hand and the keyboard. */
import { html, LitElement } from 'lit'
import type { StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { drawSpring } from '@waterfallsim/studio/ui/spring-scene'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import style from './styles/spring-pool.css'

export class SpringPool extends LitElement {
  static override styles = style
  static override properties = { active: { type: Boolean }, drive: { type: Number }, sample: { attribute: false }, tell: { attribute: false } }
  declare active: boolean
  /** The drive as a part of its range, 0 to 1. */
  declare drive: number
  declare sample: () => StripReading | undefined
  /** Gets the level and what is held back, in dB, with every picture. */
  declare tell: (level: number, squeeze: number) => void
  private source: Float32Array | undefined
  private level = -60
  private squeeze = 0
  private heat = 0
  private readonly resize = new ResizeObserver(() => this.paint())
  private readonly meter = new VisibleMeter(this, 33, () => this.active, () => this.paint(), () => this.rest())

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  private reset(source?: Float32Array) {
    this.source = source
    this.level = -60
    this.squeeze = this.heat = 0
  }
  private rest() {
    this.reset()
    this.paint()
  }
  private readonly paint = () => {
    const canvas = this.renderRoot.querySelector('canvas'), w = this.clientWidth, h = this.clientHeight
    if (!canvas || !w || !h) return
    const reading = this.active && this.meter.shown ? this.sample() : undefined
    // Each worklet fills its own stable buffer. All zeros precede its first
    // reply. Never blend a previous deck into a new or unavailable meter.
    const values = reading?.state === 'active' && reading.values.some(Boolean) ? reading.values : undefined
    if (values !== this.source) this.reset(values)
    // The needles have their weight in the sound itself. This only bridges two readings.
    if (values) {
      this.level += (values[0]! - this.level) * .5
      this.squeeze += (values[1]! - this.squeeze) * .5
      this.heat += (Math.min(1, values[5]! * 3) - this.heat) * .1
    }
    this.tell(this.level, this.squeeze)
    const ratio = Math.min(3, window.devicePixelRatio), width = Math.round(w * ratio), height = Math.round(h * ratio)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const c = canvas.getContext('2d')
    if (!c) return
    c.setTransform(width / w, 0, 0, height / h, 0, 0)
    drawSpring(c, w, h, { level: this.level, squeeze: this.squeeze, heat: this.heat, drive: this.drive, lit: !!values })
  }
  protected override updated() { this.paint() }
  protected override render() { return html`<canvas aria-hidden="true"></canvas>` }
}
customElements.define('spring-pool', SpringPool)
