import { controls, defaults, type Settings } from '../sim/settings'
import { calmPace, surgeKinds, surgeShape, type SurgeKind } from '../sim/surge-kinds'
import { readPattern, writePattern } from '../sim/surge-pattern'
import type { NamedFall } from './falls-names'
import { respace } from './push-pattern'
import { realFallsBank, surgeMixes, tallAndHeavy } from './real-falls'
import { leastFallTime } from './surge-drawings'
import { smallest, surgeStop } from './surge-start'

type Patch = Partial<Settings>
/** Size, pace and the six that bend a kind, as each kind comes. */
const asItComes = { surgeSize: defaults.surgeSize, surgeRate: defaults.surgeRate, ...surgeShape.defaults }

/** What else a choice needs before it shows: nothing where surges come down. */
const start = (s: Settings, live: Settings): Patch => surgeStop(s, live)?.patch ?? {}

/** Another kind comes as its picture shows it. */
export const kindPatch = (s: Settings, kind: SurgeKind, live = s): Patch => ({ ...start(s, live), ...asItComes, surgeKind: kind })

/** The real falls that have a mix, the tallest first. */
export const namedFalls: readonly NamedFall[] = Object.entries(surgeMixes)
  .map(([name, mix]) => ({ name, height: mix.realHeight ?? defaults.realHeight })).sort((a, b) => b.height - a.height)
/** All of a mix. The pushes that come round are not part of it. */
function whole(name: string): Patch {
  const mix: Patch = { ...realFallsBank.base, ...surgeMixes[name] }
  delete mix.surgeRound
  return mix
}
/** Falls that are thin beside their height, as a share of the width of the scene's own. */
const slim: Partial<Record<string, number>> = { 'Upper Yosemite Fall': .5, 'Staubbach Fall': .5, 'Bridalveil Fall': .6 }
/** The width that a scene like a thin fall has without it. */
export const fullLip = (s: Settings, pace = s.surgeRate) => Number(Math.min(controls.lip[2], s.lip / (slim[likeWhich(s, pace)] ?? 1)).toFixed(2))
/** Like a real fall. Lip is the width that the scene has without one. */
export const fallPatch = (s: Settings, name: string, live = s, lip = s.lip): Patch => ({
  ...start(s, live), ...whole(name), lip: Number(Math.max(controls.lip[1], lip * (slim[name] ?? 1)).toFixed(2)),
})
/** The real fall that a scene is like in everything, or an empty name. Pace is
 * the one that was asked for, where the falls keep a slower one. */
export const likeWhich = (s: Settings, pace = s.surgeRate) => namedFalls.find(({ name }) =>
  Object.entries(whole(name)).every(([key, value]) => (key === 'surgeRate' ? pace : s[key as keyof Settings]) === value))?.name ?? ''

/** What sets how fast the surges may follow each other, and what brings them. */
const paced = ['surgeRate', 'surgeKind', 'realHeight', 'realPace', 'realSurges'] as const satisfies (keyof Settings)[]
/** A pace that was asked for, and the slower one that the falls keep. */
export interface HeldPace { asked: number, kept: number }

/** The same edit, with a height and a pace that do not flicker. Asked is the pace pulled
 * before. It comes back as soon as the water has time for it. */
export function calmPatch(s: Settings, patch: Patch, asked = s.surgeRate): { patch: Patch, held?: HeldPace | undefined } {
  if (!paced.some(key => key in patch)) return { patch }
  // The first surges of a scene need the time of a real fall, as with "Start the surges".
  const first = s.realSurges <= 0 && patch.realSurges && (patch.realPace ?? s.realPace) < leastFallTime
  const low = patch.realHeight !== undefined && patch.realHeight < smallest
  const edit = first || low ? { ...patch, ...first && { realPace: tallAndHeavy.realPace }, ...low && { realHeight: smallest } } : patch
  const wish = edit.surgeRate ?? asked, after = { ...s, ...edit }
  const kept = Math.min(wish, Math.floor(100 * calmPace(after) + 1e-6) / 100)
  return { patch: kept === after.surgeRate ? edit : { ...edit, surgeRate: kept }, held: kept < wish ? { asked: wish, kept } : undefined }
}

type Shape = Pick<Settings, 'surgeTail' | 'surgeSize'>
const { log, exp, sqrt, abs, min, max, floor, ceil } = Math
/** Percent of the worst part of the picture that may flicker. More than 25 is
 * too much. Pace, Repeat and little water between add to it, most in billows. */
