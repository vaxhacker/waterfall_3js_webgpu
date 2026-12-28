import { checkFollower, type Follower } from './route-envelope'
import { assignable } from './destinations'
import { editMapping, type MappingEdit, type Wiring } from './modulation'
import { firstSceneLane, isPictureLane, pictureTarget, scoreSource, sensorIndex } from './scene-signals'
import { controls, type Parameter, type Settings } from './settings'

// The destination owns four independent oscillator weights and one SC lane.
// A disabled route retains its last settings. No source-side copy to resync.
export function sidechainConnection(s: Wiring, key: Parameter) {
  return { key, lane: s.chainLanes[key] ?? 0 as const, amount: s.routeAmounts[key]?.[16] ?? 1, range: s.routeRanges[key]?.[16] }
}

function checkRoute(key: Parameter, bit: number) {
  if (!Object.hasOwn(controls, key) || !assignable(key)) throw Error('Invalid route destination')
  if (![1, 2, 4, 8, 16].includes(bit)) throw Error('Invalid route input')
}

// Live edits and saved scenes use the same checks. Zero means Combined
// in an editor and is represented by an absent lane in a saved scene.
export function checkLane(key: string, lane: number) {
  if (!Number.isInteger(lane) || lane < 0 ||
    (lane >= firstSceneLane && sensorIndex(lane) < 0 && !scoreSource(lane))) throw Error('Invalid sidechain lane')
  if (isPictureLane(lane) && !pictureTarget(key))
    throw Error('Invalid sidechain lane. Choose a visual control, water sound or effect for a color source.')
}

export function checkRange(key: Parameter, bit: number, range: Record<string, unknown>) {
  const [, low, high] = controls[key]
  const { min, max, scale, curve, sourceMin, sourceMax } = range
  const custom = Object.hasOwn(range, 'sourceMin') || Object.hasOwn(range, 'sourceMax')
  if (custom && (bit !== 16 || typeof sourceMin !== 'number' || typeof sourceMax !== 'number' ||
      !(0 <= sourceMin && sourceMin < sourceMax && sourceMax <= 100)))
    throw Error('Invalid sidechain source range')
  if (Object.keys(range).length !== (custom ? 6 : 4) ||
      typeof min !== 'number' || typeof max !== 'number' || typeof scale !== 'number' || typeof curve !== 'number' ||
      ![min, max, scale, curve].every(Number.isFinite) || min < low || max > high || min > max ||
      scale < 0 || scale > 100 || curve < .1 || curve > 5)
    throw Error('Invalid mapping range')
}

/** Bypass keeps the last timing on this destination, just like its range. */
export function editFollower(base: Pick<Settings, 'chainFollowers' | 'routes'>, key: Parameter, response: Follower) {
  checkRoute(key, 16)
  if (!((base.routes[key] ?? 0) & 16)) throw Error('Connect a sidechain first')
  checkFollower(response)
  return { chainFollowers: { ...base.chainFollowers, [key]: { ...response } } }
}

export function setConnection(base: Wiring, key: Parameter, bit: number, active: boolean) {
  checkRoute(key, bit)
  const routes = { ...base.routes }
  const mask = routes[key] ?? 0
  const result = active ? mask | bit : mask & ~bit
  if (result) routes[key] = result
  else delete routes[key]
  return { routes }
}

/** Validate when writing, never in the simulation loop. */
export function editRoute(base: Wiring, edit: MappingEdit) {
  const { key, bit, amount, range, lane } = edit
  checkRoute(key, bit)
  if (!Number.isFinite(amount) || Math.abs(amount) > 1) throw Error('Invalid route amount')
  if (bit === 16) checkLane(key, lane ?? base.chainLanes[key] ?? 0)
  if (range !== undefined && range !== null) checkRange(key, bit, range)
  return editMapping(base, range ? { ...edit, range: { ...range } } : edit)
}
