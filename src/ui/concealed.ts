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