const calm = { Billows: log(15), Tears: log(19) }
const [, shortest, longest] = controls.surgeTail
/** The nearest tail that does not flicker. Long tails of billows lie over each
 * other, and tears with a short one come and go all at once. Where no tail of
 * billows is short enough, their size stops too. Fitted to 55 and 26 measured
 * scenes on the phone shape. Pushes among billows flicker sooner where the
 * falls between them are bare, so there the tail is shorter. The other kinds
 * are calm with every tail. */
export function calmShape(s: Settings): Shape {
  const { surgeSize, surgeTail } = s, size = log(surgeSize), low = log(s.realHeight / 60)
  if (s.surgeKind === 'Billows') {
    const rest = 2.678 + .221 * (s.surgeEdge - 1) + .207 * abs(log(s.surgeWidth)) - (low < 0 ? .39 : .304) * low
    const most = (.6 + .4 * min(1, s.surgeBetween)) * exp((calm.Billows - rest - .529 * size) / (.684 - .41 * size))
    if (most >= shortest) return { surgeTail: min(surgeTail, floor(100 * most) / 100), surgeSize }
    const largest = exp((calm.Billows - rest - .684 * log(shortest)) / (.529 - .41 * log(shortest)))
    return { surgeTail: shortest, surgeSize: min(surgeSize, floor(100 * largest) / 100) }
  }
  if (s.surgeKind === 'Tears') {
    const least = exp((2.121 + .731 * log(surgeSize * sqrt(s.surgeWidth)) - (low < 0 ? .38 : .256) * low - calm.Tears) / .799)
    return { surgeTail: max(surgeTail, min(longest, ceil(100 * least) / 100)), surgeSize }
  }
  return { surgeTail, surgeSize }
}
/** What sets how long a tail may be. */
const shaped = ['surgeKind', 'surgeTail', 'surgeSize', 'surgeEdge', 'surgeWidth', 'surgeBetween', 'realHeight'] as const satisfies (keyof Settings)[]
/** The tail and the size that were asked for, and those that the falls keep. */
export interface HeldShape { asked: Shape, kept: Shape }

/** The same edit, with a tail and a size that do not flicker. Held is what
 * edits before asked for. It comes back as soon as it is calm. */
export function shapePatch(s: Settings, patch: Patch, held?: HeldShape): { patch: Patch, held?: HeldShape | undefined } {
  if (!shaped.some(key => key in patch)) return { patch, held }
  const wish = (key: keyof Shape) => patch[key] ?? (held?.kept[key] === s[key] ? held.asked[key] : s[key])
  const same = (a: Shape, b: Shape) => a.surgeTail === b.surgeTail && a.surgeSize === b.surgeSize
  const asked = { surgeTail: wish('surgeTail'), surgeSize: wish('surgeSize') }, after = { ...s, ...patch }, kept = calmShape({ ...after, ...asked })
  return { patch: same(kept, after) ? patch : { ...patch, ...kept }, held: same(kept, asked) ? undefined : { asked, kept } }
}

/** Another round, with the pushes as far apart as they have to be. Placed is
 * the pattern as it was laid by hand. */
export function roundPatch(placed: string, surgeRound: number): { surgeRound: number, surgePattern: string } {
  const { pushes, round } = respace(readPattern(placed), surgeRound)
  return { surgeRound: round, surgePattern: writePattern(pushes) }
}

/** Another kind, amount, height and shape, all inside what looks good. */
export function surprisePatch(s: Settings, live = s, lip = s.lip, random = Math.random): Patch {
  const near = (low: number, high: number) => Number((low + random() * (high - low)).toFixed(2))
  /** Most falls keep the shape of their kind. */
  const seldom = (key: keyof typeof surgeShape.defaults, low: number, high: number) => random() < .67 ? asItComes[key] : near(low, high)
  const others = surgeKinds.filter(kind => kind !== s.surgeKind)
  const surgeKind = others[Math.floor(random() * others.length)] ?? s.surgeKind
  // Billows flicker sooner than the others, so they stay closer to how they come.
  const billows = surgeKind === 'Billows'
  const patch = {
    ...start(s, live), lip, surgeKind,
    realSurges: near(.6, 1), realHeight: Math.round(20 * 22 ** random()),
    surgeSize: near(.7, billows ? 1.2 : 1.6), surgeRate: near(.6, 1.4),
    surgeEdge: billows ? asItComes.surgeEdge : near(.3, 1.8), surgeTail: near(.6, billows ? 1 : 2.2),
    surgeWidth: billows ? asItComes.surgeWidth : seldom('surgeWidth', .5, 2.4), surgeBetween: seldom('surgeBetween', .2, 1),
    surgeBreak: seldom('surgeBreak', .2, .7), surgeSway: seldom('surgeSway', .2, .8),
  }
  return { ...patch, ...calmShape({ ...s, ...patch }) }
}
