/**
 * One very big dial with a name at each stop. It knows nothing about sound:
 * names go in, and `choose` comes out with the number of the stop.
 */
import { html, LitElement } from 'lit'
import styles from './styles/mood-dial.css'

/** Inside this part of the radius a hand turns the knob. Outside it, it points at a name. */
const knob = 0.67

export class MoodDial extends LitElement {
  static override styles = styles
  static override properties = {
    stops: { attribute: false }, value: { type: Number }, live: { type: Number }, label: {}, tip: {}, setting: {},
  }
  /** The first stop stands at the bottom. The others follow clockwise. */
  declare stops: readonly string[]
  /** Where the hand has put it. */
  declare value: number
  /** The stop in use right now, which an LFO may have moved. */
  declare live?: number
  declare label: string
  declare tip: string
  /** The setting it shows, so that a jump from Explorer can find it. */
  declare setting: string
  private grab: { id: number; from: number; stop: number; start: number; turns: boolean } | undefined

  private get gap() { return 360 / this.stops.length }
  /** Degrees clockwise from the bottom, where the first stop is. */
  private angle(event: MouseEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const x = event.clientX - box.left - box.width / 2, y = event.clientY - box.top - box.height / 2
    return { degrees: (Math.atan2(-x, y) * 180 / Math.PI + 360) % 360, reach: 2 * Math.hypot(x, y) / box.width }
  }
  private choose(stop: number) {
    const count = this.stops.length, next = ((Math.round(stop) % count) + count) % count
    if (next !== this.value) this.dispatchEvent(new CustomEvent('choose', { detail: next, bubbles: true, composed: true }))
  }
  private readonly press = (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary) return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    input.setPointerCapture(event.pointerId)
    const { degrees, reach } = this.angle(event)
    this.grab = { id: event.pointerId, from: degrees, stop: this.value, start: this.value, turns: reach < knob }
    if (!this.grab.turns) this.choose(degrees / this.gap)
  }
  private readonly turn = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const { degrees } = this.angle(event)
    if (!grab.turns) return this.choose(degrees / this.gap)
    // The short way round, so passing the bottom never jumps.
    grab.stop += (((degrees - grab.from + 540) % 360) - 180) / this.gap
    grab.from = degrees
    this.choose(grab.stop)
  }
  private readonly letGo = (event: PointerEvent) => {
    if (this.grab?.id !== event.pointerId) return
    if (event.type === 'pointercancel') this.choose(this.grab.start)
    this.grab = undefined
  }

  // Chrome moves a range to the finger on touchstart, whatever pointerdown said.
  private readonly hold = (event: TouchEvent) => event.preventDefault()
  private readonly reset = (event: MouseEvent) => { if (this.angle(event).reach < knob) this.choose(0) }
  override disconnectedCallback() {
    this.grab = undefined
    super.disconnectedCallback()
  }

  protected override render() {
    const { stops, value, live = value } = this
    return html`<div class="dial" style=${`--turn:${value * this.gap}deg`}>
      ${stops.map((name, i) => {
        const a = i * this.gap * Math.PI / 180
        return html`<span class="name" ?data-on=${i === live} aria-hidden="true"
          style=${`left:${50 - 45 * Math.sin(a)}%;top:${50 + 45 * Math.cos(a)}%`}>${name}</span>
          <i class="lamp" ?data-on=${i === live} style=${`left:${50 - 37 * Math.sin(a)}%;top:${50 + 37 * Math.cos(a)}%`}></i>`
      })}
      <div class="skirt"><div class="cap"><b></b></div></div>
      <input type="range" min="0" max=${stops.length - 1} step="1" .value=${String(value)}
        data-setting=${this.setting} aria-label=${this.label} aria-valuetext=${(stops[value] ?? '') + (live === value ? '' : ` · Live ${stops[live] ?? ''}`)}
        aria-description=${this.tip} data-tip=${this.tip}
        @input=${(e: Event) => this.choose((e.currentTarget as HTMLInputElement).valueAsNumber)}
        @pointerdown=${this.press} @pointermove=${this.turn} @pointerup=${this.letGo} @pointercancel=${this.letGo}
        @lostpointercapture=${this.letGo} @touchstart=${this.hold} @dblclick=${this.reset}>
    </div>`
  }
}
customElements.define('mood-dial', MoodDial)
