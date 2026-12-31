import { inputLevel } from '@waterfallmusic/sdk/devices/types'
import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const modes = ['Set', 'Offset', 'Scale', 'Off']
export const signals = ['Strip', 'Noise', 'Level']
export const outputs = [0, 1, 2, 3] as const

const unit = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0))

/** The host clock is in sixteenths. The interval is a percentage of a quarter note. */
export function position(interval: number, tick: number) {
  const n = (Math.max(0, tick) * 25) / interval
  const index = Math.floor(n)
  return { index, phase: n - index }
}

/** Index noise by sample number so a seek, the face and all four readers agree. */
export function noiseAt(cast: number, index: number) {
  let bits = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(cast, 0x85ebca6b)
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d)
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b)
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296
}

export function normalize(sample: number, trim: number) {
  return unit(0.5 + (Number.isFinite(sample) ? sample : 0) * 0.5 * 10 ** (trim / 20))
}

// Each analyser has its own persistent window, replaced on a strip change or
// restart. Keep the latch on that tap so there is no registry or shared deck
// state. The PCM itself stays untouched. Retain a few readings because the
// note scheduler can ask for a future step between two current-time updates.
const latch = Symbol('sounding')
type Tap = Float32Array & { [latch]?: { interval: number; level: boolean; readings: Map<number, number> } }

// Each lookahead pulse needs an immutable PCM snapshot. Keep the reference
// to the original analyser for its latch, including a first read on a copy.
const parent = Symbol('source window')
type WindowCopy = Tap & { [parent]?: Tap }
export function copyWindow(samples: Float32Array) {
  const copy: WindowCopy = samples.slice()
  copy[parent] = samples
  return copy
}

function heldSample(samples: Tap | undefined, index: number, interval: number, level: boolean) {
  if (!samples?.length) return 0
  const tap = (samples as WindowCopy)[parent] ?? samples
  let state = tap[latch]
  if (!state || state.interval !== interval || state.level !== level) {
    state = { interval, level, readings: new Map() }
    if (Object.isExtensible(tap)) tap[latch] = state
  }
  const readings = state.readings
  const held = readings.get(index)
  if (held !== undefined) return held
  // Strip keeps the sign of the latest sample. Level follows the RMS of the window.
  const raw = level ? inputLevel(samples) : samples[samples.length - 1]!
  if (readings.size >= 8) readings.delete(readings.keys().next().value!)
  readings.set(index, raw)
  return raw
}

export function scaled(p: Patch, i: number, reading: number) {
  const low = p['low' + i]!
  const high = p['high' + i]!
  return unit(low + (high - low) * (p['invert' + i] ? 1 - reading : reading))
}

/** All operations are relative to the destination's saved value, never its last output. */
export function transform(p: Patch, i: number, reading: number, target: number) {
  const base = unit(target)
  const value = scaled(p, i, reading)
  switch (p['mode' + i]) {
    case 0:
      return value
    case 1:
      return unit(base + value)
    case 2:
      return base * value
    default:
      return base
  }
}

export function modulate(p: Patch, tick: number, i: number, samples?: Float32Array, target = 0.5) {
  const { index } = position(p.interval!, tick)
  const reading =
    p.source === 1
      ? noiseAt(p.cast!, index)
      : normalize(heldSample(samples, index, p.interval!, p.source === 2), p.trim!)
  return transform(p, i, reading, target)
}

function route(i: number, mode: number, invert: number, low: number, high: number): Patch {
  return { ['mode' + i]: mode, ['invert' + i]: invert, ['low' + i]: low, ['high' + i]: high }
}

const dials: Dial[] = [
  {
    key: 'beforeDry',
    label: 'Strip tap',
    min: 0,
    max: 1,
    step: 1,
    value: 0,
    choices: ['After Dry', 'Before Dry'],
  },
  {
    key: 'source',
    label: 'Signal',
    min: 0,
    max: signals.length - 1,
    step: 1,
    value: 1,
    choices: signals,
    hidden: true,
  },
  { key: 'interval', label: 'Interval', min: 1, max: 100, step: 1, value: 25, unit: '% beat', hidden: true },
  { key: 'trim', label: 'Input gain', min: 0, max: 36, step: 1, value: 0, unit: 'dB', hidden: true },
  { key: 'cast', label: 'Noise seed', min: 1, max: 99, step: 1, value: 17, hidden: true },
  ...outputs.flatMap(i => {
    const label = 'Output ' + (i + 1)
    return [
      {
        key: 'mode' + i,
        label: label + ' mode',
        min: 0,
        max: 3,
        step: 1,
        value: [0, 0, 1, 2][i]!,
        choices: modes,
        hidden: true,
      },
      { key: 'invert' + i, label: label + ' invert', min: 0, max: 1, step: 1, value: i % 2, hidden: true },
      {
        key: 'low' + i,
        label: label + ' low',
        min: 0,
        max: 1,
        step: 0.01,
        value: [0.12, 0.25, 0, 0.42][i]!,
        hidden: true,
      },
      {
        key: 'high' + i,
        label: label + ' high',
        min: 0,
        max: 1,
        step: 0.01,
        value: [0.88, 0.75, 0.22, 1][i]!,
        hidden: true,
      },
    ]
  }),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

export const device: Module = {
  routable: ['trim', 'interval', 'cast'],
  id: 'sounding',
  title: 'Sounding Line Bait Co.',
  kind: 'modulator',
  accent: '#f8bc62',
  help: 'Sample a mono strip or seeded noise at intervals measured in beats. Mixer controls the dry strip. Each output can set, add to or scale a saved dial value.',
  sense: true,
  dials,
  modulate,
  presets: [
    { name: 'Flying fish', patch: { ...initial } },
    {
      name: 'Deep trawl',
      patch: {
        ...initial,
        source: 0,
        interval: 75,
        trim: 18,
        ...route(0, 0, 0, 0.05, 0.95),
        ...route(1, 2, 1, 0.25, 1),
        ...route(2, 0, 1, 0.1, 0.65),
        ...route(3, 1, 0, 0, 0.14),
      },
    },
    {
      name: 'Minnows',
      patch: {
        ...initial,
        source: 0,
        interval: 8,
        trim: 6,
        ...route(0, 2, 0, 0.55, 1),
        ...route(1, 1, 0, 0, 0.17),
        ...route(2, 0, 1, 0.38, 0.67),
        ...route(3, 0, 0, 0.22, 0.58),
      },
    },
    {
      name: 'Night float',
      patch: {
        ...initial,
        cast: 62,
        interval: 100,
        ...route(0, 0, 1, 0.22, 0.62),
        ...route(1, 2, 0, 0.72, 1),
        ...route(2, 1, 1, 0.03, 0.16),
        ...route(3, 0, 0, 0, 0.37),
      },
    },
  ],
}
