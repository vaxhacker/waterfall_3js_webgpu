import { addChainRoutes } from './sidechain-presets'
import type { Settings } from './settings'

type Routes = Pick<Settings, 'routes' | 'routeAmounts' | 'routeRanges' | 'chainLanes'>
const key = 'audioMoodStrike'
const sc = 16
const impact = 12

/** Zero is Combined. Its saved representation is an absent lane. */
export function bellRoute(s: Routes) {
  const mask = s.routes[key] ?? 0
  const lane = s.chainLanes?.[key]
  const amount = s.routeAmounts?.[key]?.[sc]
  const range = s.routeRanges?.[key]?.[sc]
  const fresh = !mask && lane === undefined && !s.routeAmounts?.[key] && !s.routeRanges?.[key]
  return { on: !!(mask & sc), mask, lane: lane ?? (fresh ? impact : 0), amount, range, fresh }
}

/** A bare Combined connection has no lane or depth field. Remember its
 * implicit depth on disconnect, whichever editor removed the SC bit. */
export function bellWiring(s: Routes, routes: Routes['routes']): Partial<Routes> {
  const { on, lane, amount, range } = bellRoute(s)
  if (on && !((routes[key] ?? 0) & sc) && !lane && amount === undefined && range === undefined) {
    return { routes, routeAmounts: { ...s.routeAmounts, [key]: { ...s.routeAmounts?.[key], [sc]: 1 } } }
  }
  return { routes }
}

/** The named switch offers Impact on first use. The ordinary SC socket
 * still starts at Combined, just like every other destination. */
export function toggleBell(s: Routes): Partial<Routes> {
  const { mask, fresh } = bellRoute(s)
  if (fresh) return addChainRoutes(s, { suggestions: { [key]: 1 }, lanes: { [key]: impact } })
  const routes = { ...s.routes }
  const next = mask ^ sc
  if (next) routes[key] = next
  else delete routes[key]
  return bellWiring(s, routes)
}
