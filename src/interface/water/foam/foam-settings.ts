import { shareOf } from '../../../simulation/water/liquids/liquid-mix'
import { controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import { foamKeys } from '../../../simulation/water/whitewater/whitewater'

/** Everything about the bubbles that float on the pool. The falling sheet,
 * its plume and its spray belong to WHITEWATER. */
export const foamAppKeys = ['foam', ...foamKeys, 'shoreFoam'] as const satisfies readonly Parameter[]
export type FoamKey = typeof foamAppKeys[number]

/** One page, the most used first. */
export const foamGroups: readonly { title: string; keys: readonly FoamKey[] }[] = [
  { title: 'The raft', keys: ['foam', 'foamLife', 'foamDrift', 'foamCell'] },
  { title: 'At the shore', keys: ['shoreFoam', 'foamCoast'] },
  { title: 'Shape and holes', keys: ['foamVeins', 'foamRaft', 'foamCurl', 'foamLace', 'foamCluster', 'foamShear', 'foamRise'] },
  { title: 'New bubbles', keys: ['foamFeed', 'foamBurst', 'foamBreak', 'foamRenew', 'foamJets', 'foamImpact', 'foamChop'] },
  { title: 'Bubbles and draining', keys: ['foamFilm', 'foamDrain', 'foamSort', 'foamPores', 'foamThickness', 'foamSpread', 'foamGrowth', 'foamStretch'] },
  { title: 'Light in the foam', keys: ['foamScatter', 'foamGlint', 'foamWall', 'foamShade', 'foamUnder', 'foamCool'] },
]

/** These work through the bubble film, so they rest while it is at zero.
 * Air entrainment and Splash entrainment feed the pool either way. */
const filmed: ReadonlySet<Parameter> = new Set<Parameter>([
  'foamCoast', 'foamLace', 'foamCluster', 'foamShear', 'foamRise', 'foamBreak', 'foamRenew', 'foamJets', 'foamImpact', 'foamChop', 'foamDrain', 'foamSort', 'foamPores',
  'foamThickness', 'foamSpread', 'foamGrowth', 'foamStretch', 'foamCell', 'foamScatter', 'foamGlint', 'foamWall', 'foamShade', 'foamUnder', 'foamCool',
])
/** The pool draws bubbles and rafts in water alone. Breaking crests whiten
 * any liquid. */
export const watery = (key: Parameter) => key === 'foamRaft' || key !== 'foamBreak' && filmed.has(key)
export const hasBubbles = (s: Settings) => shareOf(s, 'Water') > 0
export const stopped = (s: Settings) => s.flow <= 0 || s.fallDirection <= 0 || s.freeze >= 100
/** Why the pool shows no foam, or none of the bubbles. */
export function foamNote(s: Settings) {
  if (s.foam <= 0) return 'Foam is at 0%. Raise it to see bubbles.'
  if (stopped(s)) return s.freeze >= 100 ? 'The falls are frozen, so no new foam forms.' : 'The falls are stopped, so no new foam forms.'
  if (!hasBubbles(s)) return 'Only water has bubbles.'
  if (s.foamFilm <= 0) return 'Surface foam is at 0, so the bubbles merge into plain white.'
  return ''
}
export function foamIdle(s: Settings, key: Parameter) {
  if (s.foam <= 0 && key !== 'foam') return 'Foam is at 0%'
  if (!hasBubbles(s) && watery(key)) return 'Only water has bubbles'
  if (s.foamFilm <= 0 && filmed.has(key)) return 'Surface foam is at 0'
  return undefined
}

/** The picture is 600 by 330. Its water stands at 215. */
export const slice = { width: 600, height: 330, water: 215, from: 40 } as const
const [, shortest, longest] = controls.foamLife, [, finest] = controls.foamCell

/** Where a lifetime ends the raft, in picture units, and back. */
export const raftLength = (life: number) => 70 + 400 * Math.log(life / shortest) / Math.log(longest / shortest)
export const lifeAt = (length: number) => shortest * (longest / shortest) ** ((length - 70) / 400)
/** Half the width of a fresh bubble in the picture, for its real size in millimeters. */
export const bubbleRadius = (cell: number) => 2.6 * (cell / finest) ** .55
export const cellAt = (radius: number) => finest * (radius / 2.6) ** (1 / .55)
/** Width and height of a cell, and how far it leans for each unit up. */
export function cellSize(s: Settings) {
  const size = 2 * bubbleRadius(s.foamCell), stretch = Math.sqrt(s.foamStretch)
  return [size * stretch, size / stretch, .2 * s.foamShear] as const
}
export const clusterSpan = (s: Settings) => 14 + 60 * s.foamCluster ** .6
export const landSpan = (s: Settings) => 55 + 70 * s.foamCluster ** .6
export const raftHeight = (foam: number) => .56 * foam
export const driftReach = (drift: number) => 26 + 50 * drift
