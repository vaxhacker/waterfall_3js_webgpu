import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const paths = ['A', 'B', 'C', 'Blend', 'Lowest', 'Highest', 'Inside', 'Outside']
export const shapes = ['Flow', 'Hold', 'Gate', 'Held gate']
const tau = Math.PI * 2
const cycles = [16, 11, 7]
const lanes = ['A', 'B', 'C']
const mod1 = (turn: number) => turn - Math.floor(turn)
const speed = (y: number) => Math.pow(2, (y - 50) / 50)

function dial(
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  hidden = true,
): Dial {
  return { key, label, min, max, step: 1, value, unit, hidden }
}

const dials: Dial[] = [
  dial('interval', 'Hold length', 2, 1, 16, ' steps', false),
  dial('threshold', 'Gate level', 50, 0, 100, '%', false),
  dial('bias', 'Offset', 0, -50, 50, '%', false),
  dial('jitter', 'Jitter', 0, 0, 40, '%', false),
  dial('x', 'Reach', 50, 0, 100),
  dial('y', 'Speed', 50, 0, 100),
  dial('spring', 'Return on release', 0, 0, 1),
  ...lanes.flatMap((name, i) => [
    dial(`cycle${i}`, `${name} steps per turn`, cycles[i]!, 2, 64),
    dial(`radius${i}`, `${name} reach`, 100 - 19 * i, 0, 100),
    dial(`phase${i}`, `${name} phase`, 120 * i, 0, 359),
    dial(`anchor${i}`, `${name} phase correction`, 0, 0, 999999),
  ]),
  ...[3, 4, 5, 7].flatMap((source, i) => [
    dial(`path${i}`, `Signal ${i + 1}`, source, 0, paths.length - 1),
    dial(`shape${i}`, `Shape ${i + 1}`, i === 3 ? 1 : 0, 0, shapes.length - 1),
    dial(`depth${i}`, `Depth ${i + 1}`, 100, -100, 100),
  ]),
]

// Store phase, never wall time. Replaying the same transport tick gives the same orbit.
export function turn(p: Patch, tick: number, i: number): number {
  return mod1((tick * speed(p.y!)) / p[`cycle${i}`]! + p[`phase${i}`]! / 360 + p[`anchor${i}`]! / 1e6)
}

export function move(p: Patch, tick: number, edit: Patch): Patch {
  const next = { ...p, ...edit }
  const result = { ...edit }
  for (let i = 0; i < 3; i++) {
    if (p.y === next.y && p[`cycle${i}`] === next[`cycle${i}`]) continue
    const key = `anchor${i}`
    result[key] = Math.round(mod1(turn(p, tick, i) - turn(next, tick, i) + p[key]! / 1e6) * 1e6) % 1e6
  }
  return result
}

function sine(p: Patch, tick: number, i: number): number {
  return (Math.sin(tau * turn(p, tick, i)) * p[`radius${i}`]!) / 100
}

function combine(p: Patch, tick: number, path: number): number {
  if (path < 3) return sine(p, tick, path)
  const a = sine(p, tick, 0)
  const b = sine(p, tick, 1)
  const c = sine(p, tick, 2)
  if (path === 3) return (a + b + c) / 3
  if (path === 4) return Math.min(a, b, c)
  if (path === 5) return Math.max(a, b, c)
  // The moving boundary splits B + C into complementary inner and outer signals.
  const pair = (b + c) / 2
  const bound = Math.abs(a)
  const inner = Math.max(-bound, Math.min(bound, pair))
  return path === 6 ? inner : pair - inner
}

function noise(step: number, index: number): number {
  let n = Math.imul(step + 1, 0x9e3779b1) ^ Math.imul(index + 1, 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 0x80000000 - 1
}

export function signal(p: Patch, tick: number, index: number): number {
  const i = index % 4
  const shape = p[`shape${i}`]!
  const at = shape & 1 ? Math.floor(tick / p.interval!) * p.interval! : tick
  const value = combine(p, at, p[`path${i}`]!) * (p.x! / 50) + (noise(Math.floor(at), i) * p.jitter!) / 100
  const raw = Math.max(-1, Math.min(1, value))
  const shaped = shape >= 2 ? (raw >= p.threshold! / 50 - 1 ? 1 : -1) : raw
  return Math.max(0, Math.min(1, 0.5 + p.bias! / 100 + (shaped * p[`depth${i}`]!) / 200))
}

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

export const device: Module = {
  id: 'gyre',
  title: 'Gyre',
  help: 'Three linked oscillators turn circular motion into four modulation signals.',
  accent: '#77e3cf',
  kind: 'modulator',
  dials,
  presets: [
    { name: 'Three currents', patch: defaults },
    {
      name: 'Tide gates',
      patch: {
        ...defaults,
        cycle0: 8,
        cycle1: 5,
        cycle2: 12,
        interval: 3,
        path0: 0,
        path1: 6,
        path2: 2,
        path3: 4,
        shape0: 2,
        shape1: 3,
        shape2: 1,
        shape3: 2,
        depth1: -84,
        depth2: 73,
        threshold: 58,
        spring: 1,
      },
    },
    {
      name: 'Long drift',
      patch: {
        ...defaults,
        cycle0: 48,
        cycle1: 43,
        cycle2: 31,
        phase1: 63,
        radius2: 89,
        path0: 6,
        path1: 7,
        path2: 3,
        path3: 1,
        depth1: -100,
        shape3: 0,
        x: 72,
        y: 26,
      },
    },
    {
      name: 'Pebble steps',
      patch: {
        ...defaults,
        cycle0: 7,
        cycle1: 9,
        cycle2: 4,
        shape0: 1,
        shape1: 1,
        shape2: 3,
        shape3: 1,
        path0: 2,
        path3: 0,
        depth0: -90,
        interval: 2,
        jitter: 24,
        x: 68,
        y: 67,
      },
    },
  ],
  modulate: signal,
}
