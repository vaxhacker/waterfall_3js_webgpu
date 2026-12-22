import { html, LitElement, nothing } from 'lit'
import focus from '../styles/focus.css'
import styles from '../styles/tool-key.css'
import type { IconName } from './pixel-icon'
import './pixel-icon'

/** A raised button with a small picture, a word, or both. `hint` is what the
 * status bar says about it. */
export class ToolKey extends LitElement {
  static override styles = [focus, styles]
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    hint: {},
    icon: {},
    pressed: { type: Boolean, reflect: true },
    current: { type: Boolean, reflect: true },
    toggle: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
    compact: { type: Boolean, reflect: true },
  }
  declare label: string
  declare hint: string
  declare icon?: IconName
  declare pressed: boolean
  /** The place this key leads to is the one on show. */
  declare current: boolean
  declare toggle: boolean
  declare disabled: boolean
  /** Picture only. The label still reaches assistive tools. */
  declare compact: boolean

  constructor() {
    super()
    this.label = this.hint = ''
    this.pressed = this.current = this.toggle = this.disabled = this.compact = false
  }
  protected override render() {
    return html`<button
        type="button"
        ?disabled=${this.disabled}
        aria-label=${this.label}
        aria-pressed=${this.toggle ? this.pressed : nothing}
        aria-current=${this.current ? 'page' : nothing}
        aria-describedby="hint"
        data-hint=${this.hint}
      >${this.icon ? html`<pixel-icon .name=${this.icon}></pixel-icon>` : ''}<span>${this.label}</span></button>
      <span id="hint" hidden>${this.hint}</span>`
  }
}
customElements.define('tool-key', ToolKey)
