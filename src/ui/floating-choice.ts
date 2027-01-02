import type { LitElement } from 'lit'

/** Close an open choice when something else is pressed, if it lies over the
 * page like a menu, which a z-index shows. One with its own place in the page
 * stays, and so does a menu whose own key is pressed: that key closes it. */
export function closeOutside(host: LitElement, find: () => HTMLElement | null, close: () => void) {
  let watching: AbortController | undefined
  const stop = () => {
    watching?.abort()
    watching = undefined
  }
  host.addController({
    hostUpdated() {
      const choice = find()
      if (!choice) return stop()
      if (watching || getComputedStyle(choice).zIndex === 'auto') return
      watching = new AbortController()
      window.addEventListener('pointerdown', event => {
        const path = event.composedPath()
        const own = path.some(part => part === find() || (part instanceof Element && part.ariaExpanded === 'true'))
        if (!own) close()
      }, { capture: true, signal: watching.signal })
    },
    hostDisconnected: stop,
  })
}
