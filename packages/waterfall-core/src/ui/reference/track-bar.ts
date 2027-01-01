import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/track-bar.css'

export interface Tick {
  at: number
  label?: string
}

export const percentMarks = (...marks: number[]): Tick[] => marks.map((at) => ({ at: at / 100, label: `${at}%` }))

/** Round numbers across a range, for a slider that is given none. */
export function rangeMarks(min: number, max: number): Tick[] {
  const rough = (max - min) / 5
  const tens = 10 ** Math.floor(Math.log10(rough))
  const gap = [1, 2, 5, 10].map((k) => k * tens).find((k) => k >= rough - 1e-9) ?? 10 * tens
  const first = Math.ceil(min / gap - 1e-6)
  const count = Math.floor(max / gap + 1e-6) - first + 1
  return Array.from({ length: count }, (_, i) => {
    const at = Number(((first + i) * gap).toPrecision(6))
    return { at, label: String(at) }
  })
}

/** A slider with ticks, and its value in a box beside the name. */
export class TrackBar extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    label: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    text: {},
    hint: {},
    ticks: { attribute: false },
    slim: { type: Boolean, reflect: true },
  }
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  /** The reading with its unit, as people say it. */
  declare text: string
  declare hint: string
  declare ticks: readonly Tick[]
  /** Slider alone, for a strip that shows the name and value itself. */
  declare slim: boolean

  constructor() {
    super()
    this.min = 0
    this.max = 1
    this.step = 0.01
    this.value = 0
    this.label = this.text = this.hint = ''
    this.ticks = []
    this.slim = false
  }
  private get marks() { return this.ticks.length || this.slim ? this.ticks : rangeMarks(this.min, this.max) }
  protected override render() {
    const at = (value: number) => (value - this.min) / (this.max - this.min)
    const ticks = this.marks
    return html`<label for="track">${this.label}</label><output for="track" aria-hidden="true">${this.text}</output>
      <div class="track">
        <input
          id="track"
          type="range"
          .min=${String(this.min)}
          .max=${String(this.max)}
          .step=${String(this.step)}
          .value=${String(this.value)}
          aria-valuetext=${this.text}
          aria-description=${this.hint}
          data-tip=${this.hint}
          @input=${(e: Event) => emit(this, 'adjust', (e.currentTarget as HTMLInputElement).valueAsNumber)}
        />
        <div class="ticks" aria-hidden="true">
          ${ticks.map((tick) => html`<i style=${`--at:${at(tick.at)}`}></i>${'label' in tick && tick.label ? html`<span style=${`--at:${at(tick.at)}`}>${tick.label}</span>` : ''}`)}
        </div>
      </div>`
  }
  protected override updated() {
    this.toggleAttribute('named', this.marks.some(({ label }) => label))
  }
}
customElements.define('track-bar', TrackBar)
