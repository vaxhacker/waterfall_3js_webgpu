import type { Dial, Module, Patch } from '@waterfallsim/studio/scene/constellation/types'

export const letters = ['A', 'B', 'C', 'D']
export const taps = [0, 1, 2, 3, 4, 5]
export const cards = [0, 1, 2, 3, 4, 5, 6, 7]
export const size = 32
export const points = Array.from({ length: size }, (_, i) => i)
export const shapes = ['Sine', 'Triangle', 'Rise', 'Fall', 'Square', 'Random']
export const operators = ['Average', 'Multiply', 'Difference', 'Maximum', 'Minimum', 'Ring']
export const inputs = ['Blend', 'Relay', ...letters.map(l => 'Dial ' + l), 'Wave X', 'Wave Y', 'Pair']
export const formats = ['CV', 'Gate', 'Trigger', 'MIDI CC']
export const ratios = [0.25, 0.5, 1, 1.5, 2, 3, 4, 8]
const unit = (v: number) => Math.max(0, Math.min(1, v))
const wrap = (v: number) => (v - Math.floor(v)) % 1
const index = (v: number, count: number) => ((v % count) + count) % count
export const key = (lane: number, i: number) => 'g' + lane + '_' + index(i, size)

// Both freehand edits and real-time knob passes fill skipped bins, including
// the loop seam. Even a long pointer hold writes at most one lap.
export function stroke(lane: number, start: number, from: number, end: number, to: number): Patch {
  const patch: Patch = {}
  const count = Math.abs(end - start)
  for (let i = Math.max(0, count - size + 1); i <= count; i++) {
    const value = count ? from + ((to - from) * i) / count : to
    patch[key(lane, start + Math.sign(end - start) * i)] = Math.round(100 * unit(value))
  }
  return patch
}

export function gesture(p: Patch, lane: number, phase: number) {
  const at = wrap(phase) * size
  const i = Math.floor(at)
  const a = p[key(lane, i)]!
  return (a + (p[key(lane, i + 1)]! - a) * (at - i)) / 100
}

