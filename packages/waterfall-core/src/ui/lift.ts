let lower: (() => void) | undefined

/** Bring a panel that lies under the windows over them, for a jump. It goes
 * back once someone turns to something else, or a jump lifts another. */
export function lift(panel: HTMLElement) {
  lower?.()
  const listening = new AbortController()
  const { signal } = listening
  const settle = () => {
    panel.toggleAttribute('front', false)
    listening.abort()
    if (lower === settle) lower = undefined
  }
  lower = settle
  panel.toggleAttribute('front', true)
  window.addEventListener('pointerdown', (event) => {
    if (!event.composedPath().includes(panel)) settle()
  }, { signal, capture: true })
  // Focus that leaves for another window has somewhere to go. Focus that
  // moves inside the panel reports the panel itself, or a control in it.
  panel.addEventListener('focusout', ({ relatedTarget: next }) => {
    if (next instanceof Node && !panel.contains(next)) settle()
  }, { signal })
}
