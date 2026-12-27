/** A window that nobody can see right now. */
export function concealed(frame: HTMLElement) {
  // A covered window under native CSS blur still contributes its face.
  // Only the shared glass actually hides the layer (see stage.css).
  return frame.hidden || frame.hasAttribute('folded') ||
    (frame.hasAttribute('covered') && !frame.hasAttribute('front') &&
      !!frame.parentNode?.querySelector('studio-glass[active]'))
}

/** Call back once, when a concealed window comes into sight. */
export function onceShown(frame: HTMLElement, shown: () => void) {
  const watch = new MutationObserver(() => {
    if (concealed(frame)) return
    watch.disconnect()
    shown()
  })
  watch.observe(frame, { attributes: true, attributeFilter: ['folded', 'hidden', 'front', 'covered'] })
  const glass = frame.parentNode?.querySelector('studio-glass')
  if (glass) watch.observe(glass, { attributes: true, attributeFilter: ['active'] })
  return watch
}

/** Removing a focused input can fire blur while it is still connected.
 * Let the editor retire the old draft before accepting an ordinary blur. */
export function afterInputBlur(event: Event, finish: (input: HTMLInputElement) => void) {
  const input = event.currentTarget as HTMLInputElement
  queueMicrotask(() => {
    if (input.isConnected) finish(input)
  })
}

// A blur can arrive before the observer sees a folded or inert ancestor.
export function controlAvailable(input: Element) {
  if (!input.isConnected || input.ownerDocument.hidden || !input.checkVisibility({ visibilityProperty: true })) return false
  for (let node: Element | null = input; node;) {
    if (node.matches('[inert], [hidden], [folded], :disabled, [aria-disabled="true"]')) return false
    const root = node.getRootNode()
    node = node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null)
  }
  return true
}
