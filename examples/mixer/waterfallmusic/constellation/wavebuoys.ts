import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const buoys = Array.from({ length: 16 }, (_, i) => i)
export const outputs = [0, 1, 2, 3]
export const directions = ['Both', 'Up', 'Down']
export const logic = ['OR', 'AND', 'Alt']
// Twelfths of a host sixteenth keep triplet and dotted coincidences exact.
const periods = [3, 6, 8, 12, 16, 18, 24, 32, 36, 48, 72, 96, 144, 192, 384, 768, 1536, 3072, 6144]
export const cycles = [
  '1/64',
  '1/32',
  '1/16 T',
  '1/16',
  '1/8 T',
  '1/16 D',
  '1/8',
  '1/4 T',
  '1/8 D',
  '1/4',
  '1/4 D',
  '1/2',
  '1/2 D',
  '1 bar',
  '2 bars',
  '4 bars',
  '8 bars',
  '16 bars',
  '32 bars',
]
export const intervals = cycles.slice(0, 14)
const tau = 2 * Math.PI
const wrap = (v: number) => v - Math.floor(v)
const clip = (v: number) => Math.max(0, Math.min(1, v))
const period = (p: Patch, key: string) => periods[p[key]!]! / 12

const internal = (key: string, label: string, value: number, max: number, min = 0, step = 1): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step,
  hidden: true,
})
const dials: Dial[] = [
  internal('wave', 'Wave cycle', 14, cycles.length - 1),
  internal('reverse', 'Reverse', 0, 1),
  internal('freeze', 'Frozen tick', -1, 1e12, -1, 0.000001),
  internal('phase', 'Wave phase', 0, 1, 0, 0.000001),
  internal('scanPhase', 'Scan phase', 0, 1, 0, 0.000001),
  internal('holds', 'Held buoys', 0x2949, 65535),
  // A change of speed or direction cannot rewrite a sample already taken.
  { ...internal('sampleAt', 'Held sample tick', -1, 1e12, -1, 0.000001), extension: true },
  ...buoys.map(i => ({
    ...internal('sample' + i, 'Held height ' + (i + 1), 0, 1, -1, 0.000001),
    extension: true,
  })),
  internal('interval', 'Sample interval', 6, intervals.length - 1),
  internal('direction', 'Step direction', 0, directions.length - 1),
  internal('logic', 'Trigger logic', 0, logic.length - 1),
  internal('gates', 'Trigger pattern', 0x4488, 65535),
  { ...internal('slew', 'Step slew', 18, 100), unit: '%' },
  ...outputs.flatMap(i => [
    internal('source' + i, 'Output ' + (i + 1) + ' buoy', [1, 5, 9, 14][i]!, 16, 1),
    internal('range' + i, 'Output ' + (i + 1) + ' range', [90, 72, -80, 60][i]!, 100, -100),
    internal('center' + i, 'Output ' + (i + 1) + ' center', [50, 55, 50, 42][i]!, 100),
  ]),
  { key: 'position', label: 'Position', min: 0, max: 100, step: 1, value: 8, unit: '%' },
  { key: 'spread', label: 'Spread', min: 0, max: 4, step: 0.05, value: 1.25, unit: '×' },
  { key: 'ripple', label: 'Ripple', min: 0, max: 100, step: 1, value: 32, unit: '%' },
  { key: 'swell', label: 'Swell', min: 0, max: 100, step: 1, value: 40, unit: '%' },
  {
    key: 'shape',
    label: 'Scan shape',
    min: 0,
    max: 3,
    step: 1,
    value: 0,
    choices: ['Sine', 'Triangle', 'Ramp', 'Square'],
  },
  {
    key: 'scan',
    label: 'Scan cycle',
    min: 0,
    max: cycles.length - 1,
    step: 1,
    value: 16,
    choices: cycles,
    hidden: true,
  },
  { key: 'amount', label: 'Scan range', min: 0, max: 100, step: 1, value: 25, unit: '%' },
]
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

export function shift(mask: number) {
  return ((mask << 1) & 65535) | (mask >>> 15)
}

/** Repeatable, count-preserving permutation. A nontrivial mask always moves. */
export function shuffle(mask: number) {
  const indices = buoys.slice()
  let seed = mask
  for (let i = 15; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor((seed * (i + 1)) / 4294967296)
    const temp = indices[i]!
    indices[i] = indices[j]!
    indices[j] = temp
  }
  const mixed = indices.reduce((bits, index, i) => bits | (((mask >> index) & 1) << i), 0)
  return mixed === mask ? shift(mask) : mixed
}

export function playhead(p: Patch, tick: number) {
  return p.freeze! >= 0 ? p.freeze! : Math.max(0, tick)
}

function speed(p: Patch, key: string) {
  return (p.reverse ? -1 : 1) / period(p, key)
}

// Rates and transport direction may change without jumping across the wave.
// Freeze stores the sample instant as well so held buoys keep their own heights.
export function retime(p: Patch, tick: number, edit: Patch): Patch {
  const next = { ...p, ...edit }
  const t = playhead(p, tick)
  const u = playhead(next, tick)
  const latch: Patch = { sampleAt: u }
  for (const i of buoys) {
    latch['sample' + i] = p.holds! & (1 << i) ? buoyAt(p, t, i) : -1
  }
  return {
    ...edit,
    ...latch,
    phase: wrap(p.phase! + t * speed(p, 'wave') - u * speed(next, 'wave')),
    scanPhase: wrap(p.scanPhase! + t * speed(p, 'scan') - u * speed(next, 'scan')),
  }
}

function scan(p: Patch, phase: number) {
  if (p.shape === 1) return 1 - 4 * Math.abs(phase - 0.5)
  if (p.shape === 2) return 2 * phase - 1
  if (p.shape === 3) return phase < 0.5 ? -1 : 1
  return Math.sin(tau * phase)
}

