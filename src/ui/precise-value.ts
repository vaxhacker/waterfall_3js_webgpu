import { LitElement, html } from 'lit'
import { exactValue } from '../sim/recipe'
import { controls, type Parameter } from '../sim/settings'
import focus from './styles/focus.css'
import styles from './styles/precise-value.css'

/** Keep the input isolated from live slider text while a value is typed. */
export class PreciseValue extends LitElement {
  static override properties = {
    param: {},
    label: {},
    value: { type: Number },
    text: {},
    editing: { state: true },
  }
  static override styles = [focus, styles]
  declare param: Parameter
  declare label: string
  declare value: number
  declare text: string
  declare editing: boolean
  private draft = ''
  private async edit() {
    this.draft = String(this.value)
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
      const value = exactValue(this.param, input.value)
      if (value === undefined) {
        if (focus) {
          const [, lo, hi, step] = controls[this.param]
          input.setCustomValidity(`Enter ${step === 1 ? 'a whole number' : 'a number'} from ${lo} to ${hi}.`)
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
    if (!this.editing) {
      return html`<button
        type="button"
        aria-label=${'Edit value · ' + this.label}
        data-tip=${'Type an exact value for ' + this.label + '. Current value ' + this.value}
        @click=${this.edit}
      >
        <output aria-live="off">${this.text}</output>
      </button>`
    }
    const [, min, max] = controls[this.param]
    return html`<input
      aria-label=${'Exact value · ' + this.label}
      aria-description=${`From ${min} to ${max}. Enter applies and Escape cancels.`}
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
