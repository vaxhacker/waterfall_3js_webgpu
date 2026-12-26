import { css, html, LitElement } from 'lit'
import { percent } from './sidechain/input-routing'
import focus from '../controls/focus.css'
import slider from '../controls/slider.css'

/** Signed, destination-local gain. A focused numeric draft survives live meter updates. */
export class RouteAmount extends LitElement {
  static override properties = {
    label: {}, amount: { type: Number }, typing: { state: true },
  }
  declare label: string
  declare amount: number
  declare private typing: boolean
  static override styles = [slider, focus, css`
    :host { display:grid; grid-template-columns:minmax(0,1fr) 4.6em; align-items:center; gap:7px; min-width:0; }
    input[type=range] {
      min-width:0; margin:0; height:28px;
      --track:linear-gradient(90deg, #91aab844 var(--lo), var(--aqua) var(--lo) var(--hi), #91aab844 var(--hi)),
        linear-gradient(90deg,transparent calc(50% - 1px),currentColor 0 calc(50% + 1px),transparent 0);
    }
    button, input[type=number] {
      box-sizing:border-box; width:100%; min-width:0; height:28px; border-radius:4px; padding:0 2px;
      font:600 12px ui-monospace,monospace; background:#0002; border:1px solid transparent;
      color:var(--aqua); text-align:center; margin:0; cursor:text;
    }
    button:hover, input[type=number] { border-color:currentColor; }
    input[type=number] { appearance:textfield; }
  `]
  override focus() { this.renderRoot.querySelector('input')?.focus({ preventScroll: true }) }
  private change(value: number) {
    if (value !== this.amount) this.dispatchEvent(new CustomEvent('edit-amount', { detail: value }))
  }
  private async type() {
    this.typing = true
    await this.updateComplete
    const field = this.renderRoot.querySelector<HTMLInputElement>('input[type=number]')
    field?.focus()
    field?.select()
  }
  private async finish(input: HTMLInputElement, commit: boolean, returnFocus = false) {
    if (!this.typing) return
    if (commit && returnFocus && !input.reportValidity()) return
    this.typing = false
    if (commit && input.validity.valid) this.change(input.valueAsNumber / 100)
    await this.updateComplete
    if (returnFocus) this.renderRoot.querySelector('button')?.focus({ preventScroll: true })
  }
  protected override render() {
    const value = Number((this.amount * 100).toFixed(4))
    const text = percent(this.amount)
    return html`<input id="amt" type="range" min="-100" max="100" step="1"
      .value=${String(value)} aria-label=${this.label} aria-valuetext=${text}
      aria-description="Zero stops movement. Negative amounts reverse it."
      style="--lo:${50 + Math.min(0, value)/2}%;--hi:${50 + Math.max(0, value)/2}%"
      @input=${(e: Event) => this.change((e.currentTarget as HTMLInputElement).valueAsNumber / 100)}>
      ${this.typing ? html`<input type="number" min="-100" max="100" step="any" required
        aria-label="Amount %" .value=${String(value)}
        @blur=${(e: Event) => this.finish(e.currentTarget as HTMLInputElement, true)}
        @keydown=${(e: KeyboardEvent) => {
          e.stopPropagation()
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault()
            void this.finish(e.currentTarget as HTMLInputElement, e.key === 'Enter', true)
          }
        }}>` : html`<button type="button" aria-label=${'Type ' + this.label + ' · ' + text}
          @click=${this.type}>${text}</button>`}`
  }
}
customElements.define('route-amount', RouteAmount)
