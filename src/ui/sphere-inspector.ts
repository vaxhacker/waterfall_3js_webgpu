import type { SuspendedField } from '@waterfallsim/studio/scene/suspended'
import { measureForm } from '@waterfallsim/studio/ui/spheres-layout'
import { html, LitElement, nothing, svg } from 'lit'
import styles from './styles/sphere-inspector.css'

const channels = {
  Size: ['Width', 'Height', 'Depth'],
  Position: ['X', 'Y', 'Z'],
  Surface: ['Morph', 'Spikes', 'Flatten'],
} as const
type View = keyof typeof channels
const views = Object.keys(channels) as View[]
const seconds = 6
type Reading = ReturnType<typeof measureForm> & { time: number }
const values = (reading: Reading, view: View) => {
  if (view === 'Size') return reading.size
  if (view === 'Position') return reading.centre
  return reading.shape
}

/** No additional simulation or timer. The sleeve sends a frame only while
 * visible. Store measurements, never references to the reusable GPU buffer. */
export class SphereInspector extends LitElement {
  static override styles = styles
  static override properties = {
    scene: { attribute: false },
    view: { state: true },
  }
  declare scene?: object
  declare private view: View
  private index = 0
  private count = 0
  private next = 0
  private previous: object | undefined
  private readonly history: Reading[] = []

  constructor() {
    super()
    this.view = 'Size'
  }

  readonly sample = (field: SuspendedField, time: number) => {
    const now = performance.now()
    if (now < this.next && field.forms === this.count && this.previous === this.scene) return
    this.next = now + 80
    this.count = field.forms
    const last = this.history.at(-1)
    if (this.previous !== this.scene || this.index >= this.count || (last && time < last.time)) {
      this.index = 0
      this.history.length = 0
    }
    this.previous = this.scene
    if (this.count) {
      // A paused edit replaces the current sample. Keep a fixed time base
      // across playback speeds and cap memory even at very slow speeds.
      if (last?.time === time) this.history.pop()
      this.history.push({ ...measureForm(field, this.index), time })
      while (this.history.length > 150 || (this.history[0]?.time ?? time) < time - seconds)
        this.history.shift()
    }
    this.requestUpdate()
  }

  private step(by: number) {
    if (!this.count) return
    this.index = (this.index + this.count + by) % this.count
    this.history.length = 0
    this.next = 0
  }

  private scope(latest: Reading) {
    const rows = this.history.map(sample => values(sample, this.view))
    const range = rows.flat()
    const floor = this.view === 'Surface' ? 0 : Math.floor(Math.min(...range) * 10) / 10
    const ceiling =
      this.view === 'Surface' ? 100 : Math.max(floor + 0.1, Math.ceil(Math.max(...range) * 10) / 10)
    const x = (time: number) => 300 * (1 + (time - latest.time) / seconds)
    const y = (v: number) => 98 - (96 * (v - floor)) / (ceiling - floor)
    const digits = this.view === 'Surface' ? 0 : 1
    return html`<div class="scope">
      <span>${ceiling.toFixed(digits)}</span><span>${floor.toFixed(digits)}</span>
      <svg role="img" aria-label=${`${this.view} over the last ${seconds} seconds`} viewBox="0 0 300 100" preserveAspectRatio="none">
        ${values(latest, this.view).map((value, i) => {
          const points = this.history.map(
            (sample, j) => `${x(sample.time).toFixed(2)},${y(rows[j]?.[i] ?? 0).toFixed(2)}`,
          )
          // The right edge also shows a paused frame with no history.
          return svg`<g><polyline points=${points.join(' ')}/><path d=${`M298 ${y(value)}h0`}/></g>`
        })}
      </svg>
      <small>−${seconds} s</small><small>Now</small>
    </div>`
  }

  protected override render() {
    const last = this.history.at(-1)
    const percent = this.view === 'Surface'
    const readout = last && values(last, this.view)
    return html`<section aria-label="Sphere measurements">
        <header>
          <button type="button" aria-label="Previous form" ?disabled=${this.count < 2} @click=${() => this.step(-1)}>‹</button>
          <b>${this.count ? this.index + 1 : 0} / ${this.count}</b>
          <button type="button" aria-label="Next form" ?disabled=${this.count < 2} @click=${() => this.step(1)}>›</button>
        </header>
        <div class="views">${views.map(
          view => html`<button type="button" aria-pressed=${view === this.view}
          @click=${() => {
            this.view = view
          }}>${view}</button>`,
        )}</div>
        <div class="values">${channels[this.view].map(
          (label, i) => html`<div>
          ${label}<output aria-label=${label} aria-live="off">${readout ? readout[i]?.toFixed(percent ? 0 : 2) : '—'}${percent ? '%' : ' m'}</output>
        </div>`,
        )}</div>
        ${last ? this.scope(last) : nothing}
      </section>`
  }
}
customElements.define('sphere-inspector', SphereInspector)
