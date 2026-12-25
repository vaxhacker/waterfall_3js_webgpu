import { html } from 'lit'
import { ref } from 'lit/directives/ref.js'

const samples = new Map<string, Map<string, HTMLImageElement | undefined>>()

/** Use the hover delay to decode only the pictures of the app being visited. */
export function warmPreview(app: string) {
  const group = samples.get(app)
  if (!group || typeof Image === 'undefined') return
  for (const [src, cached] of group) {
    if (cached) continue
    const image = new Image()
    group.set(src, image)
    image.src = src
    void image.decode().catch(() => group.delete(src))
  }
}

function mounted(node?: Element) {
  if (!(node instanceof HTMLImageElement)) return
  // Lit fills a fragment before inserting it. Wait until the event can
  // reach the preview, still before the browser paints the controls.
  queueMicrotask(() => {
    if (!node.isConnected || node.complete) return
    node.dispatchEvent(new CustomEvent('preview-image', { detail: node, bubbles: true, composed: true }))
  })
}

/** Use stills from the instrument's own renderer. Only the open window
 * needs the drawing jobs and live video subscriptions. */
export function previewPicture(app: string, name: string, src: string) {
  const group = samples.get(app) ?? new Map()
  group.set(src, undefined)
  samples.set(app, group)
  return () => html`<img class=${name} alt="" decoding="sync" src=${src} ${ref(mounted)}>`
}
