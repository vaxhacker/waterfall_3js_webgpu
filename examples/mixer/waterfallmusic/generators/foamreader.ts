import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const lanes = ['A', 'B', 'C', 'D']
const colors = ['#ffdf69', '#78eeff', '#ffa17d', '#f4abff']
const keys = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const modes = [
  ['Chromatic', '0123456789ab'],
  ['Major', '024579b'],
  ['Minor', '023578a'],
  ['Dorian', '023579a'],
  ['Maj. penta', '02479'],
  ['Min. penta', '0357a'],
  ['Whole tone', '02468a'],
] as const
const speeds = [1 / 4, 1 / 2, 2 / 3, 1, 3 / 2, 2, 3, 4]
const grids = [0, 1 / 4, 1 / 2, 2 / 3, 1, 4 / 3, 2, 4]
const rolls = [1 / 8, 1 / 6, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 1]
const tabs = ['Pulse', 'Beam', 'Pitch', 'FX', 'LFO']
const tau = Math.PI * 2
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const mod = (n: number, size: number) => ((n % size) + size) % size
const noteName = (n: number) => keys[n % 12]! + (Math.floor(n / 12) - 1)
const mix = (a: number, b: number, x: number) => a + (b - a) * x
const ease = (x: number) => x * x * (3 - 2 * x)

function dial(key: string, label: string, value: number, min: number, max: number, unit = ''): Dial {
  return { key, label, value, min, max, step: 1, hidden: true, unit }
}
function choice(key: string, label: string, value: number, choices: string[]): Dial {
  return { ...dial(key, label, value, 0, choices.length - 1), choices }
}

const field = [
  choice('texture', 'Weather', 0, ['Sea foam', 'Breaker', 'Cyclone']),
  dial('seed', 'Map number', 17, 1, 999),
  dial('detail', 'Map detail', 48, 1, 100, '%'),
  dial('east', 'Drift X', 0, -100, 100, '%'),
  dial('south', 'Drift Y', 0, -100, 100, '%'),
].map(d => ({ ...d, hidden: false }))

const controls = [
  dial('steps', 'Steps', 16, 1, 24),
  dial('density', 'Density', 25, 0, 100, '%'),
  dial('morph', 'Morph', 66, 0, 100, '%'),
  dial('offset', 'Offset', 0, 0, 23),
  choice('dir', 'Direction', 0, ['Forward', 'Reverse', 'Bounce', 'Random']),
  choice('speed', 'Speed', 3, ['¼×', '½×', '⅔×', '1×', '1½×', '2×', '3×', '4×']),
  choice('mag', 'Magnify', 1, ['1×', '2×', '4×', '8×']),
  choice('quant', 'Group grid', 4, ['Off', '1/64', '1/32', '1/16 T', '1/16', '1/8 T', '1/8', '1/4']),
  dial('x', 'Centre X', -7, -75, 75, '%'),
  dial('y', 'Centre Y', -8, -75, 75, '%'),
  dial('angle', 'Angle', 325, 0, 359, '°'),
  dial('span', 'Reach', 94, 8, 100, '%'),
  dial('note', 'Pitch', 48, 0, 127),
  dial('spray', 'Spray', 0, 0, 24, ' st'),
  choice(
    'scale',
    'Scale',
    5,
    modes.map(m => m[0]),
  ),
  choice('tonic', 'Tonic', 0, keys),
  dial('velocity', 'Velocity', 108, 1, 127),
  dial('scatter', 'Vel. spray', 8, 0, 64),
  dial('gate', 'Gate', 86, 5, 200, '%'),
  dial('jitter', 'Gate spray', 5, 0, 100, '%'),
  dial('burst', 'Burst', 0, 0, 100, '%'),
  dial('taps', 'Taps', 3, 2, 8),
  choice('division', 'Repeat rate', 2, ['1/128', '1/64 T', '1/64', '1/32 T', '1/32', '1/16 T', '1/16']),
  dial('vary', 'Rate spray', 0, 0, 100, '%'),
  dial('bend', 'Bend', 0, 0, 100, '%'),
  dial('depth', 'Depth', 4, 1, 12, ' st'),
  dial('up', 'Start high', 50, 0, 100, '%'),
  dial('tail', 'Bend time', 55, 5, 95, '%'),
  dial('mute', 'Mute', 0, 0, 1),
]
const starts: Patch[] = [
  {},
  { steps: 12, density: 19, offset: 3, angle: 64, x: 24, y: -18, note: 55, velocity: 94, dir: 1, span: 87 },
  {
    steps: 8,
    density: 34,
    offset: 2,
    angle: 158,
    x: 5,
    y: 29,
    note: 63,
    spray: 5,
    velocity: 86,
    dir: 2,
    gate: 62,
  },
  {
    steps: 7,
    density: 26,
    offset: 1,
    angle: 235,
    x: -39,
    y: 2,
    note: 72,
    velocity: 73,
    spray: 7,
    speed: 1,
    burst: 36,
  },
]
const targets = controls.filter(d =>
  ['x', 'y', 'angle', 'span', 'density', 'morph', 'note', 'velocity'].includes(d.key),
)
const destinations = lanes.flatMap((lane, i) =>
  targets.map(d => ({ ...d, lane: i, label: lane + ' · ' + d.label })),
)
const routes = ['Off', ...destinations.map(d => d.label)]
const lfoControls = [
  choice('wave', 'Wave', 0, ['Sine', 'Triangle', 'Ramp', 'Square', 'Smooth noise', 'Hold']),
  dial('cycles', 'Cycles / loop', 1, 1, 8),
  dial('phase', 'Phase', 0, 0, 359, '°'),
  choice('route1', 'Output 1', 0, routes),
  dial('amount1', 'Depth 1', 34, -100, 100, '%'),
  choice('route2', 'Output 2', 0, routes),
  dial('amount2', 'Depth 2', -20, -100, 100, '%'),
]
const route = (lane: number, key: string) => 1 + destinations.findIndex(d => d.lane === lane && d.key === key)
const oscillators: Patch[] = [
  { route1: route(0, 'angle'), route2: route(2, 'velocity') },
  { wave: 4, cycles: 3, route1: route(1, 'x'), route2: route(3, 'morph') },
]
function bank(defs: Dial[], prefix: string, start: Patch): Dial[] {
  return defs.map(d => ({
    ...d,
    key: prefix + d.key,
    label: prefix + ' ' + d.label,
    value: start[d.key] ?? d.value,
  }))
}
const sound = [
  { ...choice('bendMode', 'Bend output', 0, ['Grace notes', 'Pitch wheel']), hidden: false },
  ...field,
  ...lanes.flatMap((name, i) => bank(controls, name, starts[i]!)),
  ...oscillators.flatMap((start, i) => bank(lfoControls, 'L' + i, start)),
]
const slots = ['I', 'II']
const dials = [
  ...sound,
  dial('lane', 'Selected beam', 0, 0, 3),
  dial('tab', 'Page', 0, 0, tabs.length - 1),
  dial('aim', 'Aim tool', 0, 0, 1),
  dial('osc', 'Selected LFO', 0, 0, 1),
  ...slots.flatMap(slot => [
    dial(slot + 'saved', 'Stored ' + slot, 0, 0, 1),
    ...sound.map(d => ({ ...d, hidden: true, key: slot + d.key, label: slot + ' ' + d.label })),
  ]),
]
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** Capture the entire sound, including modulation, without storing the editor or a snapshot of itself. */
export function snapshot(p: Patch, slot: string, save: boolean): Patch {
  if (!slots.includes(slot) || (!save && !p[slot + 'saved'])) return {}
  const edits: Patch = save ? { [slot + 'saved']: 1 } : {}
  for (const { key } of sound) {
    if (save) edits[slot + key] = p[key]!
    else edits[key] = p[slot + key]!
  }
  return edits
}

