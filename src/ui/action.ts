import { html, LitElement, nothing } from 'lit'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import actionStyles from './styles/action.css'

/** A native button inside a reusable Lit control. Bind the action at the call site. */
export class FlowAction extends LitElement {
  static override styles = [...foundation, actionStyles]
  static override properties = {
    symbol: {},
    label: {},
    hint: {},
    disabled: { type: Boolean, reflect: true },
    pressed: { type: Boolean },
    variant: {},
  }
  declare symbol: Icon
  declare label: string
  declare hint?: string
  declare disabled?: boolean
  declare pressed?: boolean
  declare variant?: 'glass' | 'text'
  protected override render() {
    return html`<button
      type="button"
      class=${this.variant === 'text' ? 'text' : this.variant === 'glass' ? 'square glass' : 'square'}
      aria-label=${this.label}
      aria-pressed=${this.pressed ?? nothing}
      aria-description=${this.hint ?? nothing}
      data-tip=${this.hint ?? this.label}
      ?disabled=${this.disabled}
    >
      ${icon(this.symbol, 17)} ${this.variant === 'text' ? html`<span>${this.label}</span>` : nothing}
    </button>`
  }
}
customElements.define('flow-action', FlowAction)
