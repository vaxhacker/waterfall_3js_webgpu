import { knobTurn, knobWheel, rangeDomain, type RangeKind } from '@waterfallsim/studio/ui/knob-response'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { controlAvailable } from '@waterfallsim/studio/ui/concealed'
import type { PreciseValue } from '@waterfallsim/studio/ui/precise-value'

/** A mixer strip can have several exact editors in the same shadow root. */
export function rotaryDraft(host: HTMLElement & { scene?: object | undefined }, key: Parameter | undefined) {
  const editor = host.shadowRoot?.activeElement
  if (key && editor?.localName === 'precise-value') return (editor as PreciseValue).handoff(key, host.scene)
}

// A rotary range keeps its native keyboard behavior. Drag from the current
// value in either axis, accumulating small changes and respecting Shift
// even if the modifier changes in the middle of the gesture.
//
// Where a finger must also scroll past the dials, set --dial-touch: pan-y.
// A finger then has to move clearly sideways before it turns the dial, and
// only sideways movement counts. The browser scrolls for the rest.
const sideways = 8
interface Grab {
  id: number
  x: number
  y: number
  value: number
  travel: number
  turn?: ReturnType<typeof knobTurn>
  scrolls: boolean
  waiting: boolean
  input: HTMLInputElement
  primary: boolean
  handoff: (() => number | undefined) | undefined
}
export class RotaryDrag {
  /** Wheel travel that has not yet made a whole step. */
  private spin = 0
  private grab?: Grab
  // A range also jumps to wherever a finger lands on its hidden track.
  private readonly holdStill = (event: Event) => {
    if (!event.isTrusted || !this.grab) return
    event.stopImmediatePropagation()
    this.grab.input.valueAsNumber = this.grab.value
  }

  private focus(grab: Grab) {
    // Another finger may turn its own dial without blurring a text editor.
    if (!grab.primary) return
    const value = grab.handoff?.()
    if (this.grab !== grab) return
    if (value !== undefined) {
      grab.value = value
      grab.input.valueAsNumber = value
    }
    grab.input.focus({ preventScroll: true })
  }

  start(event: PointerEvent, value: number, handoff?: () => number | undefined, kind: RangeKind = 'dial') {
    if (event.button !== 0 || event.ctrlKey) return
    event.preventDefault()
    if (this.grab && this.grab.id !== event.pointerId) return
    const target = event.currentTarget as HTMLInputElement
    const style = getComputedStyle(target)
    const scrolls = kind === 'dial' && event.pointerType === 'touch' && style.touchAction === 'pan-y'
    const travel = Number(style.getPropertyValue('--dial-travel')) || 130
    target.setPointerCapture(event.pointerId)
    this.end()
    target.addEventListener('input', this.holdStill, true)
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, value, scrolls, travel, waiting: scrolls,
      input: target, primary: event.isPrimary !== false, handoff }
    if (!scrolls) {
      this.focus(this.grab)
      if (this.grab) this.grab.turn = knobTurn(target, event, this.grab.value, rangeDomain(target), kind)
    }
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
      if (across < sideways || across < Math.abs(event.clientY - grab.y) || !controlAvailable(input)) return
      grab.waiting = false
      grab.x += Math.sign(event.clientX - grab.x) * sideways
      this.focus(grab)
      if (this.grab !== grab) return
      // Preserve vertical touch scrolling. A sideways drag still follows
      // the chosen throw, center and frequency scale after pickup.
      const start = { clientX: grab.x, clientY: grab.y, shiftKey: event.shiftKey }
      grab.turn = knobTurn(input, start, grab.value, rangeDomain(input), 'dial', true)
    }
    const min = Number(input.min), max = Number(input.max), step = Number(input.step)
    const delta = event.clientX - grab.x - (grab.scrolls ? 0 : event.clientY - grab.y)
    grab.x = event.clientX
    grab.y = event.clientY
    if (grab.turn) {
      const n = grab.turn(event)
      if (n === undefined) return
      grab.value = n
    } else {
      if (!delta) return
      const travel = event.shiftKey ? 880 : grab.travel
      grab.value = Math.min(max, Math.max(min, grab.value + delta * (max - min) / travel))
    }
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
    if (knobWheel(input, event)) return
    const root = input.getRootNode() as Document | ShadowRoot
    // Browsers report a wheel turned with Shift as a sideways one.
    const travel = event.deltaY || event.deltaX
    if (root.activeElement !== input || event.ctrlKey || !travel) return
    event.preventDefault()
    const step = Number(input.step), range = Number(input.max) - Number(input.min)
    // One notch is a fiftieth of the range. A trackpad sends many small parts of one.
    const scale = event.shiftKey ? 0.002 : 0.02
    this.spin -= travel / (event.deltaMode ? 3 : 100) * Math.max(step, range * scale)
    const steps = Math.trunc(this.spin / step)
    if (!steps) return
    this.spin -= steps * step
    const previous = input.valueAsNumber
    if (steps > 0) input.stepUp(steps)
    else input.stepDown(-steps)
    if (input.valueAsNumber !== previous) input.dispatchEvent(new Event('input'))
  }
}
