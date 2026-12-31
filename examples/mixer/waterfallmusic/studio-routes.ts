// The three song-wide modulation apps, their factory programs and playback masks.
import { emptyOctopus } from '@waterfallsim/studio/scene/octopus-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { emptyMix, mixSource, type MixLane, type SignalMix } from '@waterfallsim/studio/scene/signal-mix'

export const studioModulators = ['lfo', 'sensor', 'octopus'] as const
export type StudioModulator = (typeof studioModulators)[number]
export const studioKey = (id: string) => `studio:${id}`
/** Only an app's power is separate from its authored routes. */
export function checkedBypass(value: unknown): readonly StudioModulator[] {
  if (
    !Array.isArray(value) ||
    new Set(value).size !== value.length ||
    !value.every(id => studioModulators.includes(id))
  )
    throw TypeError('Invalid modulation app switches.')
  return Object.freeze(value.slice())
}

// Bits 0–3 select A–D. Bit 4 selects the detector.
const lfos = 15
const sensor = 16
const inputs = (key: string) => (key === 'lfo' ? lfos : key === 'sensor' ? sensor : 0)
const inputOf = (lane: MixLane) => (lane === 'Manual' ? 0 : typeof lane === 'number' ? sensor : lfos)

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
export function performancePatch(base: Settings, bypassed: readonly StudioModulator[]): Settings {
  let mask = 0
  let octopus = base.octopus
  for (const id of bypassed) {
    mask |= inputs(id)
    if (id === 'octopus') octopus = emptyOctopus
  }
  if (!mask && octopus === base.octopus) return base
  if (mask && octopus.mix) octopus = { ...octopus, mix: restMix(octopus.mix, mask) }
  return { ...base, routes: mask ? without(base.routes, mask) : base.routes, octopus }
}
