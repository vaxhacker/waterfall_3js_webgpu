import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { afterInputBlur, controlAvailable } from '@waterfallsim/studio/ui/concealed'
import { routeDigits } from '@waterfallsim/studio/ui/route-digits'
import { percent } from '@waterfallsim/studio/ui/input-routing'
import focus from './styles/focus.css'
import display from './styles/route-display.css'
import styles from './styles/route-amount.css'

/** Signed, destination-local gain. A focused numeric draft survives live meter updates. */
export class RouteAmount extends LitElement {
  static override properties = {
    label: {}, amount: { type: Number }, typing: { state: true },
  }
  declare label: string
  declare amount: number
  declare private typing: boolean
  static override styles = [display, focus, styles]
  override disconnectedCallback() {
    this.typing = false
    super.disconnectedCallback()
  }
  override focus() { this.renderRoot.querySelector('input')?.focus({ preventScroll: true }) }
  private change(value: number) {
    if (this.isConnected && value !== this.amount) this.dispatchEvent(new CustomEvent('edit-amount', { detail: value }))
  }
  private async type() {
    if (!this.isConnected) return
    this.typing = true
    await this.updateComplete
    const field = this.renderRoot.querySelector<HTMLInputElement>('input[type=number]')
    if (!field || !this.typing) return
    if (!controlAvailable(field)) {
      this.typing = false
      return
    }
    field.focus()
    field.select()
  }
  private async finish(input: HTMLInputElement, commit: boolean, returnFocus = false) {
    if (!this.typing || !this.renderRoot.contains(input)) return
    if (!controlAvailable(input)) {
      this.typing = false
      return
    }
    if (commit && returnFocus && !input.reportValidity()) return
    this.typing = false
    if (commit && input.validity.valid) this.change(input.valueAsNumber / 100)
    await this.updateComplete
    if (returnFocus && this.isConnected) this.renderRoot.querySelector('button')?.focus({ preventScroll: true })
  }
  protected override render() {
    const value = Number((this.amount * 100).toFixed(4))
    const text = percent(this.amount)
    return html`<div class="lcd">
      <div class="scale">
        <div class="legend" aria-hidden="true"><span>−</span>AMOUNT<span>+</span></div>
        <input id="amt" type="range" min="-100" max="100" step="1"
          .value=${String(value)} aria-label=${this.label} aria-valuetext=${text}
          aria-description="Zero stops movement. Negative amounts reverse it."
          style="--lo:${50 + Math.min(0, value)/2}%;--hi:${50 + Math.max(0, value)/2}%"
          @input=${(e: Event) => this.change((e.currentTarget as HTMLInputElement).valueAsNumber / 100)}>
      </div>
      ${this.typing ? html`<input type="number" min="-100" max="100" step="any" required
        aria-label="Amount %" .value=${String(value)}
        @blur=${(e: Event) => afterInputBlur(e, input => this.finish(input, true))}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          e.stopPropagation()
          if (e.isComposing || e.keyCode === 229) return
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault()
            void this.finish(e.currentTarget as HTMLInputElement, e.key === 'Enter', true)
          }
        })}>` : html`<button type="button" aria-label=${`Type ${this.label} · ${text}`}
          @click=${this.type}>${routeDigits(text)}%</button>`}
    </div>`
  }
}
customElements.define('route-amount', RouteAmount)
