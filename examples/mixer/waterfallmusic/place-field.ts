// One field for a place in the song, or for a length, as bars.beats.sixteenths.
// It knows nothing of the transport. The owner gives it a number of sixteenths
// and gets one back.

import {
  type BeatUnit,
  lengthAt,
  type Measure,
  placeAt,
  placeStrides,
  readPlace,
} from '@waterfallmusic/sdk/time-signature'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { css, html, LitElement, nothing } from 'lit'

/** The part of the text that a drag or an arrow key moves: 0 is the bar, 1 the
 * beat and 2 the sixteenth. */
type Part = 0 | 1 | 2
const parts = [0, 1, 2] as const
/** How far the pointer goes for one bar, beat or sixteenth, in pixels. */
const travel = 8
/** A hand is never quite still when it clicks. In pixels. */
const slack = 3

/** Drag a number up or down, click it to type, or use the arrow keys: up and down
 * change it, left and right go to the next one. Enter takes what was typed and
 * Escape leaves it.
 * @fires place-input The sixteenths on the way, while a hand or a key holds it.
 * @fires place-change The sixteenths it came to rest on.
 * @cssprop --place-font The typeface. Its digits must all be as wide.
 * @cssprop --place-focus The paper while the keyboard is on it.
 */
export class PlaceField extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    caption: {},
    value: { type: Number },
    bar: { type: Number },
    unit: { type: Number },
    duration: { type: Boolean },
    min: { type: Number },
    max: { type: Number },
    draft: { state: true },
  }
  /** The accessible name. */
  declare label: string
  /** A short text to print before the number. */
  declare caption: string | undefined
  /** In sixteenths. A place counts from 0 and shows 1.1.1 there. */
  declare value: number
  /** The sixteenths of one bar, and the note that counts as a beat. */
  declare bar: number
  declare unit: BeatUnit
  /** Set for a length. One bar is 1.0.0 then. */
  declare duration: boolean
  declare min: number
  declare max: number
  /** Where the hand is. The owner may still refuse it. */
  declare private draft: number | undefined
  private part: Part = 0
  private typing = false
  private grab: { id: number; y: number; value: number; moved: boolean } | undefined

  constructor() {
    super()
    this.label = ''
    this.value = this.min = 0
    this.max = Infinity
    this.bar = 16
    this.unit = 4
    this.duration = false
  }
  private get field() {
    return this.renderRoot.querySelector('input')!
  }
  private get focused() {
    return this.shadowRoot?.activeElement === this.field
  }
  private get measure(): Measure {
    return { length: this.bar, unit: this.unit }
  }
  private get numbers() {
    const steps = this.draft ?? this.value
    return this.duration ? lengthAt(steps, this.measure) : placeAt(steps, this.measure)
  }
  private turn(steps: number) {
    const next = Math.max(this.min, Math.min(this.max, steps))
    if (next === (this.draft ?? this.value)) return
    this.draft = next
    emit(this, 'place-input', next)
  }
  /** Hand over what the hand or the keys have reached. */
  private rest() {
    const { draft } = this
    if (draft === undefined) return
    this.draft = undefined
    emit(this, 'place-change', draft)
  }
  private read() {
    if (!this.typing) return
    this.typing = false
    const steps = readPlace(this.field.value, this.measure, this.duration)
    if (steps !== undefined) this.turn(steps)
    this.show()
  }

  /** Select one of the three numbers, so that typing replaces only that one. */
  private select(part: Part) {
    this.part = part
    const texts = this.field.value.split('.')
    const from = texts.slice(0, part).join('.').length + (part ? 1 : 0)
    this.field.setSelectionRange(from, from + (texts[part]?.length ?? 0))
  }
  /** The digits are all as wide, so the place in the text follows from x. */
  private partAt(x: number): Part {
    const { left, width } = this.field.getBoundingClientRect()
    const text = this.field.value
    const before = text.slice(0, Math.max(0, Math.floor(((x - left) / width) * text.length)))
    return parts[Math.min(2, before.split('.').length - 1)]!
  }
  private readonly down = (event: PointerEvent) => {
    if (event.button || this.grab || (this.typing && event.composedPath().includes(this.field))) return
    event.preventDefault()
    this.read()
    this.rest()
    this.part = this.partAt(event.clientX)
    this.grab = { id: event.pointerId, y: event.clientY, value: this.value, moved: false }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const way = grab.y - event.clientY
    if (Math.abs(way) > slack) grab.moved = true
    if (grab.moved) this.turn(grab.value + Math.round(way / travel) * placeStrides(this.measure)[this.part])
  }
  private readonly up = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    this.grab = undefined
    if (grab.moved) return this.rest()
    if (event.type !== 'pointerup') return
    this.field.focus()
    this.select(this.part)
  }
  private readonly key = (event: KeyboardEvent) => {
    const { key } = event
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const way = { ArrowUp: 1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[key]
    if (way) {
      event.preventDefault()
      this.read()
      if (key.startsWith('Page')) this.part = 0
      this.turn((this.draft ?? this.value) + way * placeStrides(this.measure)[this.part])
      this.show()
      this.select(this.part)
    } else if ((key === 'ArrowLeft' || key === 'ArrowRight') && !this.typing && !event.shiftKey) {
      event.preventDefault()
      this.select(parts[Math.max(0, Math.min(2, this.part + (key === 'ArrowLeft' ? -1 : 1)))]!)
    } else if (key === 'Enter' || key === 'Escape') {
      event.preventDefault()
      // Escape would also close the window in front.
      event.stopPropagation()
      if (key === 'Enter') this.read()
      this.typing = false
      if (key === 'Enter') this.rest()
      this.draft = undefined
      this.show()
      this.field.blur()
    }
  }
  private readonly leave = () => {
    this.read()
    this.rest()
    this.part = 0
  }
  private show() {
    const { field } = this
    if (this.typing) return
    const text = this.numbers.join('.')
    if (field.value === text) return
    field.value = text
    field.style.width = text.length + 'ch'
    // The song goes on under a field that waits for a key.
    if (this.focused) this.select(this.part)
  }
  protected override updated() {
    this.show()
  }

  protected override render() {
    const [bars, beats, rest] = this.numbers
    const text = this.duration
      ? `${bars} bars, ${beats} beats, ${rest} sixteenths`
      : `Bar ${bars}, beat ${beats}, sixteenth ${rest}`
    return html`<div @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up}>
      ${this.caption ? html`<span aria-hidden="true">${this.caption}</span>` : nothing}
      <input type="text" inputmode="decimal" autocomplete="off" role="spinbutton" aria-label=${this.label}
        aria-valuenow=${this.draft ?? this.value} aria-valuemin=${this.min} aria-valuemax=${Number.isFinite(this.max) ? this.max : nothing}
        aria-valuetext=${text} @keydown=${inputDispatcher.focused(this.key)}
        @keyup=${() => this.typing || this.rest()} @blur=${this.leave}
        @input=${() => {
          this.typing = true
          this.field.style.width = Math.max(5, this.field.value.length) + 'ch'
        }}>
    </div>`
  }
  static override styles = css`
    :host { display: inline-block; }
    div {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      height: 100%;
      min-height: 24px;
      cursor: ns-resize;
      /* A finger that drags the number must not scroll the page. */
      touch-action: none;
      user-select: none;
    }
    input {
      width: 5ch;
      min-width: 0;
      margin: 0;
      padding: 0;
      color: inherit;
      background: none;
      border: 0;
      font: inherit;
      font-family: var(--place-font, ui-monospace, monospace);
      cursor: inherit;
      user-select: text;
    }
    input:focus { cursor: text; outline: none; }
    div:focus-within { background: var(--place-focus, #ffe19533); outline: 2px solid currentColor; }
    @media (pointer: coarse) { div { min-height: 32px; min-width: 32px; } }
  `
}
if (!customElements.get('music-place')) customElements.define('music-place', PlaceField)
declare global {
  interface HTMLElementTagNameMap {
    'music-place': PlaceField
  }
}
