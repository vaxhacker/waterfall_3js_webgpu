import { controls, defaults, draftFrame, type Settings } from '@waterfallsim/studio/scene/settings'
import { calmSurges, surgeKinds, surgeShape, type SurgeKind } from '@waterfallsim/studio/scene/surge-kinds'
import { readPattern, writePattern } from '@waterfallsim/studio/scene/surge-pattern'
import type { NamedFall } from '@waterfallsim/studio/ui/falls-names'
import { respace } from '@waterfallsim/studio/ui/push-pattern'
import { realFallsBank, surgeMixes, tallAndHeavy } from '@waterfallsim/studio/ui/real-falls'
import { leastFallTime, smallest, surgeStop } from '@waterfallsim/studio/ui/surge-start'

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
export function fallSettings(name: string): Patch {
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
  ...start(s, live), ...fallSettings(name), lip: Number(Math.max(controls.lip[1], lip * (slim[name] ?? 1)).toFixed(2)),
})
/** The real fall that a scene is like in everything, or an empty name. Pace is
 * the one that was asked for, where the falls keep a slower one. */
export const likeWhich = (s: Settings, pace = s.surgeRate) => namedFalls.find(({ name }) =>
  Object.entries(fallSettings(name)).every(([key, value]) => (key === 'surgeRate' ? pace : s[key as keyof Settings]) === value))?.name ?? ''

/** What the falls keep, in the steps of a slider and on the calm side of it. */
const step = (kept: number, asked: number) =>
  kept < asked ? Math.floor(100 * kept + 1e-6) / 100 : kept > asked ? Math.ceil(100 * kept - 1e-6) / 100 : asked
/** The pace, the tail and the size that the falls show, wherever they were set.
 * In very fast water the falls go slower than the pace slider does. */
export function keptSurges(s: Settings) {
  const { surgeRate, surgeTail, surgeSize } = calmSurges(s)
  return { surgeRate: Math.max(controls.surgeRate[1], step(surgeRate, s.surgeRate)), surgeTail: step(surgeTail, s.surgeTail), surgeSize: step(surgeSize, s.surgeSize) }
}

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
  const kept = keptSurges({ ...after, surgeRate: wish }).surgeRate
  return { patch: kept === after.surgeRate ? edit : { ...edit, surgeRate: kept }, held: kept < wish ? { asked: wish, kept } : undefined }
}

type Shape = Pick<Settings, 'surgeTail' | 'surgeSize'>
/** The nearest tail and size that do not flicker. */
export function calmShape(s: Settings): Shape {
  const { surgeTail, surgeSize } = keptSurges(s)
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
 * the pattern as it was laid by hand, and speed that of the falls' clock. */
export function roundPatch(placed: string, surgeRound: number, speed = 1): { surgeRound: number, surgePattern: string } {
  const { pushes, round } = respace(readPattern(placed), surgeRound, speed)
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
  // The shape reads just the updated fall. Keep the rest of the scene
  // on its original frame, including all the unrelated mixer controls.
  return { ...patch, ...calmShape(Object.assign(draftFrame(s), patch)) }
}
