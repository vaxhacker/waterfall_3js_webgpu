/** The drag code that faces, pads and dials share. A control that draws itself anew with every
 * change can't keep a drag in a variable, so the element remembers which pointer has it.
 *
 * For a control with a press, a drag and an Escape that puts the start back, see
 * PressDrag in ui/press-drag.ts. For a native range that turns like a knob, see
 * RotaryDrag in ui/rotary.ts. */

/** How a control takes a press. */
export interface HoldOptions {
  /** Also take a finger that comes down while another one is on the page. Only for a control that
   * writes no value of its neighbours. Two drags that began with the same patch undo each other. */
  readonly anyFinger?: boolean
  /** Move the focus here for the arrow keys, without scrolling the page. Ask for it only if the
   * control needs the keys, because the space bar then no longer plays and stops the song. */
  readonly focus?: boolean
}

/** The pointer that took each control last. It still has it as long as it is captured there. */
const owners = new WeakMap<Element, number>()

/** Takes the pointer on a press of the main button. True for that press, and for all that the
 * same pointer does until it lets go. Give it to `pointerdown` and `pointermove` alike.
 *
 * The first finger on the page gets the control, and no other can take it away. */
export function holdPointer(event: PointerEvent, { anyFinger, focus }: HoldOptions = {}): boolean {
  const control = event.currentTarget as Element & HTMLOrSVGElement
  const owner = owners.get(control)
  const held = owner !== undefined && control.hasPointerCapture(owner)
  const own = owner === event.pointerId
  if (event.type !== 'pointerdown') return held && own
  if (event.button !== 0 || (!event.isPrimary && !anyFinger) || (held && !own)) return false
  control.setPointerCapture(event.pointerId)
  owners.set(control, event.pointerId)
  if (focus) control.focus({ preventScroll: true })
  return true
}

/** Where the pointer that holds a control is in it, as shares of its size: 0 at the left and top
 * edge, 1 at the right and bottom one. A drag can leave the control, so also beyond them.
 * Nothing for any other pointer, or while the control has no size. */
export function dragShare(event: PointerEvent, options?: HoldOptions): { x: number; y: number } | undefined {
  if (!holdPointer(event, options)) return
  const { left, top, width, height } = (event.currentTarget as Element).getBoundingClientRect()
  if (width && height) return { x: (event.clientX - left) / width, y: (event.clientY - top) / height }
}

/** The same in the units of a drawing, for one that is turned, letterboxed or only partly filled
 * by the control. Leave out `drawing` for a handle, which moves in the svg around it. */
export function dragPoint(
  event: PointerEvent,
  { drawing = (event.currentTarget as SVGElement).ownerSVGElement, ...options }: HoldOptions & {
    readonly drawing?: SVGSVGElement | null
  } = {},
): DOMPoint | undefined {
  if (!holdPointer(event, options)) return
  const screen = drawing?.getScreenCTM()
  if (screen) return new DOMPoint(event.clientX, event.clientY).matrixTransform(screen.inverse())
}

/** Whichever comes first. A lost capture also follows the other two. */
const endings = ['pointerup', 'pointercancel', 'lostpointercapture'] as const

/** What stops the last stroke on each control, in case its end never reached the control. */
const strokes = new WeakMap<Element, () => void>()

/** Holds the pointer of a press and passes on its moves until it lets go, for a stroke that
 * keeps something from its start. False if the press was not for it.
 *
 * `end` hears once how it went. `done` is false if the browser took the pointer away, which a
 * control that only previews its stroke takes as a cancel. */
export function followPointer(
  event: PointerEvent,
  move: (event: PointerEvent) => void,
  end?: (event: PointerEvent, done: boolean) => void,
): boolean {
  if (!holdPointer(event)) return false
  const control = event.currentTarget as HTMLElement
  // An element that moves in the page loses the pointer, and only the document hears of it. The
  // stroke then waits here, and must not draw along with this one.
  strokes.get(control)?.()
  const drag = (next: PointerEvent) => {
    if (next.pointerId === event.pointerId && control.hasPointerCapture(next.pointerId)) move(next)
  }
  const stop = (last: PointerEvent) => {
    if (last.pointerId !== event.pointerId) return
    drop()
    end?.(last, last.type === 'pointerup')
  }
  const drop = () => {
    strokes.delete(control)
    control.removeEventListener('pointermove', drag)
    for (const type of endings) control.removeEventListener(type, stop)
  }
  // If capture was lost while detached, the old gesture has no terminal
  // event to pass on. Cancel its preview with the original press before
  // the replacement gesture draws anything.
  strokes.set(control, () => {
    drop()
    end?.(event, false)
  })
  control.addEventListener('pointermove', drag)
  for (const type of endings) control.addEventListener(type, stop)
  return true
}
