import { outputEQAdvice, outputEQControls, outputEQDefaults, type Tuning } from './equalizer'
import { glue, type GlueDesign } from './glue-design'
import { tape, tapeLane, tapeReturns, type TapeDesign, type TapeHead, type TapeReturn } from './tape-design'
import { mixerBuses, type Bus } from './strip-catalog'
import type { ToneField } from './strip-eq'

export type ChannelId = Bus | TapeReturn
export type TrackId = ChannelId | 'Master'
export type Processor = 'EQ' | 'Glue' | 'Tape'
export type OutputKey = keyof Tuning<'audio'>
type DeckKey = keyof Pick<TapeDesign, 'audioTapeMix' | 'audioTapeBypass' | `audioTape${keyof TapeHead}`>
export type DeviceKey = OutputKey | keyof GlueDesign | DeckKey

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
export type InsertState = Record<InsertKey, number>
type Range = readonly [string, number, number, number, string]
export const insertDefaults = {} as InsertState
export const insertAdvice = {} as Record<InsertKey, string>
export const insertControls = {} as Record<InsertKey, Range>
export const insertOwners = new Map<string, { id: ChannelId; device: Processor; key: DeviceKey }>()
export const isReturn = (id: TrackId): id is TapeReturn => id === 'TapeA' || id === 'TapeB'
export function trackName(id: TrackId) {
  if (id === 'Master') return 'Master'
  if (isReturn(id)) return id === 'TapeA' ? 'Return A' : 'Return B'
  return mixerBuses.find((item) => item.id === id)!.name
}

type LegacyKey = `audio${`Mix${Bus}` | TapeReturn}${ToneField}`
export type Binding = InsertKey | LegacyKey | DeviceKey
export type KeyMap = Readonly<Record<DeviceKey, Binding>>
export const eqFields = Object.keys(outputEQDefaults) as OutputKey[]
export const deckFields = Object.keys(tape.defaults).filter(k=>tapeLane(k)==='Tape') as DeckKey[]
export const glueFields = Object.keys(glue.defaults) as (keyof GlueDesign)[]
export const channelIds: readonly ChannelId[] = [...mixerBuses.map(s=>s.id),...tapeReturns]

const create = (id: TrackId) => {
  const keys = {} as Record<DeviceKey, Binding>
  const label = trackName(id)
  function bind(key: DeviceKey, device: Processor, value: number, range: Range, help: string) {
    if (id === 'Master' || (isReturn(id) && device === 'Tape')) {
      keys[key] = key
      return
    }
    if (Object.hasOwn(historic,key)) {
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
  for (const key of eqFields) bind(key, 'EQ', outputEQDefaults[key],outputEQControls[key],outputEQAdvice[key])
  for (const key of glueFields) bind(key,'Glue',glue.defaults[key],glue.controls[key],glue.advice[key])
  for (const key of deckFields) bind(key,'Tape',tape.defaults[key],tape.controls[key],tape.advice[key])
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
