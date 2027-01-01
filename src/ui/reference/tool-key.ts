import { html, LitElement, nothing } from 'lit'
import focus from '../styles/focus.css'
import styles from '../styles/tool-key.css'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'

const glyphs = {
  calculator: 'calculator', back: 'left', forward: 'right', play: 'play', pause: 'pause', enlarge: 'expand',
  stepback: 'left', step: 'right', undo: 'undo', redo: 'redo',
  scene: 'open', diagrams: 'sliders', atlas: 'pin', scale: 'layers', page: 'right',
} as const satisfies Record<string, Icon>

/** A disabled key keeps focus when stepping to either end of a sequence. */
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
  declare icon?: keyof typeof glyphs | 'options'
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
    const glyph = this.icon && this.icon !== 'options' && glyphs[this.icon]
    return html`<button
        type="button"
        aria-disabled=${this.disabled || nothing}
        aria-label=${this.label}
        aria-pressed=${this.toggle ? this.pressed : nothing}
        aria-current=${this.current ? 'page' : nothing}
        aria-description=${this.hint}
        data-tip=${this.hint}
        @click=${(e: Event) => this.disabled && e.stopPropagation()}
      >${glyph ? icon(glyph, 18) : this.icon === 'options' ? html`<b aria-hidden="true">Aa</b>` : nothing}<span>${this.label}</span></button>`
  }
}
customElements.define('tool-key', ToolKey)
