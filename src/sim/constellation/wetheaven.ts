import { draw } from '@waterfallsim/studio/scene/note'
import type { Dial, Module, Patch } from '@waterfallsim/studio/scene/constellation/types'

export const modes = ['Sequence', 'Weighted', 'Gesture']
export const directions = ['Forward', 'Reverse', 'Bounce']

type Five = [number, number, number, number, number]
interface Source {
  rate: number
  length: number
  direction: number
  steps: [number, number, number, number, number, number, number, number]
  weights: Five
  values: Five
  gesture: number
}
const sources: Source[] = [
  {
    rate: 2,
    length: 8,
    direction: 0,
    gesture: 72,
    steps: [6, 28, 52, 37, 68, 88, 74, 98],
    weights: [40, 5, 30, 8, 55],
    values: [5, 20, 50, 80, 95],
  },
  {
    rate: 3,
    length: 5,
    direction: 2,
    gesture: 30,
    steps: [92, 65, 78, 32, 15, 55, 60, 43],
    weights: [8, 45, 12, 31, 4],
    values: [0, 24, 51, 76, 100],
  },
  {
    rate: 1,
    length: 7,
    direction: 1,
    gesture: 62,
    steps: [10, 80, 20, 90, 30, 100, 40, 60],
    weights: [15, 90, 15, 5, 25],
    values: [13, 40, 55, 63, 88],
  },
]
type Row = [a: number, b: number, c: number, offset: number, rise: number, fall: number]
const matrix: Row[] = [
  [100, 0, 0, 50, 0, 0],
  [0, 100, 0, 50, 0, 0],
  [-70, 0, 30, 50, 34, 74],
  [20, 70, -30, 56, 80, 25],
  [55, -45, 0, 40, 58, 58],
  [-20, 0, 80, 50, 0, 60],
  [0, -65, 35, 48, 50, 10],
  [32, 32, 36, 62, 93, 92],
]

export const lanes = sources.map((_, i) => i)
export const outputs = matrix.map((_, i) => i)
const keys = sources.map((s, i) => ({
  mode: 'mode' + i,
  rate: 'rate' + i,
  direction: 'direction' + i,
  length: 'length' + i,
  gesture: 'gesture' + i,
  steps: s.steps.map((_, j) => 'step' + i + '_' + j),
  weights: s.weights.map((_, j) => 'weight' + i + '_' + j),
  values: s.values.map((_, j) => 'value' + i + '_' + j),
}))

/** Reroll only the distribution. Hash the saved weights for the next edit
 * so that undo and a second roll reproduce the same five numbers. */
export function randomize(p: Patch, lane: number): Patch {
  const weights = keys[lane]!.weights
  const seed = weights.reduce((n, k) => Math.imul(n, 101) + p[k]!, p.seed!)
  return Object.fromEntries(weights.map((k, j) => [k, 1 + Math.floor(draw(seed, j, lane) * 100)]))
}

function clock(tick: number) {
  return Number.isFinite(tick) ? Math.max(0, Math.min(tick, Number.MAX_SAFE_INTEGER)) : 0
}

/** One draw per source and subdivision, shared by every matrix row. */
export function position(p: Patch, tick: number, lane: number) {
  const k = keys[lane]!
  const mode = p[k.mode]
  if (mode === 2) return -1
  const step = Math.floor(clock(tick) / p[k.rate]!)
  if (mode === 1) {
    let total = 0
    for (const key of k.weights) total += p[key]!
    if (!total) return -1
    let roll = draw(p.seed!, step, lane) * total
    for (let j = 0; j < k.weights.length; j++) {
      roll -= p[k.weights[j]!]!
      if (roll < 0) return j
    }
    return -1
  }
  const length = p[k.length]!
  if (length === 1) return 0
  if (p[k.direction] === 1) return length - 1 - (step % length)
  if (p[k.direction] === 2) {
    const end = length - 1
    return end - Math.abs(end - (step % (2 * end)))
  }
  return step % length
}

function percent(p: Patch, tick: number, lane: number) {
  const k = keys[lane]!
  if (p[k.mode] === 2) return p[k.gesture]!
  const j = position(p, tick, lane)
  if (j < 0) return 50
  return p[p[k.mode] === 1 ? k.values[j]! : k.steps[j]!]!
}

export function source(p: Patch, tick: number, lane: number) {
  return percent(p, tick, lane) / 100
}

/** Time to traverse 99% of a change. Each 11 dial marks double the time,
 * from 1/32 of a sixteenth up to a whole note. Zero bypasses that edge. */
export function slewTicks(value: number) {
  return value ? 2 ** ((value - 1) / 11 - 5) : 0
}

