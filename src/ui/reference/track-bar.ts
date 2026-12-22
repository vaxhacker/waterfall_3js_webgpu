import { html, LitElement } from 'lit'
import { emit } from '../events'
import focus from '../styles/focus.css'
import styles from '../styles/track-bar.css'

export interface Tick {
  at: number
  label?: string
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
  protected override render() {
    const at = (value: number) => (value - this.min) / (this.max - this.min)
    const ticks = this.ticks.length ? this.ticks : Array.from({ length: 11 }, (_, i) => ({ at: this.min + ((this.max - this.min) * i) / 10 }))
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
          aria-describedby="hint"
          data-hint=${this.hint}
          @input=${(e: Event) => emit(this, 'adjust', (e.currentTarget as HTMLInputElement).valueAsNumber)}
        />
        <div class="ticks" aria-hidden="true">
          ${ticks.map((tick) => html`<i style=${`--at:${at(tick.at)}`}></i>${'label' in tick && tick.label ? html`<span style=${`--at:${at(tick.at)}`}>${tick.label}</span>` : ''}`)}
        </div>
      </div>
      <span id="hint" hidden>${this.hint}</span>`
  }
  protected override updated() {
    this.toggleAttribute('named', this.ticks.some(({ label }) => label))
  }
}
customElements.define('track-bar', TrackBar)
