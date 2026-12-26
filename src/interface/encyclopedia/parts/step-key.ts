/** Where a key takes the reader along a chart, counted from 0. Undefined
 * when the key is not one of the chart's own. */
export function stepKey(event: KeyboardEvent, at: number, count: number) {
  const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5, Home: -Infinity, End: Infinity }[event.key]
  if (step === undefined) return
  event.preventDefault()
  event.stopPropagation()
  return Math.min(count - 1, Math.max(0, at + step))
}
