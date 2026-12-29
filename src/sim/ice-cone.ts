/**
 * The ice of a fall in deep winter: the column around the water, the cone of
 * frozen spray and the icicles on the rock, and how they come and go.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

/** A fall in deep winter. All four start off, and how far the ice has come is
 * always the frozen fraction, which the cold hours already move. */
export const iceCone = defineDials({
  iceColumn: [0, 'Ice column', 0, 1, .01, '×',
    'Build a hollow column of joined icicles around the falls. The water keeps running inside. It grows with Frozen fraction and Cold exposure.'],
  iceCone: [0, 'Frozen spray', 0, 1, .01, '×',
    'Pile up the spray that freezes under the falls. At full height the cone reaches most of the way to the lip. It grows with Frozen fraction and Cold exposure.'],
  iceConeWidth: [1, 'Cone width', .5, 2, .01, '×',
    'Spread the cone of frozen spray, or keep it steep and narrow. Needs Frozen spray.'],
  iceSeeps: [0, 'Rock icicles', 0, 1, .01, '×',
    'Hang rows of thick icicles where water seeps out of the rock beside the falls.'],
})
export const iceSettings = settingGroup({ lock: 'Liquid', dials: iceCone })

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const mix = (a: number, b: number, f: number) => a + (b - a) * f
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))

/** Lava and liquid metal don't freeze. A quarter of either keeps all ice away. */
const heat = (s: Settings) => clamp(4 * (shareOf(s, 'Magma') + shareOf(s, 'Liquid metal')))

export const iceBlocked = (s: Settings) => heat(s) < 1 ? undefined : 'Lava and liquid metal don’t freeze.'
export const hasIceCone = (s: Settings) => (s.iceColumn > 0 || s.iceCone > 0 || s.iceSeeps > 0) && heat(s) < 1

// A scene on its way into another one keeps the ice it grew. That ice melts
// while the water bends towards the other scene, so it is never built again
// on the way and never stands beside its falls.
interface Turn { ice: Settings; other: Settings; way: number; left: number }
const turns = new WeakMap<Settings, Turn>()
const made: readonly Parameter[] = ['freeze', 'airTemp', 'iceHours', 'iceGrowth', 'iceGlaze', 'iceRidge', 'icicles', 'frost', 'wind',
  ...Object.keys(iceCone.defaults) as (keyof typeof iceCone.defaults)[]]
/** `way` is how far the water of `own` has come towards `other`, 0 to 1. */
export function turnIce(frame: Settings, own: Settings, other: Settings, way: number, water: ReadonlySet<Parameter>) {
  if (!hasIceCone(own) && !hasIceCone(other)) return
  const alike = own.region === other.region && own.waterfallShape === other.waterfallShape && own.riverEnabled === other.riverEnabled
    && made.every((key) => own[key] === other[key]) && [...water].every((key) => own[key] === other[key])
  turns.set(frame, { ice: own, other, way, left: alike ? 1 : 1 - ease(way / .18) })
}
/** A blend that is kept grows ice of its own. */
export const settleIce = (s: Settings) => void turns.delete(s)

// How far the ice around the water has come, for frames whose water runs on
// inside it. The frame's own frozen fraction is then what the water itself
// has lost, so everything that reads it keeps the falls moving. The waves of
// the pool are kept beside it, because ice calms them.
interface Grown {
  /** What there is to see, 0 to 1: all that froze, less what has melted. */
  age: number
  full: number
  left: number
  column: number
  freeze: number
  ripple: number
}
const grown = new WeakMap<Settings, Grown>()
export function carryIce(source: Settings, copy: Settings) {
  const kept = grown.get(source), turn = turns.get(source)
  if (kept) grown.set(copy, kept)
  if (turn) turns.set(copy, turn)
}
/** Before the clock is read: what the ice clock itself left in this frame. */
export function thawFrame(s: Settings) {
  const kept = grown.get(s)
  if (kept) Object.assign(s, { freeze: kept.freeze, ripple: kept.ripple })
}
/** The share of the pool that has frozen over, 0 to 1. */
export const poolCover = (s: Settings, age: number) =>
  s.iceGlaze * ease((age - .12) / .78) * clamp(4 * Math.max(s.iceColumn, s.iceCone))
/** What an ice reading shows: the ice itself, also where a column keeps the
 * water inside it liquid. */
export function iceShown(s: Settings): Settings {
  const kept = grown.get(s)
  return kept ? { ...s, freeze: 100 * kept.age } : s
}

/** After it: the column takes the ice, and the water inside stays liquid. What
 * is left open on the pool lies calm between its banks. `clock` reads the
 * frozen fraction of a scene that isn't this frame.
 * Only call on a private frame copy. */
export function shelterWater(s: Settings, clock: (own: Settings) => number) {
  const turn = turns.get(s), of = turn?.ice ?? s
  if (!hasIceCone(of) && !(turn && hasIceCone(turn.other))) return void grown.delete(s)
  const cool = 1 - heat(s), left = cool * (turn?.left ?? 1), full = turn && hasIceCone(of) ? clock(of) : s.freeze
  const age = full / 100 * left, column = hasIceCone(of) ? of.iceColumn * cool : 0
  grown.set(s, { age, full: full / 100, left, column, freeze: s.freeze, ripple: s.ripple })
  if (hasIceCone(of)) s.ripple *= 1 - .97 * clamp(1.1 * poolCover(of, age))
  const liquid = (own: Settings) => clock(own) * (1 - (hasIceCone(own) ? own.iceColumn : 0))
  s.freeze = turn ? mix(liquid(of), liquid(turn.other), turn.way) : s.freeze * (1 - column)
}
/** How much of the daylight the column keeps from the water inside, 0 to 1. */
export function iceShelter(s: Settings) {
  const column = grown.get(s)?.column ?? (hasIceCone(s) ? s.iceColumn : 0)
  return column > 0 ? column * clamp((iceAge(s) - .2) / .6) : 0
}
/** The ice clock, 0 to 1. */
export const iceAge = (s: Settings) => clamp(grown.get(s)?.age ?? s.freeze / 100)
/** What to build and draw: the scene the ice belongs to, how far it froze, and
 * how much of that has not melted. */
export function iceNow(s: Settings) {
  const kept = grown.get(s)
  return { ice: turns.get(s)?.ice ?? s, full: clamp(kept?.full ?? s.freeze / 100), left: kept?.left ?? 1 }
}
