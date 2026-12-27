import { LitElement, html } from 'lit'
import { exactValue } from '../sim/recipe'
import { displayValue } from './parameter-help'
import { controls, type Parameter } from '../sim/settings'
import { endsOf, shareOf, timeAt, type TimeSpan } from './time-span'
import focus from './styles/focus.css'
import styles from './styles/precise-value.css'

/** Keep the input isolated from live slider text while a value is typed. */
export class PreciseValue extends LitElement {
  static override properties = {
    scene: { attribute: false },
    param: {},
    label: {},
    value: { type: Number },
    text: {},
    live: {},
    count: { type: Number },
    span: { attribute: false },
    editing: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  declare scene?: object | undefined
  declare param: Parameter
  declare label: string
  declare value: number
  declare text: string
  /** Shown in place of the text while automation moves the value. The set
   * value is still the one that is typed. */
  declare live?: string | undefined
  /** How many of the things shown a value of 1 stands for, as in bars. They
   * are then typed as well as shown. */
  declare count?: number
  /** The seconds that 0 and 1 stand for. Then seconds are typed. */
  declare span?: TimeSpan | undefined
  declare editing: boolean
  private draft = ''
  private visit: object | undefined
  private field: Parameter | undefined
  private get current() { return this.scene === this.visit && this.param === this.field }

  protected override willUpdate() {
    if (this.editing && !this.current) this.editing = false
  }
  override disconnectedCallback() {
    this.editing = false
    super.disconnectedCallback()
  }
  /** Turn the figure into a text field. */
  async edit() {
    this.visit = this.scene
    this.field = this.param
    const { count, span, value } = this
    this.draft = span ? timeAt(span, value).toFixed(1) : String(count ? Math.round(value * count) : value)
    this.editing = true
    await this.updateComplete
    const input = this.renderRoot.querySelector('input')
    input?.focus()
    input?.select()
  }
  private async finish(commit: boolean, focus = false) {
    if (!this.editing) return
    const input = this.renderRoot.querySelector('input')
    if (commit && input && this.current && this.isConnected) {
      const typed = this.count && input.value.trim() ? String(Number(input.value) / this.count) : input.value
      const value = this.span ? shareOf(this.span, input.value) : exactValue(this.param, typed)
      if (value === undefined) {
        if (focus) {
          const [, lo, hi, step] = controls[this.param]
          const per = this.count ?? 1, ends = this.span ? endsOf(this.span).map(end => end.toFixed(1)) : [lo * per, hi * per]
          input.setCustomValidity(`Enter ${step === 1 ? 'a whole number' : 'a number'} from ${ends.join(' to ')}.`)
          input.reportValidity()
          return
        }
      } else if (input.value !== this.draft) {
        this.dispatchEvent(
          new CustomEvent('tune', { bubbles: true, composed: true, detail: { [this.param]: value } }),
        )
      }
    }
    this.editing = false
    if (focus) {
      await this.updateComplete
      this.renderRoot.querySelector('button')?.focus({ preventScroll: true })
    }
  }
  protected override render() {
    const [, min, max] = controls[this.param]
    const range = this.span ? `${endsOf(this.span).map(end => end.toFixed(1)).join(' to ')} s`
      : this.count ? `${min * this.count} to ${max * this.count}` : `${min} to ${displayValue(this.param, max)}`
    if (!this.editing) {
      return html`<button
        part="value"
        type="button"
        aria-label=${'Edit value · ' + this.label}
        aria-description=${`Current value ${this.count || this.span ? this.text : displayValue(this.param, this.value)}${this.live ? `, moved to ${this.live}` : ''}. Enter a value from ${range}.`}
        @click=${this.edit}
      >
        <output aria-live="off">${this.live ?? this.text}</output>
      </button>`
    }
    return html`<input
      part="value"
      aria-label=${'Exact value · ' + this.label}
      aria-description=${`From ${range}. Enter applies and Escape cancels.`}
      type="text"
      inputmode="decimal"
      autocomplete="off"
      .value=${this.draft}
      @input=${(e: Event) => (e.currentTarget as HTMLInputElement).setCustomValidity('')}
      @blur=${() => this.finish(true)}
      @keydown=${(event: KeyboardEvent) => {
        event.stopPropagation()
        if (event.key === 'Escape' || event.key === 'Enter') {
          event.preventDefault()
          void this.finish(event.key === 'Enter', true)
        }
      }}
    />`
  }
}
customElements.define('precise-value', PreciseValue)
