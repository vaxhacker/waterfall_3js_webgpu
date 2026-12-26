import { sceneBase } from './scene-base'
import { settingGroup } from './setting-group'
import type { Settings } from './settings'

export const rivers = ['Forest river', 'Tiled canal', 'Industrial canal', 'Underground river', 'Aqueduct', 'Liminal corridor'] as const
export const entrances = ['Rock ledge', 'Concrete spillway', 'Steel floodgate', 'Round tunnel', 'Roman arch', 'Drain pipes', 'Infinity edge', 'Open air'] as const
export const destinations = ['Gorge', 'Riveria', 'Liminal Spaces', 'Lake', 'Industrial basin', 'Flooded ruins', 'Cavern'] as const
export const waterwaySettings = settingGroup({
  lock: 'Falls & river',
  words: 'waterway headworks source entrance match river canal',
  choices: {
    waterwaySource: ['Match', 'Upstream style', ['Match', ...rivers], 'Match the destination or choose the banks of the upstream river. Direct feed hides the river.'],
    waterwayEntry: ['Match', 'Waterfall entrance', ['Match', ...entrances], 'Match the destination or choose the structure at the lip of the waterfall.'],
  },
})

type Destination = typeof destinations[number]
type River = typeof rivers[number]
type Entrance = typeof entrances[number]
export interface Route {
  source: Settings['waterwaySource'] | 'Hidden'
  entry: Settings['waterwayEntry']
  destination: Destination
  fit?: 'room' | 'banks'
}
const pairs: Record<Destination, [River, Entrance]> = {
  Gorge: ['Forest river', 'Rock ledge'],
  Riveria: ['Tiled canal', 'Infinity edge'],
  'Liminal Spaces': ['Liminal corridor', 'Concrete spillway'],
  Lake: ['Forest river', 'Open air'],
  'Industrial basin': ['Industrial canal', 'Steel floodgate'],
  'Flooded ruins': ['Aqueduct', 'Roman arch'],
  Cavern: ['Underground river', 'Round tunnel'],
}

// The existing editors own the receiving basin. Read them directly so loading
// a scene, changing region or bypassing an instrument can't leave a stale pick.
export function destination(s: Settings): Destination {
  if (s.hallBays && !s.hallBypass) return 'Liminal Spaces'
  if (s.resortEnabled) return s.resortRail > 0 && !s.resortShades ? 'Industrial basin' : 'Riveria'
  if (s.region === 'Lake cliff') return 'Lake'
  if (s.region === 'Ancient ruins') return 'Flooded ruins'
  if (s.region === 'Cavern') return 'Cavern'
  return 'Gorge'
}
export function route(s: Settings): Route {
  const to = destination(s)
  const r: Route = { source: s.riverEnabled ? s.waterwaySource : 'Hidden', entry: s.waterwayEntry, destination: to }
  // Fitting a room or pool leaves the original river and its rock ledge in place.
  if (sceneBase(s) === 'landscape' && (to === 'Liminal Spaces' || s.resortEnabled))
    r.fit = to === 'Liminal Spaces' && s.hallCut === 1 ? 'room' : 'banks'
  return r
}
export function match(r: Route) {
  const [source, entry] = r.fit ? pairs.Gorge : pairs[r.destination]
  return { source: r.source === 'Match' ? source : r.source, entry: r.entry === 'Match' ? entry : r.entry, destination: r.destination }
}
export function routePatch(s: Settings, changes: Partial<Route>): Partial<Settings> {
  const patch: Partial<Settings> = {}
  if (changes.source) {
    patch.riverEnabled = changes.source !== 'Hidden'
    if (changes.source !== 'Hidden') patch.waterwaySource = changes.source
  }
  if (changes.entry) patch.waterwayEntry = changes.entry
  const to = changes.destination
  if (!to) return patch
  patch.hallBypass = to !== 'Liminal Spaces'
  patch.resortEnabled = to === 'Riveria' || to === 'Industrial basin'
  if (to === 'Liminal Spaces') {
    patch.hallBays = s.hallBays || 7
    patch.hallCut = changes.fit === 'room' ? 1 : changes.fit === 'banks' ? 0 : 2
  } else if (patch.resortEnabled) {
    patch.resortReplace = changes.fit === 'banks' ? 0 : 1
    const industrial = s.resortRail > 0 && !s.resortShades
    if ((to === 'Industrial basin') !== industrial) Object.assign(patch, industrial
      ? { resortRail: 0, resortShades: 5, resortConcrete: 0, resortRust: 3 }
      : { resortRail: 1.1, resortShades: 0, resortConcrete: 96, resortRust: 46 })
  } else {
    patch.region = to === 'Lake' ? 'Lake cliff' : to === 'Cavern' ? 'Cavern' :
      to === 'Flooded ruins' ? 'Ancient ruins' : ['Cedar ravine', 'Redwall canyon', 'Basalt needles', 'Bamboo grove'].includes(s.region) ? s.region : 'Cedar ravine'
    patch.cityBasin = patch.citySluice = 0
  }
  return patch
}

// The seven recipes are not an exhaustive list of the world's landscapes.
// Never mark a different region as the already selected Gorge button.
export function basinName(s: Settings) {
  const basin = destination(s)
  if (basin !== 'Gorge') return basin
  if (s.cityBasin) return 'City basin'
  return s.region === 'Cedar ravine' ? basin : s.region
}

// Changing just the basin keeps the two choices visible above it. Older
// scenes can still follow a basin automatically outside this explicit edit.
export function basinPatch(s: Settings, to: Destination): Partial<Settings> {
  if (to === basinName(s)) return {}
  const change = routePatch(s, { destination: to })
  if (to === 'Gorge') change.region = 'Cedar ravine'
  // A forest above a built room otherwise becomes a strip of artificial
  // trees. Fit the structure to the existing landscape to keep its ground.
  if (match(route(s)).source === 'Forest river' && sceneBase(s) === 'landscape') {
    if (to === 'Liminal Spaces') change.hallCut = 1
    if (change.resortEnabled) change.resortReplace = 0
  }
  const before = match(route(s)), after = match(route({ ...s, ...change }))
  if (before.source !== 'Hidden' && before.source !== after.source) change.waterwaySource = before.source
  if (s.riverEnabled && before.entry !== after.entry) change.waterwayEntry = before.entry
  return change
}
