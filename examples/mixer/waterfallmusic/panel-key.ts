import { css, html, LitElement, nothing, svg } from 'lit'
import { iconPath } from '@waterfallsim/studio/ui/icons'

/** Solid shapes, readable from across a room, on a 24 unit square. */
const shapes = {
  play: svg`<path d="M7 3.5v17L21 12Z"/>`,
  pause: svg`<path d="M5.5 4h4.6v16H5.5zm8.4 0h4.6v16h-4.6z"/>`,
  stop: svg`<rect x="5" y="5" width="14" height="14" rx="1.5"/>`,
  start: svg`<path d="M4 4.5h3v15H4zm16.5 0v15L8.5 12Z"/>`,
  loop: svg`<path class="line" d=${iconPath('repeat')}/>`,
  export: svg`<path class="line" d=${iconPath('audioExport')}/>`,
  up: svg`<path class="line" d=${iconPath('up')}/>`,
  down: svg`<path class="line" d=${iconPath('down')}/>`,
}
export type KeyShape = keyof typeof shapes

/** One rubber key of a hardware panel: a shape, a text or both. Put text in
 * the element. A key with only a shape needs a `label`.
 * Size it with --key-width and --key-height. --key-stack: column puts the
 * shape over the text. */
export class MusicKey extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    hint: {},
    shape: {},
    tone: { reflect: true },
    pressed: { type: Boolean },
    expanded: { type: Boolean },
    disabled: { type: Boolean, reflect: true },
    lit: { type: Boolean, reflect: true },
  }
  /** The accessible name. Without it the text in the key is the name. */
  declare label?: string | undefined
  declare hint?: string | undefined
  declare shape?: KeyShape | undefined
  /** `go` is the one key a panel is about. */
  declare tone?: 'go' | undefined
  /** Set for a key that stays on, and left out for any other. */
  declare pressed?: boolean | undefined
  /** Set for a key that opens something. */
  declare expanded?: boolean | undefined
  declare disabled?: boolean | undefined
  /** The lamp behind the key. */
  declare lit?: boolean | undefined

  protected override render() {
    const { label, hint, shape, pressed, expanded } = this
    return html`<button type="button" ?disabled=${this.disabled} aria-label=${label ?? nothing} title=${hint ?? label ?? nothing}
      aria-pressed=${pressed ?? nothing} aria-expanded=${expanded ?? nothing}>
      ${shape ? html`<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[shape]}</svg>` : nothing}<slot></slot>
    </button>`
  }
  static override styles = css`
    :host {
      display: block;
      flex: none;
      width: var(--key-width, 46px);
      height: var(--key-height, 46px);
    }
    button {
      display: flex;
      flex-direction: var(--key-stack, row);
      align-items: center;
      justify-content: center;
      gap: var(--key-gap, 6px);
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0 var(--key-pad, 0px);
      cursor: pointer;
      touch-action: manipulation;
      white-space: var(--key-wrap, nowrap);
      font: 700 12px / 1.15 system-ui, sans-serif;
      color: var(--key-ink, #1b2022);
      background: var(--key, linear-gradient(#d9dbd7, #a9ada9));
      border: 1px solid #0d0f10;
      border-radius: 6px;
      box-shadow:
        inset 0 1px #ffffffb8,
        inset 0 -2px #0000002e,
        0 2px 3px #000a;
    }
    svg {
      flex: none;
      width: var(--key-shape, 22px);
      height: var(--key-shape, 22px);
      fill: currentColor;
    }
    .line {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    :host([tone="go"]) button {
      color: #06231d;
      background: linear-gradient(#a9f7e2, #55cfb0);
    }
    :host([tone="go"]) svg {
      width: 28px;
      height: 28px;
    }
    button:hover {
      filter: brightness(1.1);
    }
    :host([lit]) button {
      box-shadow:
        inset 0 1px #ffffffd0,
        inset 0 0 12px #ffffff70,
        0 0 0 1px #0d0f10,
        0 0 14px 1px color-mix(in srgb, var(--lit, #7ce6cd) 75%, transparent);
    }
    button[aria-pressed="true"] {
      color: #231403;
      background: linear-gradient(#ffdca6, #f5ab53);
      box-shadow:
        inset 0 1px 3px #7a4508a0,
        0 0 9px #ffb65a80;
    }
    button:active {
      transform: translateY(1px);
      box-shadow: inset 0 2px 4px #0009;
    }
    button:focus-visible {
      color: #1b1200;
      background: linear-gradient(#fff0c4, #ffd676);
    }
    button:disabled {
      cursor: default;
      filter: none;
      opacity: 0.6;
    }
    @media (forced-colors: active) {
      button:focus-visible {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }
      button[aria-pressed="true"] {
        forced-color-adjust: none;
        color: HighlightText;
        background: Highlight;
      }
    }
  `
}
if (!customElements.get('music-key')) customElements.define('music-key', MusicKey)
