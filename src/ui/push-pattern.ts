import { patternLimit, type PatternPush, writePattern } from '../sim/surge-pattern'

/** Fronts that follow each other faster than this flicker, in seconds. So two
 * pushes come over the lip at the same moment or at least this far apart. */
const apart = .45
/** How far beside each other two at the same moment stand, in percent. */
const beside = 25

const wrap = (moment: number) => ((Math.round(moment) % 100) + 100) % 100
const gap = (a: number, b: number) => Math.min(wrap(a - b), wrap(b - a))

/** The nearest moment to the wanted one that leaves room to the others. */
export function freeMoment(others: readonly PatternPush[], across: number, wanted: number, round: number) {
  const fits = (moment: number) => others.every(other => {
    const away = gap(other.moment, moment)
    return away ? away * round >= 100 * apart : Math.abs(other.across - across) >= beside
  })
  for (let step = 0; step <= 50; step++) {
    const moment = [wrap(wanted + step), wrap(wanted - step)].find(fits)
    if (moment !== undefined) return moment
  }
  return
}

/** How much sooner or later than a tap its push may come, in seconds. */
const soon = .5
/** The pattern with one more push that goes over the lip now, or nearly. Turn
 * is how many rounds the falls have made. Nothing when it has no room. */
export function joinPattern(pushes: readonly PatternPush[], across: number, turn: number, round: number): PatternPush[] | undefined {
  const now = Math.floor(100 * (turn % 1)), place = Math.max(-100, Math.min(100, Math.round(across)))
  const moment = pushes.length < patternLimit ? freeMoment(pushes, place, now, round) : undefined
  return moment === undefined || gap(moment, now) * round > 100 * soon ? undefined : [...pushes, { across: place, moment }]
}

/** The same pushes for another round. A shorter one brings them closer, so
 * some have to make room. Where that is not enough the round stays longer. */
export function respace(pushes: readonly PatternPush[], round: number): { pushes: readonly PatternPush[], round: number } {
  const placed: PatternPush[] = []
  for (const { across, moment } of pushes) {
    const free = freeMoment(placed, across, moment, round)
    if (free === undefined) return respace(pushes, Number((round + .1).toFixed(1)))
    placed.push({ across, moment: free })
  }
  return { pushes: placed, round }
}

/** Each as places along the lip and shares of the round. */
const row = (places: readonly number[]) => places.map((across, i) => ({ across, moment: 100 * i / places.length }))
export const patterns = {
  Zigzag: row([-70, 70, -35, 35, -70, 70]),
  Across: row([-85, -51, -17, 17, 51, 85]),
  Together: [0, 50].flatMap(moment => [-80, -27, 27, 80].map(across => ({ across, moment }))),
} as const satisfies Record<string, readonly PatternPush[]>
export type PatternName = keyof typeof patterns

/** One of them as text, so that its first push comes in a moment. Turn is how
 * many rounds the falls have made. */
export const layPattern = (name: PatternName, turn: number, round: number) =>
  writePattern(patterns[name].map(({ across, moment }) => ({ across, moment: wrap(moment + 100 * (turn % 1) + 60 / round) })))
