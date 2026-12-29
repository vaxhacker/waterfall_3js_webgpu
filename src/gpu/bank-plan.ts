import { machineExcavated } from '@waterfallsim/studio/scene/machines'
import { poolAxis, poolHead } from '@waterfallsim/studio/scene/resort'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Footprint } from '@waterfallsim/studio/graphics/bank-space'
import { poolSite } from '@waterfallsim/studio/graphics/pool-site'
import { courtPlan } from '@waterfallsim/studio/graphics/court-plan'

// Tall canes can cross a side stream several metres above dry ground.
// Allow for the crown and its sway from lip to plunge. Live wind, flow
// and outlet switches must never move the planting line.
const freeFall: Footprint = { axis: poolAxis, width: 4.45, start: poolHead - 0.64, end: 0.65 }
const none: readonly Footprint[] = []

/** Resolve once before emitting vertices. A fitted room or deck takes
 * precedence over the original buildings. A channel replaces the bank.
 * Keep the hearth and altar foundations inside a ruined court. */
export function bankPlan(s: Settings) {
  const channel = s.cityBasin > 0 || s.citySluice > 0
  const cutBank = channel || machineExcavated(s)
  const site = poolSite(s)
  const court = cutBank || site ? undefined : courtPlan(s)
  const fixed = site && !cutBank ? [site] : none
  const natural = court?.cuts ?? fixed
  const falls = s.riverEnabled || s.region === 'Power station' ? undefined : freeFall
  return { channel, cutBank, site, court, fixed, natural, falls }
}
export type BankPlan = ReturnType<typeof bankPlan>
