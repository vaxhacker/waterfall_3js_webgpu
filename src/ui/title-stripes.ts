import { ref } from 'lit/directives/ref.js'

// Only title handles consume these two properties. Inheriting animated
// pinstripes from the desktop invalidates every control in every window.
interface Stripes {
  handles: Set<HTMLElement>
  pattern: string
  height: string
}
const desktops = new WeakMap<Node, Stripes>()

function paint(handle: HTMLElement, stripes: Stripes) {
  handle.style.setProperty('--desk-stripe', stripes.pattern)
  handle.style.setProperty('--desk-stripe-height', stripes.height)
}

export function updateStripes(root: Node, pattern = 'none', height = '0px') {
  const stripes = desktops.get(root)
  if (!stripes) {
    desktops.set(root, { handles: new Set(), pattern, height })
  } else if (stripes.pattern !== pattern || stripes.height !== height) {
    stripes.pattern = pattern
    stripes.height = height
    for (const handle of stripes.handles) paint(handle, stripes)
  }
}

// Lit clears the ref on disconnect and rebinds it on reconnect. Standalone
// windows without a lab still get the normal inherited theme properties.
export function titleStripes(host: HTMLElement) {
  let unbind: (() => void) | undefined
  return ref(handle => {
    unbind?.()
    unbind = undefined
    if (!(handle instanceof HTMLElement)) return
    let root = host.getRootNode()
    while (root instanceof ShadowRoot) {
      const stripes = desktops.get(root)
      if (stripes) {
        stripes.handles.add(handle)
        paint(handle, stripes)
        unbind = () => {
          stripes.handles.delete(handle)
          handle.style.removeProperty('--desk-stripe')
          handle.style.removeProperty('--desk-stripe-height')
        }
        return
      }
      root = root.host.getRootNode()
    }
  })
}