function draw(seed: number, cycle: number, stream: number) {
  let x =
    Math.imul(cycle + 1, 0x9e3779b1) ^ Math.imul(seed + 5, 0x85ebca6b) ^ Math.imul(stream + 1, 0xc2b2ae35)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

// A failed relay contact keeps the previous successful dial within the last
// eight cycles. After a full lap of misses the relay rests at midrange.
export function contact(p: Patch, cycle: number) {
  for (let age = 0; age < cards.length; age++) {
    const i = index(cycle - age, cards.length)
    if (draw(p.seed!, cycle - age, 0) * 100 < p['odds' + i]!) return i
  }
  return -1
}

function relay(p: Patch, clock: number) {
  const step = contact(p, Math.floor(clock))
  return step < 0 ? 0.5 : gesture(p, p['slot' + step]!, clock)
}

// The skew changes the duration of alternate half waves. Only local phase
// moves. The host supplies both the transport and the duration of every tick.
export function wave(p: Patch, clock: number, channel: number) {
  const t = clock * ratios[p['ratio' + channel]!]! + p.phase! / 360 + channel * 0.25
  const count = p.sample!
  const pos = count ? Math.floor(wrap(t) * count) / count : wrap(t)
  const mid = 0.5 + p.skew! / 250
  const u = pos < mid ? pos / (2 * mid) : 0.5 + (pos - mid) / (2 * (1 - mid))
  const x = u ** (2 ** (p.squeeze! / 50))
  let y: number
  switch (p['wave' + channel]) {
    case 0:
      y = 0.5 - 0.5 * Math.cos(2 * Math.PI * x)
      break
    case 1:
      y = 1 - Math.abs(2 * x - 1)
      break
    case 2:
      y = x
      break
    case 3:
      y = 1 - x
      break
    case 4:
      y = x < 0.5 ? 1 : 0
      break
    default:
      y = draw(p.seed!, Math.floor(t) * 8 + Math.min(7, Math.floor(x * 8)), channel + 1)
  }
  return unit(y + p.bend! * 0.01 * y * (1 - y))
}

export function pair(x: number, y: number, op: number) {
  switch (op) {
    case 1:
      return x * y
    case 2:
      return Math.abs(x - y)
    case 3:
      return Math.max(x, y)
    case 4:
      return Math.min(x, y)
    case 5:
      return 0.5 + 0.5 * (2 * x - 1) * (2 * y - 1)
    default:
      return (x + y) / 2
  }
}

/** A host may supply three independent normalized readings instead of the built-in sources. */
export function blend(p: Patch, first: number, second: number, third: number) {
  const a = p.motion!,
    b = p.osc!,
    c = p.combine!
  return a + b + c ? unit((a * first + b * second + c * third) / (a + b + c)) : 0.5
}

export function source(p: Patch, tick: number, input: number) {
  const clock = tick / p.cycle!
  if (input === 1) return relay(p, clock)
  if (input >= 2 && input <= 5) return gesture(p, input - 2, clock)
  const x = wave(p, clock, 0)
  if (input === 6) return x
  const y = wave(p, clock, 1)
  if (input === 7) return y
  const joined = pair(x, y, p.operator!)
  if (input === 8) return joined
  return blend(p, relay(p, clock), x, joined)
}

// Resolve the historical clock before reading the relay, including the
// seeded chance and noise streams. This also works on seeks and offline reads.
function read(p: Patch, tick: number, i: number) {
  const at = tick - p['delay' + i]! / 4
  const hold = p['hold' + i]! / 4
  return source(p, hold ? Math.floor(at / hold) * hold : at, p['input' + i]!)
}

export function tap(p: Patch, tick: number, i: number) {
  const mode = p['format' + i]!
  const at = mode === 2 ? Math.floor(tick * 4) / 4 : tick
  let v = read(p, at, i)
  if (mode === 1) v = Number(v >= 0.5)
  if (mode === 2) v = Number(v >= 0.5 && read(p, at - 0.25, i) < 0.5)
  const lo = p['low' + i]!,
    hi = p['high' + i]!
  const result = unit((lo + (hi - lo) * v) / 100)
  return mode === 3 ? Math.round(127 * result) / 127 : result
}

/** Supply six separate lanes to SDK hosts. The studio rack selects four. */
export function signals(p: Patch, tick: number) {
  return taps.map(i => tap(p, tick, i))
}

/** Conversion only. Selecting a destination or sending bytes belongs to the host. */
export function midiCC(p: Patch, tick: number, i: number): [number, number, number] {
  return [0xb0 + p.channel! - 1, p['cc' + i]!, Math.round(127 * tap(p, tick, i))]
}

export function modulate(p: Patch, tick: number, output: number) {
  return tap(p, tick, p['wire' + output]!)
}

const stored = (key: string, label: string, value: number, max: number, min = 0): Dial => ({
  key,
  label,
  value,
  min,
  max,
  step: 1,
  hidden: true,
})
const dial = (key: string, label: string, value: number, min: number, max: number, unit = '%'): Dial => ({
  key,
  label,
  value,
  min,
  max,
  step: 1,
  unit,
})
function contour(lane: number, i: number) {
  const t = i / size
  const a = 2 * Math.PI * t
  if (lane === 0) return Math.round(49 + 33 * Math.sin(a + 0.36) + 12 * Math.sin(3 * a))
  if (lane === 1) return Math.round(12 + 78 * (1 - Math.abs(2 * wrap(t * 2 + 0.2) - 1)))
  if (lane === 2) return Math.round(10 + 86 * Math.exp(-5 * wrap(t * 3)))
  return Math.round(48 + 29 * Math.cos(2 * a) - 15 * Math.sin(5 * a))
}

const dials: Dial[] = [
  dial('cycle', 'Gesture length', 8, 1, 64, ' steps'),
  dial('phase', 'Wave phase', 38, 0, 359, '°'),
  dial('squeeze', 'Squeeze', 12, -100, 100),
  dial('skew', 'Half-wave skew', -16, -100, 100),
  dial('bend', 'Wave bend', 18, -100, 100),
  { ...dial('sample', 'Wave samples', 0, 0, 32, ''), display: n => (n ? String(n) : 'Continuous') },
  dial('motion', 'Blend · relay', 75, 0, 100),
  dial('osc', 'Blend · wave X', 30, 0, 100),
  dial('combine', 'Blend · pair', 43, 0, 100),
  stored('lane', 'Edit gesture', 0, 3),
  stored('cursor', 'Edit point', 0, size - 1),
  stored('card', 'Edit relay step', 0, 7),
  stored('tap', 'Edit tap', 0, 5),
  stored('seed', 'Chance and noise seed', 173, 65535),
  stored('channel', 'CC channel', 1, 16, 1),
  stored('operator', 'Pair operation', 5, operators.length - 1),
  ...[0, 1].flatMap(i => [
    stored('wave' + i, 'Wave ' + (i ? 'Y' : 'X'), i, shapes.length - 1),
    stored('ratio' + i, 'Cycles per gesture ' + (i ? 'Y' : 'X'), 2 + i, ratios.length - 1),
  ]),
  ...letters.flatMap((letter, i) => [
    stored('wire' + i, 'Output ' + (i + 1) + ' tap', i, 5),
    ...points.map(j => stored(key(i, j), letter + ' point ' + (j + 1), contour(i, j), 100)),
  ]),
  ...cards.flatMap(i => [
    stored('slot' + i, 'Relay ' + (i + 1) + ' dial', [0, 1, 0, 2, 3, 2, 1, 3][i]!, 3),
    stored('odds' + i, 'Relay ' + (i + 1) + ' chance', i % 2 ? 70 : 100, 100),
  ]),
  ...taps.flatMap(i => [
    stored('input' + i, 'Tap ' + (i + 1) + ' source', [0, 1, 8, 6, 7, 1][i]!, inputs.length - 1),
    stored('delay' + i, 'Tap ' + (i + 1) + ' delay', [0, 4, 0, 3, 0, 8][i]!, 64),
    stored('hold' + i, 'Tap ' + (i + 1) + ' hold', i === 2 ? 2 : 0, 32),
    stored('low' + i, 'Tap ' + (i + 1) + ' start', 10, 100),
    stored('high' + i, 'Tap ' + (i + 1) + ' end', 90, 100),
    stored('format' + i, 'Tap ' + (i + 1) + ' type', i < 4 ? 0 : i - 3, 3),
    stored('cc' + i, 'Tap ' + (i + 1) + ' controller', 16 + i, 127),
  ]),
]

export const device: Module = {
  id: 'knobcreek',
  title: 'Knob Creek Relay',
  kind: 'modulator',
  accent: '#ffad58',
  help: 'Drag a dial vertically to record in time, or draw on its trace. Eight relay contacts choose gestures by chance. Route six taps to four outputs.',
  dials,
  modulate,
  presets: [
    { name: 'Brass runner', patch: {} },
    {
      name: 'Stairwell',
      patch: {
        cycle: 4,
        sample: 6,
        wave0: 2,
        wave1: 5,
        ratio1: 4,
        operator: 2,
        input0: 8,
        input1: 8,
        input2: 8,
        input3: 8,
        delay0: 0,
        delay1: 2,
        delay2: 4,
        delay3: 6,
        hold2: 0,
      },
    },
    {
      name: 'Night watch',
      patch: {
        cycle: 24,
        phase: 95,
        squeeze: -34,
        bend: -60,
        skew: 42,
        wave1: 0,
        ratio0: 1,
        ratio1: 2,
        operator: 0,
        motion: 32,
        osc: 75,
        combine: 80,
        input1: 0,
        input2: 0,
        input3: 0,
        delay1: 12,
        delay2: 24,
        delay3: 36,
        hold2: 0,
        low3: 86,
        high3: 14,
      },
    },
    {
      name: 'Contact bounce',
      patch: {
        cycle: 3,
        seed: 386,
        wave0: 5,
        wave1: 4,
        ratio1: 5,
        input0: 1,
        input1: 0,
        wire2: 4,
        wire3: 5,
        odds1: 34,
        odds3: 50,
        odds5: 20,
        odds7: 88,
      },
    },
  ],
}
