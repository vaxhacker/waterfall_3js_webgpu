import { controlHint, hintTargets } from '../packages/waterfall-core/src/ui/tip'

// Run inside the component browser fixture. Resolve real controls in their
// own shadow roots, including collapsed banks. Count the same hint once per
// host, action, field and message when the traversal revisits a section.
export function createHintReview() {
  const seen = new Set()
  const empty = []
  const weak = []
  let labelOnly = 0
  let generic = 0
  let genericPreset = 0
  // Some controls describe themselves without a floating hint. A broken
  // reference or empty help text must still fail the review.
  function description(node) {
    const text = node.getAttribute('aria-description')?.trim()
    const ids = node.getAttribute('aria-describedby')?.trim()
    if (text || !ids) return text
    const root = node.getRootNode()
    const parts = ids.split(/\s+/).map(id => root.getElementById(id)?.textContent.trim())
    return parts.every(Boolean) ? parts.join(' ') : undefined
  }
  function inspect(root, key = '') {
    if (!root) return
    const host = root.host?.localName ?? root.localName
    for (const node of root.querySelectorAll(hintTargets)) {
      if (node.matches('input[type="file"][hidden]')) continue
      const { heading = '', message = '' } = controlHint(node) ?? { heading: node.ariaLabel ?? node.textContent.trim(), message: description(node) }
      const id = [host, key, node.localName, heading, message].join('\n')
      if (seen.has(id)) continue
      seen.add(id)
      if (!message) empty.push([host, key, node.ariaLabel || node.localName])
      else if (message === heading) {
        labelOnly++
        weak.push([host, key, heading].join(" · "))
      } else if (
        message === 'Currently selected.' ||
        ['show', 'hide', 'select', 'choose'].some(
          (verb) => message.toLowerCase() === verb + ' ' + heading.toLowerCase() + '.',
        )
      ) {
        generic++
        weak.push([host, key, heading].join(" · "))
      } else if (
        host === 'recipe-buttons' &&
        message.startsWith('Set ') &&
        message.endsWith(' to ' + heading + '.')
      )
        genericPreset++
    }
  }
  return {
    inspect,
    description,
    report: () => ({ checked: seen.size, empty, labelOnly, generic, genericPreset, weak }),
  }
}
