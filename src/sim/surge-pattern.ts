import { defineDials } from './dials'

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

export const surgeRepeat = defineDials({
  surgeRound: [6, 'Round', 3, 12, .1, 's', 'Set how long a repeating pattern of pushes takes before it starts again. Needs Repeating pushes.'],
})
export const repeatDefaults = { surgePattern: '', ...surgeRepeat.defaults }
export const repeatAdvice = {
  surgePattern: 'Pushes of water that come round again and again, up to eight. Set in Stacks. Needs Surges.',
  ...surgeRepeat.advice,
}
