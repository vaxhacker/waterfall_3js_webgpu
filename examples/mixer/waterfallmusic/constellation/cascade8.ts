import type { Attack, Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const lanes = Array.from({ length: 8 }, (_, i) => i)
export const pointKey = (lane: number, index: number) => `point${lane}_${index}`
export const seedKey = (lane: number) => `roll${lane}`
const grids = [0, 8, 16, 32]

function dial(key: string, label: string, value: number, min: number, max: number, hidden = false): Dial {
  return { key, label, value, min, max, step: 1, hidden }
}

const dials: Dial[] = [
  dial('cycle', 'Cycle steps', 16, 1, 64),
  dial('points', 'Points', 6, 2, 8),
  { ...dial('snap', 'Snap', 2, 0, 3), choices: ['Free', '1/8', '1/16', '1/32'] },
  ...[
    dial('bend', 'Curvature', 68, 0, 100),
    dial('smooth', 'Smooth', 24, 0, 100),
    dial('mix', 'Second bank', 0, 0, 100),
    dial('amount', 'Amount', 100, -100, 100),
  ].map(d => ({ ...d, unit: '%' })),
  { ...dial('noteSource', 'Trigger source', 0, 0, 1, true), legacyValue: 0, choices: ['Clock', 'MIDI'] },
  { ...dial('noteFilter', 'Trigger note', -1, -1, 127, true), legacyValue: -1 },
  { ...dial('velocityDepth', 'Velocity depth', 0, 0, 100, true), legacyValue: 0, unit: '%' },
  dial('manual', 'Manual scan', 0, 0, 1, true),
  dial('scan', 'Position', 0, 0, 1000, true),
  dial('rotate', 'Rotation', 0, 0, 7, true),
  dial('selected', 'Curve', 0, 0, 7, true),
  dial('node', 'Selected point', 0, 0, 7, true),
  ...lanes.flatMap(lane => [
    dial(seedKey(lane), `Curve ${lane + 1} seed`, 173 + lane * 37, 0, 65535, true),
    ...lanes.map(i => dial(pointKey(lane, i), `Curve ${lane + 1} point ${i + 1}`, -1, -1, 100, true)),
  ]),
]

/** Latest matching attack on the host timeline, measured in sixteenths. */
export type NoteEvent = Attack

// Pure lookup keeps four outlets, seeks and offline playback independent of
// evaluation order. The host retains the last matching attack across releases.
export function triggerAt(p: Patch, tick: number, event?: NoteEvent) {
  if (p.manual || p.noteSource !== 1 || !event) return
  const { note, velocity, at } = event
  if (!Number.isInteger(note) || note < 0 || note > 127 || !Number.isFinite(at) || at < 0 || at > tick + 1e-8)
    return
  if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
  if ((p.noteFilter ?? -1) !== -1 && p.noteFilter !== note) return
  return event
}

export function phase(p: Patch, tick: number, event?: NoteEvent) {
  if (p.manual) return p.scan! / 1000
  const origin = p.noteSource === 1 ? (triggerAt(p, tick, event)?.at ?? tick) : 0
  // Match the host grid's rounding tolerance at a fractional attack.
  const cycles = (p.noteSource === 1 ? Math.max(0, tick - origin) : tick) / p.cycle!
  return cycles - Math.floor(cycles)
}

export function grid(p: Patch) {
  return grids[p.snap!]!
}

export function reroll(p: Patch, which: readonly number[]) {
  const changed: Patch = {}
  for (const lane of which) {
    const seed = seedKey(lane)
    changed[seed] = (p[seed]! + 1) % 65536
    for (const i of lanes) changed[pointKey(lane, i)] = -1
  }
  return changed
}

// Reconstruct from the stored per-lane seed. Traversal order and seeks cannot advance the generator.
export function curve(p: Patch, lane: number) {
  let state = (p[seedKey(lane)]! + 1) * 7919
  function next() {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 4294967296
  }
  const count = p.points!
  const divisions = grid(p)
  const low = Math.floor(next() * count)
  const high = (low + 1 + Math.floor(next() * (count - 1))) % count
  const knots: { x: number; y: number; bend: number }[] = []
  let lastCell = -1
  for (let i = 0; i < count; i++) {
    let x = i ? (i + 0.8 * (next() - 0.5)) / count : 0
    if (divisions) {
      // Never let snapped points collide, including the implicit loop endpoint.
      lastCell = Math.min(divisions - (count - i), Math.max(lastCell + 1, Math.round(x * divisions)))
      x = lastCell / divisions
    }
    const custom = p[pointKey(lane, i)]!
    // Always consume the same draws so editing one point cannot perturb later segments.
    const generated = i === low ? 0 : i === high ? 1 : next()
    const y = custom >= 0 ? custom / 100 : generated
    const bend = ((next() * 2 - 1) * p.bend!) / 100
    knots.push({ x, y, bend })
  }
  knots.push({ ...knots[0]!, x: 1 })
  return knots
}

export function interpolate(start: number, finish: number, u: number, bend: number, smooth: number) {
  const eased = u + bend * u * (1 - u)
  const t = eased + ((eased * eased * (3 - 2 * eased) - eased) * smooth) / 100
  return start + (finish - start) * t
}

export function readCurve(knots: ReturnType<typeof curve>, pos: number, smooth: number) {
  let i = 1
  while (i < knots.length - 1 && knots[i]!.x < pos) i++
  const a = knots[i - 1]!
  const b = knots[i]!
  return interpolate(a.y, b.y, (pos - a.x) / (b.x - a.x), a.bend, smooth)
}

export function modulate(
  p: Patch,
  tick: number,
  index: number,
  _samples?: Float32Array,
  target?: number,
  event?: NoteEvent,
) {
  const trigger = triggerAt(p, tick, event)
  // A missing MIDI attack must leave a mapped destination exactly where it was.
  if (!p.manual && p.noteSource === 1 && !trigger)
    return target !== undefined && Number.isFinite(target) ? Math.max(0, Math.min(1, target)) : 0.5
  const pos = phase(p, tick, trigger)
  const first = (p.rotate! + index) % 8
  const sample = (lane: number) => readCurve(curve(p, lane), pos, p.smooth!)
  const a = sample(first)
  const b = p.mix ? sample((first + 4) % 8) : a
  const mixed = a + ((b - a) * p.mix!) / 100
  const depth = trigger ? 1 - ((1 - trigger.velocity / 127) * (p.velocityDepth ?? 0)) / 100 : 1
  return Math.max(0, Math.min(1, 0.5 + (((mixed - 0.5) * p.amount!) / 100) * depth))
}

export const device: Module = {
  id: 'cascade8',
  title: 'Cascade Eight',
  kind: 'modulator',
  help: 'Eight editable curves blend in pairs into four rotating modulation outputs.',
  accent: '#ffc155',
  routable: ['velocityDepth'],
  dials,
  presets: [
    { name: 'Honeycomb', patch: { cycle: 16, points: 6, bend: 68, smooth: 24 } },
    {
      name: 'Cross current',
      patch: { cycle: 40, points: 4, snap: 0, bend: 90, smooth: 94, mix: 40, rotate: 5, amount: -82 },
    },
    {
      name: 'Needle train',
      patch: { cycle: 7, points: 8, snap: 1, smooth: 0, bend: 0, rotate: 2, roll2: 8192, roll4: 451 },
    },
  ],
  modulate,
}
