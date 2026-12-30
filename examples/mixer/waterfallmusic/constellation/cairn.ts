import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const cells = Array.from({ length: 64 }, (_, cell) => cell)
export const lanes = [0, 1, 2, 3]

// Four seven-bit coordinates occupy a single saved slot. Zero is a valid snapshot.
export function pack(values: number[]) {
  return lanes.reduce(
    (n, lane) => n * 128 + Math.round(Math.min(1, Math.max(0, values[lane] ?? 0.5)) * 127),
    0,
  )
}
export function at(code: number, lane: number) {
  return ((code >>> (21 - lane * 7)) & 127) / 127
}
export function cellCode(patch: Patch, cell: number) {
  return patch[`cell${cell}`] ?? -1
}

export function draw(seed: number, index: number) {
  let bits = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(index + 1, 0x85ebca6b)
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d)
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b)
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296
}

function bank(stride: number, phase: number, start: number, patch: Patch) {
  const result: Patch = {
    cell: start,
    order: 1,
    glide: 30,
    gaps: 1,
    seed: 39,
    spread: 68,
    fast: 0,
    medium: 30,
    slow: 70,
    locks: 0,
    roll: 0,
    ...patch,
  }
  for (const cell of cells) {
    const i = (cell + cells.length - start) % cells.length
    result[`cell${cell}`] =
      i % stride === 0
        ? pack(lanes.map(lane => 0.49 + 0.37 * Math.sin((lane + 1) * i * phase + lane * 2.3)))
        : -1
  }
  return result
}

const presets: Module['presets'] = [
  { name: 'Granite steps', patch: bank(4, 0.15, 0, {}) },
  {
    name: 'Loose shale',
    patch: bank(1, 2.4, 3, {
      order: 2,
      glide: 0,
      fast: 78,
      medium: 18,
      slow: 4,
      seed: 153,
      spread: 95,
    }),
  },
  {
    name: 'Drift lines',
    patch: bank(7, 0.07, 9, {
      order: 1,
      glide: 100,
      fast: 0,
      medium: 0,
      slow: 100,
      seed: 97,
      spread: 22,
    }),
  },
]

function option(key: string, label: string, max: number, hidden = false): Dial {
  return { key, label, min: 0, max, step: 1, value: presets[0]?.patch[key] ?? 0, hidden }
}

// Build seekable groups of 64 intervals. No timer or per-instance random cursor
// can drift when the host seeks, reopens a patch, or asks for the lanes out of order.
export function locate(p: Patch, tick: number) {
  const { cell: origin = 0, seed = 39, fast = 0, medium = 30, slow = 70 } = p
  const all = cells.map(i => (origin + i) % 64)
  const filled = all.filter(i => cellCode(p, i) >= 0)
  const pool = p.gaps && filled.length ? filled : all
  const weight = fast + medium + slow
  const durations = cells.map(n => {
    const roll = draw(seed, n) * weight
    return roll < fast ? 1 : roll < fast + medium ? 2 : 4
  })
  const period = durations.reduce<number>((sum, length) => sum + length, 0)
  const time = Math.max(0, tick)
  let interval = 0
  let elapsed = time % period
  let phase = 0
  for (const duration of durations) {
    if (elapsed < duration) {
      phase = elapsed / duration
      break
    }
    elapsed -= duration
    interval++
  }
  const count = Math.floor(time / period) * 64 + interval
  function choose(n: number) {
    if (p.order === 0) return origin
    const slot = p.order === 2 ? Math.floor(draw(seed + 377, n) * pool.length) : n
    return pool[slot % pool.length] ?? origin
  }
  // An empty stop holds the preceding snapshot. Limit the look-back even
  // when shuffle repeatedly lands on blanks or a saved bank is entirely empty.
  function resolve(n: number) {
    if (p.order === 0) return cellCode(p, origin) >= 0 ? origin : (filled[0] ?? origin)
    for (let i = 0; i < 64 && i <= n; i++) {
      const candidate = choose(n - i)
      if (cellCode(p, candidate) >= 0) return candidate
    }
    return filled[0] ?? origin
  }
  const current = resolve(count)
  const previous = count && p.glide && p.order ? resolve(count - 1) : current
  const x = p.glide ? Math.min(1, (phase * 100) / p.glide) : 1
  return { current, previous, cursor: choose(count), phase, fade: x * x * (3 - 2 * x), interval, durations }
}

export function readLane(p: Patch, position: ReturnType<typeof locate>, lane: number) {
  const a = cellCode(p, position.previous)
  const b = cellCode(p, position.current)
  if (a < 0 || b < 0) return 0.5
  return at(a, lane) * (1 - position.fade) + at(b, lane) * position.fade
}

export const device: Module = {
  id: 'cairn',
  title: 'Cairn',
  accent: '#a6e782',
  kind: 'modulator',
  help: 'A bank of 64 snapshots recalls four control values with weighted timing and glide.',
  dials: [
    { ...option('order', 'Recall', 2), choices: ['Manual', 'Walk', 'Scatter'] },
    { ...option('gaps', 'Empty cells', 1), choices: ['Hold', 'Skip'] },
    { ...option('glide', 'Glide', 100), unit: '%' },
    { ...option('spread', 'Variation', 100), actionOnly: true, unit: '%' },
    option('seed', 'Seed', 999),
    option('cell', 'Cell index', 63, true),
    option('locks', 'Pinned lanes', 15, true),
    option('roll', 'Variation index', 65535, true),
    option('fast', 'Sixteenth weight', 100, true),
    option('medium', 'Eighth weight', 100, true),
    option('slow', 'Quarter weight', 100, true),
    ...cells.map(i => ({ ...option(`cell${i}`, `Snapshot ${i + 1}`, 128 ** 4 - 1, true), min: -1 })),
  ],
  presets,
  modulate: (p, tick, index) => readLane(p, locate(p, tick), index),
}
