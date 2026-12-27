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
  return node.localName === 'flow-slider' ? param
    : node.localName === 'flow-select' || node.localName === 'setting-row' ? field : node.dataset.setting
}

export function emit<T>(node: Element, name: string, detail: T) {
  node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
}

/** A mixer embedded beside a scene dial can be editing the other bank. */
export function sidechainBankReady(node: HTMLElement) {
  return node.isConnected && node.dispatchEvent(new Event('check-sidechain-bank', { bubbles: true, composed: true, cancelable: true }))
}
