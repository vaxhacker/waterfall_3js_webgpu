/** Bind the static parts of a Lit template once after its first render. */
export function requiredElements(root: ParentNode) {
  return <T extends Element = HTMLElement>(selector: string, within: ParentNode = root): T => {
    const node = within.querySelector<T>(selector)
    if (!node) throw new Error(`Missing element ${selector} in ${root.nodeName}`)
    return node
  }
}
