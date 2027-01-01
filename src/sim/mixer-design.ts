// The settings registry needs strip controls before any playback graph exists.
// Keep their saved order independent of Web Audio and insert construction.
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/strip-catalog'
import { toneFields, toneInitial } from '@waterfallsim/studio/scene/strip-eq'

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
const dials = Object.keys(fields) as Dial[]
for (const { id, name } of mixerBuses) {
  for (const dial of dials) {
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
  for (const dial of dials) patch[mixKey(id, dial)] = mixerDefaults[mixKey(id, dial)]
  return patch
}
