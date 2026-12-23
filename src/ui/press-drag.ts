/** What a control does with a pointer. */
export interface Gesture {
  /** The pointer came up without having moved. */
  press?: (() => void) | undefined
  /** The first movement past the slack. */
  begin?: (() => void) | undefined
  /** Distance from the start in CSS pixels, right and down. */
  move(across: number, down: number): void
  end?: (() => void) | undefined
}

/** Tells a press from a drag, so one control can take both. Nothing moves
 * until the pointer has clearly left its place, and the value starts from
 * there without a jump. Hold Shift for fine movement. */
export class PressDrag {
  private grab?: { id: number, x: number, y: number, across: number, down: number, moved: boolean, slack: number, gesture: Gesture } | undefined

  get dragging() { return !!this.grab?.moved }

  start(event: PointerEvent, gesture: Gesture) {
    if (!event.isPrimary || event.button !== 0 || this.grab) return
    const target = event.currentTarget as HTMLElement
    // A native range would move its own thumb. Other elements take the focus
    // by themselves, without the ring that belongs to the keyboard.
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
    if (!grab.moved) {
      if (Math.hypot(dx, dy) < grab.slack) return
      grab.moved = true
      grab.gesture.begin?.()
    } else {
      const fine = event.shiftKey ? .12 : 1
      grab.across += dx * fine
      grab.down += dy * fine
    }
    grab.x = event.clientX
    grab.y = event.clientY
    grab.gesture.move(grab.across, grab.down)
  }
  readonly end = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    this.grab = undefined
    if (grab.moved) grab.gesture.end?.()
    else grab.gesture.press?.()
  }
  readonly cancel = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    this.grab = undefined
    if (grab.moved) grab.gesture.end?.()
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
