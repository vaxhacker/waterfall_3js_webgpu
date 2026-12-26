export interface Placed {
  /** Where it belongs along the strip, 0 to 1. */
  at: number
}
export interface Room {
  /** Width of a card with the gap after it. */
  card: number
  rows: number
}
const letter = 6

/** The shortest strip on which no two marks of the ruler run into each other. */
export const lengthForMarks = (marks: readonly (Placed & { label: string })[]) => marks.slice(1).reduce((most, { at, label }, i) => {
  const before = marks[i]!
  return Math.max(most, ((before.label.length + label.length) / 2 * letter + 8) / (at - before.at))
}, 0)

/** Puts dated cards on a strip of the given length, in order of time. Where
 * more cards come together than there are rows, the ruler opens up just there
 * and moves everything after it along, so that a busy year does not stretch
 * the quiet centuries. */
export function spread(moments: readonly Placed[], length: number, { card, rows }: Room) {
  const gaps = moments.slice(1).map(({ at }, i) => (at - moments[i]!.at) * length)
  for (let end = rows; end < moments.length; end++) {
    const start = end - rows
    const span = gaps.slice(start, end).reduce((sum, gap) => sum + gap, 0)
    if (span >= card) continue
    for (let i = start; i < end; i++) gaps[i] = span ? gaps[i]! * card / span : card / rows
  }
  const places: number[] = []
  let x = (moments[0]?.at ?? 0) * length
  moments.forEach((_, i) => {
    if (i) x += gaps[i - 1]!
    places.push(x)
  })
  const ends: number[] = []
  const lanes = places.map((place) => {
    // Sums of fractions can miss a full card by a hair.
    let lane = ends.findIndex((end) => end <= place + 0.01)
    if (lane < 0) lane = ends.push(0) - 1
    ends[lane] = place + card
    return lane
  })
  /** Where any other date falls between the cards around it. */
  const placeOf = (at: number) => {
    const next = moments.findIndex((moment) => moment.at > at)
    if (!moments.length || next === 0) return (places[0] ?? 0) + (at - (moments[0]?.at ?? 0)) * length
    if (next < 0) return places.at(-1)! + (at - moments.at(-1)!.at) * length
    const [from, to] = [moments[next - 1]!.at, moments[next]!.at]
    return places[next - 1]! + (places[next]! - places[next - 1]!) * (at - from) / (to - from)
  }
  return { places, lanes, placeOf, length: placeOf(1) }
}
