import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { clockSpeed } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** One push in a pattern: its place on the lip, -100 at the left end and 100
 * at the right, and its moment in the round, 0 to 99. Both in percent. */
export interface PatternPush { across: number; moment: number }
export const patternLimit = 8

/** Pushes as `place:moment`, in the order they come. */
export function writePattern(pushes: readonly PatternPush[]) {
  if (pushes.length > patternLimit) throw Error('Too many pushes')
  const texts = [...pushes].sort((a, b) => a.moment - b.moment || a.across - b.across).map(({ across, moment }) => {
    if (!Number.isInteger(across) || Math.abs(across) > 100 || !Number.isInteger(moment) || moment < 0 || moment > 99) throw Error('Invalid push')
    return `${across}:${moment}`
  })
  if (new Set(texts).size < texts.length) throw Error('Two pushes in one place')
  return texts.join(' ')
}
/** Refuses anything this app would not have written. */
export function readPattern(text: unknown): PatternPush[] {
  if (typeof text !== 'string') throw Error('Invalid pattern')
  const pushes = text ? text.split(' ').map((one) => {
    const [across, moment] = one.split(':').map(Number)
    return { across: across!, moment: moment! }
  }) : []
  if (writePattern(pushes) !== text) throw Error('Invalid pattern')
  return pushes
}
let held: { text: string; pushes: readonly PatternPush[] } = { text: '', pushes: [] }
/** The pushes of a scene, which changes far less often than it is drawn. */
export function patternPushes(text: string) {
  if (held.text !== text) held = { text, pushes: readPattern(text) }
  return held.pushes
}

/** Fronts that follow each other faster than this flicker, in seconds on
 * screen. So two pushes come over the lip at the same moment or at least this
 * far apart. */
export const pushesApart = .45
/** The pushes as the falls bring them, and the seconds of their round on screen.
 * A slider, an LFO or a macro can make a round so short that they come too
 * close. A push that would then come too soon waits for its turn, and a round
 * without room for all of them stays longer. */
export function calmPattern(text: string, round: number): { pushes: readonly PatternPush[], round: number } {
  const pushes = patternPushes(text), moments = [...new Set(pushes.map(({ moment }) => moment))]
  const kept = Math.max(round, pushesApart * moments.length), gap = 100 * pushesApart / kept
  // Each comes after all the others, those of the round before included.
  const free = moments.map((_, i) => Math.max(...moments.map((moment, j) => moment + (j > i ? (i - j + moments.length) * gap - 100 : (i - j) * gap))))
  if (free.every((moment, i) => moment < moments[i]! + 1e-9)) return { pushes, round: kept }
  return { pushes: pushes.map(({ across, moment }) => ({ across, moment: free[moments.indexOf(moment)]! })), round: kept }
}
/** The pattern of a scene as its falls bring it. The round is on their own clock
 * like the slider, and speed is how fast that runs. */
export function calmRepeat(s: Settings) {
  const speed = clockSpeed(s), { pushes, round } = calmPattern(s.surgePattern, s.surgeRound / speed)
  return { pushes, round: round * speed, speed }
}

export const surgeRepeat = defineDials({
  surgeRound: [6, 'Round', 3, 12, .1, 's', 'Set how long a repeating pattern of pushes takes before it starts again. Needs Repeating pushes.'],
})
export const repeatSettings = settingGroup({
  lock: 'Falls & river',
  dials: surgeRepeat,
  texts: { surgePattern: ['', 'Pushes of water that come round again and again, up to eight. Set in Stacks. Needs Surges.', readPattern] },
  words: 'stacked surges pushes waterfall falls curtain comet cauliflower weir nappe roll waves glass sheet mist dust',
})
export const repeatDefaults = repeatSettings.defaults
