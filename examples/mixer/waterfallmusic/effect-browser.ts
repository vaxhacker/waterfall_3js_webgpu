import { html } from 'lit'
import type { EffectPicker } from '@waterfallsim/studio/ui/effect-rack'
import { effectNames } from '@waterfallsim/studio/ui/rack-add'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import {
  deviceKeys,
  insertOwners,
  localPatch,
  type DeviceKey,
} from '@waterfallsim/studio/scene/insert-design'
import { eqPresets } from '@waterfallsim/sdk/audio/eq/presets'
import { gatePresets } from '@waterfallsim/studio/scene/gate-design'
import { gluePresets } from '@waterfallsim/studio/scene/glue-design'
import { holePresets } from '@waterfallsim/studio/scene/blkhole-design'
import { ventPresets } from '@waterfallsim/studio/scene/fumarole-design'
import { flightPresets } from '@waterfallsim/studio/scene/flight-design'
import { rotorPresets } from '@waterfallsim/studio/scene/rotor-design'
import { warmPresets } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { undertowPresets } from '@waterfallsim/studio/scene/undertow-design'
import { spacePresets } from '@waterfallsim/studio/scene/space-design'
import { mistbankPresets } from '@waterfallsim/studio/scene/mistbank-design'
import { riptidePresets } from '@waterfallsim/studio/scene/riptide-design'
import { converterPresets } from '@waterfallsim/studio/scene/converter-design'
import { reverbPresets } from '@waterfallsim/studio/scene/reverb-design'
import { areaPresets } from '@waterfallsim/studio/scene/environmental-design'
import { deckProgram } from '@waterfallsim/studio/scene/tape-address'
import { tapePresets } from '@waterfallsim/studio/scene/tape-design'
import { programSource, type Entry } from '@waterfallmusic/sdk/browser'
import { controls } from '@waterfallsim/studio/scene/settings'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

const families: Record<string, readonly RackEffect[]> = {
  Dynamics: ['Glue', 'Gate', 'Peak'],
  'Space & delay': ['Reverb', 'BLKH0LE', 'MISTBANK', 'SPACEDUB', 'Dotted', 'Trails', 'Spectrum'],
  'Tone & movement': ['EQ', 'EQ+', 'Comb', 'TURBULENCE', 'ROT0R'],
  'Drive & color': [
    'Drive',
    'Tape',
    'Converter',
    'AUDIOWARMER',
    'Wavefolder',
    'RIPTIDE',
    'UNDERTOW',
    'FUMAR0LE',
  ],
}
type Program = { name: string; patch: Partial<Record<DeviceKey, number>> }
const entries = (bank: Record<string, Program['patch']>) =>
  Object.entries(bank).map(([name, patch]) => ({ name, patch }))
const programs: Partial<Record<RackEffect, readonly Program[]>> = {
  EQ: eqPresets('audio'),
  Glue: gluePresets,
  Converter: converterPresets,
  Reverb: entries({ ...reverbPresets, ...areaPresets }),
  Gate: entries(gatePresets),
  BLKH0LE: entries(holePresets),
  FUMAR0LE: entries(ventPresets),
  AUDIOWARMER: entries(warmPresets),
  RIPTIDE: entries(riptidePresets),
  UNDERTOW: entries(undertowPresets),
  MISTBANK: entries(mistbankPresets),
  TURBULENCE: entries(flightPresets),
  ROT0R: entries(rotorPresets),
  Comb: entries(spacePresets.Comb),
  SPACEDUB: entries(spacePresets.SPACEDUB),
}
// Store canonical device keys. Moving the preset between channels must
// never copy the destination, fader or other effects on the original strip.
const fields = new Map<RackEffect, DeviceKey[]>()
for (const { id, device, key } of insertOwners.values()) {
  if (id !== 'Master') continue
  const list = fields.get(device) ?? []
  list.push(key)
  fields.set(device, list)
}
const banks = new Map<RackEffect, ReturnType<typeof programSource>>()
function effectBank(id: RackEffect) {
  if (!fields.has(id)) return
  if (!banks.has(id)) {
    const keys = deviceKeys('Master')
    const factory =
      id === 'Tape'
        ? tapePresets.map(({ name, patch }) => ({ name, patch: deckProgram('Master', patch) }))
        : (programs[id] ?? [])
    const recipes = factory.map(({ name, patch }) => ({ name, read: () => patch as Patch }))
    banks.set(
      id,
      programSource('insert.' + id, effectNames[id], recipes, data => {
        const patch: Patch = {}
        for (const key of fields.get(id)!) {
          const v = (data as Patch)?.[key]
          if (v === undefined && key === 'audioTapeMix') continue
          const [, min, max, step] = controls[keys[key]]
          if (
            typeof v !== 'number' ||
            !Number.isFinite(v) ||
            v < min ||
            v > max ||
            (step === 1 && !Number.isInteger(v))
          )
            throw Error('Invalid ' + effectNames[id] + ' preset')
          patch[key] = v
        }
        return patch
      }),
    )
  }
  return banks.get(id)
}

export const effectBrowser: EffectPicker = (track, destination, effects, preview, add) => {
  const catalog = (): Entry[] =>
    effects.map(id => {
      const family = Object.keys(families).find(key => families[key]!.includes(id)) ?? 'Other'
      const programs = effectBank(id)?.programs() ?? []
      return {
        id,
        title: effectNames[id],
        family,
        help: id,
        programs,
        preview: () => preview(id),
        add: i => add(id, i === undefined ? undefined : localPatch(track, programs[i]!.read())),
      }
    })
  return html`<music-device-browser caption="Add Effect" .destination=${destination} .catalog=${catalog}></music-device-browser>`
}

effectBrowser.programs = (track, device, settings, apply) => {
  const source = effectBank(device)
  if (!source) return
  const keys = deviceKeys(track)
  const patch: Patch = {}
  for (const key of fields.get(device)!) {
    const address = keys[key]
    if (address) patch[key] = settings[address]
  }
  return html`<music-programs .source=${source} .patch=${patch}
    .apply=${(values: Patch) => apply(localPatch(track, values))}></music-programs>`
}
