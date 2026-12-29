import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { TonePoint } from '@waterfallsim/sdk/audio/eq/bands'
import { channelIds, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'

// The index travels with scene links and modulation. Append new voicings.
export const analogModels = ['Clean', 'Passive', 'Class A', 'Discrete', 'Program', 'Broadcast', 'Cinema', 'Air Coil'] as const
export type AnalogModel = (typeof analogModels)[number]
export const analogModel = (index: number) => analogModels[Math.round(index)] ?? 'Clean'
const fields = defineDials({
  Model: [0, 'Analog model', 0, analogModels.length - 1, 1, '',
    'The original curves include Passive’s coupled shelves. Program, Broadcast, Cinema and Air Coil combine individual RLC bell responses with shelves. Open EQ+ for interacting circuits.'],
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
  if (model === 'Program' || model === 'Broadcast' || model === 'Cinema' || model === 'Air Coil')
    return passiveBank(model, low, mid, hz, high)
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

// A series RLC shunt behind a source resistance has a zero damping R/L
// and pole damping (R + Rs)/L. The passive ratio is R/(R + Rs).
// Match that transfer to the peaking biquad's two damping terms. Positive
// moves use the reciprocal response with makeup gain. L is in henries.
export function coil(label: string, hz: number, inductance: number, resistance: number, gain: number): TonePoint {
  // Resonance gives (2πf)²LC=1. Since R+Rs = R·10^(|gain|/20), the Q below
  // simplifies to (2πfL/R)·10^(−|gain|/40). Boost and cut have the same Q. At ±12
  // dB it is about half the zero-gain value.
  const capacitance = 1 / ((2 * Math.PI * hz) ** 2 * inductance)
  const series = resistance * Math.expm1(Math.abs(gain) * Math.LN10 / 20)
  return { label, type: 'peaking', hz, gain,
    q: Math.sqrt(inductance / (capacitance * resistance * (resistance + series))) }
}

// Equal log distances put the switch at √(a·b). Between the 1 and 2 kHz Broadcast
// taps, 1414 Hz selects the lower one and 1415 Hz the upper.
const switched = (hz: number, bank: number[]) =>
  bank.reduce((a, b) => Math.abs(Math.log(hz/a)) < Math.abs(Math.log(hz/b)) ? a : b)

function passiveBank(model: 'Program' | 'Broadcast' | 'Cinema' | 'Air Coil',
  low: number, mid: number, hz: number, high: number): TonePoint[] {
  const broadcast = model === 'Broadcast', cinema = model === 'Cinema', air = model === 'Air Coil'
  const step = (db: number) => broadcast ? 2 * Math.round(db / 2) : db
  const center = broadcast ? switched(hz, [500, 1000, 2000, 4000])
    : cinema ? switched(hz, [250, 400, 630, 1000, 1600, 2500, 4000, 6300]) : hz
  const bottom = step(low), top = step(high)
  const boost = Math.max(0, bottom)
  // The six sections keep the same node types for live switching.
  const shelf = (label: string, hz: number, gain: number, high = false): TonePoint =>
    ({ label, type: high ? 'highshelf' : 'lowshelf', hz, gain, q: 1 })
  const midL = (broadcast ? 112 : cinema ? 240 : air ? 55 : 80) / center
  if (broadcast) return [
    shelf('Bass', 80, 0), shelf('Load', 180, 0),
    coil('Bass', 128, .82, 510, bottom), coil('Voice', center, midL, 510, step(mid)),
    coil('Top', 8192, .012, 750, top), shelf('Line', 14500, -.5, true),
  ]
  if (cinema) return [
    shelf('Rumble', 48, -1.5), shelf('Body', 180, bottom * .6),
    coil('Chest', 245, .42, 610, bottom * .4 - .8), coil('Dialog', center, midL, 710, mid),
    coil('Edge', 3600, .041, 780, -.24 * top), shelf('Academy', 6800, top - 1.4, true),
  ]
  if (air) return [
    shelf('Body', 155, bottom), shelf('Tilt', 470, -.23 * bottom),
    coil('Weight', 72, .86, 600, .7), coil('Silk', center, midL, 630, mid),
    coil('Air', 14200, .0048, 610, top + 1.1), shelf('Presence', 7200, -.25 * top, true),
  ]
  return [
    shelf('Boost', 58, bottom + boost * .42), shelf('Attenuate', 172, -.42 * boost),
    coil('Dip', 310, .28, 630, -.18 * boost), coil('Mid', center, midL, 670, mid),
    coil('Presence', 10500, .007, 590, Math.max(0, top) + .45),
    shelf('Roll off', 5600, Math.min(0, top), true),
  ]
}
