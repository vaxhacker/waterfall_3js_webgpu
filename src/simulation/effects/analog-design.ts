import { defineDials } from '../settings/dials'
import type { TonePoint } from './equalizer/equalizer'
import { channelIds, trackName, type TrackId } from '../sound/mixer/insert-design'

// The index travels with scene links and modulation. Append new voicings.
export const analogModels = ['Clean', 'Passive', 'Class A', 'Discrete'] as const
export type AnalogModel = (typeof analogModels)[number]
export const analogModel = (index: number) => analogModels[Math.round(index)] ?? 'Clean'
const fields = defineDials({
  Model: [0, 'Analog model', 0, analogModels.length - 1, 1, '',
    'Choose the strip curve before inserts. 0 Clean, 1 Passive, 2 Class A, 3 Discrete. The four knobs keep their values.'],
  Bypass: [0, 'Tone bypass', 0, 1, 1, '',
    'Set to 1 for the original signal. This skips the strip tone only and keeps the rack, level and sends.'],
  Low: [0, 'Low gain', -9, 9, 0.1, 'dB',
    'Shape the bass. In Passive, a boost also scoops the range just above it.'],
  Mid: [0, 'Mid gain', -9, 9, 0.1, 'dB',
    'Boost or cut the sweepable bell. In Discrete, larger moves narrow the band.'],
  Hz: [1000, 'Mid frequency', 120, 8000, 1, 'Hz',
    'Sweep the center of the mid band. Set Mid above or below zero to hear it.'],
  High: [0, 'High gain', -9, 9, 0.1, 'dB',
    'Shape treble. Passive lifts a broad bell and cuts with a shelf. Class A uses a 12 kHz shelf.'],
})

export type AnalogField = keyof typeof fields.defaults
export type AnalogKey = `audioTone${TrackId}${AnalogField}`
export type AnalogState = Record<AnalogKey, number>
const defaults = {} as AnalogState
const controls = {} as Record<AnalogKey, (typeof fields.controls)[AnalogField]>
const advice = {} as Record<AnalogKey, string>
const owners = new Map<string, TrackId>()
const bindings = new Map<TrackId, Readonly<Record<AnalogField, AnalogKey>>>()
const names = Object.keys(fields.defaults) as AnalogField[]
for (const id of [...channelIds, 'Master'] as const) {
  const binding = {} as Record<AnalogField, AnalogKey>
  for (const field of names) {
    const key: AnalogKey = `audioTone${id}${field}`
    const [name, min, max, step, unit] = fields.controls[field]
    defaults[key] = fields.defaults[field]
    controls[key] = [trackName(id) + ' · Strip · ' + name, min, max, step, unit]
    advice[key] = fields.advice[field]
    owners.set(key, id)
    binding[field] = key
  }
  bindings.set(id, binding)
}
export const analog = { defaults, controls, advice, owners }
export const analogKeys = (id: TrackId) => bindings.get(id)!
export function resetAnalog(id: TrackId) {
  const patch: Partial<AnalogState> = {}
  for (const key of Object.values(analogKeys(id))) patch[key] = defaults[key]
  return patch
}

// Original response models, in dB. The same six sections drive Web Audio
// and the silent picker preview. Keep their types stable across model changes
// so that live sweeps retain filter history.
export function analogBands(model: AnalogModel, low: number, mid: number, hz: number, high: number): TonePoint[] {
  const passive = model === 'Passive'
  const iron = model === 'Class A'
  const discrete = model === 'Discrete'
  // Passive couples two offset low shelves. Increasing the lower boost
  // also increases attenuation above it, leaving a dip in the low mids.
  const bass = low + (passive ? 1.8 : iron ? 1.1 : 0)
  const dip = passive ? 0.48 * Math.max(0, bass) : 0
  const treble = high + (passive ? 1.25 : iron ? -0.65 : 0)
  const focus = (gain: number) => 0.72 + 0.16 * Math.abs(gain)
  return [
    { label: 'Low', type: 'lowshelf', hz: passive ? 92 : iron ? 110 : 135, q: 1,
      gain: discrete ? 0 : bass + dip },
    { label: 'Contour', type: 'lowshelf', hz: 270, q: 1, gain: -dip },
    { label: 'Punch', type: 'peaking', hz: discrete ? 100 : 380, q: discrete ? focus(low) : 0.75,
      gain: discrete ? low + 0.8 : iron ? 0.5 : 0 },
    { label: 'Mid', type: 'peaking', hz, q: passive ? 0.5 : iron ? 1.25 : discrete ? focus(mid) : 0.9, gain: mid },
    { label: 'Presence', type: 'peaking', hz: passive ? 10000 : 5000, q: passive ? 0.58 : focus(high),
      gain: passive ? Math.max(0, treble) : discrete ? high + 1.35 : 0 },
    { label: 'High', type: 'highshelf', hz: iron ? 12000 : passive ? 7500 : 6500, q: 1,
      gain: discrete ? 0 : passive ? Math.min(0, treble) : treble },
  ]
}