export function modulate(p: Patch, tick: number, output: number) {
  const a = p['mix' + output + '_0']!
  const b = p['mix' + output + '_1']!
  const c = p['mix' + output + '_2']!
  const center = p['offset' + output]! * 100
  function blend(t: number) {
    let v = center
    if (a) v += a * (percent(p, t, 0) - 50)
    if (b) v += b * (percent(p, t, 1) - 50)
    if (c) v += c * (percent(p, t, 2) - 50)
    return Math.max(0, Math.min(1, v / 10000))
  }

  const now = clock(tick)
  const rise = slewTicks(p['rise' + output]!)
  const fall = slewTicks(p['fall' + output]!)
  if (!rise && !fall) return blend(now)

  // Steps and draws only change at whole ticks. Reconstruct the one-pole
  // response from the patch on any seek, including interrupted ramps. Five
  // settling periods bound prior error by 1e-10 and work by 80 ticks.
  const last = Math.floor(now)
  const first = Math.max(0, last - Math.ceil(5 * Math.max(rise, fall)))
  let level = blend(first)
  for (let t = first + 1; t <= last; t++) {
    const target = blend(t)
    if (level === target) continue
    const duration = target > level ? rise : fall
    const elapsed = t === last ? now - t : 1
    if (!duration) level = target
    else level += (target - level) * -Math.expm1((-2 * Math.LN10 * elapsed) / duration)
  }
  return level
}

const stored = (key: string, label: string, value: number, min = 0, max = 100): Dial => ({
  key,
  label,
  value,
  min,
  max,
  step: 1,
  hidden: true,
})

const dials: Dial[] = [
  ...sources.map((s, i) => ({
    key: keys[i]!.gesture,
    label: 'Gesture ' + 'ABC'[i],
    value: s.gesture,
    step: 1,
    min: 0,
    max: 100,
    unit: '%',
  })),
  { key: 'seed', label: 'Seed', value: 689, min: 1, max: 65535, step: 1 },
  ...sources.flatMap((s, i) => {
    const k = keys[i]!
    const name = 'ABC'[i] + ' '
    return [
      { ...stored(k.mode, name + 'source', i, 0, 2), choices: modes },
      stored(k.rate, name + 'sixteenths per step', s.rate, 1, 16),
      stored(k.length, name + 'steps', s.length, 1, 8),
      { ...stored(k.direction, name + 'direction', s.direction, 0, 2), choices: directions },
      ...s.steps.map((v, j) => stored(k.steps[j]!, name + 'step ' + (j + 1), v)),
      ...s.weights.map((v, j) => stored(k.weights[j]!, name + 'weight ' + (j + 1), v)),
      ...s.values.map((v, j) => stored(k.values[j]!, name + 'value ' + (j + 1), v)),
    ]
  }),
  ...matrix.flatMap((row, i) => {
    const name = 'Output ' + (i + 1) + ' '
    return [
      ...lanes.map(j => stored('mix' + i + '_' + j, name + 'mix ' + 'ABC'[j], row[j]!, -100)),
      stored('offset' + i, name + 'offset', row[3]),
      stored('rise' + i, name + 'rise', row[4]),
      stored('fall' + i, name + 'fall', row[5]),
    ]
  }),
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
function program(name: string, patch: Patch = {}) {
  return { name, patch: { ...defaults, ...patch } }
}

export const device: Module = {
  id: 'wetheaven',
  title: 'Stairway to Wet Heaven',
  kind: 'modulator',
  accent: '#89e0ff',
  patterns: false,
  outputs: 8,
  help: 'Three sources feed eight outputs. Negative amounts invert a source around the offset. Rise and fall shape each blend.',
  dials,
  modulate,
  presets: [
    program('Sky steps'),
    program('Switchbacks', {
      mode1: 0,
      mode2: 0,
      length0: 4,
      direction0: 2,
      rate0: 1,
      rate1: 2,
      rate2: 3,
      mix0_0: 70,
      mix0_1: -30,
      mix1_1: 60,
      mix1_2: 40,
      rise1: 42,
      fall1: 83,
    }),
    program('Soft hail', {
      mode0: 1,
      mode2: 1,
      seed: 4058,
      rate0: 1,
      rate1: 4,
      rate2: 2,
      mix0_0: 60,
      mix0_2: 40,
      rise0: 17,
      fall0: 90,
      rise1: 90,
      fall1: 17,
      weight0_0: 72,
      weight0_2: 8,
      weight0_4: 14,
      weight1_4: 66,
    }),
    program('Handrail', {
      mode0: 2,
      mode1: 0,
      mode2: 2,
      gesture0: 35,
      gesture2: 83,
      rate1: 1,
      mix0_0: 45,
      mix0_1: 55,
      mix1_1: -50,
      mix1_2: 50,
      rise0: 35,
      fall0: 68,
    }),
  ],
}
