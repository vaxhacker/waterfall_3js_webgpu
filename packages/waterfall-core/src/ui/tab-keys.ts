/** Return the destination of a tab key, wrapping at either end. A notebook
 * can also move up and down. A grid moves one full row at a time. Leave
 * focus, scrolling and any mnemonic keys to the view. */
export function tabIndexFor(event: KeyboardEvent, index: number, count: number, row = 0) {
  if (!count || event.altKey || event.ctrlKey || event.metaKey) return
  let delta: number
  switch (event.key) {
    case 'Home': return 0
    case 'End': return count - 1
    case 'ArrowRight': delta = 1; break
    case 'ArrowLeft': delta = -1; break
    case 'ArrowUp': delta = -row; break
    case 'ArrowDown': delta = row; break
    default: return
  }
  if (delta) return (index + count + delta % count) % count
}
