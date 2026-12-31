import { html } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { dialOptions } from '@waterfallsim/sdk/parameters'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { dialField } from '@waterfallsim/studio/ui/panel-dial'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { settings, type Gesture, type Workshop } from '@calastudio/sdk/document'

/** A canceled pointer can disappear between pointerdown and capture. */
export function capturePointer(element: HTMLElement, id: number) {
  try {
    if (!element.hasPointerCapture(id)) element.setPointerCapture(id)
    return element.hasPointerCapture(id)
  } catch (error) {
    if (error instanceof DOMException) return false
    throw error
  }
}

/** The exact entry with the focus, in whichever window it is. */
let typing: HTMLInputElement | undefined

/** What can end a cancelled drag. */
const ups = ['pointerup', 'pointercancel', 'pointermove'] as const

type Control = 'speed' | 'glow' | 'grout' | 'shade'
type Grip = { key: Control; pointer: number; thumb: HTMLInputElement; session: Gesture }

/** One native slider or Studio dial. Its exact entry shares the same range and
 * update handler. Never apply a late release to a newly opened design. */
export class ParameterControl {
  private grip: Grip | undefined
  private aborted: Omit<Grip, 'session'> | undefined
  private book: Workshop | undefined
  private timer: number | undefined
  cancel = () => {
    if (!this.grip) return
    const { session, ...held } = this.grip
    this.hold(held)
    this.grip = undefined
    session.cancel()
  }
  disconnect() {
    this.cancel()
    clearTimeout(this.timer)
    if (!this.book?.previewing) this.book?.commit()
    this.book = undefined
    this.letGo()
  }
  private start = (key: Control, e: PointerEvent) => {
    const input = e.composedPath()[0]
    if (e.button || e.ctrlKey || !(input instanceof HTMLInputElement) || input.type !== 'range') return
    // The press takes the focus from a number field, which hands over its entry.
    // Do that first, so the drag starts from the typed number.
    if (e.isPrimary !== false && typing?.isConnected) typing.blur()
    if (!this.book) return
    if (this.grip || (this.aborted && this.aborted.pointer !== e.pointerId)) {
      e.preventDefault()
      return
    }
    clearTimeout(this.timer)
    const session = this.book.beginGesture()
    if (!session) {
      this.hold({ key, pointer: e.pointerId, thumb: input })
      if (!capturePointer(input, e.pointerId)) this.release(e)
      e.preventDefault()
      return
    }
    this.letGo()
    this.grip = { key, pointer: e.pointerId, thumb: input, session }
    if (!capturePointer(input, e.pointerId)) {
      e.preventDefault()
      this.cancel()
      this.release(e)
    }
  }
  /** A cancelled drag lasts until its own pointer goes up, wherever that is. The capture
   * cannot tell: Chrome gives it to the thumb inside the range input, so asking the input
   * says no while the button is still down. */
  private hold(drag: Omit<Grip, 'session'>) {
    this.letGo()
    this.aborted = drag
    for (const type of ups) window.addEventListener(type, this.up, true)
  }
  private letGo() {
    this.aborted = undefined
    for (const type of ups) window.removeEventListener(type, this.up, true)
  }
  private readonly up = (e: Event) => {
    const { type, buttons } = e as PointerEvent
    // A move without a button means that the release was never reported.
    if (type !== 'pointermove' || !buttons) this.release(e as PointerEvent)
  }
  /** The browser keeps moving a held thumb after a cancel. Put it back on the design. */
  private restore() {
    if (this.aborted && this.book) this.aborted.thumb.value = String(this.book.design[this.aborted.key])
  }
  private release(e: PointerEvent) {
    if (this.aborted?.pointer !== e.pointerId) return
    this.restore()
    this.letGo()
  }
  private end = (e: PointerEvent) => {
    this.release(e)
    if (this.grip?.pointer !== e.pointerId) return
    const { session } = this.grip
    this.grip = undefined
    session.commit()
  }
  /** A typed value counts whatever the thumb is doing, and ends a drag still under way. */
  private enter(key: Control, n: number) {
    if (this.grip?.key === key) this.cancel()
    this.adjust(key, n, true)
    this.restore()
  }
  private adjust(key: Control, n: number, typed = false) {
    const book = this.book
    if (!book) return
    if (this.aborted && !typed) {
      this.restore()
      return
    }
    if (this.grip) {
      if (this.grip.key !== key || !this.grip.session.active) {
        this.cancel()
        this.restore()
        return
      }
      this.grip.session.preview({ [key]: n })
    } else {
      // An exact entry can come from another control. Patching the saved
      // design retires the preview and its pointer token together.
      if (book.previewing && !typed) return
      book.patch({ [key]: n }, key)
      const edited = book.saved
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => {
        if (this.book === book && book.saved === edited && !book.previewing) book.commit()
      }, 260)
    }
  }
  render(book: Workshop, key: Control, rotary = true) {
    if (this.book && this.book !== book) this.disconnect()
    this.book = book
    const change = (n: number) => this.adjust(key, n)
    const enter = (n: number) => this.enter(key, n)
    const control = dialOptions(settings, key, book.design[key], change)
    const { label, value, min, max, tip, step, unit } = control
    return html`<div class=${rotary ? 'knob' : 'linear'} data-control=${key}
      @pointerdown=${{ capture: true, handleEvent: (e: PointerEvent) => this.start(key, e) }} @pointerup=${this.end}
      @pointercancel=${(e: PointerEvent) => {
        if (e.pointerId === this.grip?.pointer) this.cancel()
        // A cancelled touch may never send pointerup or lostpointercapture.
        this.release(e)
      }}
      @lostpointercapture=${(e: PointerEvent) => {
        if (e.pointerId === this.grip?.pointer) this.cancel()
        this.release(e)
      }}
      @focusin=${(e: FocusEvent) => {
        const field = e.composedPath()[0]
        typing = field instanceof HTMLInputElement && field.type === 'number' ? field : undefined
      }}
      @focusout=${() => {
        typing = undefined
        clearTimeout(this.timer)
        if (!this.grip && !book.previewing) book.commit()
      }}
      @keydown=${focusedKey((e: KeyboardEvent) => {
        if (this.grip && e.key === 'Escape') {
          e.preventDefault()
          this.cancel()
        }
      })}>
      ${rotary ? dialField(label, value, min, max, tip, change, step, enter) : html`${rangeInput(control)}${numberField(label, value, min, max, tip, enter, true)}`}
      <span class="unit">${unit}</span>
    </div>`
  }
}