function random(seed: number, x: number, y: number) {
  let h = Math.imul(seed, 0x9e3779b9) ^ Math.imul(x, 0x5bd1e995) ^ Math.imul(y, 0x7feb352d)
  h = Math.imul(h ^ (h >>> 16), 0x846ca68b)
  h = Math.imul(h ^ (h >>> 15), 0x45d9f3b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(seed: number, x: number, y: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = ease(x - i)
  return mix(
    mix(random(seed, i, j), random(seed, i + 1, j), u),
    mix(random(seed, i, j + 1), random(seed, i + 1, j + 1), u),
    ease(y - j),
  )
}

/** Unit disc coordinates. Both the scope and the event engine sample the same seeded field. */
export function foam(p: Patch, x: number, y: number): number {
  const scale = 1.2 + p.detail! * 0.07
  const u = x * scale + p.east! / 12
  const v = y * scale + p.south! / 12
  const n = noise(p.seed!, u, v)
  const grain = noise(p.seed! + 13, u * 2.8, v * 2.8)
  if (p.texture === 1) return (0.5 + 0.5 * Math.cos(u * 4 + v * 2 + 5 * n)) * (0.55 + 0.45 * grain)
  if (p.texture === 2)
    return 0.5 + 0.35 * Math.sin(Math.hypot(u, v) * 4 + 3 * Math.atan2(v, u) + n * 3) + 0.3 * (grain - 0.5)
  return clamp(1.42 * (n * 0.72 + grain * 0.28) - 0.22, 0, 1)
}

export function lfo(p: Patch, i: number, position: number): number {
  const k = 'L' + i
  const cycles = p[k + 'cycles']!
  const t = mod(position * cycles + p[k + 'phase']! / 360, cycles)
  const f = t % 1
  const j = Math.floor(4 * t)
  const sample = (index: number) => 2 * random(p.seed!, i + 7, index % (cycles * 4)) - 1
  switch (p[k + 'wave']) {
    case 1:
      return 1 - 4 * Math.abs(f - 0.5)
    case 2:
      return f * 2 - 1
    case 3:
      return f < 0.5 ? 1 : -1
    case 4:
      return mix(sample(j), sample(j + 1), ease((4 * t) % 1))
    case 5:
      return sample(j)
    default:
      return Math.sin(f * tau)
  }
}

function laneAt(p: Patch, i: number) {
  const saved: Patch = Object.fromEntries(controls.map(d => [d.key, p[lanes[i]! + d.key]!]))
  const links = oscillators.flatMap((_, index) =>
    [1, 2].flatMap(output => {
      const key = 'L' + index
      const destination = destinations[p[key + 'route' + output]! - 1]
      if (!destination || destination.lane !== i) return []
      const depth = p[key + 'amount' + output]! / 100
      return [{ index, destination, gain: (depth * (destination.max - destination.min)) / 2 }]
    }),
  )
  return (position: number) => {
    if (!links.length) return saved
    const applied = { ...saved }
    for (const {
      index,
      destination: { key, min, max },
      gain,
    } of links) {
      const v = applied[key]! + gain * lfo(p, index, position)
      applied[key] = key === 'angle' ? mod(v, 360) : clamp(v, min, max)
    }
    return applied
  }
}

function centre(x: number, y: number) {
  const radius = Math.max(1, Math.hypot(x, y) / 0.8)
  return { x: x / radius, y: y / radius }
}
function beam(line: Patch) {
  const { x, y } = centre(line.x! / 100, line.y! / 100)
  const a = (line.angle! * tau) / 360
  const cosine = Math.cos(a)
  const sine = Math.sin(a)
  const dot = Math.abs(x * cosine + y * sine)
  // Both tips stay inside the glass even while a modulation changes the angle.
  const room = Math.sqrt(1 - x * x - y * y + dot * dot) - dot
  const radius = (room * line.span!) / 100
  return { x, y, room, dx: cosine * radius, dy: sine * radius }
}

interface Pulse {
  at: number
  fraction: number
  light: number
  pitch: number
  velocity: number
}

/** Cluster first so a flam crossing a grid midpoint stays intact.
 * A group shares one cell, anchored to the grid nearest its first hit. */
export function groupHits<T extends { at: number }>(input: readonly T[], grid: number, length: number): T[] {
  if (grid <= 0) return input.slice()
  const buckets = new Map<number, T[]>()
  let first = -Infinity
  let group: T[] = []
  for (const hit of input) {
    if (hit.at - first >= grid - 1e-8) {
      first = hit.at
      const anchor = Math.min(Math.ceil(length / grid - 1e-8) - 1, Math.round(first / grid)) * grid
      group = buckets.get(anchor) ?? []
      buckets.set(anchor, group)
    }
    group.push(hit)
  }
  return Array.from(buckets).flatMap(([anchor, group]) =>
    group.map((hit, i) => ({ ...hit, at: anchor + (Math.min(grid, length - anchor) * i) / group.length })),
  )
}

export function timing(line: Patch) {
  const magnification = 2 ** line.mag!
  const count = line.steps! * magnification
  const period = line.steps! / speeds[line.speed!]!
  return { magnification, count, period, interval: period / count }
}

/** Measure the extra distance along the brightness contour in spatial order,
 * then play the sampled pattern in the selected direction and phase. */
export function scan(p: Patch, i: number, length: number): Pulse[] {
  const read = laneAt(p, i)
  const line = read(0)
  if (line.mute) return []
  const { magnification, count, interval, period } = timing(line)
  const pulses: Pulse[] = []
  for (let cycle = 0; cycle * period < length - 1e-8; cycle++) {
    const backwards =
      line.dir === 1 || (line.dir === 2 && cycle % 2) || (line.dir === 3 && random(p.seed!, i, cycle) < 0.5)
    let distance = 0
    let prev = 0
    for (let j = 0; j < count; j++) {
      const step = mod((backwards ? count - 1 - j : j) - line.offset! * magnification, count)
      const at = cycle * period + step * interval
      const now = read(at / length)
      const { x, y, dx, dy } = beam(now)
      const fraction = count === 1 ? 0 : (j * 2) / (count - 1) - 1
      const light = foam(p, x + fraction * dx, y + fraction * dy)
      const density = now.density! <= 0 ? 0 : Math.max(1, Math.round((now.steps! * now.density!) / 100))
      const contour = (0.32 + 1.36 * light * light) / count + Math.abs(light - prev) * 0.36
      prev = light
      // At zero morph this accumulator gives an even Euclidean pattern, anchored on the first step.
      distance += j ? density * mix(1 / count, contour, now.morph! / 100) : 1
      if (distance < 1 - 1e-8) continue
      distance -= Math.floor(distance + 1e-8)
      if (!density || at >= length - 1e-8) continue
      const accent = mix(1, 0.75 + 0.38 * light, now.morph! / 100)
      pulses.push({ at, fraction, light, pitch: now.note!, velocity: now.velocity! * accent })
    }
  }
  pulses.sort((a, b) => a.at - b.at)
  return groupHits(pulses, grids[line.quant!]!, length)
}

function tune(note: number, tonic: number, scale: number) {
  const allowed = modes[scale]![1]
  const pitch = clamp(Math.round(note), 0, 127)
  for (let offset = 0; offset < 12; offset++) {
    for (const n of [pitch - offset, pitch + offset]) {
      if (n >= 0 && n <= 127 && allowed.includes(mod(n - tonic, 12).toString(12))) return n
    }
  }
  return pitch
}

/** This host carries integer note events. Render a falling or rising envelope
 * as chromatic grace steps, always landing on the scale-constrained target. */
export function steppedBend(hit: Hit, semitones: number, duration: number, budget: number): Hit[] {
  const count = Math.min(Math.abs(semitones), 5, budget - 1)
  if (count < 1) return [hit]
  const segments: Hit[] = []
  for (let j = 0; j <= count; j++) {
    const amount = 1 - j / count
    const note = clamp(hit.note + Math.round(semitones * amount), 0, 127)
    const at = hit.at + (hit.length * duration * j) / count
    const last = segments.at(-1)
    if (last?.note === note) continue
    if (last) last.length = at - last.at
    segments.push({ note, at, velocity: hit.velocity, length: hit.at + hit.length - at })
  }
  return segments
}

// Reserve at least one event per strike before adding ornaments. Extreme
// densities are thinned across the full loop, never cut off mid-phrase.
function articulate(p: Patch, i: number, length: number, raw: Pulse[]) {
  const line = laneAt(p, i)(0)
  const period = 1 / speeds[line.speed!]!
  const pulses =
    raw.length > 128 ? Array.from({ length: 128 }, (_, j) => raw[Math.floor((j * raw.length) / 128)]!) : raw
  const hits: Hit[] = []
  pulses.forEach((pulse, j) => {
    const roll = (salt: number) => random(p.seed! + 101 * i, j, salt)
    const spray = (salt: number) => 2 * roll(salt) - 1
    const pitch = tune(pulse.pitch + line.spray! * spray(1), line.tonic!, line.scale!)
    const velocity = pulse.velocity + line.scatter! * spray(2)
    const gate = (Math.max(5, line.gate! + line.jitter! * spray(3)) * period) / 100
    const next = pulses[j + 1]?.at ?? length
    const edge = Math.min(length, 4 * (1 + Math.floor(pulse.at / 4)))
    const rate = roll(4) * 100 < line.vary! ? Math.floor(roll(5) * rolls.length) : line.division!
    const gap = rolls[rate]!
    // A quarter-note pickup repeats the last strike before the beat.
    const room = 128 - hits.length - (pulses.length - j - 1)
    const burst = next >= edge && roll(6) * 100 < line.burst!
    const taps = burst ? Math.min(room, line.taps!, Math.ceil((edge - pulse.at) / gap - 1e-8)) : 1
    const bend = roll(7) * 100 < line.bend! ? line.depth! * (roll(8) * 100 < line.up! ? 1 : -1) : 0
    for (let t = 0; t < taps; t++) {
      const at = pulse.at + t * gap
      const hit = {
        at,
        length: Math.min(length - at, taps > 1 ? gap * 0.83 : gate),
        note: pitch,
        velocity: clamp(Math.round(velocity * 0.88 ** t), 1, 127),
      }
      const budget = 128 - hits.length - (pulses.length - j - 1) - (taps - t - 1)
      const tail = line.tail! / 100
      if (p.bendMode && bend) {
        // One attack, in semitones. The local receiver gets the full curve.
        // A MIDI 1 channel shares its wheel with the last bent note.
        const curve = Array.from({ length: 33 }, (_, k) => bend * Math.max(0, 1 - k / 32 / tail))
        hits.push({ ...hit, gesture: { curves: { bend: curve } } })
      } else hits.push(...steppedBend(hit, bend, tail, budget))
    }
  })
  return hits
}

export function generate(p: Patch, length: number): Hit[] {
  const all = lanes.flatMap((_, i) => articulate(p, i, length, scan(p, i, length)))
  all.sort((a, b) => a.at - b.at || a.note - b.note || b.velocity - a.velocity)
  const last = new Map<number, Hit>()
  const result: Hit[] = []
  for (const hit of all) {
    const old = last.get(hit.note)
    if (old && hit.at - old.at < 1e-7) continue
    if (old) old.length = Math.min(old.length, hit.at - old.at)
    hit.length = Math.min(hit.length, length - hit.at)
    last.set(hit.note, hit)
    result.push(hit)
  }
  return result
}

const showers: Patch = {
  ...base,
  texture: 1,
  seed: 44,
  detail: 30,
  east: -12,
  Anote: 36,
  Amorph: 0,
  Avelocity: 120,
  Agate: 55,
  Bnote: 38,
  Bsteps: 16,
  Boffset: 4,
  Bmorph: 0,
  Bdensity: 13,
  Bdir: 0,
  Cnote: 42,
  Cspray: 0,
  Cdensity: 50,
  Cburst: 62,
  Cgate: 27,
  Cmorph: 35,
  Cquant: 2,
  Dnote: 46,
  Dspray: 0,
  Dsteps: 8,
  Dgate: 48,
  Dspeed: 3,
  Ddensity: 13,
  Ascale: 0,
  Bscale: 0,
  Cscale: 0,
  Dscale: 0,
  L0route1: route(2, 'angle'),
}
const sirens: Patch = {
  ...base,
  texture: 2,
  seed: 77,
  detail: 22,
  south: -8,
  Anote: 43,
  Agate: 158,
  Aspeed: 1,
  Adensity: 28,
  Asteps: 8,
  Amag: 2,
  Bnote: 58,
  Bsteps: 9,
  Bspeed: 2,
  Bspray: 6,
  Bquant: 3,
  Bbend: 65,
  Bdepth: 5,
  Cnote: 65,
  Csteps: 10,
  Cgate: 120,
  Cspeed: 1,
  Cspray: 8,
  Cdir: 0,
  Dnote: 79,
  Dspeed: 4,
  Dspray: 12,
  Dburst: 76,
  Dvary: 65,
  Dbend: 30,
  Ddepth: 2,
  L0wave: 2,
  L0amount1: 100,
  L1wave: 1,
  L1route2: route(2, 'note'),
  L1amount2: -12,
}
const squall: Patch = {
  ...base,
  texture: 0,
  seed: 58,
  east: 22,
  south: 34,
  detail: 74,
  Asteps: 12,
  Aspeed: 2,
  Amag: 3,
  Amorph: 98,
  Aoffset: 1,
  Adensity: 22,
  Aquant: 2,
  Bsteps: 7,
  Bspeed: 4,
  Bdir: 3,
  Bmorph: 100,
  Bquant: 3,
  Bspray: 7,
  Bburst: 55,
  Csteps: 5,
  Cdir: 1,
  Cquant: 0,
  Cspeed: 3,
  Cspray: 12,
  Cvelocity: 60,
  Dsteps: 9,
  Ddir: 2,
  Dspeed: 2,
  Dquant: 1,
  Dburst: 86,
  Ddivision: 1,
  L0wave: 1,
  L0cycles: 2,
  L1wave: 5,
  L1cycles: 4,
  L1amount1: 68,
}

// The phosphor map uses a path per colour, not an element per sample.
const phosphors = [
  '#071e1c',
  '#092f27',
  '#0b4536',
  '#0a5e45',
  '#087759',
  '#18a86b',
  '#64cc6a',
  '#b4da56',
  '#f0b342',
]
const glass = 108
function radarMap(p: Patch) {
  const bands = phosphors.map(() => '')
  for (let y = -glass; y < glass; y += 3) {
    const v = (y + 1.5) / glass
    const width = Math.round((Math.sqrt(1 - v * v) * glass) / 3) * 3
    let start = -width
    let last = -1
    for (let x = -width; x <= width; x += 3) {
      const value = foam(p, (x + 1.5) / glass, v)
      const shade = x === width ? -1 : Math.round(value * (phosphors.length - 1))
      if (shade === last) continue
      if (last > 0) bands[last] = bands[last]! + `M${start} ${y}h${x - start}v3H${start}Z`
      last = shade
      start = x
    }
  }
  return bands
}

const mono = 'font:600 12px/1.25 ui-monospace,monospace;font-variant-numeric:tabular-nums'
const rack = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0'
const inset =
  'background:#142927;border:1px solid #27342c;border-radius:7px;box-shadow:0 1px 0 #fff9,inset 0 2px 5px #0009'
const keyStyle = (lit = false, color = '#ffdf69') =>
  `${mono};min-height:32px;min-width:0;padding:4px 5px;cursor:pointer;border:1px solid #1b322f;border-radius:5px;box-shadow:inset 0 1px #ffffff70,0 2px #102920;color:${lit ? '#142927' : '#fff2ce'};background:${lit ? color : 'linear-gradient(#446560,#25443e)'}`

function drawBeam(state: Face, i: number, pulses: Pulse[]) {
  const { svg, patch: p, length, tick } = state
  const line = laneAt(p, i)(tick / length)
  const { x, y, dx, dy } = beam(line)
  const selected = i === p.lane
  const ink = colors[i]!
  const point = (f: number) => [glass * (x + f * dx), glass * (y + f * dy)]
  const start = point(-1)
  const end = point(1)
  const ray = `M${start.join(' ')}L${end.join(' ')}`
  const { period } = timing(line)
  const from = Math.floor(tick / period) * period
  const marks = pulses.filter(hit => hit.at >= from && hit.at < from + period)
  const hot = marks.findLast(hit => hit.at <= tick)
  return svg`<g opacity=${line.mute ? 0.32 : selected ? 1 : 0.86}>
    <path d=${ray} stroke="#031918" stroke-width=${selected ? 5 : 3.4}/>
    <path d=${ray} stroke=${ink} stroke-width=${selected ? 2.8 : 1.6} stroke-dasharray=${selected ? 'none' : '4 2'}/>
    ${marks.map(hit => {
      const [cx, cy] = point(hit.fraction)
      const active = hit === hot && tick - hit.at < 0.72
      return svg`<circle cx=${cx} cy=${cy} r=${active ? 5.8 : 2.4 + 1.4 * hit.light}
        stroke=${active ? ink : '#03231f'} stroke-width=${active ? 2.7 : 1.2} fill=${active ? '#fff' : ink}/>`
    })}
    ${
      selected
        ? svg`<g stroke="#102621" stroke-width="1.4" fill=${ink}>
      <circle cx=${glass * x} cy=${glass * y} r="5.6"/>
      <path transform=${`translate(${end.join(' ')}) rotate(${line.angle})`} d="M7 0 -5 -6 -3 0 -5 6Z"/>
      <circle cx=${glass * x} cy=${glass * y} r="2" fill="#182d2c"/>
    </g>`
        : null
    }
  </g>`
}

function scope(state: Face, scans: Pulse[][]) {
  const { html, svg, patch: p, change, tick, length } = state
  const lane = lanes[p.lane!]!
  const arm = !!p.aim
  const line = laneAt(p, p.lane!)(tick / length)
  const move = (x: number, y: number) => {
    const c = centre(clamp(x, -0.75, 0.75), clamp(y, -0.75, 0.75))
    change({ [lane + 'x']: Math.round(c.x * 100), [lane + 'y']: Math.round(c.y * 100) })
  }
  const aim = (angle: number, span: number) =>
    change({
      [lane + 'angle']: mod(Math.round(angle), 360),
      [lane + 'span']: clamp(Math.round(span), 8, 100),
    })
  const steer = (event: PointerEvent) => {
    const radar = event.currentTarget as SVGSVGElement
    const matrix = radar.getScreenCTM()
    if (!matrix || !event.isPrimary) return
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      radar.setPointerCapture(event.pointerId)
    } else if (!radar.hasPointerCapture(event.pointerId)) return
    const cursor = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const u = cursor.x / glass
    const v = cursor.y / glass
    if (!arm && !event.shiftKey) return move(u, v)
    const { x, y } = beam(line)
    const angle = (Math.atan2(v - y, u - x) * 360) / tau
    const { room } = beam({ ...line, angle })
    aim(angle, (100 * Math.hypot(u - x, v - y)) / room)
  }
  const nudge = (e: KeyboardEvent) => {
    const h = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const v = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!h && !v) return
    e.preventDefault()
    e.stopPropagation()
    if (arm || e.shiftKey) aim(p[lane + 'angle']! + 3 * h, p[lane + 'span']! - 2 * v)
    else move((p[lane + 'x']! + 2 * h) / 100, (p[lane + 'y']! + 2 * v) / 100)
  }
  const degree = (360 * tick) / length - 57
  const selected = p.lane!
  const order = [...lanes.map((_, i) => i).filter(i => i !== selected), selected]
  return html`<div style="display:grid;gap:7px;align-content:center;min-width:0">
    <svg viewBox="-136 -136 272 272" tabindex="0" role="group"
      aria-label=${`Beam ${lane}, ${arm ? 'angle and reach' : 'position'}`} aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
      style="display:block;width:100%;max-width:302px;margin:auto;touch-action:none;user-select:none;cursor:crosshair;border-radius:50%;background:linear-gradient(156deg,#f8efc8,#888e73 47%,#293c36 79%,#acaf86);box-shadow:0 3px 3px #17262297"
      @pointerdown=${steer} @pointermove=${steer} @keydown=${nudge}>
      <circle r="131" fill="#172924" stroke="#0d1918" stroke-width="2"/>
      <circle r="111" fill=${phosphors[0]} stroke="#6d8a6d" stroke-width="1"/>
      ${radarMap(p).map((d, i) => (d ? svg`<path fill=${phosphors[i]} d=${d} shape-rendering="crispEdges"/>` : null))}
      <g fill="none" stroke="#c7ffcd">
        ${[27, 54, 81, 108].map(r => svg`<circle r=${r} opacity=".46" stroke-width=".8"/>`)}
        <path d="M-108 0H108M0-108V108M-76-76L76 76M-76 76L76-76" opacity=".41" stroke-width=".8"/>
        ${Array.from({ length: 72 }, (_, j) =>
          j % 18 === 0
            ? null
            : svg`<path d=${j % 6 ? 'M0 -114v4' : 'M0 -122v12'} transform=${'rotate(' + 5 * j + ')'}
            stroke-width=${j % 6 ? 0.7 : 1.6} opacity=${j % 6 ? 0.58 : 0.9}/>`,
        )}
      </g>
      <g font-family="monospace" font-size="12" font-weight="bold" text-anchor="middle" fill="#e2edb7">
        <text y="-116">N</text><text x="120" y="4">E</text>
        <text y="124">S</text><text x="-120" y="4">W</text>
      </g>
      <g transform=${'rotate(' + degree + ')'}>
        ${Array.from(
          { length: 16 },
          (_, j) => svg`<path d="M0 0 107.8 -7A108 108 0 0 1 108 0Z"
          transform=${'rotate(' + -3.5 * j + ')'} fill="#beffae" opacity=${0.44 * (1 - j / 16) ** 1.7}/>`,
        )}
        <path d="M0 0h108" stroke="#8bff6f" stroke-width="6" opacity=".24"/>
        <path d="M0 0h108" stroke="#e3ffd2" stroke-width="1.9"/>
      </g>
      ${order.map(i => drawBeam(state, i, scans[i]!))}
      <circle r="108" fill="none" stroke="#000c07" stroke-width="3" opacity=".5"/>
      <path d="M-91 -26A95 95 0 0 1 -12 -94Q-71 -62 -91 -26" fill="white" opacity=".13"/>
      <path d="M-79 -66A101 101 0 0 1 -45 -92" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>
    </svg>
    <div style="display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:5px">
      ${['Move', 'Aim'].map(
        (name, i) => html`<button type="button" style=${keyStyle(p.aim === i, colors[selected])}
        aria-pressed=${p.aim === i} title=${i ? 'Angle and reach' : 'Beam position'}
        @click=${() => change({ aim: i })}>${name} ${lane}</button>`,
      )}
      <button type="button" style=${keyStyle()} title="Next seeded texture"
        @click=${() => change({ seed: (p.seed! % 999) + 1 })}>New map</button>
    </div>
  </div>`
}

