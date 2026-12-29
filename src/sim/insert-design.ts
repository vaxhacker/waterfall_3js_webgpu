import type { VintageBanks } from '@waterfallsim/studio/scene/vintage-effects'
import { outputEQAdvice, outputEQControls, outputEQDefaults, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'
import { isSpace, spaceLabels, spaceFields, spaceNames, spaceDefaults, spaceAdvice, spaceControls, type SpaceKey, type SpaceEffect } from '@waterfallsim/studio/scene/space-design'
import { blkhole, holeFields, type HoleKey } from '@waterfallsim/studio/scene/blkhole-design'
import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import blendDials from './config/inserts/reverb-blend.json'
import { fumarole, ventFields, type VentKey } from '@waterfallsim/studio/scene/fumarole-design'
import { audiowarmer, warmFields, type WarmKey } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { converter, savedConverterKeys, type ConverterDesign } from '@waterfallsim/studio/scene/converter-design'
import { color, colorFields, colorLabels, colorNames, isColor, type ColorEffect, type ColorKey } from '@waterfallsim/studio/scene/color-catalog'
import { riptide, riptideFields } from '@waterfallsim/studio/scene/riptide-design'
import { mistbank, mistbankFields } from '@waterfallsim/studio/scene/mistbank-design'
import { undertow, undertowFields, type UndertowKey } from '@waterfallsim/studio/scene/undertow-design'
import { gate, gateFields, type GateKey } from '@waterfallsim/studio/scene/gate-design'
import { glue, type GlueDesign } from '@waterfallsim/studio/scene/glue-design'
import { reverbDefaults, reverbControls, reverbAdvice } from '@waterfallsim/studio/scene/reverb-design'
import { tape, tapeLane, tapeReturns, type TapeDesign, type TapeHead, type TapeReturn } from '@waterfallsim/studio/scene/tape-design'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/strip-catalog'
import type { ToneField } from '@waterfallsim/studio/scene/strip-eq'

export type ChannelId = Bus | TapeReturn
export type TrackId = ChannelId | 'Master'
export type Processor = ColorEffect | 'UNDERTOW' | 'RIPTIDE' | 'MISTBANK' | 'EQ' | 'Glue' | 'Tape' | 'Reverb' | 'BLKH0LE' | SpaceEffect | 'FUMAR0LE' | 'AUDIOWARMER' | 'Gate' | 'Converter'
export type OutputKey = keyof Tuning<'audio'>
type DeckKey = keyof Pick<TapeDesign, 'audioTapeMix' | 'audioTapeBypass' | `audioTape${keyof TapeHead}`>
type MasterKey = keyof ConverterDesign | OutputKey | keyof GlueDesign | DeckKey

// The original unprefixed room controls belong exclusively to Return B.
// Give even Master its own local copy, with a mix and a power switch.
const blend = configuredDials(blendDials, [
  'audioReverbMix', 'audioReverbBypass',
])
export const insertReverbDefaults = { ...reverbDefaults, ...blend.defaults }
const roomControls = { ...reverbControls, ...blend.controls }
const roomAdvice = { ...reverbAdvice, ...blend.advice }
export type ReverbKey = keyof typeof insertReverbDefaults
/** Effects with settings of their own on every track, Master and both returns. */
type LocalKey = UndertowKey | keyof typeof riptide.defaults | keyof typeof mistbank.defaults | ColorKey | ReverbKey | HoleKey | SpaceKey | VentKey | WarmKey | GateKey
export type DeviceKey = MasterKey | LocalKey

// An old three-filter strip is the first shelf, third bell and sixth shelf
// of the full EQ. Preserve its keys, including any links or automation.
const historic = {
  audioEqAGain: 'Bass', audioEqAHz: 'BassHz', audioEqCGain: 'Mid',
  audioEqCHz: 'MidHz', audioEqCQ: 'MidQ', audioEqFGain: 'Air',
  audioEqFHz: 'AirHz', audioEqBypass: 'Bypass',
} as const satisfies Partial<Record<OutputKey, ToneField>>
type LocalName<K extends DeviceKey> = K extends `audio${infer Part}` ? Part : never
export type InsertKey =
  | `audioFx${ChannelId}${LocalName<Exclude<OutputKey, keyof typeof historic> | keyof ConverterDesign | keyof GlueDesign>}`
  | `audioFx${Bus}${LocalName<DeckKey>}`
  | `audioFx${TrackId}${LocalName<LocalKey>}`
// Numeric controls have individual addresses. The two optional board banks
// travel with the same insert state without consuming one address per knob.
type InsertDials = Record<InsertKey, number>
export type InsertState = InsertDials & Partial<VintageBanks>
type Range = readonly [string, number, number, number, string]
export const insertDefaults = {} as InsertDials
export const insertAdvice = {} as Record<InsertKey, string>
export const insertControls = {} as Record<InsertKey, Range>
export const insertOwners = new Map<string, { id: TrackId; device: Processor; key: DeviceKey }>()
// These controls arrived together after the original LEAKYPIPE strip.
// The same set must be appended to control indices and omitted at default.
type ExtraColorKey = typeof colorFields.Wavefolder[number] | Extract<ColorKey, `audioFlightTrail${string}`>
export type AddedInsertKey = `audioFx${TrackId}${LocalName<ExtraColorKey>}`
export function isAddedInsert(key: string): key is AddedInsertKey {
  const owner = insertOwners.get(key)
  return !!owner && (owner.device === 'Wavefolder' || owner.key.startsWith('audioFlightTrail'))
}
export type SpaceInsertKey = `audioFx${TrackId}${LocalName<SpaceKey | 'audioHoleModel'>}`
export function isSpaceInsert(key: string): key is SpaceInsertKey {
  const owner = insertOwners.get(key)
  return !!owner && (isSpace(owner.device) || owner.key === 'audioHoleModel')
}
export const isReturn = (id: TrackId): id is TapeReturn => id === 'TapeA' || id === 'TapeB'
export function trackName(id: TrackId) {
  if (id === 'Master') return 'Master'
  if (isReturn(id)) return id === 'TapeA' ? 'Return A' : 'Return B'
  return mixerBuses.find((item) => item.id === id)!.name
}

type LegacyKey = `audio${`Mix${Bus}` | TapeReturn}${ToneField}`
export type Binding = InsertKey | LegacyKey | MasterKey
export type KeyMap = Readonly<Record<DeviceKey, Binding>>
export const eqFields = Object.keys(outputEQDefaults) as OutputKey[]
export const deckFields = Object.keys(tape.defaults).filter(k=>tapeLane(k)==='Tape') as DeckKey[]
export const glueFields = Object.keys(glue.defaults) as (keyof GlueDesign)[]
export const reverbFields = Object.keys(insertReverbDefaults) as ReverbKey[]
export const channelIds: readonly ChannelId[] = [...mixerBuses.map(s=>s.id),...tapeReturns]

const create = (id: TrackId) => {
  const keys = {} as Record<DeviceKey, Binding>
  const label = trackName(id)
  function bind(key: DeviceKey, device: Processor, value: number, range: Range, help: string) {
    if ((id === 'Master' && (device === 'Converter' || device === 'EQ' || device === 'Glue' || device === 'Tape')) || (isReturn(id) && device === 'Tape')) {
      keys[key] = key as MasterKey
      return
    }
    if (id !== 'Master' && Object.hasOwn(historic,key)) {
      const stem = isReturn(id) ? id : `Mix${id}` as const
      const legacy: LegacyKey = `audio${stem}${historic[key as keyof typeof historic]}`
      keys[key] = legacy
      insertOwners.set(legacy,{id,device,key})
      return
    }
    const local = (`audioFx${id}${key.slice(5)}`) as InsertKey
    const [name, min, max, step, unit] = range
    const title = name.replace(/^(Output EQ|Master tape) · /,'').replace(/^Bus glue /,'')
    const display = device === 'Converter' ? 'Bitcrusher' : isColor(device) ? colorLabels[device] : isSpace(device) ? spaceLabels[device] : device
    insertDefaults[local] = value
    insertControls[local] = [label+' · '+display+' · '+title,min,max,step,unit]
    insertAdvice[local] = label+' · '+display+'. '+help.replace(' Affects playback and recording.','').replace('full mix','channel').replace('stereo bus','channel')
    keys[key] = local
    insertOwners.set(local, {id,device,key})
  }
  for (const key of eqFields) bind(key, 'EQ', outputEQDefaults[key],outputEQControls[key],outputEQAdvice[key])
  for (const key of glueFields) bind(key,'Glue',glue.defaults[key],glue.controls[key],glue.advice[key])
  for (const key of deckFields) bind(key,'Tape',tape.defaults[key],tape.controls[key],tape.advice[key])
  for (const key of reverbFields) bind(key, 'Reverb', insertReverbDefaults[key], roomControls[key], roomAdvice[key])
  for (const key of holeFields) bind(key, 'BLKH0LE', blkhole.defaults[key], blkhole.controls[key], blkhole.advice[key])
  for (const name of spaceNames) {
    for (const key of spaceFields[name]) bind(key, name, spaceDefaults[key], spaceControls[key], spaceAdvice[key])
  }
  for (const key of ventFields) bind(key, 'FUMAR0LE', fumarole.defaults[key], fumarole.controls[key], fumarole.advice[key])
  for (const key of warmFields) bind(key, 'AUDIOWARMER', audiowarmer.defaults[key], audiowarmer.controls[key], audiowarmer.advice[key])
  for (const key of savedConverterKeys) {
    const [, min, max, step, unit] = converter.controls[key]
    const name = converter.controls[key][0].replace('Master · Bitcrusher ', '')
    bind(key, 'Converter', converter.defaults[key], [name, min, max, step, unit], converter.advice[key])
  }
  for (const effect of colorNames) {
    for (const key of colorFields[effect]) bind(key, effect, color.defaults[key], color.controls[key], color.advice[key])
  }
  for (const key of gateFields) bind(key, 'Gate', gate.defaults[key], gate.controls[key], gate.advice[key])
  for (const key of riptideFields) bind(key, 'RIPTIDE', riptide.defaults[key], riptide.controls[key], riptide.advice[key])
  for (const key of mistbankFields) bind(key, 'MISTBANK', mistbank.defaults[key], mistbank.controls[key], mistbank.advice[key])
  for (const key of undertowFields) bind(key, 'UNDERTOW', undertow.defaults[key], undertow.controls[key], undertow.advice[key])
  return keys
}
const mappings = new Map<TrackId, KeyMap>()
for (const id of [...channelIds, 'Master'] as const) mappings.set(id,create(id))
export const deviceKeys = (id: TrackId): KeyMap => mappings.get(id)!
// These EQ extensions form one append-only block in both persisted
// tables, including the original Master addresses and the two returns.
export const masteringKeys: ReadonlySet<string> = new Set(
  [...mappings.values()].flatMap(keys => [keys.audioEqEngine, keys.audioEqOversample]),
)
export const insertKeys = Object.keys(insertDefaults) as InsertKey[]
export const isInsert = (key: string): key is InsertKey => Object.hasOwn(insertDefaults,key)

// A preset can travel between tracks without carrying a strip ID, fader,
// automation or effect order. Store the Master's canonical device addresses.
export function insertPatch(
  fields: readonly DeviceKey[], source: TrackId, target: TrackId, settings: Partial<Record<Binding, number>>,
) {
  const from = deviceKeys(source), to = deviceKeys(target)
  const patch: Partial<Record<Binding, number>> = {}
  for (const key of fields) {
    const value = settings[from[key]]
    if (value !== undefined) patch[to[key]] = value
  }
  return patch
}

export function localPatch(id: TrackId, patch: Partial<Record<DeviceKey, number>>) {
  const keys = deviceKeys(id)
  const changes: Partial<Record<Binding, number>> = {}
  for (const k of Object.keys(patch) as DeviceKey[]) {
    const v = patch[k]
    if (v !== undefined) changes[keys[k]] = v
  }
  return changes
}
