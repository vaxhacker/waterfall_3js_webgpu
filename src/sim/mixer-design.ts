import type { InsertStage } from './insert-path'
import type { TonePoint } from './equalizer'
import { toneFields, toneInitial, toneKeys, type ToneField, channelBands } from '../audio/mixer/strip-eq'
import { auxKey, type TapeDesign, type TapeReturn } from './tape-design'
import { mixerBuses, splitStrips, type Bus } from '../audio/mixer/strip-catalog'

export type MeterId = Bus | TapeReturn | 'Master'
export type MeterStage = InsertStage | 'Limiter'
// Without a stage the existing readout stays on the final strip fader.
export type MeterReader = (id: MeterId, stage?: MeterStage) => readonly [number, number]

export type SpectrumReader = (id: MeterId, bins: Float32Array) => boolean

export { mixerBuses, type Bus, type Strip } from '../audio/mixer/strip-catalog'
export { channelBands } from '../audio/mixer/strip-eq'
const fields = {
  ...toneFields,
  Dry: [
    'Dry gain',
    -60,
    6,
    0.1,
    'dB',
    'Set the direct sound. 0 dB keeps the source level. −60 dB turns it off without changing either return send.',
  ],
  Pan: [
    'Pan',
    -100,
    100,
    1,
    '%',
    'Move the direct sound and both sends left or right. Negative values move left.',
  ],
  TapeA: [
    'Return A send',
    -60,
    6,
    0.1,
    'dB',
    'Send this channel to Return A (Echo) after inserts and pan, independently of Dry gain. −60 dB turns the send off.',
  ],
  TapeB: [
    'Return B send',
    -60,
    6,
    0.1,
    'dB',
    'Send this channel to Return B (Reverb) after inserts and pan, independently of Dry gain. −60 dB turns the send off.',
  ],
  Mute: ['Mute', 0, 1, 1, '', 'Set to 1 to silence this channel and all its sends, even during a solo.'],
  Solo: [
    'Solo',
    0,
    1,
    1,
    '',
    'Set to 1 to hear this channel alongside other solos. Muted channels stay silent.',
  ],
} as const
type Dial = keyof typeof fields
type MixerKey = `audioMix${Bus}${Dial}`
export type MixerSettings = Record<MixerKey, number>
export const mixKey = (id: Bus, field: Dial): MixerKey => `audioMix${id}${field}`
/** Return B where a strip starts apart from the usual −6 dB. WF-2080 is written
 * for a hall. PAN•FORD brings its own echo and stays out until asked for. */
const roomSends: Partial<Record<Bus, number>> = { Wf2080: 3, PanFord: -60, Wf33: 0 }
export const mixerDefaults = {} as MixerSettings
export const mixerControls = {} as Record<MixerKey, readonly [string, number, number, number, string]>
export const mixerOwners = new Map<string, Bus>()
export const mixerAdvice = {} as Record<MixerKey, string>
for (const { id, name } of mixerBuses) {
  for (const dial of Object.keys(fields) as Dial[]) {
    const key = mixKey(id, dial)
    mixerOwners.set(key, id)
    const [label, lo, hi, step, unit, tip] = fields[dial]
    mixerDefaults[key] =
      dial === 'TapeA' ? -60 : dial === 'TapeB' ? (roomSends[id] ?? -6) : (toneInitial[dial as keyof typeof toneInitial] ?? 0)
    mixerControls[key] = [name + ' · ' + label, lo, hi, step, unit]
    mixerAdvice[key] = tip
  }
}
export const mixerKeys = Object.keys(mixerDefaults) as MixerKey[]

export function clearSwitches(field: 'Mute' | 'Solo') {
  const patch: Partial<MixerSettings> = {}
  for (const { id } of mixerBuses) patch[mixKey(id, field)] = 0
  return patch
}

export function resetStrip(id: Bus) {
  const patch: Partial<MixerSettings> = {}
  for (const dial of Object.keys(fields) as Dial[]) patch[mixKey(id, dial)] = mixerDefaults[mixKey(id, dial)]
  return patch
}

export type EqualizedStrip = Bus | TapeReturn
export const toneKey = (id: EqualizedStrip, field: ToneField) =>
  id === 'TapeA' || id === 'TapeB' ? auxKey(id, field) : mixKey(id, field)
export function resetTone(id: EqualizedStrip) {
  const patch: Partial<MixerSettings & TapeDesign> = {}
  for (const field of toneKeys) patch[toneKey(id, field)] = toneInitial[field]
  return patch
}

