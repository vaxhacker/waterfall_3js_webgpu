/** The seconds at the two ends of a setting that goes from 0 to 1. Between
 * them every step multiplies the time by the same amount. */
export type TimeSpan = readonly [shortest: number, longest: number]

export const timeAt = ([shortest, longest]: TimeSpan, share: number) => shortest * (longest / shortest) ** share

/** The setting that takes the typed seconds, or nothing outside the span. The
 * ends count as they are shown, rounded to a tenth. */
export function shareOf(span: TimeSpan, typed: string) {
  const seconds = Number(typed.trim().replace(',', '.')), [shortest, longest] = span
  if (!typed.trim() || !(seconds >= Number(shortest.toFixed(1)) && seconds <= Number(longest.toFixed(1)))) return
  if (longest <= shortest) return 0
  return Math.max(0, Math.min(1, Number((Math.log(seconds / shortest) / Math.log(longest / shortest)).toFixed(3))))
}
