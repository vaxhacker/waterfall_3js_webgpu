import { LitElement, html, nothing } from 'lit'
import { displayValue } from './parameter-help'
import type { Parameter } from '../sim/settings'
import { ExactText } from './exact-text'
import { fingerUsed } from './finger-drag'
import './setting-card'
import type { TimeSpan } from './time-span'
import focus from './styles/focus.css'
import styles from './styles/precise-value.css'

/** Keep the input isolated from live slider text while a value is typed. A
 * finger gets the details of the setting instead, with a number pad. */
export class PreciseValue extends LitElement {
  static override properties = {
    param: {},
    label: {},
    value: { type: Number },
    text: {},
    live: {},
    count: { type: Number },
    span: { attribute: false },
    editing: { type: Boolean, reflect: true },
    details: { state: true },
  }
  static override styles = [focus, styles]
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
  private declare details: boolean
  private draft = ''
  private get exact() { return new ExactText(this.param, this.count, this.span) }
  /** Turn the figure into a text field, or open its details for a finger. */
  async edit() {
    if (this.details || fingerUsed()) {
      this.details = !this.details
      return
    }
    this.draft = this.exact.typed(this.value)
    this.editing = true
    await this.updateComplete
    const input = this.renderRoot.querySelector('input')
    input?.focus()
    input?.select()
  }
  private async finish(commit: boolean, focus = false) {
    if (!this.editing) return
    const input = this.renderRoot.querySelector('input')
    if (commit && input) {
      const value = this.exact.parse(input.value)
      if (value === undefined) {
        if (focus) {
          input.setCustomValidity(this.exact.request)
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
  private readonly closed = () => {
    this.details = false
    this.renderRoot.querySelector('button')?.focus({ preventScroll: true })
  }
  protected override render() {
    const { exact } = this, { range } = exact
    if (!this.editing) {
      return html`<button
        part="value"
        type="button"
        aria-label=${'Edit value · ' + this.label}
        aria-description=${`Current value ${this.count || this.span ? this.text : displayValue(this.param, this.value)}${this.live ? `, moved to ${this.live}` : ''}. Enter a value from ${range}.`}
        @click=${this.edit}
      >
        <output aria-live="off">${this.live ?? this.text}</output>
      </button>${this.details ? html`<setting-card .param=${this.param} .label=${this.label} .value=${this.value} .text=${this.text}
        .exact=${exact} .anchor=${this} @card-close=${this.closed}></setting-card>` : nothing}`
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