/** A continuous surface. Integer x values are the sixteen buoy positions. */
export function waveAt(p: Patch, t: number, x: number) {
  const sweep = scan(p, wrap(p.scanPhase! + t * speed(p, 'scan')))
  const turn = wrap(p.phase! + t * speed(p, 'wave') + p.position! / 100 + (sweep * p.amount!) / 200)
  const a = tau * turn
  const b = (tau * x * p.spread!) / 16
  const phase = a + b + 0.012 * p.ripple! * Math.sin(2 * b - a)
  const amplitude = 1 - 0.005 * p.swell! * (1 - Math.sin(2 * a + b))
  return 0.5 + 0.5 * amplitude * Math.sin(phase)
}

export const gated = (p: Patch, tick: number) => !!(p.gates! & (1 << (Math.floor(tick) & 15)))

/** Previous edge (inclusive) or next edge (exclusive). Every pair of patterns
 * repeats within three bars. With no AND coincidence the initial sample stays. */
export function sampleEdge(p: Patch, tick: number, next = false) {
  const width = periods[p.interval!]!
  const time = Math.floor(tick * 12 + 1e-8)
  const clock = (Math.floor(time / width) + Number(next)) * width
  let step = Math.floor(time / 12) + Number(next)
  for (let i = 0; i < 48; i++, step += next ? 1 : -1) {
    const edge = step * 12
    if (!next && edge < 0) break
    if (p.logic !== 1 && (next ? edge >= clock : edge <= clock)) break
    if (p.logic === 2) {
      // Alt bypasses stepping while a gate is high. Latch again on release.
      if (gated(p, step - 1) && !gated(p, step)) return step
    } else if (gated(p, step) && (p.logic === 0 || edge % width === 0)) return step
  }
  return p.logic === 1 ? (next ? Infinity : 0) : Math.max(0, clock / 12)
}

// A one-way latch starts at the most recent turning point when the sample
// interval spans it. Use a phase grid so the turn is stable across frame rates.
function bypass(p: Patch, tick: number, i: number) {
  if (p.logic === 2 && gated(p, tick)) return true
  if (!p.direction) return false
  const slope = waveAt(p, tick, i) - waveAt(p, tick - 0.00001, i)
  return p.direction === 1 ? slope < 0 : slope > 0
}

function latch(p: Patch, tick: number, i: number, edge: number) {
  const at = (t: number) => waveAt(p, t, i)
  if (!p.direction) return at(edge)
  const sign = p.direction === 1 ? 1 : -1
  const now = at(tick)
  const grain = Math.min(period(p, 'wave'), p.amount ? period(p, 'scan') : Infinity) / 32
  let v = now
  let n = Math.floor(tick / grain)
  for (let k = 0; k < 64; k++, n--) {
    const t = Math.max(edge, n * grain)
    const sample = at(t)
    if (sign * (sample - v) > 0) return v
    v = sample
    if (t === edge) break
  }
  return v
}

export function buoyAt(p: Patch, tick: number, i: number) {
  const t = playhead(p, tick)
  if (!(p.holds! & (1 << i)) || bypass(p, t, i)) return waveAt(p, t, i)
  const edge = sampleEdge(p, t)
  const changed = p.sampleAt ?? -1
  const saved = p['sample' + i] ?? -1
  if (saved >= 0 && edge <= changed && changed <= t) return saved
  const value = latch(p, t, i, edge)
  if (!edge || !p.slew) return value
  // End the ramp by the next edge, including a trigger between clock pulses.
  const duration = (Math.min(period(p, 'interval'), sampleEdge(p, t, true) - edge) * p.slew) / 100
  const f = clip((t - edge) / duration)
  if (f >= 1) return value
  const before = edge - 0.00001
  const previousEdge = sampleEdge(p, before)
  const previous = bypass(p, before, i)
    ? waveAt(p, edge, i)
    : saved >= 0 && previousEdge <= changed && changed < edge
      ? saved
      : latch(p, before, i, previousEdge)
  return previous + (value - previous) * f * f * (3 - 2 * f)
}

export function modulate(p: Patch, tick: number, index: number) {
  const v = buoyAt(p, tick, p['source' + index]! - 1)
  return clip((p['center' + index]! + p['range' + index]! * (v - 0.5)) / 100)
}

export const device: Module = {
  patterns: true,
  tone: ['slew', 'position', 'spread', 'swell'],
  id: 'wavebuoys',
  title: 'Buoy Band',
  kind: 'modulator',
  accent: '#ffbf69',
  help: 'Sixteen buoys share a wave. The sample clock and trigger row step the brass buoys. Alt lets them drift on lit beats.',
  dials,
  modulate,
  presets: [
    { name: 'Jetty lights', patch: { ...base } },
    {
      name: 'Crab walk',
      patch: {
        ...base,
        wave: 13,
        spread: 2,
        ripple: 15,
        swell: 16,
        holds: 0xffff,
        direction: 1,
        interval: 3,
        gates: 0x4929,
        logic: 1,
        slew: 0,
        amount: 0,
        source0: 2,
        source1: 2,
        range1: -72,
        source2: 10,
        source3: 12,
      },
    },
    {
      name: 'Glass tide',
      patch: {
        ...base,
        wave: 15,
        reverse: 1,
        spread: 0.75,
        ripple: 72,
        swell: 65,
        holds: 0xb36c,
        direction: 2,
        interval: 8,
        gates: 0x1111,
        logic: 2,
        slew: 86,
        shape: 1,
        amount: 65,
        scan: 14,
        source0: 3,
        source1: 7,
        source2: 14,
        source3: 16,
      },
    },
  ],
}
