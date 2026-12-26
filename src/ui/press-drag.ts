/** What a control does with a pointer. */
export interface Gesture {
  /** Absolute surfaces count all travel once past the tap threshold. */
  absolute?: boolean
  /** Only travel along this axis starts a drag. */
  axis?: 'x' | 'y' | undefined
  /** The pointer came up without having moved. */
  press?: (() => void) | undefined
  /** The first movement past the slack. */
  begin?: (() => void) | undefined
  /** Distance from the start in CSS pixels, right and down. */
  move(across: number, down: number): void
  end?: (() => void) | undefined
  /** Escape, or a pointer the browser took away during a drag. Put the
   * start back. `end` follows. Without it, a taken pointer keeps the value. */
  undo?: (() => void) | undefined
}

/** Tells a press from a drag, so one control can take both. Nothing moves
 * until the pointer has clearly left its place, and the value starts from
 * there without a jump. Hold Shift for fine movement. */
export class PressDrag {
  private grab?: { id: number, x: number, y: number, across: number, down: number, moved: boolean, slack: number, gesture: Gesture } | undefined

  /** A pointer owns the control even before it moves past the slack. */
  get active() { return !!this.grab }
  owns(event: PointerEvent) { return this.grab?.id === event.pointerId }
  get dragging() { return !!this.grab?.moved }

  start(event: PointerEvent, gesture: Gesture) {
    if (!event.isPrimary || event.button !== 0 || this.grab) return
    const target = event.currentTarget as HTMLElement
    // A native range would move its own thumb, and it also does that on
    // touchstart, which its owner prevents. Other elements take the focus by
    // themselves, without the ring that belongs to the keyboard.
    if (target instanceof HTMLInputElement) {
      event.preventDefault()
      target.focus({ preventScroll: true })
    }
    target.setPointerCapture(event.pointerId)
    this.grab = {
      id: event.pointerId, x: event.clientX, y: event.clientY, across: 0, down: 0, moved: false,
      slack: event.pointerType === 'touch' ? 9 : 5, gesture,
    }
  }
  readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    const dx = event.clientX - grab.x, dy = event.clientY - grab.y
    let scale = event.shiftKey ? .12 : 1
    if (!grab.moved) {
      // Only the part past the slack counts, so the value starts from where
      // it is, and a quick flick on a slow page still arrives.
      const { axis } = grab.gesture, distance = axis === 'x' ? Math.abs(dx) : axis === 'y' ? Math.abs(dy) : Math.hypot(dx, dy)
      if (distance < grab.slack) return
      if (!grab.gesture.absolute || event.shiftKey) scale *= 1 - grab.slack / distance
      grab.moved = true
      grab.gesture.begin?.()
    }
    grab.across += dx * scale
    grab.down += dy * scale
    grab.x = event.clientX
    grab.y = event.clientY
    grab.gesture.move(grab.across, grab.down)
  }
  readonly end = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    if (grab.gesture.absolute && (grab.x !== event.clientX || grab.y !== event.clientY)) {
      this.move(event)
      if (this.grab !== grab) return
    }
    this.grab = undefined
    if (grab.moved) grab.gesture.end?.()
    else grab.gesture.press?.()
  }
  readonly cancel = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    this.abort()
  }
  /** Give it the key presses of the control. True when Escape ended a drag. */
  readonly escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.grab) return false
    event.preventDefault()
    event.stopPropagation()
    this.abort()
    return true
  }
  /** What was in the hand is gone, so there is nothing to put back. */
  drop() {
    const { grab } = this
    this.grab = undefined
    if (grab?.moved) grab.gesture.end?.()
  }
  /** Cancel when the window loses focus or the surface changes size. */
  readonly abort = () => {
    const { grab } = this
    this.grab = undefined
    if (!grab?.moved) return
    grab.gesture.undo?.()
    grab.gesture.end?.()
  }
}

/** Travel along one axis, right or up, for a control that takes both. The
 * first movement decides, so a drag near the diagonal never jumps. */
export function oneWay() {
  let flat: boolean | undefined
  return (across: number, down: number) => {
    if (across || down) flat ??= Math.abs(across) >= Math.abs(down)
    return flat ? across : -down
  }
}

/** The nearest allowed value. */
export function snap(value: number, min: number, max: number, step: number) {
  const digits = String(step).split('.')[1]?.length ?? 0
  return Number(Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step)).toFixed(digits))
}

const steps: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1],
}
/** Right and up as one step each, ten with Shift. Nothing for other keys. */
export function arrowStep(event: KeyboardEvent): readonly [across: number, up: number] | undefined {
  if (event.ctrlKey || event.altKey || event.metaKey) return
  const step = steps[event.key]
  if (!step) return
  const size = event.shiftKey ? 10 : 1
  return [step[0] * size, step[1] * size]
}
/** One step up or down for a notch of the wheel, ten with Shift. Browsers
 * report a wheel turned with Shift as a sideways one. */
export function wheelStep(event: WheelEvent) {
  const turned = event.ctrlKey ? 0 : event.deltaY || (event.shiftKey ? event.deltaX : 0)
  return turned && (turned < 0 ? 1 : -1) * (event.shiftKey ? 10 : 1)
}
