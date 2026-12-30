import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export type Motor = 'read' | 'spin'
export type Point = { x: number; y: number }
export const lanes = Array.from({ length: 8 }, (_, i) => i)
export const motors = ['read', 'spin'] as const
export const slots = ['a', 'b'] as const

const tau = 2 * Math.PI
const wrap = (n: number) => (n - Math.floor(n)) % 1

// Clockwise from north. Use the same ordered vertices for interpolation and drawing.
function polygon(count: number, stride = 1, inner = 1, offset = 0): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = tau * (((i * stride) % count) / count + offset)
    const radius = i % 2 ? inner : 1
    return { x: radius * Math.sin(angle), y: radius * Math.cos(angle) }
  })
}

const corners = polygon(4, 1, 1, 0.125)
export const paths = [
  { name: 'Triangle', points: polygon(3) },
  { name: 'Diamond', points: polygon(4) },
  { name: 'Pentagram', points: polygon(5, 2) },
  { name: 'Hexagon', points: polygon(6) },
  { name: 'Bow tie', points: [0, 2, 3, 1].map(i => corners[i]!) },
  { name: 'Octagram', points: polygon(8, 3) },
  { name: 'Rose', points: polygon(16, 1, 0.42) },
]
const periods = [0, 0.5, 1, 2, 3, 4, 6, 8, 12, 16, 32, 64, 128, 256]
export const timing = [
  'Hold',
  '1/32',
  '1/16',
  '1/8',
  '3/16',
  '1/4',
  '3/8',
  '1/2',
  '3/4',
  '1 bar',
  '2 bars',
  '4 bars',
  '8 bars',
  '16 bars',
  'Fine',
]
export const ratios = ['÷16', '÷8', '÷4', '÷2', '×1', '×2', '×4', '×8', '×16']

// Each lane has two patch cords. Socket numbers are independent of the instruments
// assigned to them, so recalling a shape never edits another device or its wiring.
const controls = ['range', 'center', 'readPhase', 'spinPhase'] as const
const names = ['Range', 'Center', 'Read phase', 'Spin phase']
export const destinations = [
  'Off',
  'Output 1',
  'Output 2',
  'Output 3',
  'Output 4',
  ...lanes.flatMap(i => names.map(name => i + 1 + ' · ' + name)),
]
export function destination(key: string) {
  return destinations.findIndex((_name, i) => i >= 5 && field(i) === key)
}
function field(to: number) {
  return controls[(to - 5) % controls.length]! + Math.floor((to - 5) / controls.length)
}

const dial = (key: string, label: string, value: number, max = 100, step = 1): Dial => ({
  key,
  label,
  min: 0,
  max,
  step,
  value,
  hidden: true,
})
const choice = (key: string, label: string, value: number, choices: string[]): Dial => ({
  ...dial(key, label, value, choices.length - 1),
  choices,
})
const toggle = (key: string, label: string, value = 0) => dial(key, label, value, 1)

function motorDials(motor: Motor) {
  const read = motor === 'read'
  const label = read ? 'Read' : 'Spin'
  return [
    choice(motor, label + ' period', read ? 9 : 12, timing),
    dial(motor + 'Fine', label + ' cycles per beat', read ? 0.217 : 0.019, read ? 10 : 1, 0.001),
    toggle(motor + 'Reverse', 'Reverse ' + motor, read ? 0 : 1),
    dial(motor + 'Phase', label + ' phase', read ? 12 : 0),
    dial(motor + 'Origin', label + ' reset offset', 0, 16, 0.000001),
  ]
}

