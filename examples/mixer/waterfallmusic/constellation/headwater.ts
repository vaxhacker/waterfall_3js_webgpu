import { inputLevel, soundVersion } from '@waterfallmusic/sdk/devices/types'
import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const waves = ['Sine', 'Rise', 'Fall', 'Square', 'Random steps', 'Random drift', 'Random bits']
export const points = 64
export const bar = 16
export const scale = 160
const triggers = [0, 1, 2, 4, 8, 12, 16, 32, 64]
const intervals = [0, 1 / 8, 1 / 4, 1 / 2, 1, 4 / 3, 2, 4, 8]
const levels = [0, 2, 3, 4, 5, 7, 9, 12, 16, 24, 32, 64]
const limit = 2 ** 40
const wrap = (x: number, length: number) => x - length * Math.floor(x / length)
const clamp = (x: number) => Math.min(1, Math.max(-1, x))
const clock = (tick: number) => (Number.isFinite(tick) ? Math.max(-limit, Math.min(limit, tick)) : 0)

/** Sixteenths per turn. Each major mark on the tuner covers two octaves. */
export const period = (p: Patch) => 2 ** (p.tune! / 16)

function elapsed(p: Patch, tick: number) {
  return p.hold ? 0 : clock(tick) - p.stamp!
}

// Hold suspends the current turn. Releasing it keeps the next reset on the host grid.
export function position(p: Patch, tick: number) {
  const interval = triggers[p.trigger!]!
  if (interval && !p.hold && Math.floor(tick / interval) !== Math.floor(p.stamp! / interval)) {
    return wrap(clock(tick), interval)
  }
  return p.origin! + elapsed(p, tick)
}

export function tapePosition(p: Patch, tick: number) {
  return wrap(p.reel! + elapsed(p, tick), bar)
}

/** Preserve both playheads when pausing or retuning. Cue rewinds both. */
export function transport(p: Patch, tick: number, edit: Patch = {}, cue = false): Patch {
  const ratio = edit.tune === undefined ? 1 : period({ ...p, ...edit }) / period(p)
  return {
    ...edit,
    stamp: clock(tick),
    origin: cue ? 0 : clock(position(p, tick) * ratio),
    reel: cue ? 0 : tapePosition(p, tick),
  }
}

// Random access by turn number keeps a seek independent of how many outputs are connected.
function random(turn: number) {
  let x = Math.imul(turn + 117, 0x9e3779b1)
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b)
  return ((x ^ (x >>> 13)) >>> 0) / 0x80000000 - 1
}

export function waveform(shape: number, turns: number): number {
  const whole = Math.floor(turns)
  const x = turns - whole
  switch (shape) {
    case 0:
      return Math.sin(2 * Math.PI * x)
    case 1:
      return 2 * x - 1
    case 2:
      return 1 - 2 * x
    case 3:
      return x < 0.5 ? 1 : -1
    case 4:
      return random(whole)
    case 5:
      return random(whole) + (random(whole + 1) - random(whole)) * x * x * (3 - 2 * x)
    default:
      return random(whole) >= 0 ? 1 : -1
  }
}

/** Signed intermediate signal after the sample clock and amplitude quantizer. */
export function sampled(p: Patch, at: number) {
  const interval = intervals[p.sample!]!
  const time = interval ? Math.floor(at / interval) * interval : at
  const x = waveform(p.wave!, time / period(p) + p.phase! / 360)
  const count = levels[p.levels!]!
  return count ? (Math.round(((x + 1) * (count - 1)) / 2) * 2) / (count - 1) - 1 : x
}

/** A short causal moving average followed by an asymmetric transfer curve.
 * Reconstruct the filter from the clock at any tick, including offline seeks. */
export function oscillator(p: Patch, at: number) {
  let value = sampled(p, at)
  if (p.smooth) {
    const span = 4 * (p.smooth / 100) ** 2
    for (let i = 1; i < 16; i++) {
      const t = at - (span * i) / 15
      value += sampled(p, p.trigger ? Math.max(0, t) : t)
    }
    value /= 16
  }
  return p.curve ? 2 * ((1 + clamp(value)) / 2) ** (2 ** (-p.curve / 60)) - 1 : value
}

/** Print the next four beats of the oscillator, independent of the selected source strip.
 * Store signed motion so each socket still takes its centre from its own destination. */
export function capture(p: Patch, tick: number): Patch {
  const edit: Patch = { tape: 1, reel: wrap(-elapsed(p, tick), bar), head: 0 }
  for (let i = 0; i < points; i++) {
    edit['cell' + i] = Math.round(1000 * oscillator(p, position(p, tick + (i * bar) / points)))
  }
  return edit
}

