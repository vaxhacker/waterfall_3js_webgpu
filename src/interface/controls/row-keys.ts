/** The row that a key moves to in a list where one row is selected, or
 * undefined for any other key. */
export function rowForKey<T extends { readonly id: string }>(event: KeyboardEvent, rows: readonly T[], selected: string) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const at = rows.findIndex(({ id }) => id === selected)
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + 10, PageUp: at - 10, Home: 0, End: rows.length - 1 }[event.key]
  return to === undefined ? undefined : rows[Math.max(0, Math.min(rows.length - 1, to))]
}
