import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import { PressDrag, snap } from './press-drag'
import styles from './styles/trim-wheel.css'

/** A knurled thumbwheel for one value. Roll it sideways or turn the mouse
 * wheel. A press without movement asks for the exact value. Inside is a
 * native range, so it is also a slider for the keyboard.
 *
 * Colors come from --wheel-mark and --wheel-ink.
 * @fires adjust with the new value
 * @fires press */
export class TrimWheel extends LitElement {
  static override styles = styles
  static override properties = {
    label: {}, value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number }, text: {}, hint: {},
    low: {}, high: {},
  }
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare text: string
  declare hint: string
  /** Names for the two ends, for a value that runs between opposites. */
  declare low: string
  declare high: string
  private readonly gesture = new PressDrag()

  constructor() {
    super()
    this.label = this.text = this.hint = this.low = this.high = ''
    this.value = this.min = 0
    this.max = 1
    this.step = .01
  }
  private set(value: number) {
    const next = snap(value, this.min, this.max, this.step)
    if (next !== this.value) emit(this, 'adjust', next)
  }
  private readonly start = (event: PointerEvent) => {
    this.toggleAttribute('data-pointer', true)
    const from = this.value, width = (event.currentTarget as HTMLElement).getBoundingClientRect().width || 1
    this.gesture.start(event, {
      press: () => emit(this, 'press', undefined),
      move: (across, down) => {
        const travel = Math.abs(across) >= Math.abs(down) ? across : -down
        this.set(from + travel / width * (this.max - this.min))
      },
    })
  }
  private readonly wheel = (event: WheelEvent) => {
    if (!event.deltaY || event.ctrlKey) return
    event.preventDefault()
    this.set(this.value + (event.deltaY < 0 ? 1 : -1) * this.step * (event.shiftKey ? 10 : 1))
  }
  protected override render() {
    const turn = (this.value - this.min) / (this.max - this.min || 1)
    return html`<div class="drum" part="drum" style=${`--at:${turn}`} aria-hidden="true"><i></i></div>
      ${this.low || this.high ? html`<span class="ends" aria-hidden="true"><b>${this.low}</b><b>${this.high}</b></span>` : nothing}
      <input type="range" .min=${String(this.min)} .max=${String(this.max)} .step=${String(this.step)} .value=${String(this.value)}
        aria-label=${this.label} aria-valuetext=${this.text} aria-description=${this.hint || nothing} data-tip=${this.hint || nothing}
        @input=${(e: Event) => this.set((e.currentTarget as HTMLInputElement).valueAsNumber)}
        @keydown=${(e: KeyboardEvent) => {
          this.removeAttribute('data-pointer')
          if (e.key === 'Enter') emit(this, 'press', undefined)
        }}
        @wheel=${this.wheel} @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${this.start} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end}
        @pointercancel=${this.gesture.cancel} />`
  }
}
customElements.define('trim-wheel', TrimWheel)
