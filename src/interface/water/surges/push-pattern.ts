import { calmPattern, patternLimit, type PatternPush, patternPushes, pushesApart, surgeRepeat, writePattern } from '../../../simulation/water/surges/surge-pattern'

/** How far beside each other two at the same moment stand, in percent. */
const beside = 25

const wrap = (moment: number) => ((Math.round(moment) % 100) + 100) % 100
const gap = (a: number, b: number) => Math.min(wrap(a - b), wrap(b - a))

/** As a pattern is written, in whole percents. */
export const whole = (pushes: readonly PatternPush[]) => pushes.map(({ across, moment }) => ({ across, moment: wrap(moment) }))
/** The same pushes at the moments the falls bring them. In a round that got too
 * short outside Stacks some wait for their turn. */
export function asTheyFall(laid: readonly PatternPush[], round: number): PatternPush[] {
  const text = writePattern(laid), { pushes } = calmPattern(text, round)
  const moments = new Map(patternPushes(text).map(({ moment }, i) => [moment, pushes[i]!.moment % 100]))
  return laid.map(({ across, moment }) => ({ across, moment: moments.get(moment) ?? moment }))
}

/** The nearest moment to the wanted one that leaves room to the others. The
 * round here, as on the board, is in seconds on screen. */
export function freeMoment(others: readonly PatternPush[], across: number, wanted: number, round: number) {
  const fits = (moment: number) => others.every(other => {
    const away = gap(other.moment, moment)
    return away ? away * round >= 100 * pushesApart : Math.abs(other.across - across) >= beside
  })
  for (let step = 0; step <= 50; step++) {
    const moment = [wrap(wanted + step), wrap(wanted - step)].find(fits)
    if (moment !== undefined) return moment
  }
  return
}

/** How much sooner or later than a tap its push may come, in seconds. */
const soon = .5
/** The pattern with one more push that goes over the lip now, or nearly. The
 * others are as they fall, and round is the one the falls keep. Turn is how many
 * of them they have made. Nothing when it has no room. */
export function joinPattern(pushes: readonly PatternPush[], across: number, turn: number, round: number): PatternPush[] | undefined {
  const now = Math.floor(100 * (turn % 1)), place = Math.max(-100, Math.min(100, Math.round(across))), others = whole(pushes)
  const moment = others.length < patternLimit ? freeMoment(others, place, now, round) : undefined
  return moment === undefined || gap(moment, now) * round > 100 * soon ? undefined : [...others, { across: place, moment }]
}

const [, , longest] = surgeRepeat.controls.surgeRound
/** The same pushes for another round. A shorter one brings them closer, so
 * some have to make room. Where that is not enough the round stays longer. When
 * the clock of the falls runs so fast that the longest is still too short, they
 * stay as they are, and the falls make them wait. */
export function respace(pushes: readonly PatternPush[], round: number, speed = 1): { pushes: readonly PatternPush[], round: number } {
  const placed: PatternPush[] = []
  for (const { across, moment } of pushes) {
    const free = freeMoment(placed, across, moment, round / speed)
    if (free === undefined) return round < longest ? respace(pushes, Number((round + .1).toFixed(1)), speed) : { pushes, round }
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
 * many rounds the falls have made, and round the seconds on screen. */
export function layPattern(name: PatternName, turn: number, round: number) {
  const { round: kept } = calmPattern(writePattern(whole(patterns[name])), round)
  return writePattern(patterns[name].map(({ across, moment }) => ({ across, moment: wrap(moment + 100 * (turn % 1) + 60 / kept) })))
}
