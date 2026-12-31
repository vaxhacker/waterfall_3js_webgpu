import type { ReactiveControllerHost } from 'lit'

/** Use for a host where only the launcher may switch apps. Install before
 * mounting the view. The current desktop never affects a neighbour. */
export function launcherOnly(host: HTMLElement, signal: AbortSignal) {
  host.addEventListener('check-app-links', event => event.preventDefault(), { signal })
}

/** Ask the enclosing host once per attachment, across shadow roots.
 * A meter tick or control repaint must not repeat the query. */
export function hostCapability(host: ReactiveControllerHost & HTMLElement, event: string) {
  let allowed = true
  host.addController({
    hostConnected() {
      const next = host.dispatchEvent(new Event(event, { bubbles: true, composed: true, cancelable: true }))
      if (next === allowed) return
      allowed = next
      host.requestUpdate()
    },
  })
  return () => allowed
}

/** Shared editors replace cross-app actions with status text when the
 * embedding desktop reserves navigation for the launcher. */
export function appLinks(host: ReactiveControllerHost & HTMLElement) {
  return hostCapability(host, 'check-app-links')
}

// Moving focus into a window keeps its keyboard shortcuts reachable.
// The programmatic focus event must not cover its controls with a tooltip.
let handoff: HTMLElement | undefined
export function focusWindow(handle: HTMLElement) {
  const previous = handoff
  try {
    handoff = handle
    handle.focus({ preventScroll: true })
  } finally {
    handoff = previous
  }
}

export function receivingFocus(node: HTMLElement) {
  return node === handoff
}

/** Calls back when anything around a node scrolls. Scroll events don't cross
 * shadow boundaries, so this listens to each element that contains it. */
export function watchScroll(from: Element, moved: () => void, signal: AbortSignal) {
  for (let node: Element | null = from; node; ) {
    node.addEventListener('scroll', moved, { signal })
    const root = node.getRootNode()
    node = node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null)
  }
  window.addEventListener('scroll', moved, { signal })
}

/** The setting owned by a control or row along a pointer or focus path. */
export function controlField(node: HTMLElement) {
  const { param, field } = node as HTMLElement & { param?: string; field?: string }
  return node.localName === 'flow-slider' || node.localName === 'dial-switch' ? param
    : node.localName === 'flow-select' || node.localName === 'setting-row' ? field : node.dataset.setting
}

export function emit<T>(node: Element, name: string, detail: T) {
  node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
}

/** A mixer embedded beside a scene dial can be editing the other bank. */
export function sidechainBankReady(node: HTMLElement) {
  return node.isConnected && node.dispatchEvent(new Event('check-sidechain-bank', { bubbles: true, composed: true, cancelable: true }))
}
