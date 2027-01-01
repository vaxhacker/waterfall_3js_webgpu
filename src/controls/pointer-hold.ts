/** The drag code that faces, pads and dials share. A control that draws itself anew with every
 * change can't keep a drag in a variable, so the browser's pointer capture remembers it.
 *
 * For a control with a press, a drag and an Escape that puts the start back, see
 * PressDrag in ui/press-drag.ts. For a native range that turns like a knob, see
 * RotaryDrag in ui/rotary.ts. */

/** How a control takes a press. */
export interface HoldOptions {
  /** Also take a finger that comes down while another one is on the page, even on this control.
   * For a row of bars, where each finger moves a bar of its own. Not for one value, or for values
   * that neighbours write too: two drags that began with the same patch undo each other. */
  readonly anyFinger?: boolean
  /** Move the focus here for the arrow keys, without scrolling the page. Ask for it only if the
   * control needs the keys, because the space bar then no longer plays and stops the song. */
  readonly focus?: boolean
}

/** Takes the pointer on a press of the main button. True for that press, and for all that the
 * same pointer does until it lets go. Give it to `pointerdown` and `pointermove` alike.
 *
 * A browser gives a touch to the control under it even if the press was not for it. Where a
 * second finger must do nothing at all, leave early unless the event `isPrimary`. */
export function holdPointer(event: PointerEvent, { anyFinger, focus }: HoldOptions = {}): boolean {
  const control = event.currentTarget as Element & HTMLOrSVGElement
  if (event.type !== 'pointerdown') return control.hasPointerCapture(event.pointerId)
  if (event.button !== 0 || !(event.isPrimary || anyFinger)) return false
  control.setPointerCapture(event.pointerId)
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
 * by the control. Leave out `drawing` for a handle, which moves in the svg around it. For a
 * control that is the whole svg, pass the svg itself. */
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

/** Before any control gets the event. */
const early = { capture: true }

/** What ends the stroke that each control follows. */
const strokes = new WeakMap<Element, (last: PointerEvent, done: boolean) => void>()

/** Holds the pointer of a press and passes on its moves until it lets go, for a stroke that
 * keeps something from its start. False if the press was not for it.
 *
 * `end` hears exactly once how it went. `done` is false if the stroke was cut short, which a
 * control that only previews it takes as a cancel. A mouse and a finger can both press the same
 * control. What the first stroke remembers would then undo the second, so the second ends it. */
export function followPointer(
  event: PointerEvent,
  move: (event: PointerEvent) => void,
  end?: (event: PointerEvent, done: boolean) => void,
): boolean {
  if (!holdPointer(event)) return false
  const control = event.currentTarget as HTMLElement
  strokes.get(control)?.(event, false)
  const { pointerId } = event
  const drag = (next: PointerEvent) => {
    if (next.pointerId !== pointerId) return
    if (control.hasPointerCapture(pointerId)) move(next)
    else finish(next, false)
  }
  const stop = (last: PointerEvent) => {
    if (last.pointerId === pointerId) finish(last, last.type === 'pointerup')
  }
  // A control that has left the page hears nothing more. The document gets the lost capture or
  // the release. If it gets neither, the next press of the same pointer tells that this one is over.
  const page = control.ownerDocument
  const stray = (last: PointerEvent) => {
    if (last.pointerId === pointerId) finish(last, false)
  }
  const finish = (last: PointerEvent, done: boolean) => {
    strokes.delete(control)
    control.removeEventListener('pointermove', drag)
    page.removeEventListener('pointerdown', stray, early)
    for (const type of endings) {
      control.removeEventListener(type, stop)
      page.removeEventListener(type, stray)
    }
    end?.(last, done)
  }
  strokes.set(control, finish)
  control.addEventListener('pointermove', drag)
  page.addEventListener('pointerdown', stray, early)
  for (const type of endings) {
    control.addEventListener(type, stop)
    page.addEventListener(type, stray)
  }
  return true
}
