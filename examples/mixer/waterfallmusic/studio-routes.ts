// The four song-wide modulation apps, their factory programs and playback masks.
import { isEnvelope } from '@waterfallsim/studio/scene/envelope-lanes'
import { emptyOctopus } from '@waterfallsim/studio/scene/octopus-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { emptyMix, mixSource, type MixLane, type SignalMix } from '@waterfallsim/studio/scene/signal-mix'

export const studioModulators = ['lfo', 'sensor', 'envelopes', 'octopus'] as const
export type StudioModulator = (typeof studioModulators)[number]
export const studioKey = (id: string) => `studio:${id}`
/** The others are in WaterfallSim too, and its catalog has their names. */
export const envelopeTitle = 'Envelope Factory'

// Bits 0–3 of a route select A–D. Bit 4 is the SC socket, which takes one source.
const lfos = 15
const socket = 16

/** The app that makes a source. Octopus has the manual one itself. */
function maker(lane: MixLane): StudioModulator {
  if (lane === 'Manual') return 'octopus'
  if (typeof lane !== 'number') return 'lfo'
  return isEnvelope(lane) ? 'envelopes' : 'sensor'
}

// Sens0R already has a Studio bank, and the envelopes have one of their own. The
// other two have only a default.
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

function without({ routes, chainLanes }: Settings, off: readonly StudioModulator[]) {
  const next: Settings['routes'] = {}
  for (const key of destinations(routes)) {
    let active = routes[key] ?? 0
    if (off.includes('lfo')) active &= ~lfos
    if (off.includes(maker(chainLanes[key] ?? 0))) active &= ~socket
    if (active) next[key] = active
  }
  return next
}

// Octopus also has direct inputs. Solo overrides mute in the mixer. If the
// soloed input rests, keep all the other rows silent for this frame too.
function restMix(mix: SignalMix, off: readonly StudioModulator[]): SignalMix {
  const rests = (lane: MixLane) => off.includes(maker(lane))
  const solo = mix.sources[mix.solo]
  const silent = solo && rests(solo.lane)
  const sources = mix.sources.map(row => (silent || rests(row.lane) ? { ...row, mute: true } : row))
  return { ...mix, sources, solo: silent ? -1 : mix.solo }
}

/** The settings without the apps that are switched off. Only the graph given
 * to a player changes. Editors and files see the authored connections,
 * including the amounts of resting routes. */
export function performancePatch(base: Settings, off: readonly StudioModulator[]): Settings {
  const resting = off.some(id => id !== 'octopus')
  let octopus = off.includes('octopus') ? emptyOctopus : base.octopus
  if (!resting && octopus === base.octopus) return base
  if (resting && octopus.mix) octopus = { ...octopus, mix: restMix(octopus.mix, off) }
  return { ...base, routes: resting ? without(base, off) : base.routes, octopus }
}