function laneDials(i: number) {
  const name = 'Lane ' + (i + 1) + ' '
  return [
    choice('axis' + i, name + 'axis', i % 2, ['X', 'Y']),
    toggle('fold' + i, name + 'fold', i === 2 || i === 3 ? 1 : 0),
    toggle('invert' + i, name + 'invert', i === 3 || i === 7 ? 1 : 0),
    dial('range' + i, name + 'range', i < 2 ? 100 : 80),
    dial('center' + i, name + 'center', 50),
    ...motors.flatMap(m => [
      choice(m + 'Ratio' + i, name + m + ' speed', i < 4 ? 4 : m === 'read' ? 3 : 5, ratios),
      dial(m + 'Phase' + i, name + m + ' phase', i < 4 ? 0 : (i - 3) * (m === 'read' ? 13 : 7)),
    ]),
    choice('a' + i, name + 'socket A', i < 4 ? i + 1 : 0, destinations),
    choice('b' + i, name + 'socket B', 0, destinations),
  ]
}

const dials = [
  choice(
    'path',
    'Path',
    2,
    paths.map(p => p.name),
  ),
  choice('unit', 'Read interval', 1, ['Line', 'Lap']),
  choice(
    'lane',
    'Selected lane',
    0,
    lanes.map(i => String(i + 1)),
  ),
  ...motors.flatMap(motorDials),
  ...lanes.flatMap(laneDials),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

// Both grid and continuous rates use the host's fractional sixteenth clock.
// The line rate advances one segment per period, regardless of its length.
export function speed(p: Patch, m: Motor) {
  const period = periods[p[m]!]
  const rate = period === undefined ? p[m + 'Fine']! / 4 : period ? 1 / period : 0
  const edges = m === 'read' && !p.unit ? paths[p.path!]!.points.length : 1
  return (p[m + 'Reverse'] ? -rate : rate) / edges
}

export function retime(p: Patch, tick: number, changes: Patch) {
  const next = { ...p, ...changes }
  const result = { ...changes }
  for (const m of motors) {
    const diff = speed(p, m) - speed(next, m)
    if (diff) result[m + 'Origin'] = 16 * wrap((p[m + 'Origin']! + diff * tick) / 16)
  }
  return result
}

export function reset(p: Patch, tick: number, m: Motor): Patch {
  return { [m + 'Origin']: 16 * wrap((-tick * speed(p, m)) / 16), [m + 'Phase']: 0 }
}

// Preserve 16 whole cycles across timing edits so even the slowest divider
// keeps its position. The two phase trims are independent of the speed ratio.
function phase(p: Patch, tick: number, lane: number, m: Motor) {
  const ratio = 2 ** (p[m + 'Ratio' + lane]! - 4)
  const cycles = speed(p, m) * tick + p[m + 'Origin']!
  return wrap(cycles * ratio + (p[m + 'Phase']! + p[m + 'Phase' + lane]!) / 100)
}

export function position(points: readonly Point[], read: number, spin: number): Point {
  const step = wrap(read) * points.length
  const i = Math.floor(step)
  const a = points[i]!
  const b = points[(i + 1) % points.length]!
  const x = a.x + (step - i) * (b.x - a.x)
  const y = a.y + (step - i) * (b.y - a.y)
  const c = Math.cos(tau * spin)
  const s = Math.sin(tau * spin)
  return { x: x * c + y * s, y: y * c - x * s }
}

// Fold refers to distance from the axis center. Out-of-range excursions
// from the center trim reflect at the end stops in either response mode.
export function response(p: Patch, i: number, coordinate: number) {
  const u = p['fold' + i] ? Math.abs(coordinate) : (coordinate + 1) / 2
  const signed = (p['invert' + i] ? 1 - u : u) - 0.5
  const v = (p['center' + i]! + p['range' + i]! * signed) / 100
  return Math.min(1, v > 1 ? 2 - v : Math.abs(v))
}

export function sample(p: Patch, tick: number, i: number) {
  const read = phase(p, tick, i, 'read')
  const spin = phase(p, tick, i, 'spin')
  const point = position(paths[p.path!]!.points, read, spin)
  const coordinate = p['axis' + i] ? point.y : point.x
  return { ...point, read, spin, coordinate, value: response(p, i, coordinate) }
}

export function assign(p: Patch, key: string, to: number): Patch {
  const changes: Patch = {}
  for (const i of lanes)
    for (const slot of slots) {
      if (to && p[slot + i] === to) changes[slot + i] = 0
    }
  changes[key] = to
  return changes
}

// Compute each lane after its inputs. Only cords inside a feedback loop read
// the source's base signal, so a seek needs no previous frame or mutable state.
export function fieldAt(p: Patch, tick: number) {
  const sources: number[] = []
  const cords: { source: number; target: number; key: string }[] = []
  for (const i of lanes) {
    for (const slot of slots) {
      const to = p[slot + i]!
      if (!to) continue
      sources[to] = i
      if (to < 5) continue
      cords.push({ source: i, target: Math.floor((to - 5) / controls.length), key: field(to) })
    }
  }
  if (!cords.length) return { effective: p, sources }
  // Eight bits capture every direct and indirect dependency for one lane.
  const inputs = new Uint8Array(lanes.length)
  for (const { source, target } of cords) inputs[target] = inputs[target]! | (1 << source)
  for (const via of lanes)
    for (const i of lanes) {
      if (inputs[i]! & (1 << via)) inputs[i] = inputs[i]! | inputs[via]!
    }
  const effective = { ...p }
  const values: number[] = []
  function resolve(i: number): number {
    if (values[i] !== undefined) return values[i]!
    for (const { source, target, key } of cords) {
      if (target !== i) continue
      const inLoop = inputs[source]! & (1 << i)
      effective[key] = 100 * (inLoop ? sample(p, tick, source).value : resolve(source))
    }
    const value = sample(effective, tick, i).value
    values[i] = value
    return value
  }
  for (const { target } of cords) resolve(target)
  return { effective, sources }
}

export function modulate(p: Patch, tick: number, index: number, _samples?: Float32Array, target = 0.5) {
  const { effective, sources } = fieldAt(p, tick)
  const i = sources[index + 1]
  return i === undefined ? Math.min(1, Math.max(0, target)) : sample(effective, tick, i).value
}

export const device: Module = {
  routable: motors.map(m => m + 'Phase'),
  id: 'compassrose',
  title: 'Compass Rose Royale',
  kind: 'modulator',
  accent: '#f4c36b',
  help: 'Eight readers trace a rotating path. Each can send X or Y to two controls on the compass or the rack.',
  dials,
  modulate,
  presets: [
    {
      name: 'Four Winds',
      patch: { ...initial, path: 1, read: 8, readPhase: 0, spin: 0, range2: 100, range3: 100 },
    },
    {
      name: 'Cross Deal',
      patch: {
        ...initial,
        path: 4,
        read: 4,
        unit: 0,
        spin: 10,
        spinReverse: 0,
        readRatio1: 5,
        spinRatio1: 3,
        readPhase3: 25,
        a4: destination('range0'),
        b4: destination('center2'),
      },
    },
    {
      name: 'Velvet Tide',
      patch: {
        ...initial,
        path: 6,
        read: 14,
        readFine: 0.071,
        spin: 14,
        spinFine: 0.028,
        readReverse: 1,
        spinRatio2: 6,
        readRatio3: 3,
        range0: 72,
        range1: 72,
        a6: destination('spinPhase1'),
        b6: destination('readPhase3'),
        a7: destination('center0'),
      },
    },
  ],
}

// Project a pointer onto the nearest segment of the rotated track.
export function seek(points: readonly Point[], spin: number, point: Point) {
  let distance = Infinity
  let read = 0
  for (let j = 0; j < points.length; j++) {
    const a = position(points, j / points.length, spin)
    const b = position(points, (j + 1) / points.length, spin)
    const dx = b.x - a.x
    const dy = b.y - a.y
    const t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)
    const u = Math.min(1, Math.max(0, t))
    const d = (a.x + dx * u - point.x) ** 2 + (a.y + dy * u - point.y) ** 2
    if (d < distance) {
      read = (j + u) / points.length
      distance = d
    }
  }
  return read
}
