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

/** The setting owned by a control or row along a pointer or focus path. */
export function controlField(node: HTMLElement) {
  const { param, field } = node as HTMLElement & { param?: string; field?: string }
  return node.localName === 'flow-slider' ? param
    : node.localName === 'flow-select' || node.localName === 'setting-row' ? field : node.dataset.setting
}

export function emit<T>(node: Element, name: string, detail: T) {
  node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
}
