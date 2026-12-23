// A rotary range keeps its native keyboard behavior. Drag from the current
// value in either axis, accumulating small changes and respecting Shift
// even if the modifier changes in the middle of the gesture.
//
// Where a finger must also scroll past the dials, set --dial-touch: pan-y.
// A finger then has to move clearly sideways before it turns the dial, and
// only sideways movement counts. The browser scrolls for the rest.
const sideways = 8
export class RotaryDrag {
  private grab?: { id: number; x: number; y: number; value: number; scrolls: boolean; waiting: boolean; input: HTMLInputElement }
  // A range also jumps to wherever a finger lands on its hidden track.
  private readonly holdStill = (event: Event) => {
    if (!event.isTrusted || !this.grab) return
    event.stopImmediatePropagation()
    this.grab.input.valueAsNumber = this.grab.value
  }

  start(event: PointerEvent, value: number) {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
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
    const input = event.currentTarget as HTMLInputElement
    if (grab.waiting) {
      const across = Math.abs(event.clientX - grab.x)
      if (across < sideways || across < Math.abs(event.clientY - grab.y)) return
      grab.waiting = false
      grab.x = event.clientX
      input.focus({ preventScroll: true })
    }
    const min = Number(input.min), max = Number(input.max), step = Number(input.step)
    const delta = event.clientX - grab.x - (grab.scrolls ? 0 : event.clientY - grab.y)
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
    this.grab?.input.removeEventListener('input', this.holdStill, true)
    delete this.grab
  }
}
