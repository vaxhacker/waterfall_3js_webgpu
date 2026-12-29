/**
 * One very big dial with a name at each stop. It knows nothing about sound:
 * names go in, and `choose` comes out with the number of the stop.
 */
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import styles from './styles/mood-dial.css'
import { disc } from '@waterfallsim/studio/ui/mood-art'

/** Inside this part of the radius a hand turns the knob. Outside it, it points at a name. */
const knob = 0.67

export class MoodDial extends ScenePart {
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
  declare setting: Parameter
  private grab: { id: number; from: number | undefined; stop: number; start: number; last: number; turns: boolean } | undefined

  private get gap() { return 360 / this.stops.length }
  private rotation = 0
  protected override willUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('setting')
    if (previous) {
      this.gestures.retire()
      this.hands.end(previous)
    }
    // Keep the disc moving the short way across the last/first stop.
    const delta = this.value * this.gap - this.rotation
    this.rotation += delta - Math.round(delta / 360) * 360
  }
  /** Degrees clockwise from the bottom, where the first stop is. */
  private angle(event: MouseEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const x = event.clientX - box.left - box.width / 2, y = event.clientY - box.top - box.height / 2
    return { degrees: (Math.atan2(-x, y) * 180 / Math.PI + 360) % 360, reach: 2 * Math.hypot(x, y) / box.width }
  }
  private choose(stop: number) {
    const count = this.stops.length, next = ((Math.round(stop) % count) + count) % count
    // A pointer may move and cancel before Lit has received the first edit.
    if (next === (this.grab?.last ?? this.value)) return
    if (this.grab) this.grab.last = next
    this.hands.move(this.setting, next)
    this.dispatchEvent(new CustomEvent('choose', { detail: next, bubbles: true, composed: true }))
  }
  private readonly press = (event: PointerEvent) => {
    const { setting } = this
    if (this.grab || !event.isPrimary || !this.hands.begin(event, setting, this.value)) return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    this.gestures.capture(event, () => {
      this.grab = undefined
      this.hands.end(setting)
    })
    const { degrees, reach } = this.angle(event)
    this.grab = { id: event.pointerId, from: reach < .1 ? undefined : degrees, stop: this.value, start: this.value, last: this.value, turns: reach < knob }
    if (!this.grab.turns) this.choose(degrees / this.gap)
  }
  private readonly turn = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const { degrees, reach } = this.angle(event)
    if (!grab.turns) return this.choose(degrees / this.gap)
    // No direction at the spindle. Pick up the heading again once clear.
    if (reach < .1) { grab.from = undefined; return }
    if (grab.from === undefined) { grab.from = degrees; return }
    // The short way round, so passing the bottom never jumps.
    grab.stop += (((degrees - grab.from + 540) % 360) - 180) / this.gap
    grab.from = degrees
    this.choose(grab.stop)
  }
  private finish(cancel: boolean) {
    const grab = this.grab
    if (!grab) return
    // Restore an interrupted turn even before the parent echoes the first
    // choice. Leave a newer edit from another control alone.
    if (cancel && (this.value === grab.start || this.value === grab.last)) this.choose(grab.start)
    this.grab = undefined
    this.hands.end(this.setting)
    if (cancel) this.gestures.retire()
  }
  private readonly letGo = (event: PointerEvent) => {
    if (this.grab?.id === event.pointerId) this.finish(event.type !== 'pointerup')
  }

  private readonly key = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') {
      this.hands.begin(event, this.setting, this.value)
      return
    }
    if (!this.grab) return
    event.preventDefault()
    event.stopPropagation()
    this.finish(true)
  }

  // Chrome moves a range to the finger on touchstart, whatever pointerdown said.
  private readonly hold = (event: TouchEvent) => event.preventDefault()
  private readonly reset = (event: MouseEvent) => { if (this.angle(event).reach < knob) this.choose(0) }

  protected face(live: number) {
    return html`${this.stops.map((name, i) => {
        const a = i * this.gap * Math.PI / 180
        // At the two sides the name is wider than its gap to the lamp.
        const offset = Math.abs(Math.sin(a)) > .95 ? 3 : 0
        return html`<span class="name" ?data-on=${i === live} aria-hidden="true"
          style=${`left:${50 - 43.1 * Math.sin(a)}%;top:${50 + 45 * Math.cos(a) + offset}%`}>${name}</span>
          <i class="lamp" ?data-on=${i === live} style=${`left:${50 - 37 * Math.sin(a)}%;top:${50 + 37 * Math.cos(a)}%`}></i>`
      })}
      <div class="skirt">${disc}</div>`
  }

  protected override render() {
    const { stops, value, live = value } = this
    return html`<div class="dial" style=${`--turn:${this.rotation}deg`}>
      ${this.face(live)}
      <input type="range" min="0" max=${stops.length - 1} step="1" .value=${String(value)}
        data-setting=${this.setting} aria-label=${this.label} aria-valuetext=${(stops[value] ?? '') + (live === value ? '' : ` · Live ${stops[live] ?? ''}`)}
        aria-description=${this.tip} data-tip=${this.tip}
        @input=${(e: Event) => this.choose((e.currentTarget as HTMLInputElement).valueAsNumber)}
        @pointerdown=${this.press} @pointermove=${this.turn} @pointerup=${this.letGo} @pointercancel=${this.letGo}
        @lostpointercapture=${this.letGo} @keydown=${inputDispatcher.focused(this.key)} @touchstart=${this.hold} @dblclick=${this.reset}>
    </div>`
  }
}
customElements.define('mood-dial', MoodDial)
