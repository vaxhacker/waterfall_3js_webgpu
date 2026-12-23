// A rotary range keeps its native keyboard behavior. Drag from the current
// value in either axis, accumulating small changes and respecting Shift
// even if the modifier changes in the middle of the gesture.
export class RotaryDrag {
  private grab?: { id: number; x: number; y: number; value: number }
  /** Wheel travel that has not yet made a whole step. */
  private spin = 0

  start(event: PointerEvent, value: number) {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    const target = event.currentTarget as HTMLInputElement
    target.focus({ preventScroll: true })
    target.setPointerCapture(event.pointerId)
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, value }
  }

  move(event: PointerEvent) {
    const grab = this.grab
    if (!grab || grab.id !== event.pointerId) return
    const input = event.currentTarget as HTMLInputElement
    const min = Number(input.min), max = Number(input.max), step = Number(input.step)
    const delta = event.clientX - grab.x - event.clientY + grab.y
    grab.x = event.clientX
    grab.y = event.clientY
    grab.value = Math.min(max, Math.max(min, grab.value + delta * (max - min) / (event.shiftKey ? 880 : 130)))
    // Let the input enforce its step, including ranges that start between
    // integer values. Use the same tune path as an arrow key.
    const next = min + Math.round((grab.value - min) / step) * step
    const previous = input.valueAsNumber
    input.valueAsNumber = Math.max(min, Math.min(max, next))
    if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input'))
  }

  end() {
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
