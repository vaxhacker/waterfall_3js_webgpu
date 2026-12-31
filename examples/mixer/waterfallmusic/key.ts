import { css, html, LitElement, nothing } from 'lit'

/** Turns the words of an ARIA attribute into what they mean, so that a panel may
 * set the attribute or the property. Words such as mixed and step stay words. */
const spoken = {
  fromAttribute: (text: string | null) =>
    text === null ? undefined : text === 'true' || (text !== 'false' && text),
}

/** A push button for the device panels. The element itself takes the place of a
 * native button: the panel lays it out, sizes and colours it by the same rules,
 * as in `:is(button, music-key)[aria-pressed=true]`, and its content stays in the
 * panel. A clear native button lies over that content. It takes the press, the
 * keyboard and the focus, and it has the name.
 *
 * It fires a plain click and keeps no state of its own.
 * @slot What the key shows. Assistive technology reads the label instead.
 * @cssprop --drop-focus The ring around the key while the keyboard is on it.
 */
export class MusicKey extends LitElement {
  // A fieldset around it can turn it off, and :disabled applies.
  static readonly formAssociated = true
  // A press on the border focuses the button too.
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    hint: {},
    pressed: { attribute: 'aria-pressed', reflect: true, converter: spoken },
    current: { attribute: 'aria-current', reflect: true, converter: spoken },
    disabled: { type: Boolean, reflect: true },
    setting: { attribute: 'data-setting', reflect: true },
    barred: { state: true },
  }
  /** The accessible name. It is not an attribute that a screen reader knows, or
   * the key would be read twice. */
  declare label: string
  /** The tooltip, if there is more to say. */
  declare hint?: string | undefined
  /** On, off or partly on. Leave it out for a key that only acts. */
  declare pressed?: boolean | 'mixed' | undefined
  /** The one that plays now in a row of keys. */
  declare current?: boolean | 'step' | undefined
  declare disabled: boolean
  /** The setting this edits, for mapping and help. */
  declare setting?: string | undefined
  /** Off through a fieldset around it. */
  declare private barred: boolean

  constructor() {
    super()
    this.label = ''
    this.disabled = this.barred = false
    // Before every listener of the panel, so that each press counts once.
    this.addEventListener('click', event => {
      const own = event.composedPath()[0] === this
      // The border lies outside the button, and a label around the key presses
      // the element itself. Both go on as a press of the button.
      if (own || this.off) event.stopImmediatePropagation()
      if (own) this.click()
    })
  }

  static override styles = css`
    /* Where a native button starts in Chrome, so that the rules of a panel end up
     * with the same key. */
    :host {
      position: relative;
      /* The button inside lies over the content and never over a neighbour. */
      isolation: isolate;
      display: inline-block;
      box-sizing: border-box;
      /* A native button centres its content by itself. */
      align-content: center;
      padding: 1px 6px;
      color: buttontext;
      background: buttonface;
      border: 2px outset buttonborder;
      font: 13.3333px Arial, sans-serif;
      letter-spacing: normal;
      word-spacing: normal;
      text-align: center;
      text-indent: 0;
      text-shadow: none;
      text-transform: none;
      cursor: default;
      user-select: none;
    }
    :host([hidden]) {
      display: none;
    }
    /* :focus-visible does not match the element around a focused button. A panel
     * with a ring of its own names music-key[data-ring] next to it. */
    :host([data-ring]) {
      outline: 2px solid var(--drop-focus, #ffd791);
      outline-offset: 1px;
    }
    span {
      display: contents;
    }
    button {
      all: unset;
      position: absolute;
      inset: 0;
      z-index: 1;
      border-radius: inherit;
      cursor: inherit;
    }
    /* The system colours that the browser gives to its own buttons. The one that
     * is on may have colours of its own from the panel. */
    @media (forced-colors: active) {
      :host(:not([aria-pressed='true'])) {
        color: ButtonText !important;
        border-color: ButtonBorder !important;
      }
      :host(:disabled) {
        color: GrayText !important;
        border-color: GrayText !important;
      }
    }
  `

  private get button() {
    return this.renderRoot.querySelector('button')!
  }
  private get off() {
    return this.disabled || this.barred
  }
  formDisabledCallback(off: boolean) {
    this.barred = off
  }
  override focus(options?: FocusOptions) {
    if (this.hasUpdated) this.button.focus(options)
  }
  override click() {
    if (this.hasUpdated) this.button.click()
  }
  override connectedCallback() {
    super.connectedCallback()
    // Draw at once instead of a moment later. Until then the content has no place,
    // and a window that measures its panel would get the size without the keys.
    if (!this.hasUpdated) this.performUpdate()
  }
  override disconnectedCallback() {
    this.rest()
    super.disconnectedCallback()
  }
  protected override updated() {
    // The reflected attribute can change barred during this very update.
    const button = this.button
    if (button.disabled !== this.off) button.disabled = this.off
    // A key that goes off loses the focus without a word.
    if (this.off) this.rest()
  }
  private rest() {
    this.removeAttribute('data-ring')
    this.removeAttribute('data-down')
  }
  // Only the button inside knows whether the keyboard brought the focus, and
  // whether Space holds it down. Show both on the element, for the panel's rules.
  private readonly ring = () => {
    this.toggleAttribute('data-ring', this.button.matches(':focus-visible'))
  }
  private readonly press = (event: KeyboardEvent) => {
    this.ring()
    // The browser presses the button after the event, unless the page takes the key.
    if (event.key === ' ')
      requestAnimationFrame(() =>
        this.toggleAttribute('data-down', this.isConnected && this.button.matches(':active')),
      )
  }
  private readonly lift = () => {
    this.removeAttribute('data-down')
    this.ring()
  }

  protected override render() {
    const { label, hint, pressed, current } = this
    return html`<span aria-hidden="true"><slot></slot></span><button type="button" aria-label=${label}
      title=${hint ?? nothing} aria-pressed=${pressed ?? nothing} aria-current=${current ?? nothing}
      @focus=${this.ring} @blur=${this.lift} @keydown=${this.press} @keyup=${this.lift}></button>`
  }
}
if (!customElements.get('music-key')) customElements.define('music-key', MusicKey)
