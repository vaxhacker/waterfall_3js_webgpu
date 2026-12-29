import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from './styles/focus.css'
import slider from './styles/slider.css'
import styles from './styles/step-slider.css'

/** A slider over a list of numbers, for something that is not a setting of its
 * own, such as the height of one tree. Its number can be typed as well, and
 * then goes to the nearest one in the list.
 * @fires choose with the number */
export class StepSlider extends LitElement {
  static override styles = [focus, slider, styles]
  static override properties = { label: {}, value: { type: Number }, steps: { attribute: false }, unit: {}, digits: { type: Number }, hint: {}, disabled: { type: Boolean } }
  declare label: string
  declare value: number
  /** From the lowest up. */
  declare steps: readonly number[]
  declare unit: string
  declare digits: number
  declare hint: string
  declare disabled: boolean

  constructor() {
    super()
    this.label = this.unit = this.hint = ''
    this.value = this.digits = 0
    this.steps = [0]
    this.disabled = false
  }
  private get at() { return this.nearest(this.value) }
  private nearest(value: number) {
    return this.steps.reduce((best, step, i) => Math.abs(step - value) < Math.abs(this.steps[best]! - value) ? i : best, 0)
  }
  private choose(at: number) {
    const value = this.steps[at]!
    if (value !== this.value) emit(this, 'choose', value)
  }
  private get text() { return `${this.value.toFixed(this.digits)} ${this.unit}` }
  private readonly type = ({ currentTarget }: Event) => {
    const field = currentTarget as HTMLInputElement, typed = Number.parseFloat(field.value.replace(',', '.'))
    if (Number.isFinite(typed)) this.choose(this.nearest(typed))
    field.value = this.text
  }
  private readonly keys = (event: KeyboardEvent) => {
    const field = event.currentTarget as HTMLInputElement
    event.stopPropagation()
    if (event.key === 'Escape') field.value = this.text
    else if (event.key !== 'Enter') return
    event.preventDefault()
    field.blur()
  }
  protected override render() {
    const { label, steps, at, text, hint, disabled } = this, last = steps.length - 1
    return html`<div class="row"><label part="label" for="v" data-tip=${hint}><span>${label}</span></label>
        <input part="value" class="exact" type="text" inputmode="decimal" autocomplete="off" .value=${text} ?disabled=${disabled}
          aria-label=${`Exact value · ${label}`} aria-description=${`From ${steps[0]} to ${steps[last]} ${this.unit}. Enter applies and Escape cancels.`}
          @focus=${(e: FocusEvent) => (e.currentTarget as HTMLInputElement).select()} @keydown=${inputDispatcher.focused(this.keys)} @change=${this.type}></div>
      <input part="track" id="v" type="range" min="0" max=${last} step="1" .value=${String(at)} aria-valuetext=${text} aria-description=${hint} data-tip=${hint} ?disabled=${disabled}
        style="--fill:${100 * at / (last || 1)}%" @input=${(e: Event) => this.choose((e.currentTarget as HTMLInputElement).valueAsNumber)}>`
  }
}
customElements.define('step-slider', StepSlider)
