import { octopusLimit } from '@waterfallsim/studio/scene/octopus'
import { emptyOctopus } from '@waterfallsim/studio/scene/octopus-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import {
  contributing,
  emptyMix,
  mixSource,
  type MixLane,
  type SignalMix,
} from '@waterfallsim/studio/scene/signal-mix'
import type { Placement } from '@waterfallmusic/sdk/owners'
import type { MusicProject } from '@waterfallmusic/sdk/project'

export const studioModulators = ['lfo', 'sensor', 'octopus'] as const
export const studioKey = (id: string) => `studio:${id}`
const keys = new Set(studioModulators.map(studioKey))
export const studioModulator = (key: string) => keys.has(key)

const lfos = 15
const sensor = 16
const inputs = (key: string) => (key === 'studio:lfo' ? lfos : key === 'studio:sensor' ? sensor : 0)
const inputOf = (lane: MixLane) => (lane === 'Manual' ? 0 : typeof lane === 'number' ? sensor : lfos)

export function studioActive({ routes, octopus }: Settings, key: string) {
  if (key === 'studio:octopus') return !!octopus.targets.length
  const mask = inputs(key)
  if (Object.values(routes).some(value => (value ?? 0) & mask)) return true
  const mix = octopus.mix
  return (
    !!octopus.targets.length &&
    !!mix &&
    !mix.bypass &&
    mix.sources.some(({ lane }, index) => contributing(mix, index) && (inputOf(lane) & mask) !== 0)
  )
}

// Sens0R already has a Studio bank. The other two have only a default.
export function modulationPrograms(id: string): { name: string; patch: Partial<Settings> }[] {
  if (id === 'lfo')
    return [
      { name: 'Slow tide', patch: { shapeA: 'Sine', syncA: true, divisionA: 16, depthA: 60 } },
      { name: 'Pulse', patch: { shapeA: 'Square', syncA: true, divisionA: 1, depthA: 100 } },
    ]
  if (id !== 'octopus') return []
  const blend = (mode: SignalMix['mode']) => ({
    octopus: { ...emptyOctopus, mix: { ...emptyMix, mode, sources: [mixSource('A'), mixSource('B')] } },
  })
  return [
    { name: 'Blend A and B', patch: blend('Mix') },
    { name: 'Multiply A and B', patch: blend('Multiply') },
  ]
}

const bits = [1, 2, 4, 8, 16]
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const destinations = (routes: Settings['routes']) => Object.keys(routes) as Parameter[]

function without(routes: Settings['routes'], mask: number) {
  const next: Settings['routes'] = {}
  for (const key of destinations(routes)) {
    const active = (routes[key] ?? 0) & ~mask
    if (active) next[key] = active
  }
  return next
}

// Octopus also has direct inputs. Solo overrides mute in the mixer. If the
// soloed input rests, keep all the other rows silent for this frame too.
function restMix(mix: SignalMix, mask: number): SignalMix {
  const rests = (lane: MixLane) => !!(inputOf(lane) & mask)
  const solo = mix.sources[mix.solo]
  const silent = solo && rests(solo.lane)
  const sources = mix.sources.map(row => (silent || rests(row.lane) ? { ...row, mute: true } : row))
  return { ...mix, sources, solo: silent ? -1 : mix.solo }
}

/** Only the graph given to a player changes. Editors and files see the
 * authored connections, including the amounts of resting routes. */
export function performancePatch(base: Settings, placed: readonly Placement[]): Settings {
  let mask = 0
  let octopus = base.octopus
  for (const row of placed) {
    if (!row.off) continue
    mask |= inputs(row.key)
    if (row.key === 'studio:octopus') octopus = emptyOctopus
  }
  if (!mask && octopus === base.octopus) return base
  if (mask && octopus.mix) octopus = { ...octopus, mix: restMix(octopus.mix, mask) }
  return { ...base, routes: mask ? without(base.routes, mask) : base.routes, octopus }
}

function unchanged(before: Settings, now: Settings, key: Parameter, bit: number) {
  return (
    before.routeAmounts[key]?.[bit] === now.routeAmounts[key]?.[bit] &&
    same(before.routeRanges[key]?.[bit], now.routeRanges[key]?.[bit]) &&
    (bit !== sensor || before.chainLanes[key] === now.chainLanes[key])
  )
}

function returningMix(before: SignalMix, resting: SignalMix, now: SignalMix): SignalMix {
  const unchanged = (i: number) => same(resting.sources[i], now.sources[i])
  const sources = now.sources.map((row, i) => (unchanged(i) ? (before.sources[i] ?? row) : row))
  const solo =
    now.solo === resting.solo && before.solo >= 0 && unchanged(before.solo) ? before.solo : now.solo
  return { ...now, sources, solo }
}

function returningRoutes(before: Settings, now: Settings, mask: number) {
  const routes: Settings['routes'] = {}
  for (const key of new Set([...destinations(before.routes), ...destinations(now.routes)])) {
    let active = now.routes[key] ?? 0
    const removed = (before.routes[key] ?? 0) & mask
    for (const bit of bits) if (removed & bit && unchanged(before, now, key, bit)) active |= bit
    if (active) routes[key] = active
  }
  return routes
}

/** Keep new arms in the order the player added them. Old arms must still
 * have the same input and a free socket at the destination. */
function detachArms(project: MusicProject) {
  const { octopus: before } = project.settings
  const tune = (octopus: Settings['octopus']) => project.tune({ octopus }, { keepClock: true })
  if (before.targets.length) tune({ ...before, targets: [] })
  return () => {
    const now = project.settings.octopus
    if (!before.targets.length || now.source !== before.source || !same(before.mix, now.mix)) return
    const targets = [...now.targets]
    for (const [index, arm] of before.targets.entries()) {
      if (targets.length >= octopusLimit) break
      if (!targets.some(other => other.key === arm.key)) targets.splice(index, 0, arm)
    }
    tune({ ...now, targets })
  }
}

/** Unplug only this source. As on the Studio face, switching a route off
 * leaves its weight, range and detector lane in the song. */
export function detachRoutes(project: MusicProject, key: string) {
  if (key === 'studio:octopus') return detachArms(project)
  const mask = inputs(key)
  const before = project.settings
  const mix = before.octopus.mix
  const resting = mix && restMix(mix, mask)
  const routes = without(before.routes, mask)
  if (same(routes, before.routes) && same(resting, mix)) return () => {}
  project.tune(
    { routes, ...(resting && { octopus: { ...before.octopus, mix: resting } }) },
    { keepClock: true },
  )
  return () => {
    const now = project.settings
    const patch: Partial<Settings> = { routes: returningRoutes(before, now, mask) }
    if (mix && resting && now.octopus.mix && now.octopus.source === before.octopus.source)
      patch.octopus = { ...now.octopus, mix: returningMix(mix, resting, now.octopus.mix) }
    project.tune(patch, { keepClock: true })
  }
}
