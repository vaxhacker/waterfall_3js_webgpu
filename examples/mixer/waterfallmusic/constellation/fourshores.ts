import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const corners = ['A', 'B', 'C', 'D'] as const
export const lanes = [0, 1, 2, 3] as const
export const grid = { x: 184, y: 168 }
export const memory = (corner: number, lane: number) => corners[corner]! + (lane + 1)
const unit = (n: number) => Math.max(0, Math.min(1, n))
type Point = { x: number; y: number }

// A B across the top, C D across the bottom. Only the manual pad is quantized.
export function place({ x, y }: Point): Patch {
  return { loop: 0, x: Math.round(unit(x) * grid.x), y: Math.round(unit(y) * grid.y) }
}

export function recall(corner: number): Patch {
  return { corner, ...place({ x: corner % 2, y: Math.floor(corner / 2) }) }
}

export function pathPoint(p: Patch, phase: number): Point {
  const t = phase - Math.floor(phase)
  const radius = p.reach! / 200
  if (p.path === 2) {
    // Zero velocity at each bend keeps the route continuous through the corners.
    const leg = Math.floor(t * 4)
    const u = 4 * t - leg
    const v = u * u * (3 - 2 * u)
    const x = [v, 1, 1 - v, 0][leg]!
    const y = [0, v, 1, 1 - v][leg]!
    return { x: 0.5 + (2 * x - 1) * radius, y: 0.5 + (2 * y - 1) * radius }
  }
  const a = (t - 0.375) * Math.PI * 2
  return { x: 0.5 + Math.cos(a) * radius, y: 0.5 + Math.sin(p.path ? 2 * a : a) * radius }
}

export function position(p: Patch, tick: number): Point {
  return p.loop
    ? pathPoint(p, Number.isFinite(tick) ? tick / p.period! : 0)
    : { x: p.x! / grid.x, y: p.y! / grid.y }
}

export function weights({ x, y }: Point) {
  return [(1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y]
}

export function blend(p: Patch, point: Point, lane: number): number {
  const mix = weights(point)
  return unit(lanes.reduce<number>((sum, i) => sum + mix[i]! * p[memory(i, lane)]!, 0))
}

export function store(p: Patch, values: readonly (number | undefined)[]): Patch {
  const edit: Patch = {}
  for (const i of lanes) {
    const value = values[i]
    if (value !== undefined && Number.isFinite(value)) edit[memory(p.corner!, i)] = unit(value)
  }
  return edit
}

// Each throw has one independent draw per output, even when some outputs are locked.
// Amount scales the distance to a uniform destination, so the endpoints never pile up.
export function mutate(p: Patch): Patch {
  if (!p.mask || !p.amount) return {}
  let roll = p.roll!
  const values = lanes.map(i => {
    roll = (Math.imul(1664525, roll) + 1013904223) >>> 0
    if (!(p.mask! & (1 << i))) return undefined
    const base = p[memory(p.corner!, i)]!
    return base + ((roll / 4294967296 - base) * p.amount!) / 100
  })
  return { ...store(p, values), roll }
}

type Snapshot = [number, number, number, number]
function bank(...rows: [Snapshot, Snapshot, Snapshot, Snapshot]): Patch {
  const patch: Patch = {}
  rows.forEach((row, corner) => {
    row.forEach((v, lane) => {
      patch[memory(corner, lane)] = v / 100
    })
  })
  return patch
}

const initial = {
  loop: 1,
  path: 0,
  period: 32,
  reach: 85,
  corner: 0,
  x: 92,
  y: 84,
  amount: 38,
  mask: 15,
  roll: 1675,
  ...bank([9, 68, 17, 45], [83, 42, 36, 15], [32, 23, 74, 63], [69, 92, 26, 89]),
}
const paths = ['Oval', 'Figure eight', 'Perimeter']
const dials: Dial[] = [
  { key: 'path', label: 'Path', min: 0, max: 2, value: initial.path, step: 1, choices: paths },
  { key: 'period', label: 'Length', min: 1, max: 128, value: initial.period, step: 1, unit: ' × 1/16' },
  { key: 'reach', label: 'Span', min: 1, max: 100, value: initial.reach, step: 1, unit: '%' },
  { key: 'loop', label: 'Loop', min: 0, max: 1, value: initial.loop, step: 1, hidden: true },
  { key: 'x', label: 'Pad X', min: 0, max: grid.x, value: initial.x, step: 1, hidden: true },
  { key: 'y', label: 'Pad Y', min: 0, max: grid.y, value: initial.y, step: 1, hidden: true },
  { key: 'corner', label: 'Corner', min: 0, max: 3, value: initial.corner, step: 1, hidden: true },
  { key: 'amount', label: 'Mutation', min: 0, max: 100, value: initial.amount, step: 1, hidden: true },
  { key: 'mask', label: 'Mutation outputs', min: 0, max: 15, value: initial.mask, step: 1, hidden: true },
  {
    key: 'roll',
    label: 'Mutation seed',
    min: 0,
    max: 4294967295,
    value: initial.roll,
    step: 1,
    hidden: true,
  },
  ...corners.flatMap((name, c) =>
    lanes.map(i => {
      const key = memory(c, i)
      return {
        key,
        label: name + ' output ' + (i + 1),
        min: 0,
        max: 1,
        value: (initial as Patch)[key]!,
        step: 0.001,
        hidden: true,
      }
    }),
  ),
]

export const device: Module = {
  id: 'fourshores',
  title: 'Four Shores Resort',
  kind: 'modulator',
  accent: '#65dfc7',
  help: 'Four snapshots of assigned controls. Capture reads their saved values. Store mix saves the blend. Mutate varies the selected outputs in one corner.',
  dials,
  presets: [
    { name: 'Atoll', patch: initial },
    {
      name: 'Catamaran',
      patch: {
        ...initial,
        path: 1,
        period: 12,
        reach: 96,
        mask: 5,
        amount: 24,
        ...bank([14, 86, 11, 30], [86, 14, 49, 78], [12, 88, 56, 86], [88, 12, 96, 16]),
      },
    },
    {
      name: 'Island hop',
      patch: {
        ...initial,
        path: 2,
        period: 16,
        reach: 100,
        amount: 70,
        ...bank([100, 0, 0, 0], [0, 100, 0, 0], [0, 0, 0, 100], [0, 0, 100, 0]),
      },
    },
    {
      name: 'Still bay',
      patch: {
        ...initial,
        loop: 0,
        x: 110,
        y: 63,
        mask: 3,
        amount: 12,
        period: 64,
        reach: 52,
        ...bank([20, 45, 20, 55], [74, 50, 41, 44], [24, 69, 52, 32], [82, 78, 72, 16]),
      },
    },
  ],
  modulate: (p, tick, lane) => blend(p, position(p, tick), lane),
}
