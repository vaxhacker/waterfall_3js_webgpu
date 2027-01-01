/** The drag code that faces, pads and dials share. A control that draws itself anew with every
 * change can't keep a drag in a variable, so the element remembers which pointer has it. One
 * pointer has a control at a time, and every finger can have a control of its own.
 *
 * For a control with a press, a drag and an Escape that puts the start back, see
 * PressDrag in ui/press-drag.ts. For a native range that turns like a knob, see
 * RotaryDrag in ui/rotary.ts. */

/** The pointer that took each control last. It still has it as long as it is captured there. */
const owners = new WeakMap<Element, number>()

/** Takes the pointer on a press of the main button. True for that press, and for all that the
 * same pointer does until it lets go. Give it to `pointerdown` and `pointermove` alike.
 *
 * The focus follows to a control that takes arrow keys, without scrolling the page. A second
 * finger leaves the focus where it is, since that can be a number being typed. */
export function holdPointer(event: PointerEvent): boolean {
  const control = event.currentTarget as Element & HTMLOrSVGElement
  const owner = owners.get(control)
  const held = owner !== undefined && control.hasPointerCapture(owner)
  const own = owner === event.pointerId
  if (event.type !== 'pointerdown') return held && own
  if (event.button !== 0 || (held && !own)) return false
  control.setPointerCapture(event.pointerId)
  owners.set(control, event.pointerId)
  if (event.isPrimary && control.tabIndex >= 0) control.focus({ preventScroll: true })
  return true
}

/** Where the pointer that holds a control is in it, as shares of its size: 0 at the left and top
 * edge, 1 at the right and bottom one. A drag can leave the control, so also beyond them.
 * Nothing for any other pointer, or while the control has no size. */
export function dragShare(event: PointerEvent): { x: number; y: number } | undefined {
  if (!holdPointer(event)) return
  const { left, top, width, height } = (event.currentTarget as Element).getBoundingClientRect()
  if (width && height) return { x: (event.clientX - left) / width, y: (event.clientY - top) / height }
}

/** The same in the units of a drawing, for one that is turned, letterboxed or only partly filled
 * by the control. Leave out `drawing` for a handle, which moves in the svg around it. */
export function dragPoint(
  event: PointerEvent,
  drawing = (event.currentTarget as SVGElement).ownerSVGElement,
): DOMPoint | undefined {
  if (!holdPointer(event)) return
  const screen = drawing?.getScreenCTM()
  if (screen) return new DOMPoint(event.clientX, event.clientY).matrixTransform(screen.inverse())
}

/** Whichever comes first. A lost capture also follows the other two. */
const endings = ['pointerup', 'pointercancel', 'lostpointercapture'] as const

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
  const drag = (next: PointerEvent) => {
    if (next.pointerId === event.pointerId) move(next)
  }
  const stop = (last: PointerEvent) => {
    if (last.pointerId !== event.pointerId) return
    control.removeEventListener('pointermove', drag)
    for (const type of endings) control.removeEventListener(type, stop)
    end?.(last, last.type === 'pointerup')
  }
  control.addEventListener('pointermove', drag)
  for (const type of endings) control.addEventListener(type, stop)
  return true
}
