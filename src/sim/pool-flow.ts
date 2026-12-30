import { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { dyeCurrent } from '@waterfallsim/studio/scene/dye-current'
import { poolPatterns, waterLayers } from '@waterfallsim/studio/scene/layer-clocks'
import { fallTime } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { landingShape } from '@waterfallsim/studio/scene/landing-shape'

/** The current that the pool gives everything on it, in metres a second, and
 * where the falls land in it. It is the current of the dye and the foam. How
 * readily foam drifts and holds together belongs to the foam, so both are 1. */
export function poolFlow(s: Settings, transit: CascadeTransit, time: number, terrain?: Terrain) {
  const { velocity, land } = dyeCurrent(s, transit, time, { foamDrift: 1, foamFilm: 1 }, terrain)
  return { velocity, land }
}
export type PoolFlow = ReturnType<typeof poolFlow>

/** Falls that run evenly, for a picture without a scene behind it. */
export function evenTransit(s: Settings) {
  const transit = new CascadeTransit()
  transit.advance(s, 0, riverFlow(s), fallTime(s))
  return transit
}

const { wrinkles, crossWrinkles } = poolPatterns
/** What passes in a second of the wrinkles on the water, which are the small
 * eddies: two numbers for each of their two trains, in quarters of a metre, and
 * the turns of the clock that lets them bend around a whirlpool. */
export function wrinkleRates(s: Settings) {
  const { pool, current } = waterLayers(s, false).pixels
  const sum = (rates: Partial<Record<string, number>>) => Object.values(rates).reduce<number>((all, rate) => all + (rate ?? 0), 0)
  const still = 1 - s.freeze / 100, water = still * sum(pool), stream = still * sum(current)
  return [...[...wrinkles, ...crossWrinkles].map(([across, down]) => across * water + down * stream), water / 2]
}

/** The lip, where the falls begin, in metres. */
export const lip = { x: -.72, z: -3.14 } as const

/** Half the width of the falls, down from the lip at 0 to the pool at 1. */
export function fallsHalf(s: Settings) {
  const [half] = landingShape(s), spread = Math.max(.1, .94 + s.fallSpread)
  // When spread exceeds the floor, fall = 1 recovers the landing half-width. At
  // half flight only ¼ of the change in width has taken place.
  return (fall: number) => half * (.94 + fall * fall * s.fallSpread) / spread
}
/** How far jet turbulence scatters the threads of the falls, in metres for a
 * full swing of the noise, as in falls.wgsl. */
export function threadScatter(s: Settings) {
  const thick = Math.log10(1 + s.viscosity), ice = Math.sqrt(s.freeze / 100)
  // The square root puts half of the ice reduction at 25% freeze. At 100% the
  // factor is still 0.12, so this term alone never shuts the noise off.
  const swing = s.turbulence * s.fallFlutter * s.breakup * (1 - .88 * ice) / (1 + .64 * thick)
  return { across: (fall: number) => swing * (.17 + .99 * fall), down: (fall: number) => swing * (.26 + .48 * fall) }
}
