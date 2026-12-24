import { controls, defaults, type Settings } from '../sim/settings'
import { calmPace, surgeKinds, surgeShape, type SurgeKind } from '../sim/surge-kinds'
import { readPattern, writePattern } from '../sim/surge-pattern'
import type { NamedFall } from './falls-names'
import { respace } from './push-pattern'
import { realFallsBank, surgeMixes, tallAndHeavy } from './real-falls'
import { leastFallTime } from './surge-drawings'
import { surgeStop } from './surge-start'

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

/** The same edit, with a pace that does not flicker. Asked is the pace pulled
 * before. It comes back as soon as the water has time for it. */
export function calmPatch(s: Settings, patch: Patch, asked = s.surgeRate): { patch: Patch, held?: HeldPace | undefined } {
  if (!paced.some(key => key in patch)) return { patch }
  // The first surges of a scene need the time of a real fall, as with "Start the surges".
  const first = s.realSurges <= 0 && patch.realSurges && (patch.realPace ?? s.realPace) < leastFallTime
  const edit = first ? { ...patch, realPace: tallAndHeavy.realPace } : patch
  const wish = edit.surgeRate ?? asked, after = { ...s, ...edit }
  const kept = Math.min(wish, Math.floor(100 * calmPace(after) + 1e-6) / 100)
  return { patch: kept === after.surgeRate ? edit : { ...edit, surgeRate: kept }, held: kept < wish ? { asked: wish, kept } : undefined }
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
  return {
    ...start(s, live), lip,
    surgeKind: others[Math.floor(random() * others.length)] ?? s.surgeKind,
    realSurges: near(.6, 1), realHeight: Math.round(20 * 22 ** random()),
    surgeSize: near(.7, 1.6), surgeRate: near(.6, 1.4), surgeEdge: near(.3, 1.8), surgeTail: near(.6, 2.2),
    surgeWidth: seldom('surgeWidth', .5, 2.4), surgeBetween: seldom('surgeBetween', .2, 1),
    surgeBreak: seldom('surgeBreak', .2, .7), surgeSway: seldom('surgeSway', .2, .8),
  }
}
