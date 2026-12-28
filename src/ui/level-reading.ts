/** A real zero-amplitude observation is different from a missing block.
 * Keep the same text in Lit metrics and the canvas inspector. */
export function formatDb(value: number | undefined) {
  if (value === -Infinity) return '−∞'
  if (value === undefined || !Number.isFinite(value)) return '—'
  const text = value.toFixed(1)
  return text === '-0.0' ? '0.0' : text
}
