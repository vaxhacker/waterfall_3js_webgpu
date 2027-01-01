// A button that works only while it is held, by the main button of a pointer, a finger, Space or Enter.

// Before the face, which may stop the event.
const early = { capture: true }

// What ends each press. It stays with the element, because a face draws its
// listeners anew on every change and the release may reach a later one.
const held = new WeakMap<EventTarget, { by: number | string; release: () => void }>()

/** What holds the button: a pointer by its number, a key by its name. */
const holder = (event: PointerEvent | KeyboardEvent) => ('pointerId' in event ? event.pointerId : event.key)

/** For pointerdown and keydown. `start` begins the action and returns what ends it. */
export function pressMomentary(event: PointerEvent | KeyboardEvent, start: () => () => void) {
  const button = event.currentTarget as HTMLElement
  const pointer = 'pointerId' in event
  if (pointer ? event.button !== 0 : event.key !== ' ' && event.key !== 'Enter') return
  // A held key can also repeat the native button action. Ignore repeats
  // arriving after focus changed, when this button never saw the press.
  if (!pointer && event.repeat && !held.has(button)) return
  event.preventDefault()
  if (held.has(button)) return
  if (pointer) button.setPointerCapture(event.pointerId)
  const by = holder(event)
  // The window listens too. If the panel closes during the press, the release lands outside the button.
  const view = button.ownerDocument?.defaultView
  const ends = pointer ? (['pointerup', 'pointercancel'] as const) : (['keyup'] as const)
  const outside = (e: PointerEvent | KeyboardEvent) => {
    if (holder(e) === by) release()
  }
  let down = true
  let stop: (() => void) | undefined
  const release = () => {
    if (!down) return
    down = false
    held.delete(button)
    for (const type of ends) view?.removeEventListener(type, outside, early)
    view?.removeEventListener('blur', release)
    button.setAttribute('aria-pressed', 'false')
    stop?.()
  }
  held.set(button, { by, release })
  for (const type of ends) view?.addEventListener(type, outside, early)
  view?.addEventListener('blur', release)
  button.setAttribute('aria-pressed', 'true')
  try {
    stop = start()
  } finally {
    // An action that fails must not leave the button down.
    if (!stop) release()
  }
  // The action itself can take the focus away, which has let go before there was anything to end.
  if (!down) stop()
}

/** For pointerup, pointercancel, lostpointercapture, keyup and blur. Another finger or key leaves the press alone. */
export function releaseMomentary(event: PointerEvent | KeyboardEvent | FocusEvent) {
  const press = held.get(event.currentTarget!)
  if (!press || (('pointerId' in event || 'key' in event) && holder(event) !== press.by)) return
  press.release()
}
