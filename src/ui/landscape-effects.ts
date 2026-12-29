import { warmPresets } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { converterPresets } from '@waterfallsim/studio/scene/converter-design'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { flightPresets } from '@waterfallsim/studio/scene/flight-design'
import { ventPresets } from '@waterfallsim/studio/scene/fumarole-design'
import { deviceKeys, localPatch, trackName, type DeviceKey } from '@waterfallsim/studio/scene/insert-design'
import { automated } from '@waterfallsim/studio/scene/macros'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { reverbPresets } from '@waterfallsim/studio/scene/reverb-design'
import { editRoute } from '@waterfallsim/studio/scene/routing'
import { sceneSensors } from '@waterfallsim/studio/scene/scene-detectors'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { spacePresets } from '@waterfallsim/studio/scene/space-design'
import type { Bus } from '@waterfallsim/studio/scene/strip-catalog'
import { tapePatch, tapePresets } from '@waterfallsim/studio/scene/tape-design'
import type { Recipe } from '@waterfallsim/studio/ui/recipes'

type Gesture = readonly [
  key: DeviceKey, sensor: (typeof sceneSensors)[number]['name'], signal: 'level' | 'trigger',
  from: number, to: number, curve?: number,
]

/** A landscape adds inserts to one named source. Keep controls that a player
 * has already connected, even when a saved SC connection is switched off. */
function protectedDial(s: Settings, key: Parameter) {
  return automated(s, key) || s.routeAmounts[key] || s.routeRanges[key] || s.chainLanes[key] ||
    s.macroMap.some(slot => slot.targets.some(t => t.key === key)) ||
    (s.octopus.targets.length && (s.octopus.source === key || s.octopus.targets.some(t => t.key === key)))
}

function program(track: Bus, title: string, description: string, effects: readonly RackEffect[],
  design: Partial<Record<DeviceKey, number>>, gestures: readonly Gesture[]): Recipe {
  const keys = deviceKeys(track)
  const wires = gestures.map(([field, name, signal, from, to, curve = 1]) => {
    const lane = sceneSensors.find(row => row.name === name)![signal]
    return { key: keys[field], lane, bit: 16, amount: from > to ? -1 : 1,
      range: { min: Math.min(from, to), max: Math.max(from, to), scale: 1, curve } }
  })
  const patch = localPatch(track, design)
  for (const [field, , , from] of gestures) patch[keys[field]] = from
  const fields = Object.keys(patch) as (keyof typeof patch)[]
  return {
    name: trackName(track) + ' · ' + title, group: 'Landscape effects', partial: true,
    description: description + ' Adds missing effects at the end. Keeps existing connections and source levels.',
    patch,
    matches(s) {
      const order = rackOrder(s, track)
      return effects.every(id => order.includes(id)) && fields.every(key => s[key] === patch[key]) &&
        wires.every(({ key, lane, amount, range }) => {
          const v = s.routeRanges[key]?.[16]
          // A learned input window can turn a breeze into the full
          // movement even when the destination marks are unchanged.
          // These programs use the whole source and keep custom wiring
          // on recall. Only light the name for the original connection.
          if (v && ('sourceMin' in v || 'sourceMax' in v)) return false
          return !!((s.routes[key] ?? 0) & 16) && s.chainLanes[key] === lane && s.routeAmounts[key]?.[16] === amount &&
            v?.min === range.min && v.max === range.max && v.curve === range.curve && v.scale === range.scale
        })
    },
    resolve(s) {
      const order = rackOrder(s, track)
      const add = effects.filter(id => !order.includes(id))
      const changes: Partial<Settings> = {}
      if (add.length) changes.effectChains = { ...s.effectChains, [track]: [...order, ...add] }
      for (const key of fields) {
        const value = patch[key]
        if (value !== undefined && s[key] !== value && !protectedDial(s, key)) changes[key] = value
      }
      let routes = s.routes, routeRanges = s.routeRanges, routeAmounts = s.routeAmounts, chainLanes = s.chainLanes
      for (const wire of wires) {
        if (protectedDial(s, wire.key)) continue
        const next = editRoute({ routes, routeRanges, routeAmounts, chainLanes }, wire)
        routes = next.routes
        routeRanges = next.routeRanges
        routeAmounts = next.routeAmounts
        chainLanes = next.chainLanes ?? chainLanes
      }
      if (routes !== s.routes) Object.assign(changes, { routes, routeRanges, routeAmounts, chainLanes })
      return changes
    },
  }
}

