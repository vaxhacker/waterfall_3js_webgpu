export function emit<T>(node: Element, name: string, detail: T) {
  node.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
}
