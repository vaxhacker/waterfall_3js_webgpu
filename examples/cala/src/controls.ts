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
    this.aborted = held
    this.grip = undefined
    session.cancel()
  }
  disconnect() {
    this.cancel()
    clearTimeout(this.timer)
    if (!this.book?.previewing) this.book?.commit()
    this.book = undefined
    this.aborted = undefined
  }
  private start = (key: Control, e: PointerEvent) => {
    const input = e.composedPath()[0]
    if (e.button || e.ctrlKey || !(input instanceof HTMLInputElement) || input.type !== 'range') return
    // The press takes the focus from a number field, which hands over its entry.
    // Do that first, so the drag starts from the typed number.
    if (e.isPrimary !== false && typing?.isConnected) typing.blur()
    if (!this.book) return
    if (this.grip || (this.held && this.aborted?.pointer !== e.pointerId)) {
      e.preventDefault()
      return
    }
    clearTimeout(this.timer)
    const session = this.book.beginGesture()
    if (!session) {
      this.aborted = { key, pointer: e.pointerId, thumb: input }
      capturePointer(input, e.pointerId)
      e.preventDefault()
      return
    }
    this.aborted = undefined
    this.grip = { key, pointer: e.pointerId, thumb: input, session }
    if (!capturePointer(input, e.pointerId)) this.cancel()
  }
  /** A cancelled drag lasts until its own pointer lets go of the thumb. */
  private get held() {
    return !!this.aborted?.thumb.hasPointerCapture(this.aborted.pointer)
  }
  /** The browser keeps moving a held thumb after a cancel. Put it back on the design. */
  private restore() {
    if (this.aborted && this.book) this.aborted.thumb.value = String(this.book.design[this.aborted.key])
  }
  private release(e: PointerEvent) {
    if (this.aborted?.pointer !== e.pointerId) return
    this.restore()
    this.aborted = undefined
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
    if (this.held) {
      if (!typed) {
        this.restore()
        return
      }
    } else this.aborted = undefined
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
