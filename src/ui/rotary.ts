// A rotary range keeps its native keyboard behavior. Drag from the current
// value in either axis, accumulating small changes and respecting Shift
// even if the modifier changes in the middle of the gesture.
export class RotaryDrag {
  private grab?: { id: number; x: number; y: number; value: number }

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
}