export function readTape(p: Patch, at: number) {
  const cell = (wrap(at, bar) * points) / bar
  const i = Math.floor(cell) % points
  const a = p['cell' + i]!
  const b = p['cell' + ((i + 1) % points)]!
  return (a + (b - a) * (cell - Math.floor(cell))) / 1000
}

export function motion(p: Patch, tick: number) {
  return p.tape ? readTape(p, tapePosition(p, tick)) : oscillator(p, position(p, tick))
}

/** Add signed samples before projecting onto the destination. The rack supplies
 * the selected strip as a mono tap. Its audio stays on its original strip. */
export function mixSample(p: Patch, tick: number, sample: number) {
  return clamp(motion(p, tick) + (p.sum && Number.isFinite(sample) ? sample : 0))
}

export function modulate(p: Patch, tick: number, _index: number, samples?: Float32Array, target = 0.5) {
  const delta = mixSample(p, tick, p.sum && p.soundVersion ? inputLevel(samples) : (samples?.at(-1) ?? 0))
  return Math.max(0, Math.min(1, target + p.bias! / 100 + delta / 2))
}

function internal(key: string, label: string, max = 1, value = 0, min = 0, step = 1): Dial {
  return { key, label, min, max, step, value, hidden: true }
}

function choice(key: string, label: string, value: number, choices: string[]): Dial {
  return { key, label, value, min: 0, max: choices.length - 1, step: 1, choices }
}

const dials: Dial[] = [
  soundVersion,
  choice('trigger', 'Trigger', 0, [
    'Off',
    '¼ beat',
    '½ beat',
    '1 beat',
    '2 beats',
    '3 beats',
    '4 beats',
    '8 beats',
    '16 beats',
  ]),
  choice('sample', 'Sample', 3, [
    'Off',
    '1/32 beat',
    '1/16 beat',
    '⅛ beat',
    '¼ beat',
    '⅓ beat',
    '½ beat',
    '1 beat',
    '2 beats',
  ]),
  choice(
    'levels',
    'Levels',
    6,
    levels.map(n => (n ? String(n) : 'Off')),
  ),
  { key: 'smooth', label: 'Smooth', min: 0, max: 100, step: 1, value: 43, unit: '%' },
  { key: 'curve', label: 'Curve', min: -100, max: 100, step: 1, value: 0, unit: '%' },
  { key: 'phase', label: 'Phase', min: 0, max: 359, step: 1, value: 0, unit: '°' },
  { key: 'bias', label: 'Offset', min: -50, max: 50, step: 1, value: 0, unit: '%' },
  internal('wave', 'Waveform', waves.length - 1),
  internal('tune', 'Period', scale, 48),
  internal('hold', 'Hold'),
  internal('tape', 'Tape'),
  internal('sum', 'Add input'),
  internal('stamp', 'Clock anchor', limit, 0, -limit, 0.000001),
  internal('origin', 'Oscillator anchor', limit, 0, -limit, 0.000001),
  internal('reel', 'Tape anchor', bar, 0, 0, 0.000001),
  internal('head', 'Tape point', points - 1),
  ...Array.from({ length: points }, (_, i) =>
    internal(
      'cell' + i,
      'Tape point ' + (i + 1),
      1000,
      Math.round(880 * Math.sin((2 * Math.PI * i) / points)),
      -1000,
    ),
  ),
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const drift = { ...defaults, wave: 5, tune: 27, sample: 0, levels: 0, curve: 21, smooth: 31, phase: 78 }

export const device: Module = {
  id: 'headwater',
  title: 'Headwater Hi-Fi',
  kind: 'modulator',
  accent: '#8ce7ee',
  help: 'Period sets beats per turn. Trigger resets the wave on the beat grid. Capture prints four beats of the live wave to editable tape. Input adds the selected strip to the control signal.',
  dials,
  sense: true,
  modulate,
  presets: [
    { name: 'Blue dial', patch: defaults },
    {
      name: 'Switchback',
      patch: {
        ...defaults,
        wave: 2,
        tune: 39,
        trigger: 5,
        sample: 4,
        levels: 4,
        smooth: 21,
        curve: -38,
        phase: 90,
      },
    },
    { name: 'Night ferry', patch: { ...drift, ...capture(drift, 0) } },
    {
      name: 'Relay',
      patch: { ...defaults, wave: 6, tune: 17, trigger: 7, sample: 3, levels: 0, smooth: 55 },
    },
  ],
}
