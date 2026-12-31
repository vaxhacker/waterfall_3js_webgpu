import { css, html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'

/** A knob beside its exact value. Drag it, step it with the arrow keys, turn
 * the wheel while it has the focus, or double-click it to reset. Click the
 * number, or press Enter on the knob, to type one.
 * @fires knob-input Each new number, while the knob still turns.
 * @fires knob-change The number it came to rest on, once for each edit.
 * @slot A meter or a note under the number.
 * @cssprop --knob-size, --knob-text, --knob-unit-text, --knob-caption-text The size of the dial, the number, its unit and the caption.
 * @cssprop --knob-layout `stacked` puts the caption over the dial and the number under it.
 * @cssprop --knob-font, --knob-caption-font The typefaces.
 * @cssprop --knob-gap The room between the dial and the number.
 * @cssprop --knob-sweep How far the dial turns, in degrees and without a unit.
 * @cssprop --knob-ring The width of the ring.
 * @cssprop --knob-glow, --knob-groove, --knob-cap, --knob-mark The lit ring, the dark one, the cap and its line.
 * @cssprop --knob-mark-size, --knob-cap-edge, --knob-cap-shadow The size of the line, and the outline and depth of the cap.
 * @cssprop --knob-ink, --knob-caption The number and the caption.
 * @cssprop --knob-field, --knob-field-ink The number while it is typed.
 * @cssprop --knob-focus The ring with the keyboard on it.
 */
export class MusicKnob extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    caption: {},
    hint: {},
    unit: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    reset: { type: Number },
    centered: { type: Boolean },
    draft: { state: true },
  }
  /** The accessible name of the knob and of its number. */
  declare label: string
  /** A shorter text to print. Without it the label. */
  declare caption?: string | undefined
  declare hint?: string | undefined
  declare unit: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare reset?: number | undefined
  /** Light the ring from the reset value, for a knob that usually rests there. */
  declare centered?: boolean | undefined
  /** What the hand has reached. The owner may apply it later, or refuse it. */
  declare private draft: number | undefined
  private readonly rotary = new RotaryDrag()
  /** The value to give back when a drag is cancelled. */
  private origin: number | undefined
  private keyed = false
  private typing = false
  private entering = false
  private wheel: number | undefined

  constructor() {
    super()
    this.label = this.unit = ''
    this.value = this.min = 0
    this.max = 100
    this.step = 1
  }
  override disconnectedCallback() {
    this.rotary.end()
    this.commit()
    super.disconnectedCallback()
  }
  /** A step such as 0.1 leaves long fractions behind. */
  private round(value: number) {
    return Number(value.toFixed(String(this.step).split('.')[1]?.length ?? 0))
  }
  private turn(value: number) {
    if (value === (this.draft ?? this.value)) return
    this.draft = value
    emit(this, 'knob-input', value)
  }
  private commit() {
    window.clearTimeout(this.wheel)
    const { draft, origin } = this
    this.wheel = this.origin = this.draft = undefined
    this.keyed = false
    if (draft !== undefined && draft !== origin) emit(this, 'knob-change', draft)
  }
  private set(value: number) {
    this.turn(value)
    this.commit()
  }
  private readonly key = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.origin !== undefined) {
      // Escape would also close the window in front.
      event.preventDefault()
      event.stopPropagation()
      const { origin } = this
      this.rotary.end()
      if (this.draft !== undefined) this.turn(origin!)
      this.commit()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      this.typing = true
      const field = this.renderRoot.querySelector<HTMLInputElement>('[type=number]')
      field?.focus()
      field?.select()
    } else if (/^(Arrow|Page|Home|End)/.test(event.key)) this.keyed = true
  }
  protected override firstUpdated() {
    // One stop for the Tab key. Enter leads from the knob to its number.
    this.renderRoot.querySelector<HTMLInputElement>('[type=number]')!.tabIndex = -1
  }
  protected override updated() {
    const dial = this.renderRoot.querySelector<HTMLInputElement>('[type=range]')
    // The owner can refuse a number, and then no property has changed.
    const shown = String(this.draft ?? this.value)
    if (dial && dial.value !== shown) dial.value = shown
  }

  protected override render() {
    const { label, unit, min, max, step, reset } = this
    const value = this.draft ?? this.value
    const share = (n: number) => (max > min ? Math.min(1, Math.max(0, (n - min) / (max - min))) : 0)
    const from = share(this.centered && reset !== undefined ? reset : min)
    const [low, high] = [Math.min(from, share(value)), Math.max(from, share(value))]
    const hint = [
      this.hint,
      'Drag it, or click the number to type one.',
      reset === undefined ? '' : `Double-click for ${reset}${unit && ' ' + unit}.`,
    ]
      .filter(Boolean)
      .join(' ')
    const digits = String(Math.trunc(max)).length + (step < 1 ? 2 : 0)
    return html`<div class="knob" title=${hint} style=${`--from:${low};--to:${high};--at:${share(value)};--digits:${digits};--shown:${String(value).length};--unit:${unit.length * 0.7}`}>
      <i class="dial"></i>
      <input type="range" aria-label=${label} aria-valuetext=${value + (unit ? ' ' + unit : '')} aria-description=${hint}
        min=${min} max=${max} step=${step} .value=${String(value)}
        @pointerdown=${(e: PointerEvent) => {
          if (e.button || e.ctrlKey) return
          this.commit()
          this.origin = this.value
          this.rotary.start(e, this.value)
        }}
        @pointermove=${(e: PointerEvent) => this.rotary.move(e)}
        @lostpointercapture=${(e: PointerEvent) => {
          this.rotary.end(e)
          this.commit()
        }}
        @wheel=${(e: WheelEvent) => {
          this.rotary.wheel(e)
          window.clearTimeout(this.wheel)
          this.wheel = window.setTimeout(() => this.commit(), 160)
        }}
        @dblclick=${() => reset !== undefined && this.set(reset)}
        @keydown=${this.key}
        @keyup=${() => this.keyed && this.commit()}
        @blur=${() => this.commit()}
        @input=${(e: Event) => this.turn(this.round((e.currentTarget as HTMLInputElement).valueAsNumber))}
        @change=${() => {
          // A held key repeats. Keep it to one edit, at the end.
          if (!this.keyed && this.origin === undefined) this.commit()
        }}>
      <span class="caption" aria-hidden="true">${this.caption ?? label}</span>
      <span class="value" @pointerdown=${(e: PointerEvent) => {
        // The first click takes the whole number, as Enter does. Another one places the caret.
        this.entering = e.target instanceof HTMLInputElement && e.target !== this.shadowRoot?.activeElement
      }} @click=${(e: Event) => {
        if (this.entering && e.target instanceof HTMLInputElement) e.target.select()
        this.entering = false
      }} @focusout=${() => {
        if (!this.typing) return
        this.typing = false
        // Enter and Escape leave the number. Hand the keyboard back to the knob.
        void this.updateComplete.then(() => {
          if (this.ownerDocument.activeElement === this.ownerDocument.body)
            this.renderRoot.querySelector<HTMLInputElement>('[type=range]')?.focus({ preventScroll: true })
        })
      }}>${numberInput({
        name: label,
        value,
        min,
        max,
        tip: hint,
        integer: step === 1,
        change: n => this.set(n),
      })}${unit ? html`<small aria-hidden="true">${unit}</small>` : nothing}</span>
      <slot></slot>
    </div>`
  }
  static override styles = css`
    :host {
      display: block;
      min-width: 0;
      --size: var(--knob-size, 44px);
      --glow: var(--knob-glow, #7ce6cd);
      --groove: var(--knob-groove, #0c1113);
      --focus: var(--knob-focus, #ffd791);
      --sweep: var(--knob-sweep, 270);
      /* RotaryDrag reads this one. */
      --dial-travel: var(--sweep);
    }
    .knob {
      display: grid;
      position: relative;
      grid-template-columns: var(--size) minmax(0, 1fr);
      grid-template-rows: 1fr auto auto auto 1fr;
      column-gap: var(--knob-gap, 7px);
      align-items: center;
    }
    .dial,
    [type="range"] {
      grid-area: 1 / 1 / -1 / 2;
      width: var(--size);
      height: var(--size);
    }
    .caption,
    .value,
    slot {
      grid-column: 2;
    }
    .caption {
      grid-row: 2;
      font: 600 var(--knob-caption-text, 11px) / 1.2 var(--knob-caption-font, system-ui, sans-serif);
      color: var(--knob-caption, #cdd3d6);
      white-space: nowrap;
    }
    .value {
      grid-row: 3;
    }
    slot {
      display: block;
      grid-row: 4;
    }
    .dial {
      box-sizing: border-box;
      position: relative;
      border-radius: 50%;
      background: conic-gradient(
        from calc(var(--sweep) * -0.5deg),
        var(--groove) calc(var(--from) * var(--sweep) * 1deg),
        var(--glow) calc(var(--from) * var(--sweep) * 1deg) calc(var(--to) * var(--sweep) * 1deg),
        var(--groove) calc(var(--to) * var(--sweep) * 1deg) calc(var(--sweep) * 1deg),
        transparent calc(var(--sweep) * 1deg)
      );
    }
    .dial::before,
    .dial::after {
      content: "";
      position: absolute;
      inset: var(--knob-ring, 11%);
      border-radius: 50%;
    }
    .dial::before {
      background: var(--knob-cap, linear-gradient(145deg, #7b848a, #23272a 74%));
      border: 1px solid var(--knob-cap-edge, #0b0d0e);
      box-shadow: var(--knob-cap-shadow, inset 0 1px 1px #ffffff70, 0 2px 3px #000b);
    }
    .dial::after {
      background: linear-gradient(var(--knob-mark, #fff) 0 0) center 3px / var(--knob-mark-size, 2.5px 32%) no-repeat;
      transform: rotate(calc((var(--at) - 0.5) * var(--sweep) * 1deg));
    }
    [type="range"] {
      z-index: 1;
      margin: 0;
      opacity: 0;
      cursor: ns-resize;
      touch-action: none;
    }
    [type="range"]:hover ~ .caption,
    .value:hover input:not(:focus) {
      color: #fff;
    }
    .dial:has(+ [type="range"]:focus-visible) {
      box-shadow:
        0 0 0 2px var(--focus),
        0 0 10px color-mix(in srgb, var(--focus) 63%, transparent);
    }
    .value {
      display: flex;
      align-items: baseline;
      height: 1.15em;
      min-width: calc((var(--digits) + var(--unit)) * 1ch);
      font: 700 var(--knob-text, 16px) / 1.15 var(--knob-font, ui-monospace, monospace);
      color: var(--knob-ink, #f7fafc);
    }
    small {
      margin-left: -2px;
      font-size: var(--knob-unit-text, 11px);
      font-weight: 600;
      color: var(--knob-caption, #cdd3d6);
    }
    [type="number"] {
      box-sizing: content-box;
      width: calc(var(--shown) * 1ch);
      margin: 0 0 0 -3px;
      padding: 0 2px;
      font: inherit;
      color: inherit;
      background: none;
      border: 1px solid transparent;
      border-radius: 3px;
      appearance: textfield;
      cursor: text;
      text-align: left;
    }
    [type="number"]::-webkit-inner-spin-button,
    [type="number"]::-webkit-outer-spin-button {
      appearance: none;
      margin: 0;
    }
    [type="number"]:hover {
      border-color: #ffffff50;
    }
    [type="number"]:focus {
      width: calc(var(--digits) * 1ch);
      outline: none;
      color: var(--knob-field-ink, #16211c);
      background: var(--knob-field, #b9c6b6);
      border-color: var(--focus);
    }
    [type="number"]:focus + small {
      margin-left: 1px;
    }
    @container style(--knob-layout: stacked) {
      .knob {
        justify-items: center;
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto auto auto;
        row-gap: 2px;
      }
      .dial,
      [type="range"] {
        grid-area: 2 / 1;
      }
      .caption,
      .value {
        grid-column: 1;
      }
      .caption {
        grid-row: 1;
      }
      [type="number"] {
        margin: 0;
        text-align: center;
      }
    }
    @media (pointer: coarse) {
      /* Taller for a finger, without moving the text around it. */
      [type="number"] {
        height: 26px;
        margin-block: -5px;
      }
    }
    @media (forced-colors: active) {
      .dial {
        visibility: hidden;
      }
      [type="range"] {
        opacity: 1;
      }
      :focus-visible {
        outline: 2px solid Highlight;
      }
    }
  `
}
if (!customElements.get('music-knob')) customElements.define('music-knob', MusicKnob)