export const landscapeEffects = [
  program('Falls', 'Wind coast', 'Wind opens the step pattern in TURBULENCE. Spray lifts its filter.', ['TURBULENCE'],
    { ...flightPresets['Low flight'], audioFlightBypass: 0, audioFlightDrive: 8 },
    [['audioFlightMix', 'Wind', 'level', 8, 37], ['audioFlightCutoff', 'Spray', 'level', 1800, 6200]]),
  program('Synth', 'Skipping stones', 'Each impact drives the SPACEDUB record valve. The crest brings back the echoes.',
    ['SPACEDUB'], { ...spacePresets.SPACEDUB['Reel · Crossing'], audioDubBypass: 0, audioDubCut: 0, audioEchoFeedback: 40 },
    [['audioEchoTubePre', 'Impact', 'trigger', 3, 15], ['audioDubMix', 'Crest', 'level', 12, 28]]),
  program('Drums', 'Tin rain', 'Rain lowers the Bitcrusher clock. Each strike brings the coded signal forward.',
    ['Converter'], { ...converterPresets.find(p => p.name === 'Canopy')!.patch, audioConverterBypass: 0 },
    [['audioConverterMix', 'Rain', 'trigger', 8, 48], ['audioConverterWideHz', 'Rain', 'level', 18000, 4300]]),
  program('Drone', 'Storm canyon', 'Rain darkens Clock hall. A lightning strike brings the hall forward.', ['Reverb'],
    { ...reverbPresets['Hall at dusk'], audioReverbBypass: 0 },
    [['audioTankDark', 'Rain', 'level', 32, 76], ['audioReverbMix', 'Lightning', 'trigger', 12, 43]]),
  program('Fire', 'Night embers', 'Fire warms Studio 15 in AUDIOWARMER. A fresh flare bends only the high band.',
    ['AUDIOWARMER'], { ...warmPresets['Steady current'], audioWarmModel: 1, audioWarmStock: 1,
      audioWarmFlux: 45, audioWarmMix: 50, audioWarmBypass: 0 },
    [['audioWarmDrive', 'Fire', 'level', 6, 18], ['audioWarmHighBend', 'Fire', 'trigger', 2, 11]]),
  program('Grains', 'Mineral veil', 'Impact opens FUMAR0LE. Dye in the pool fades a bright impulse into Steel plate.',
    ['FUMAR0LE', 'Reverb'], { ...ventPresets['Slow window'], audioVentMix: 62, audioVentBypass: 0,
      ...reverbPresets['Steel mist'], audioReverbMix: 24, audioReverbBypass: 0 },
    [['audioVentHzB', 'Impact', 'level', 950, 4700], ['audioTankBlend', 'Pigment', 'level', 15, 100]]),
  program('Bells', 'High water', 'The crest drives Tape. Sudden spray reveals the spring response behind each note.',
    ['Tape', 'Reverb'], { ...tapePatch('Tape', tapePresets.find(p => p.name === 'Valve reel')!.patch),
      ...reverbPresets['Spring runoff'], audioReverbBypass: 0 },
    [['audioTapeTubePre', 'Crest', 'level', 4, 17], ['audioReverbMix', 'Spray', 'trigger', 9, 38]]),
  program('Rings', 'Rock garden', 'Enable Wet patterns. Coverage lengthens Gated bloom and new growth slows the attack.',
    ['Reverb'], { ...reverbPresets['Flash flood'], audioReverbMix: 37, audioReverbBypass: 0 },
    [['audioTankDecay', 'Pattern', 'level', .6, 3.4], ['audioTankMotion', 'Pattern', 'trigger', 8, 83]]),
]
