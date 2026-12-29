import { entryBays } from '@waterfallsim/studio/scene/hall-programs'
import { galleryOn, sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const rivers = ['Forest river', 'Tiled canal', 'Industrial canal', 'Underground river', 'Aqueduct', 'Liminal corridor'] as const
export const entrances = ['Rock ledge', 'Concrete spillway', 'Steel floodgate', 'Round tunnel', 'Roman arch', 'Drain pipes', 'Infinity edge', 'Open air'] as const
export const destinations = ['Gorge', 'Riveria', 'Liminal Spaces', 'Lake', 'Industrial basin', 'Flooded ruins', 'Cavern'] as const
export const waterwaySettings = settingGroup({
  lock: 'Falls & river',
  words: 'waterway headworks source entrance match river canal',
  choices: {
    waterwaySource: ['Match', 'Upstream style', ['Match', ...rivers], 'Match the surroundings or keep a channel style. Direct feed stores your choice without starting a river.'],
    waterwayEntry: ['Match', 'Waterfall entrance', ['Match', ...entrances], 'Match the intake or choose a structure at the lip. Works with or without a river.'],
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
  if (galleryOn(s)) return 'Liminal Spaces'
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
// Only an explicit recall of an old, complete combination selects a
// destination. Live controls change a single part of the existing site.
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
    patch.hallBays = s.hallBays || entryBays
    patch.hallCut = changes.fit === 'room' ? 1 : changes.fit === 'banks' ? 0 : 2
  } else if (patch.resortEnabled) {
    patch.resortReplace = changes.fit === 'banks' ? 0 : 1
    const industrial = s.resortRail > 0 && !s.resortShades
    if ((to === 'Industrial basin') !== industrial) Object.assign(patch, industrial
      ? { resortRail: 0, resortShades: 5, resortConcrete: 0, resortRust: 3 }
      : { resortRail: 1.1, resortShades: 0, resortConcrete: 96, resortRust: 46 })
  } else if (to !== 'Gorge') {
    patch.region = to === 'Lake' ? 'Lake cliff' : to === 'Cavern' ? 'Cavern' : 'Ancient ruins'
  }
  return patch
}
