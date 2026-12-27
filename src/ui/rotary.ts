import { controlAvailable } from './concealed'

// A rotary range keeps its native keyboard behavior. Drag from the current
// value in either axis, accumulating small changes and respecting Shift
// even if the modifier changes in the middle of the gesture.
//
// Where a finger must also scroll past the dials, set --dial-touch: pan-y.
// A finger then has to move clearly sideways before it turns the dial, and
// only sideways movement counts. The browser scrolls for the rest.
const sideways = 8
export class RotaryDrag {
  /** Wheel travel that has not yet made a whole step. */
  private spin = 0
  private grab?: { id: number; x: number; y: number; value: number; scrolls: boolean; waiting: boolean; input: HTMLInputElement }
  // A range also jumps to wherever a finger lands on its hidden track.
  private readonly holdStill = (event: Event) => {
    if (!event.isTrusted || !this.grab) return
    event.stopImmediatePropagation()
    this.grab.input.valueAsNumber = this.grab.value
  }

  start(event: PointerEvent, value: number) {
    if (event.button !== 0 || event.ctrlKey) return
    event.preventDefault()
    if (this.grab && this.grab.id !== event.pointerId) return
    const target = event.currentTarget as HTMLInputElement
    const scrolls = event.pointerType === 'touch' && getComputedStyle(target).touchAction === 'pan-y'
    if (!scrolls) target.focus({ preventScroll: true })
    target.setPointerCapture(event.pointerId)
    this.end()
    target.addEventListener('input', this.holdStill, true)
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, value, scrolls, waiting: scrolls, input: target }
  }

  move(event: PointerEvent) {
    const grab = this.grab
    if (!grab || grab.id !== event.pointerId) return
    const { input } = grab
    // A pointerup is sampled in window capture, using the original input.
    // A plain click or a repeated coordinate must never round the reading.
    if (event.type === 'pointerup') {
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return
      if (event.clientX === grab.x && event.clientY === grab.y) return
      if (!controlAvailable(input)) return
    } else if (event.currentTarget !== input) return
    if (grab.waiting) {
      const across = Math.abs(event.clientX - grab.x)
      if (across < sideways || across < Math.abs(event.clientY - grab.y)) return
      grab.waiting = false
      grab.x += Math.sign(event.clientX - grab.x) * sideways
      input.focus({ preventScroll: true })
    }
    const min = Number(input.min), max = Number(input.max), step = Number(input.step)
    const delta = event.clientX - grab.x - (grab.scrolls ? 0 : event.clientY - grab.y)
    grab.x = event.clientX
    grab.y = event.clientY
    if (!delta) return
    grab.value = Math.min(max, Math.max(min, grab.value + delta * (max - min) / (event.shiftKey ? 880 : 130)))
    // Let the input enforce its step, including ranges that start between
    // integer values. Use the same tune path as an arrow key.
    const next = min + Math.round((grab.value - min) / step) * step
    const previous = input.valueAsNumber
    input.valueAsNumber = Math.max(min, Math.min(max, next))
    if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input'))
  }

  end(event?: PointerEvent) {
    if (event && this.grab?.id !== event.pointerId) return
    this.grab?.input.removeEventListener('input', this.holdStill, true)
    delete this.grab
  }

  /** A wheel turns the control that has focus. Over any other control it
   * keeps scrolling the panel, so passing by never changes a value. */
  wheel(event: WheelEvent) {
    const input = event.currentTarget as HTMLInputElement
    const root = input.getRootNode() as Document | ShadowRoot
    // Browsers report a wheel turned with Shift as a sideways one.
    const travel = event.deltaY || event.deltaX
    if (root.activeElement !== input || event.ctrlKey || !travel) return
    event.preventDefault()
    const step = Number(input.step), range = Number(input.max) - Number(input.min)
    // One notch is a fiftieth of the range. A trackpad sends many small parts of one.
    this.spin -= travel / (event.deltaMode ? 3 : 100) * Math.max(step, range * (event.shiftKey ? 0.002 : 0.02))
    const steps = Math.trunc(this.spin / step)
    if (!steps) return
    this.spin -= steps * step
    const previous = input.valueAsNumber
    if (steps > 0) input.stepUp(steps)
    else input.stepDown(-steps)
    if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input'))
  }
}
