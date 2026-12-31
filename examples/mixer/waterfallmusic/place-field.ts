// A place in a song that is its own field: slide-digits that a hand can drag, or
// type over. It knows nothing of a song. The owner gives it a number of
// sixteenths and gets one back.

import { css, html, LitElement } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { clamp, Fast } from '@waterfallmusic/sdk/fast-draw'
import type { SlideDigits } from '@waterfallmusic/sdk/slide-digits'
import '@waterfallmusic/sdk/slide-digits'
import {
  type BeatUnit,
  beatSteps,
  lengthAt,
  type Measure,
  placeAt,
  placeStrides,
  readPlace,
} from '@waterfallmusic/sdk/time-signature'

/** The number that a drag or an arrow key moves: 0 is the bar, 1 the beat and 2
 * the sixteenth. */
type Group = 0 | 1 | 2
const groups = [0, 1, 2] as const
/** How far the pointer goes for one bar, beat or sixteenth, in pixels. */
const travel = 8
/** A hand is never quite still when it clicks. In pixels. */
const slack = 3

/** Bars, beats and sixteenths. Drag one of the numbers, click it to type, or use
 * the arrow keys: up and down change it, left and right go to the next one.
 * `value` may be set on every frame and lays nothing out. With `span` it is a
 * length instead of a place, and one bar shows 1.0.0.
 * @fires place-input The sixteenth on the way, while a hand or a key holds it.
 * @fires place-change The sixteenth it came to rest on, once for each edit.
 * @cssprop --place-field, --place-field-ink The paper and the ink while the keyboard is on it.
 * It also passes on every property of slide-digits.
 */