function strip(state: Face, i: number, pulses: Pulse[]) {
  const { html, svg, patch: p, tick, length, change } = state
  const lane = lanes[i]!
  const color = colors[i]!
  const muted = !!p[lane + 'mute']
  const active = i === p.lane
  const line = laneAt(p, i)(tick / length)
  const note = noteName(tune(line.note!, line.tonic!, line.scale!))
  const hits = articulate(p, i, length, pulses)
  const direction = ['Fwd', 'Rev', 'Bounce', 'Random'][line.dir!]
  const width = 260 / length
  const hot = hits.some(h => h.at <= tick && h.at + h.length > tick)
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr) 49px;gap:6px">
    <button type="button" aria-pressed=${active} aria-label=${`Edit beam ${lane}, ${note}, ${hits.length} notes`}
      style=${`${mono};display:grid;grid-template-columns:25px minmax(0,1fr);gap:5px;align-items:center;color:${color};min-width:0;padding:5px 6px;background:${active ? '#1c3730' : '#0b211d'};border:1px solid ${active ? color : '#466559'};border-radius:5px;box-shadow:inset 1px 2px 4px #041b12`}
      @click=${() => change({ lane: i })}>
      <span style=${`display:grid;align-items:center;min-height:29px;color:${active ? '#10241d' : color};font-size:17px;border-radius:3px;border:1px solid ${color};background:${active ? color : 'transparent'};box-shadow:${hot ? '0 0 9px ' + color : 'none'}`}>${lane}</span>
      <span style=${`display:grid;gap:3px;min-width:0;opacity:${muted ? 0.5 : 1}`}>
        <span style="display:flex;justify-content:space-between;flex-wrap:wrap;font-size:11px;gap:2px">
          <b>${note}</b><span>${line.steps} ${direction} ${speeds[line.speed!]!.toFixed(2).replace(/\.?0+$/, '')}×</span><span>${hits.length} hits</span>
        </span>
        <svg viewBox="0 0 260 21" preserveAspectRatio="none" aria-hidden="true" style="width:100%;display:block;height:22px;background:#031611">
          ${Array.from({ length }, (_, j) => svg`<path d=${`M${j * width} 0v21`} stroke="#cde3be" opacity=${j % 4 ? 0.12 : 0.34}/>`)}
          ${hits.map(
            h => svg`<rect x=${h.at * width} y=${20 - h.velocity * 0.15}
            width=${Math.max(2.5, h.length * width)} height=${h.velocity * 0.15} fill="currentColor" rx="1"
            opacity=${h.at <= tick && h.at + h.length > tick ? 1 : 0.76}/>`,
          )}
          <path d=${`M${tick * width} 0v21`} stroke="#f2ffed" stroke-width="2"/>
        </svg>
      </span>
    </button>
    <button type="button" style=${keyStyle(muted, '#ff9274')} aria-label=${(muted ? 'Unmute' : 'Mute') + ' beam ' + lane}
      @click=${() => change({ [lane + 'mute']: Number(!muted) })}>${muted ? 'Hear' : 'Mute'}</button>
  </div>`
}

function edit(state: Face, d: Dial, prefix: string) {
  const { html, patch: p, change, readPatch = () => p, live = String } = state
  const key = prefix + d.key
  const label = (prefix.startsWith('L') ? 'LFO ' + (1 + p.osc!) : prefix) + ' ' + d.label
  const isOffset = d.key === 'offset'
  const maximum = isOffset ? p[prefix + 'steps']! - 1 : d.max
  const value = isOffset ? p[key]! % (maximum + 1) : p[key]!
  const write = (v: number) => {
    const update: Patch = { [key]: v }
    if (d.key === 'steps') update[prefix + 'offset'] = readPatch()[prefix + 'offset']! % v
    if (isOffset) update[key] = Math.min(v, readPatch()[prefix + 'steps']! - 1)
    change(update)
  }
  const shown = d.key === 'note' ? noteName(value) : value + (d.unit ?? '')
  return html`<label style="display:grid;min-width:0;align-content:start;gap:3px;line-height:1.3">
    <span style="display:flex;justify-content:space-between;gap:2px;flex-wrap:wrap">
      ${d.label}${!d.choices ? html`<span style="color:#ffdf87">${shown}</span>` : null}
    </span>
    ${
      d.choices
        ? (state.illustratedDial?.({ ...d, key }, value, n => change({ [key]: n }), label) ??
          choiceMenu(
            html,
            {
              label,
              style:
                'background:#355650;border-color:#54786d;min-height:32px;width:100%;padding:4px;color:#fffade',
              choices: d.choices,
            },
            value,
            write,
          ))
        : html`<input aria-label=${label} type="range" min=${d.min} max=${maximum}
      ?disabled=${maximum === d.min} title=${maximum === d.min ? 'Two steps required' : label}
      step="1" .value=${live(String(value))} aria-valuetext=${shown}
      @input=${(e: Event) => write((e.currentTarget as HTMLInputElement).valueAsNumber)}
      style="margin:0;height:31px;width:100%;min-width:0;accent-color:#f7c964"/>`
    }
  </label>`
}

function modulation(state: Face) {
  const { html, patch: p, tick, length, change } = state
  const current = p.osc!
  const preview = (i: number) => {
    const wave = (x: number) => 14 - 12 * lfo(p, i, x)
    const x = tick / length
    const curve = Array.from({ length: 129 }, (_, j) => `${j ? 'L' : 'M'}${j} ${wave(j / 128)}`).join('')
    return html`<button type="button" aria-label=${'Edit LFO ' + (i + 1)} aria-pressed=${current === i} style=${keyStyle(current === i)}
      @click=${() => change({ osc: i })}>LFO ${i + 1}
      <svg viewBox="0 0 128 28" aria-hidden="true" style="display:block;width:100%;height:28px" preserveAspectRatio="none">
        <path d=${curve} stroke="currentColor" fill="none" stroke-width="1.6"/>
        <circle cx=${x * 128} cy=${wave(x)} r="3.6" fill="currentColor"/>
      </svg>
    </button>`
  }
  return html`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">
      ${oscillators.map((_, i) => preview(i))}
    </div>
    <div style=${editorGrid}>${lfoControls.map(d => edit(state, d, 'L' + current))}</div>`
}

const editorGrid =
  'display:grid;min-width:0;grid-template-columns:repeat(auto-fit,minmax(max(calc(25% - 6px),min(96px,100%)),1fr));gap:8px'
const pages = [
  ['steps', 'density', 'morph', 'offset', 'dir', 'speed', 'mag', 'quant'],
  ['x', 'y', 'angle', 'span'],
  ['note', 'spray', 'scale', 'tonic', 'velocity', 'scatter', 'gate', 'jitter'],
  ['burst', 'taps', 'division', 'vary', 'bend', 'depth', 'up', 'tail'],
]

function editor(state: Face) {
  const { html, patch: p, change } = state
  const lane = lanes[p.lane!]!
  const color = colors[p.lane!]!
  const selected = p.tab!
  const { count, period } = timing(laneAt(p, p.lane!)(0))
  const shuffle = () => {
    const seed = p.seed! * 41 + p[lane + 'angle']! + p[lane + 'steps']! * 13
    const roll = (n: number, range: number) => Math.floor(random(seed, p.lane!, n) * range)
    const steps = 5 + roll(0, 12)
    change({
      [lane + 'steps']: steps,
      [lane + 'density']: 15 + roll(1, 39),
      [lane + 'morph']: 34 + roll(2, 67),
      [lane + 'offset']: roll(3, steps),
      [lane + 'dir']: roll(4, 4),
      [lane + 'speed']: 1 + roll(5, 5),
      [lane + 'angle']: roll(6, 360),
      [lane + 'x']: roll(7, 101) - 50,
      [lane + 'y']: roll(8, 101) - 50,
      [lane + 'span']: 45 + roll(9, 56),
      [lane + 'mag']: roll(10, 4),
    })
  }
  return html`<div style=${`${inset};display:grid;min-width:0;gap:9px;padding:8px;color:#edf1d2`}>
    <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px">
      ${tabs.map(
        (name, i) => html`<button type="button" aria-pressed=${selected === i}
        style=${keyStyle(selected === i, color) + ';padding:3px 1px'}
        @click=${() => change({ tab: i })}>${name}</button>`,
      )}
    </div>
    ${
      selected === 4
        ? modulation(state)
        : html`
      <div style=${`${rack};justify-content:space-between;color:${color}`}>
        <b>${lane} · ${count} scans / ${Number(period.toFixed(2))} steps</b>
        <button type="button" style=${keyStyle()} title="Randomize this lane’s pulse and beam"
          @click=${shuffle}>Shuffle ${lane}</button>
      </div>
      <div style=${editorGrid}>
        ${pages[selected]!.map(key => edit(state, controls.find(d => d.key === key)!, lane))}
      </div>`
    }
  </div>`
}

export function face(state: Face) {
  const { html, patch: p, change, tick, length, notes, readPatch = () => p } = state
  const scans = lanes.map((_, i) => scan(p, i, length))
  const active = notes.some(n => n.at <= tick && tick < n.at + n.length)
  const memory = (slot: string) => {
    const stored = !!p[slot + 'saved']
    return html`<div style="display:flex;gap:4px;min-width:0;flex:1 1 135px">
      <button type="button" style=${keyStyle() + ';flex:1'} aria-label=${'Store sound and LFOs in memory ' + slot}
        @click=${() => change(snapshot(readPatch(), slot, true))}>Store ${slot}</button>
      <button type="button" style=${keyStyle(stored) + ';flex:1' + (stored ? '' : ';opacity:.65;cursor:default')}
        aria-label=${'Recall sound and LFOs from memory ' + slot}
        ?disabled=${!stored} title=${stored ? 'Recall sound and LFOs' : 'Empty memory'}
        @click=${() => change(snapshot(readPatch(), slot, false))}>Recall ${slot}</button>
    </div>`
  }
  return html`<section aria-label="Foam patrol weather receiver"
    style=${`${mono};min-width:0;display:grid;gap:9px;padding:9px;color:#163935;border:2px solid #728674;border-radius:11px;background:linear-gradient(128deg,#f7eec8,#bdbfaa 80%);box-shadow:inset 0 2px 1px #fff8,inset 0 -3px #576c61`}>
    <div style=${`${rack};justify-content:space-between;padding:0 3px 6px;border-bottom:3px double #5c7662`}>
      <div style=${rack}>
        <svg viewBox="0 0 43 31" width="38" height="28" aria-hidden="true">
          <path d="M22 8H2m19 5H7m11 5H1" stroke="#cc5d2a" stroke-width="3"/>
          <path d="M15 20C6 20 8 9 16 10C19-2 34-2 35 10C44 9 45 20 35 20Z" fill="#244841"/>
          <path d="M16 23l-3 6m11-6-3 6m11-6-3 6" stroke="#244841" stroke-width="3"/>
          <path d="M21 8a5 5 0 0 1 9 0" stroke="#fff4cf" stroke-width="2" fill="none"/>
        </svg>
        <b style="font:italic 900 17px/1 system-ui;letter-spacing:-.6px">FOAM PATROL</b>
      </div>
      <span style=${rack}>
        <span style=${`height:12px;width:12px;border:2px solid #345144;border-radius:50%;background:${active ? '#ff8336' : '#8e5131'};box-shadow:${active ? '0 0 6px #ff9534' : 'inset 0 1px #fff5'}`}></span>
        № ${String(p.seed).padStart(3, '0')}
      </span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(228px,100%),1fr));align-items:center;gap:9px">
      ${scope(state, scans)}
      <div style=${`${inset};display:grid;gap:6px;padding:7px;min-width:0`}>
        <span style="color:#d3dfba;letter-spacing:1.3px;font-size:11px">BEAMS</span>
        ${scans.map((pulse, i) => strip(state, i, pulse))}
      </div>
    </div>
    ${editor(state)}
    <div style=${`${rack};gap:7px`}>
      <span>Memory + LFOs</span>${slots.map(memory)}
    </div>
  </section>`
}

export const generator: Generator = {
  id: 'foamreader',
  title: 'Foam-O-Vision',
  help: 'Pick a beam, then drag across the noise field. Bright edges bunch up the notes. Magnify finds finer detail without stretching the phrase. MIDI notes share the channel wheel at a ±2 semitone range.',
  accent: '#b7e79b',
  dials,
  sound: sound.map(d => d.key),
  presets: [
    { name: 'Foam patrol', patch: base },
    { name: 'Deck drums', patch: showers },
    { name: 'Siren bank', patch: sirens },
    { name: 'Squall line', patch: squall },
  ],
  generate,
  face,
}
