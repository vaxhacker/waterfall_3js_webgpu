/** The seconds at the two ends of a setting that goes from 0 to 1. Between
 * them every step multiplies the time by the same amount. Least is the lowest
 * setting on offer, 0 unless given. */
export type TimeSpan = readonly [shortest: number, longest: number, least?: number]

export const timeAt = ([shortest, longest]: TimeSpan, share: number) => shortest * (longest / shortest) ** share

/** The shortest and the longest time on offer. */
export const endsOf = (span: TimeSpan) => [timeAt(span, span[2] ?? 0), span[1]] as const

/** The setting that takes the typed seconds, or nothing if they are not on
 * offer. The ends count as they are shown, rounded to a tenth. */
export function shareOf(span: TimeSpan, typed: string) {
  const seconds = Number(typed.trim().replace(',', '.')), [shortest, longest, least = 0] = span
  const [first] = endsOf(span)
  if (!typed.trim() || !(seconds >= Number(first.toFixed(1)) && seconds <= Number(longest.toFixed(1)))) return
  if (longest <= shortest) return least
  return Math.max(least, Math.min(1, Number((Math.log(seconds / shortest) / Math.log(longest / shortest)).toFixed(3))))
}
