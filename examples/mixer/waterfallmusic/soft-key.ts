import { css, html, LitElement, nothing } from 'lit'

/** A round button that is only its icon until the hand or the keyboard comes.
 * It fires a plain click.
 * @slot The icon, and a word if there is room.
 * @cssprop --key-size At least 44 px, so that a finger can find it.
 * @cssprop --key-ink, --key-live, --key-live-face The icon, the icon while it is on, and the light behind it then.
 * @cssprop --key-hover The light under the hand.
 * @cssprop --key-radius The corners.
 * @cssprop --key-focus-face, --key-focus-ink The key with the keyboard on it.
 * @cssprop --key-focus-on-face, --key-focus-on-ink The same while it is on.
 */
export class SoftKey extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    pressed: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
    busy: { type: Boolean, reflect: true },
    opens: { attribute: false },
  }
  /** The accessible name. */
  declare label: string
  /** On or off. Leave it out for a key that only acts. */
  declare pressed: boolean | undefined
  declare disabled: boolean
  /** What it started still runs. The icon breathes and the key waits. */
  declare busy: boolean
  /** A popover that this key opens and closes. */
  declare opens: HTMLElement | undefined

  constructor() {
    super()
    this.label = ''
    this.disabled = this.busy = false
    // The host itself can receive a click even while its inner button is disabled.
    this.addEventListener(
      'click',
      event => {
        if (!this.busy && !this.disabled) return
        event.preventDefault()
        event.stopImmediatePropagation()
      },
      true,
    )
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('button')?.focus(options)
  }
  protected override updated() {
    this.renderRoot.querySelector('button')!.popoverTargetElement = this.opens ?? null
  }
  protected override render() {
    const { label, pressed, disabled, busy } = this
    return html`<button type="button" part=${pressed ? 'key latched' : 'key'} aria-label=${label} title=${label} ?disabled=${disabled || busy} aria-busy=${busy ? 'true' : nothing}
      aria-pressed=${pressed === undefined ? nothing : String(pressed)}><slot></slot></button>`
  }
  static override styles = css`
    :host {
      display: block;
      flex: none;
    }
    button {
      all: unset;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: var(--key-size, 44px);
      min-height: var(--key-size, 44px);
      border-radius: var(--key-radius, 50%);
      color: var(--key-ink, #d9f3ee);
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      /* Two quick taps are two taps, not a zoom. */
      touch-action: manipulation;
      transition:
        color 0.15s,
        background 0.15s;
    }
    button:hover {
      color: #fff;
      background: var(--key-hover, #ffffff17);
    }
    button[aria-pressed='true'] {
      color: var(--key-live, #7df3cf);
      background: var(--key-live-face, radial-gradient(closest-side, #7df3cf4d 78%, #7df3cf00 80%));
    }
    ::slotted(*) {
      transition: transform 0.12s;
    }
    button:active ::slotted(*) {
      transform: scale(0.88);
    }
    button:focus-visible {
      color: var(--key-focus-ink, #1b1200);
      background: var(--key-focus-face, radial-gradient(closest-side, #ffd676 86%, #ffd67600 88%));
    }
    button[aria-pressed='true']:focus-visible {
      color: var(--key-focus-on-ink, #7df3cf);
      background: var(--key-focus-on-face, radial-gradient(closest-side, #1b1200 72%, #ffd676 74% 86%, #ffd67600 88%));
    }
    :host([disabled]) {
      opacity: 0.45;
      pointer-events: none;
    }
    :host([busy]) {
      pointer-events: none;
    }
    :host([busy]) button {
      color: var(--key-live, #7df3cf);
      animation: breathe 0.7s ease-in-out infinite alternate;
      pointer-events: none;
    }
    @keyframes breathe {
      to {
        opacity: 0.35;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      :host([busy]) button {
        animation: none;
      }
    }
    @media (forced-colors: active) {
      button {
        border: 1px solid ButtonText;
      }
      button[aria-pressed='true'],
      button[aria-pressed='true']:focus-visible {
        forced-color-adjust: none;
        color: HighlightText;
        background: Highlight;
      }
      button:focus-visible {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }
    }
  `
}

if (!customElements.get('soft-key')) customElements.define('soft-key', SoftKey)