export class PlaceField extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    label: {},
    bar: { type: Number },
    unit: { type: Number },
    song: { type: Number },
    span: { type: Boolean },
  }
  /** The accessible name. */
  declare label: string
  /** The sixteenths of one bar, and the note that counts as a beat. */
  declare bar: number
  declare unit: BeatUnit
  /** The sixteenths of the whole song. No edit goes past its last one. A length can be as long. */
  declare song: number
  /** A length, which is never nothing. */
  declare span: boolean
  private at = 0
  /** Where the hand is. The owner may still refuse it. */
  private draft: number | undefined
  private group: Group = 0
  private typing = false
  private grab: { id: number; y: number; value: number; moved: boolean } | undefined
  /** The beat that a screen reader was told last. */
  private told = Number.NaN
  private readonly fast = new Fast(this, () => this.draw())

  constructor() {
    super()
    this.label = ''
    this.bar = this.song = 16
    this.unit = 4
    this.span = false
  }
  get value() {
    return this.at
  }
  /** Counted from 0, which shows 1.1.1. Below 0 are the bars of a count-in. */
  set value(step: number) {
    this.at = step
    this.fast.mark()
  }
  /** Drop a pending position without seeking in the replacement song. */
  discard() {
    this.typing = false
    this.grab = this.draft = undefined
    this.told = Number.NaN
    this.fast.mark()
  }
  private get field() {
    return this.renderRoot.querySelector('input')!
  }
  private get digits() {
    return this.renderRoot.querySelector<SlideDigits>('slide-digits')!
  }
  private get focused() {
    return this.shadowRoot?.activeElement === this.field
  }
  private get measure(): Measure {
    return { length: this.bar, unit: this.unit }
  }
  /** The lowest and the highest sixteenth that an edit can reach. */
  private get ends() {
    return this.span ? ([1, this.song] as const) : ([0, this.song - 1] as const)
  }
  private count(step: number) {
    return this.span ? lengthAt(step, this.measure) : placeAt(step, this.measure)
  }

  private draw() {
    const { field, focused, draft } = this
    const step = draft ?? this.at
    const [bar, beat, sixteenth] = this.count(step)
    // Room for the last bar from the start, so that nothing beside it moves.
    const width = String(Math.ceil(this.song / this.bar)).length
    const text = `${bar < 0 ? '-' : ''}${String(Math.abs(bar)).padStart(width, '0')}.${beat}.${sixteenth}`
    this.digits.value = text
    if (this.typing) return
    if (field.value !== text) {
      field.value = text
      // The song goes on under a field that waits for a key.
      if (focused) this.select(this.group)
    }
    // Every beat is enough for a screen reader. With the focus on it, it would
    // read each one out, so it only hears what its own keys did.
    const count = Math.floor(step / beatSteps(this.unit))
    if (draft === undefined && (focused || count === this.told)) return
    this.told = count
    this.tell(step)
  }
  private tell(step: number) {
    const [bar, beat, sixteenth] = this.count(step)
    this.field.setAttribute('aria-valuenow', String(Math.max(0, step)))
    this.field.setAttribute(
      'aria-valuetext',
      this.span
        ? `Bars ${bar}, beats ${beat}, sixteenths ${sixteenth}`
        : `Bar ${bar}, beat ${beat}, sixteenth ${sixteenth}`,
    )
  }

  private turn(step: number) {
    const next = clamp(step, ...this.ends)
    if (next === (this.draft ?? this.at)) return
    this.draft = next
    this.fast.mark()
    emit(this, 'place-input', next)
  }
  /** Hand over what the hand or the keys have reached. */
  private rest() {
    const { draft } = this
    if (draft === undefined) return
    this.draft = undefined
    this.fast.mark()
    emit(this, 'place-change', draft)
  }
  private read() {
    if (!this.typing) return
    this.typing = false
    const step = readPlace(this.field.value, this.measure, this.span ? 0 : 1)
    if (step !== undefined) this.turn(step)
    this.draw()
  }

  /** Select one of the three numbers, so that typing replaces only that one. */
  private select(group: Group) {
    this.group = group
    const texts = this.field.value.split('.')
    const from = texts.slice(0, group).join('.').length + (group ? 1 : 0)
    this.field.setSelectionRange(from, from + (texts[group]?.length ?? 0))
  }
  private readonly down = (event: PointerEvent) => {
    // A press in the text that is being typed moves its caret.
    if (event.button || this.grab || this.typing) return
    event.preventDefault()
    this.group = groups[clamp(this.digits.groupAt(event.clientX), 0, 2)]!
    this.grab = { id: event.pointerId, y: event.clientY, value: this.at, moved: false }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const way = grab.y - event.clientY
    if (Math.abs(way) > slack) grab.moved = true
    if (grab.moved) this.turn(grab.value + Math.round(way / travel) * placeStrides(this.measure)[this.group])
  }
  private readonly up = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    this.grab = undefined
    if (grab.moved) return this.rest()
    if (event.type !== 'pointerup') return
    this.field.focus()
    this.select(this.group)
  }
  private readonly key = (event: KeyboardEvent) => {
    const { key } = event
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const way = { ArrowUp: 1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[key]
    if (way) {
      event.preventDefault()
      this.read()
      if (key.startsWith('Page')) this.group = 0
      this.turn((this.draft ?? this.at) + way * placeStrides(this.measure)[this.group])
      this.draw()
      this.select(this.group)
    } else if ((key === 'ArrowLeft' || key === 'ArrowRight') && !this.typing && !event.shiftKey) {
      event.preventDefault()
      this.select(groups[clamp(this.group + (key === 'ArrowLeft' ? -1 : 1), 0, 2)]!)
    } else if (key === 'Enter') {
      event.preventDefault()
      this.read()
      this.rest()
      this.select(this.group)
    } else if (key === 'Escape' && (this.typing || this.draft !== undefined)) {
      // Escape would also close the window in front.
      event.stopPropagation()
      this.typing = false
      this.draft = undefined
      this.draw()
      this.select(this.group)
    } else if (key.length === 1 && !/[\d.,:]/.test(key) && !(this.typing && key === ' ')) {
      // No place contains it. Between two edits it is a shortcut of the page,
      // which leaves a text field alone. Send it from the element itself.
      event.preventDefault()
      event.stopPropagation()
      if (!this.typing) this.dispatchEvent(new KeyboardEvent('keydown', event))
    }
  }

  protected override willUpdate() {
    this.told = Number.NaN
  }
  protected override render() {
    return html`<div @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up}>
      <input type="text" inputmode="decimal" autocomplete="off" role="spinbutton" aria-label=${this.label}
        aria-valuemin=${this.ends[0]} aria-valuemax=${this.ends[1]} @keydown=${inputDispatcher.focused(this.key)}
        @keyup=${() => this.typing || this.rest()} @focus=${() => this.tell(this.at)}
        @blur=${() => {
          this.read()
          this.rest()
          this.group = 0
        }}
        @input=${() => {
          this.typing = true
        }}>
      <slide-digits .drawn=${true} aria-hidden="true"></slide-digits>
    </div>`
  }
  static override styles = css`
    :host {
      display: block;
      flex: none;
    }
    div {
      position: relative;
      cursor: ns-resize;
      /* A finger that drags the number must not scroll the page. */
      touch-action: none;
      user-select: none;
    }
    /* More room for a finger than the ink takes. */
    div::before {
      content: '';
      position: absolute;
      inset: 50% -4px auto;
      height: max(100% + 10px, 36px);
      translate: 0 -50%;
    }
    div:hover::after {
      content: '';
      position: absolute;
      inset: auto 0 -4px;
      height: 2px;
      border-radius: 2px;
      background: currentColor;
      opacity: 0.45;
    }
    /* It lies over the digits and takes their place while it has the keyboard. */
    input {
      position: absolute;
      inset: 0;
      box-sizing: border-box;
      width: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 4px;
      opacity: 0;
      color: var(--place-field-ink, #1b1200);
      background: var(--place-field, #ffdf96);
      box-shadow: 0 0 0 3px var(--place-field, #ffdf96);
      font: inherit;
      font-size: calc(var(--digits-size, 15px) * 0.66);
      font-variant-numeric: tabular-nums;
      text-align: center;
      cursor: inherit;
    }
    input:focus {
      opacity: 1;
      outline: none;
      cursor: text;
      user-select: text;
    }
    input:focus + slide-digits {
      visibility: hidden;
    }
    @media (forced-colors: active) {
      input:focus {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }
    }
  `
}

if (!customElements.get('place-field')) customElements.define('place-field', PlaceField)
