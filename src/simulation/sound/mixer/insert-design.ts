/**
 * The settings of the effects on every track: which there are, what they start at
 * and what they are called.
 */
import { outputEQAdvice, outputEQControls, outputEQDefaults, type Tuning } from '../../effects/equalizer/equalizer'
import { blkhole, holeFields, type HoleKey } from '../../effects/blkhole/blkhole-design'
import { defineDials } from '../../settings/dials'
import { glue, type GlueDesign } from '../../effects/compressors/glue-design'
import { reverbDefaults, reverbControls, reverbAdvice } from '../../effects/reverb/reverb-design'
import { tape, tapeLane, tapeReturns, type TapeDesign, type TapeHead, type TapeReturn } from '../../effects/tape/tape-design'
import { mixerBuses, type Bus } from './strip-catalog'
import type { ToneField } from './strip-eq'
import { entriesOf } from '../../core/typed'

export type ChannelId = Bus | TapeReturn
export type TrackId = ChannelId | 'Master'
export type OutputKey = keyof Tuning<'audio'>
type DeckKey = keyof Pick<TapeDesign, 'audioTapeMix' | 'audioTapeBypass' | `audioTape${keyof TapeHead}`>
type MasterKey = OutputKey | keyof GlueDesign | DeckKey

// The original unprefixed room controls belong exclusively to Return B.
// Give even Master its own local copy, with a mix and a power switch.
const blend = defineDials({
  audioReverbMix: [35, 'Mix', 0, 100, 1, '%',
    'Blend the input with its reflections. Zero passes the original sound. At 100% only the reflections pass.'],
  audioReverbBypass: [0, 'Bypass', 0, 1, 1, '',
    'Skip this reverb while keeping its room and mix settings.'],
})
export const insertReverbDefaults = { ...reverbDefaults, ...blend.defaults }
const roomControls = { ...reverbControls, ...blend.controls }
const roomAdvice = { ...reverbAdvice, ...blend.advice }
export type ReverbKey = keyof typeof insertReverbDefaults
export type DeviceKey = MasterKey | ReverbKey | HoleKey

// An old three-filter strip is the first shelf, third bell and sixth shelf
// of the full EQ. Preserve its keys, including any links or automation.
const historic = {
  audioEqAGain: 'Bass', audioEqAHz: 'BassHz', audioEqCGain: 'Mid',
  audioEqCHz: 'MidHz', audioEqCQ: 'MidQ', audioEqFGain: 'Air',
  audioEqFHz: 'AirHz', audioEqBypass: 'Bypass',
} as const satisfies Partial<Record<OutputKey, ToneField>>
type LocalName<K extends DeviceKey> = K extends `audio${infer Part}` ? Part : never
export type InsertKey =
  | `audioFx${ChannelId}${LocalName<Exclude<OutputKey, keyof typeof historic> | keyof GlueDesign>}`
  | `audioFx${Bus}${LocalName<DeckKey>}`
  | `audioFx${TrackId}${LocalName<ReverbKey | HoleKey>}`
export type InsertState = Record<InsertKey, number>
type Range = readonly [string, number, number, number, string]
export const insertDefaults = {} as InsertState
export const insertAdvice = {} as Record<InsertKey, string>
export const insertControls = {} as Record<InsertKey, Range>
export const insertOwners = new Map<string, { id: TrackId; device: Processor; key: DeviceKey }>()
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

/** The dials of an effect as rows, in the order of its settings. */
const rows = <K extends DeviceKey>(
  keys: readonly K[],
  from: {
    readonly defaults: Readonly<Record<K, number>>
    readonly controls: Readonly<Record<K, Range>>
    readonly advice: Readonly<Record<K, string>>
  },
) => keys.map((key) => ({
  key, value: from.defaults[key], range: from.controls[key], help: from.advice[key],
}))

/** What every rack can hold. Each track gets settings of its own for all of
 * it, and saved files keep them in this order: a new effect goes last. */
const processors = {
  EQ: rows(eqFields, { defaults: outputEQDefaults, controls: outputEQControls, advice: outputEQAdvice }),
  Glue: rows(glueFields, glue),
  Tape: rows(deckFields, tape),
  Reverb: rows(reverbFields, { defaults: insertReverbDefaults, controls: roomControls, advice: roomAdvice }),
  BLKH0LE: rows(holeFields, blkhole),
}
export type Processor = keyof typeof processors
/** Master has had these from the start, in settings without a track in their name. */
const originals: readonly Processor[] = ['EQ', 'Glue', 'Tape']

const create = (id: TrackId) => {
  const keys = {} as Record<DeviceKey, Binding>
  const label = trackName(id)
  function bind(key: DeviceKey, device: Processor, value: number, range: Range, help: string) {
    if ((id === 'Master' && originals.includes(device)) || (isReturn(id) && device === 'Tape')) {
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
    insertDefaults[local] = value
    insertControls[local] = [label+' · '+device+' · '+title,min,max,step,unit]
    insertAdvice[local] = label+' · '+device+'. '+help.replace(' Affects playback and recording.','').replace('full mix','channel').replace('stereo bus','channel')
    keys[key] = local
    insertOwners.set(local, {id,device,key})
  }
  for (const [device, dials] of entriesOf(processors))
    for (const { key, value, range, help } of dials) bind(key, device, value, range, help)
  return keys
}
const mappings = new Map<TrackId, KeyMap>()
for (const id of [...channelIds, 'Master'] as const) mappings.set(id,create(id))
export const deviceKeys = (id: TrackId): KeyMap => mappings.get(id)!
export const insertKeys = Object.keys(insertDefaults) as InsertKey[]
export const isInsert = (key: string): key is InsertKey => Object.hasOwn(insertDefaults,key)

export function localPatch(id: TrackId, patch: Partial<Record<DeviceKey, number>>) {
  const keys = deviceKeys(id)
  const changes: Partial<Record<Binding, number>> = {}
  for (const k of Object.keys(patch) as DeviceKey[]) {
    const v = patch[k]
    if (v !== undefined) changes[keys[k]] = v
  }
  return changes
}