export function channelPoints(s: MixerSettings & TapeDesign, id: EqualizedStrip): TonePoint[] {
  return channelBands.map(({ type, name }) => ({
    label: name,
    type,
    hz: s[toneKey(id, `${name}Hz`)],
    gain: s[toneKey(id, name)],
    q: s[toneKey(id, 'MidQ')],
  }))
}

// Balances set all channel faders and panners. Keep the engineer's mutes,
// solos, instrument patches, master level, room algorithm and EQ untouched.
type Balance = readonly [dry: number, pan: number, room: number]
function blend(values: Partial<Record<Bus, Balance>>) {
  const patch: Partial<MixerSettings> = {}
  for (const { id } of mixerBuses) {
    const [dry, pan, room] = values[id] ?? values[splitStrips[id] ?? id] ?? [0, 0, 0]
    patch[mixKey(id, 'Dry')] = dry
    patch[mixKey(id, 'Pan')] = pan
    patch[mixKey(id, 'TapeB')] = Math.max(-60, room + mixerDefaults[mixKey(id, 'TapeB')])
  }
  return patch
}
export const mixerPresets = {
  Unity: blend({}),
  'Near bank': blend({
    Falls: [-6, 21, -8],
    Field: [1.5, -24, -5],
    Birds: [1.2, -14, 1],
    Fire: [-1, 18, -4],
    Grains: [-4, 12, -2],
    Drone: [-6, 0, -4],
    Choir: [-8, 12, -1],
    Bells: [-7, -7, -3],
    Metal: [-10, 28, -8],
    Drums: [-9, 0, -8],
    Rings: [-8, -12, -8],
    Chant: [-6, 15, -2],
    Synth: [-6, 0, -4],
    Carrier: [-3, 0, -4],
  }),
  'Wide valley': blend({
    Falls: [-2, -42, 1],
    Field: [-2, 48, 1],
    Birds: [0, -24, 2],
    Fire: [-3, 16, -1],
    Grains: [-4, 29, 2],
    Drone: [-3, -26, 0],
    Choir: [-2, 25, 2],
    Bells: [-2, -46, 0],
    Metal: [-8, 44, -2],
    Drums: [-3, 0, -5],
    Rings: [-3, 18, -3],
    Chant: [0, -14, 1],
    Synth: [-1, 9, 0],
    Carrier: [-1, 0, 1],
  }),
  'Night voices': blend({
    Falls: [-12, 9, -10],
    Field: [-8, -9, -7],
    Birds: [-4, 14, -1],
    Fire: [-6, -13, -7],
    Grains: [-6, -31, 0],
    Drone: [0, 5, 0],
    Choir: [2, -9, 2],
    Bells: [-2, 24, 1],
    Metal: [-12, -14, -7],
    Drums: [-13, 0, -10],
    Rings: [-9, 5, -4],
    Chant: [1, 0, 2],
    Synth: [-6, -8, -4],
    Carrier: [-4, 0, -1],
  }),
  'Dry kit': blend({
    Falls: [-9, -7, -9],
    Field: [-7, 12, -6],
    Birds: [-8, 0, -8],
    Fire: [-9, 0, -10],
    Grains: [-4, 18, -5],
    Drone: [-4, 0, -3],
    Choir: [-6, 0, -3],
    Bells: [-2, 17, -10],
    Metal: [-3, -12, -6],
    Drums: [1, 0, -60],
    Rings: [1, 0, -60],
    Chant: [-5, -8, -3],
    Synth: [0, 0, -16],
    Carrier: [-7, 0, -6],
  }),
  'Ghost dub': blend({
    Falls: [-9, 0, -6],
    Field: [-7, 17, -5],
    Birds: [-60, 8, 1],
    Fire: [-10, -16, 0],
    Grains: [-60, -17, 3],
    Drone: [-4, 0, -7],
    Choir: [-60, -15, 2],
    Bells: [-14, 30, 3],
    Metal: [-20, -22, -4],
    Drums: [0, 0, -12],
    Rings: [-3, 21, 1],
    Chant: [-12, -17, 1],
    Synth: [0, 0, -4],
    Carrier: [-8, 0, 1],
  }),
}

export const anySolo = (s: MixerSettings) => mixerBuses.some(({ id }) => s[mixKey(id, 'Solo')] >= 0.5)
// Monitoring is transient. It follows live level and mute automation without
// changing the saved solo group or the placement of any source.
export const busAudible = (s: MixerSettings, id: Bus, solo = anySolo(s), monitor?: Bus) =>
  s[mixKey(id, 'Mute')] < 0.5 && (monitor ? monitor === id : !solo || s[mixKey(id, 'Solo')] >= 0.5)

export const busGain = (db: number) => (db <= -60 ? 0 : 10 ** (db / 20))
export const noSignal = [0, 0] as const
