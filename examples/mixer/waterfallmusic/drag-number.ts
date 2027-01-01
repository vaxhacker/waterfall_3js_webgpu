import { css, html, LitElement, nothing } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { clamp } from '@waterfallmusic/sdk/fast-draw'

/** A number that is its own knob. Drag it, or use the arrow keys or the wheel
 * while it has the focus. Click it to type, double-click it to reset. It takes
 * the same properties as the desk's knob, so either can stand in for the other.
 * @fires number-input Each new number while it moves.
 * @fires number-change The number it came to rest on, once for each edit.
 * @cssprop --number-size, --number-weight, --number-ink The number.
 * @cssprop --number-flow `row` prints the caption above, `column` beside the number.
 * @cssprop --number-caption-size, --number-caption The caption and the unit.
 * @cssprop --number-font The typeface.
 * @cssprop --number-field, --number-field-ink The paper and the ink while the keyboard is on it.
 */
export class DragNumber extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    caption: {},
    unit: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    reset: { type: Number },
    draft: { state: true },
  }
  /** The accessible name. */
  declare label: string
  /** A shorter text to print. Without it the label. An empty one prints nothing. */
  declare caption: string | undefined
  declare unit: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare reset: number | undefined
  /** What the hand has reached. The owner may still refuse it. */
  declare private draft: number | undefined
  /** The value before the hand came. */
  private begun = 0
  private from: { id: number; x: number; y: number; value: number; moved: boolean } | undefined
  private typing = false
  /** The timer that ends a turn of the wheel. */
  private wheeled: number | undefined

  constructor() {
    super()
    this.label = this.unit = ''
    this.value = this.min = 0
    this.max = 100
    this.step = 1
  }
  /** Forget a pending edit when the owner replaces the value being edited. */
  discard() {
    this.unwind()
    this.typing = false
    this.from = this.draft = undefined
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.discard()
    super.disconnectedCallback()
  }
  private get field() {
    return this.renderRoot.querySelector('input')!
  }
  private turn(value: number) {
    if (!Number.isFinite(value)) return
    // A step such as 0.1 leaves long fractions behind.
    const places = String(this.step).split('.')[1]?.length ?? 0
    const next = Number(clamp(Math.round(value / this.step) * this.step, this.min, this.max).toFixed(places))
    if (next === (this.draft ?? this.value)) return
    if (this.draft === undefined) this.begun = this.value
    this.draft = next
    emit(this, 'number-input', next)
  }
  private unwind() {
    window.clearTimeout(this.wheeled)
    this.wheeled = undefined
  }
  private commit() {
    this.unwind()
    const { draft } = this
    this.draft = undefined
    if (draft !== undefined && draft !== this.begun) emit(this, 'number-change', draft)
    this.requestUpdate()
  }
  /** A key ends the turn of the wheel before it, and goes on from the number that it
   * reached. The owner may not have handed that number back yet. */
  private land() {
    const { draft } = this
    if (this.wheeled === undefined || draft === undefined) return
    this.commit()
    this.draft = this.begun = draft
  }
  private typed() {
    if (!this.typing) return
    this.typing = false
    this.turn(Number(this.field.value.replace(',', '.') || Number.NaN))
    this.commit()
  }
  private readonly down = (event: PointerEvent) => {
    // While digits are being typed, a click sets the cursor between them. At any other
    // time the browser would only drop the highlight, and the next digit would join the number.
    if (event.button || this.typing || this.from) return
    event.preventDefault()
    this.from = { id: event.pointerId, x: event.clientX, y: event.clientY, value: this.value, moved: false }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  private readonly move = (event: PointerEvent) => {
    const { from } = this
    if (!from || event.pointerId !== from.id) return
    const way = from.y - event.clientY + (event.clientX - from.x) / 2
    if (Math.abs(way) > 3) from.moved = true
    if (from.moved) this.turn(from.value + Math.round(way / 3) * this.step)
  }
  private readonly up = (event: PointerEvent) => {
    const { from } = this
    if (!from || event.pointerId !== from.id) return
    this.from = undefined
    if (from.moved) this.commit()
    else if (event.type === 'pointerup') {
      this.field.focus()
      this.field.select()
    }
  }
  private readonly key = (event: KeyboardEvent) => {
    const { key } = event
    const by = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[key]
    if (key !== 'Escape') this.land()
    if (by) {
      event.preventDefault()
      this.typing = false
      this.turn((this.draft ?? this.value) + by * this.step)
      // The typed digits can already match the next step.
      this.field.select()
    } else if (key === 'Enter') {
      this.typed()
      this.field.select()
    } else if (key === 'Escape' && (this.typing || this.draft !== undefined)) {
      // Escape would also close the window in front, and the panel around this.
      event.preventDefault()
      event.stopPropagation()
      this.typing = false
      if (this.draft !== undefined) this.turn(this.begun)
      this.draft = undefined
      this.show()
      this.field.select()
    } else if (
      key.length === 1 &&
      !/[\d.,-]/.test(key) &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    ) {
      // No number contains it. Between two edits it is a shortcut of the page,
      // which leaves a text field alone. Send it from the element itself.
      event.preventDefault()
      event.stopPropagation()
      if (!this.typing) this.dispatchEvent(new KeyboardEvent('keydown', event))
    }
  }
  private readonly wheel = (event: WheelEvent) => {
    if (!event.deltaY || this.shadowRoot?.activeElement !== this.field) return
    event.preventDefault()
    this.typing = false
    this.turn((this.draft ?? this.value) - Math.sign(event.deltaY) * this.step)
    this.field.select()
    // A wheel never says that it has stopped. A third of a second of rest ends the edit.
    window.clearTimeout(this.wheeled)
    this.wheeled = window.setTimeout(() => this.commit(), 300)
  }
  private show() {
    if (this.typing) return
    const text = String(this.draft ?? this.value)
    if (this.field.value !== text) {
      this.field.value = text
      // Digits typed after a step or a drag replace the number. They never join it.
      if (this.shadowRoot?.activeElement === this.field) this.field.select()
    }
    this.fit()
  }
  /** A field takes no width from its text. A point is a little under half as wide as a digit. */
  private fit() {
    const { value } = this.field
    const points = value.match(/[.,]/g)?.length ?? 0
    this.field.style.width = Math.max(1, value.length - points * 0.55) + 'ch'
  }
  protected override updated() {
    this.show()
  }

  protected override render() {
    const { label, unit, min, max, reset } = this
    const value = this.draft ?? this.value
    const caption = this.caption ?? label
    return html`<label @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @wheel=${this.wheel}
      @dblclick=${() => {
        if (reset === undefined) return
        this.typing = false
        this.turn(reset)
        this.commit()
        this.show()
      }}>
      ${caption ? html`<span class="caption" aria-hidden="true">${caption}</span>` : nothing}
      <span class="value"><input inputmode="decimal" autocomplete="off" role="spinbutton" aria-label=${label}
        aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${unit ? value + ' ' + unit : nothing} @keydown=${inputDispatcher.focused(this.key)} @keyup=${() => !this.typing && this.commit()}
        @input=${() => {
          this.typing = true
          this.fit()
        }} @blur=${() => (this.typing ? this.typed() : this.commit())}>${
          unit ? html`<span class="unit" aria-hidden="true">${unit}</span>` : nothing
        }</span>
    </label>`
  }
  static override styles = css`
    :host {
      display: block;
      flex: none;
      font-family: var(--number-font, inherit);
    }
    label {
      display: grid;
      grid-auto-flow: var(--number-flow, row);
      column-gap: 7px;
      align-items: baseline;
      justify-items: start;
      position: relative;
      cursor: ns-resize;
      touch-action: none;
    }
    /* More room for a finger than the ink takes. */
    label::before {
      content: '';
      position: absolute;
      inset: 50% -8px auto;
      height: max(100% + 14px, 44px);
      translate: 0 -50%;
    }
    .caption {
      font-size: var(--number-caption-size, 12px);
      font-weight: 500;
      line-height: 16px;
      white-space: nowrap;
      color: var(--number-caption, #a5cbc6);
    }
    .value {
      display: flex;
      align-items: baseline;
      gap: 0.06em;
      position: relative;
      font-size: var(--number-size, 19px);
      font-weight: var(--number-weight, 600);
      line-height: 24px;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.015em;
      color: var(--number-ink, #f1fffb);
    }
    input {
      all: unset;
      font: inherit;
      letter-spacing: inherit;
      border-radius: 4px;
      cursor: inherit;
    }
    input:focus {
      cursor: text;
      color: var(--number-field-ink, #1b1200);
      background: var(--number-field, #ffdf96);
      box-shadow: 0 0 0 3px var(--number-field, #ffdf96);
    }
    .unit {
      font-size: 0.62em;
      font-weight: 500;
      letter-spacing: 0;
      color: var(--number-caption, #a5cbc6);
    }
    /* Out from under the edge of the paper. */
    input:focus + .unit {
      translate: 4px;
    }
    label:hover .value::after {
      content: '';
      position: absolute;
      inset: auto 0 -3px;
      height: 2px;
      border-radius: 2px;
      background: currentColor;
      opacity: 0.45;
    }
    @media (forced-colors: active) {
      input:focus {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }
    }
  `
}

if (!customElements.get('drag-number')) customElements.define('drag-number', DragNumber)
