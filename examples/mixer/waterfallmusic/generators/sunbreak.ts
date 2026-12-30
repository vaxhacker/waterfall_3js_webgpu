import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const layers = [0, 1, 2, 3]
const steps = Array.from({ length: 24 }, (_, i) => i)
const keys = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const modes = ['Mono', 'Poly', 'Chord', 'Arp', 'Call & response', 'Counter', 'Evolve', 'Line']
const chains = ['A', 'B', 'AB', 'BA', 'AAB', 'ABB', 'ABBA', 'AABB']
const counters = ['Third', 'Sixth', 'Mirror', 'Contrary motion', 'Drone', 'Bass']
const waves = ['Sine', 'Triangle', 'Ramp', 'Square', 'Drawn']
const tools = ['Select', 'Draw', 'Move', 'Length']
const pages = ['Notes', 'Layer', 'Chain', 'Perform']
const mod = (n: number, period: number) => ((n % period) + period) % period
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

// Seven rotations of five parent scales, plus the two pentatonics.
const rotations = ['Major', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Minor', 'Locrian']
const scales = [
  { name: 'Major', pitches: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Harmonic minor', pitches: [0, 2, 3, 5, 7, 8, 11] },
  { name: 'Melodic minor', pitches: [0, 2, 3, 5, 7, 9, 11] },
  { name: 'Harmonic major', pitches: [0, 2, 4, 5, 7, 8, 11] },
  { name: 'Double harmonic', pitches: [0, 1, 4, 5, 7, 8, 11] },
].flatMap(({ name, pitches }, family) =>
  pitches.map((root, i) => ({
    name: family === 0 ? rotations[i]! : i ? `${name} · ${i + 1}` : name,
    pitches: pitches.map((_, k) => mod(pitches[(i + k) % 7]! - root, 12)),
  })),
)
scales.push(
  { name: 'Major pentatonic', pitches: [0, 2, 4, 7, 9] },
  { name: 'Minor pentatonic', pitches: [0, 3, 5, 7, 10] },
)

// Chord and arpeggio recipes are scale degrees. No accidentals leak through on a key change.
const chords: Record<string, number[]> = {
  Triad: [0, 2, 4],
  Seventh: [0, 2, 4, 6],
  Ninth: [0, 2, 4, 6, 8],
  'Add 9': [0, 2, 4, 8],
  Sixth: [0, 2, 4, 5],
  '6/9': [0, 2, 4, 5, 8],
  'Sus 2': [0, 1, 4],
  'Sus 4': [0, 3, 4],
  '7 sus 4': [0, 3, 4, 6],
  'Open fifth': [0, 4, 7],
  Fourths: [0, 3, 6, 9],
  Fifths: [0, 4, 8],
  Cluster: [0, 1, 2],
  'Shell 7': [0, 2, 6],
  'Shell 11': [0, 6, 9, 10],
  'Add 2': [0, 1, 2, 4],
  'Add 4': [0, 2, 3, 4],
  'Add 11': [0, 2, 4, 10],
  'Add 13': [0, 2, 4, 12],
  '6 no 5': [0, 2, 5],
  '6/9 no 5': [0, 2, 5, 8],
  '6 sus 2': [0, 1, 4, 5],
  '6 sus 4': [0, 3, 4, 5],
  '7 sus 2': [0, 1, 4, 6],
  '7 no 3': [0, 4, 6],
  '7 add 11': [0, 2, 4, 6, 10],
  '7 add 13': [0, 2, 4, 6, 12],
  '7 add 4': [0, 2, 3, 4, 6],
  '7 add 6': [0, 2, 4, 5, 6],
  '9 no 3': [0, 4, 6, 8],
  '9 no 5': [0, 2, 6, 8],
  '9 sus 4': [0, 3, 4, 6, 8],
  '9 add 13': [0, 2, 4, 6, 8, 12],
  Eleventh: [0, 2, 4, 6, 8, 10],
  '11 no 3': [0, 4, 6, 8, 10],
  '11 no 5': [0, 2, 6, 8, 10],
  '11 no 3 or 5': [0, 6, 8, 10],
  Thirteenth: [0, 2, 4, 6, 8, 10, 12],
  '13 no 3': [0, 4, 6, 8, 10, 12],
  '13 no 5': [0, 2, 6, 8, 10, 12],
  '13 no 5 or 11': [0, 2, 6, 8, 12],
  'Shell 13': [0, 2, 6, 12],
  'Open triad': [0, 4, 9],
  'Wide seventh': [0, 4, 9, 13],
  'Open sus 4': [0, 4, 10],
  'Wide sixth': [0, 4, 9, 12],
  'Fifth dyad': [0, 4],
  'Third dyad': [0, 2],
  'Fourth dyad': [0, 3],
  'Sixth dyad': [0, 5],
  'Seventh dyad': [0, 6],
  'Octave dyad': [0, 7],
  'Tenth dyad': [0, 9],
}
const arps: Record<string, number[]> = {
  Up: [0, 2, 4, 6],
  Down: [6, 4, 2, 0],
  Arch: [0, 2, 4, 6, 4, 2],
  Valley: [6, 4, 2, 0, 2, 4],
  'Up pairs': [0, 2, 2, 4, 4, 6],
  'Down pairs': [6, 4, 4, 2, 2, 0],
  'Inside out': [2, 4, 0, 6],
  'Outside in': [0, 6, 2, 4],
  'Low anchor': [0, 2, 0, 4, 0, 6],
  'High anchor': [6, 4, 6, 2, 6, 0],
  Skip: [0, 4, 2, 6],
  Return: [6, 2, 4, 0],
  Pulse: [0, 0, 2, 2, 4, 4, 6, 6],
  Weave: [0, 2, 4, 2, 6, 4, 2, 4],
  Drawn: [0],
}
const chordShapes = Object.values(chords)
const arpShapes = Object.values(arps)
const keyOf = (layer: number, pattern: number, i: number) => `s${layer}${pattern}_${i}`

/** One exact integer per column keeps the two rolls of each layer portable in a numeric patch. */
export interface Cell {
  pitch: number[]
  pinned: boolean
  trigger: number // 0 follows Euclidean pulses, 1 forces a note, 2 forces a rest
  velocity: number
  chance: number
  gate: number
  ratchet: number
  duration: number
  chord: number
}
const bases = [15, 15, 15, 15, 2, 3, 127, 101, 100, 4, 24, chordShapes.length]
const cellMax = bases.reduce((a, b) => a * b, 1) - 1
export function pack(c: Cell): number {
  const fields = [
    ...c.pitch,
    Number(c.pinned),
    c.trigger,
    c.velocity - 1,
    c.chance,
    c.gate - 1,
    c.ratchet - 1,
    c.duration - 1,
    c.chord,
  ]
  return bases.reduce((acc, base, i) => acc * base + fields[i]!, 0)
}

export function unpack(value: number): Cell {
  const fields: number[] = []
  for (let i = bases.length - 1; i >= 0; i--) {
    fields[i] = value % bases[i]!
    value = Math.floor(value / bases[i]!)
  }
  return {
    pitch: fields.slice(0, 4),
    pinned: !!fields[4],
    trigger: fields[5]!,
    velocity: fields[6]! + 1,
    chance: fields[7]!,
    gate: fields[8]! + 1,
    ratchet: fields[9]! + 1,
    duration: fields[10]! + 1,
    chord: fields[11]!,
  }
}

function draw(seed: number, i: number) {
  let x = Math.imul(seed + 391, 0x9e3779b1) ^ Math.imul(i + 71, 0x3449f5bd)
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function walk(seed: number, line: number, range: number, jump: number) {
  let pitch = (line * 2 + 2) % range
  return steps.map(i => {
    const delta = Math.round((2 * draw(seed + line * 53, i) - 1) * jump)
    pitch = clamp(pitch + delta, 0, range - 1)
    return pitch
  })
}

function roll(layer: number, pattern: number, seed: number, range = 8, jump = 3): Patch {
  const voices = layers.map(line => walk(seed, line, range, jump))
  return Object.fromEntries(
    steps.map(i => [
      keyOf(layer, pattern, i),
      pack({
        pitch: voices.map(v => v[i]!),
        pinned: !layer && !pattern && (i === 0 || i === 4),
        trigger: 0,
        velocity: Math.round((i % 4 ? 76 : 94) + draw(seed, 41 + i) * 14),
        chance: 100,
        gate: 84,
        ratchet: 1,
        duration: layer === 1 ? 3 : 1,
        chord: i % 8 ? 0 : 1,
      }),
    ]),
  )
}
const initial: Patch[] = layers.map(layer => ({
  ...roll(layer, 0, 19 + layer * 73),
  ...roll(layer, 1, 90 + layer * 73),
}))
const dial = (key: string, label: string, min: number, max: number, value: number, hidden = true): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  hidden,
})
const globalDials: Dial[] = [
  { ...dial('root', 'Key', 0, 11, 2, false), choices: keys },
  { ...dial('scale', 'Scale', 0, scales.length - 1, 1, false), choices: scales.map(s => s.name) },
  dial('perform', 'Perform mix', 0, 100, 0, false),
  dial('resume', 'Previous mix', 1, 100, 76),
  dial('layer', 'Selected layer', 0, 3, 0),
  dial('pattern', 'Selected pattern', 0, 1, 0),
  dial('line', 'Selected voice', 0, 3, 0),
  dial('first', 'Selection start', 0, 23, 0),
  dial('last', 'Selection end', 0, 23, 7),
  dial('tool', 'Gesture', 0, 3, 0),
  dial('page', 'Editor', 0, 3, 0),
  dial('slot', 'Favourite', 0, 15, 0),
  ...steps
    .slice(0, 16)
    .map(i => dial('fav' + i, 'Chord slot ' + (i + 1), 0, chordShapes.length - 1, i % chordShapes.length)),
]
const performance = [
  dial('accent', 'Velocity ±', 0, 48, 24),
  dial('leap', 'Octave %', 0, 100, 26),
  dial('skip', 'Skip %', 0, 100, 9),
  dial('rolls', 'Double %', 0, 100, 17),
  dial('short', 'Shorten %', 0, 90, 28),
  dial('spread', 'Strum %', 0, 100, 30),
  dial('drift', 'Humanize %', 0, 100, 21),
  dial('melody', 'Nudge %', 0, 100, 30),
]
const envelopes = ['Mix', ...performance.map(d => d.label)]
const pointKey = (lane: number, step: number) => (lane ? performance[lane - 1]!.key + 'Point' : 'mix') + step
const dataDials = [
  ...globalDials,
  ...performance,
  dial('lane', 'Perform envelope', 0, envelopes.length - 1, 0),
  ...envelopes.flatMap((name, lane) =>
    steps.slice(0, 8).map(i => dial(pointKey(lane, i), name + ' point ' + (i + 1), 0, 100, 100)),
  ),
  ...layers.flatMap(i => [
    dial('on' + i, 'Enable layer', 0, 1, i < 2 ? 1 : 0),
    dial('mode' + i, 'Voice type', 0, 7, [0, 2, 5, 7][i]!),
    dial('octave' + i, 'Register', 1, 5, [4, 2, 3, 4][i]!),
    dial('range' + i, 'Degrees', 2, 15, 8),
    dial('jump' + i, 'Max leap', 1, 14, 3),
    dial('steps' + i, 'Loop steps', 1, 24, [8, 16, 8, 16][i]!),
    dial('pulses' + i, 'Pulses', 0, 24, [6, 4, 8, 16][i]!),
    dial('rotate' + i, 'Rotation', 0, 23, 0),
    dial('chain' + i, 'Chain', 0, chains.length - 1, i === 0 ? 2 : 0),
    dial('seed' + i, 'Variation', 0, 65535, 302 + i),
    dial('lines' + i, 'Voices', 2, 4, 3),
    dial('form' + i, 'Arp form', 0, arpShapes.length - 1, 2),
    dial('invert' + i, 'Inversion', 0, 2, 0),
    dial('open' + i, 'Voicing', 0, 2, 0),
    dial('strum' + i, 'Strum %', 0, 100, 19),
    dial('target' + i, 'Linked layer', 0, 3, i === 0 ? 1 : 0),
    dial('counter' + i, 'Counter', 0, counters.length - 1, 0),
    dial('depth' + i, 'Depth', -7, 7, 3),
    dial('wave' + i, 'Curve', 0, waves.length - 1, 0),
    ...Object.entries(initial[i]!).map(([key, value]) => dial(key, 'Step ' + key, 0, cellMax, value)),
  ]),
]
const historySlots = Array.from({ length: 25 }, (_, i) => i)
const dials = [
  ...dataDials,
  dial('history', 'Last edit', 0, 2, 0),
  ...historySlots.flatMap(i => [
    dial('key' + i, 'Undo address', -1, dataDials.length - 1, -1),
    dial('old' + i, 'Undo value', -7, cellMax, 0),
  ]),
]
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** A gesture, even a 24-step redraw plus a new seed, is a single undo / redo. */
export function transaction(p: Patch, values: Patch, undo = false): Patch {
  const fields = Object.keys(values).filter(k => p[k] !== values[k])
  if (!fields.length) return {}
  const delta: Patch = { ...values, history: undo && p.history === 1 ? 2 : 1 }
  for (const i of historySlots) {
    const field = fields[i]
    delta['key' + i] = field ? dataDials.findIndex(d => d.key === field) : -1
    if (field) delta['old' + i] = p[field]!
  }
  return delta
}

export function undoEdit(p: Patch) {
  const changes: Patch = {}
  for (const i of historySlots) {
    const d = dataDials[p['key' + i]!]
    if (d) changes[d.key] = clamp(p['old' + i]!, d.min, d.max)
  }
  return transaction(p, changes, true)
}

function context(p: Patch, layer: number, step: number, editPattern?: number) {
  const length = p['steps' + layer]!
  const chain = chains[p['chain' + layer]!]!
  const pattern = editPattern ?? Number(chain[Math.floor(step / length) % chain.length] === 'B')
  const i = step % length
  const key = keyOf(layer, pattern, i)
  const cell = unpack(p[key]!)
  const mode = p['mode' + layer]!
  const range = p['range' + layer]!
  const pulses = Math.min(p['pulses' + layer]!, length)
  const pulse = mod((i - p['rotate' + layer]!) * pulses, length) < pulses
  const middle = Math.ceil(length / 2)
  const breath = mode === 4 && length > 3 && (i === middle - 1 || i === length - 1)
  const active = cell.trigger === 0 ? pulse && !breath : cell.trigger === 1
  const pitch = cell.pitch.map(n => Math.min(n, range - 1))
  // The reply inverts the call, with a small step-specific deviation. Drawing overrides it.
  if (mode === 4 && i >= middle && cell.trigger === 0 && !cell.pinned) {
    const ask = unpack(p[keyOf(layer, pattern, i - middle)]!).pitch[0]!
    pitch[0] = clamp(range - 1 - Math.min(ask, range - 1) + (pitch[0]! % 3) - 1, 0, range - 1)
  }
  return { key, layer, pattern, i, length, cell, active, pitch, mode, range, target: p['target' + layer]! }
}
type Frame = ReturnType<typeof context>

export function reroll(p: Patch, layer: number, pattern: number, line: number, first: number, last: number) {
  const seed = (p['seed' + layer]! + 1) % 65536
  const pitches = walk(seed, line, p['range' + layer]!, p['jump' + layer]!)
  const result: Patch = {}
  for (let i = first; i <= last; i++) {
    const { key, cell, range, pitch } = context(p, layer, i, pattern)
    if (cell.pinned) continue
    const next = pitches[i]!
    const nudge = next === range - 1 ? -1 : 1
    cell.pitch[line] = next === pitch[line] ? next + nudge : next
    result[key] = pack(cell)
  }
  if (Object.keys(result).length) result['seed' + layer] = seed
  return result
}

function enabledAt(p: Patch, f: Frame) {
  return !!p['on' + f.layer] && f.active && 100 * draw(f.layer * 7 + f.pattern, f.i) < f.cell.chance
}

const point = (frame: Frame) => (2 * frame.pitch[0]!) / (frame.range - 1) - 1

function lineOffset(p: Patch, f: Frame) {
  const depth = p['depth' + f.layer]!
  const phase = f.i / f.length
  const wave = p['wave' + f.layer]!
  const value = [
    Math.sin(phase * Math.PI * 2),
    1 - Math.abs(4 * phase - 2),
    2 * phase - 1,
    phase < 0.5 ? 1 : -1,
    point(f),
  ][wave]!
  return Math.round(depth * value)
}

function offset(p: Patch, f: Frame) {
  if (!enabledAt(p, f)) return 0
  if (f.mode === 7) return lineOffset(p, f)
  const depth = p['depth' + f.layer]!
  let walk = 0
  for (let i = 0; i <= f.i; i++) {
    const step = context(p, f.layer, i, f.pattern)
    if (enabledAt(p, step)) walk += Math.sign(point(step))
  }
  return Math.sign(depth) * clamp(walk, -Math.abs(depth), Math.abs(depth))
}

function pitches(p: Patch, f: Frame, frames: Frame[], size: number): number[] {
  const { layer, cell, mode, i } = f
  const base = (p['octave' + layer]! + 1) * size
  const root = base + f.pitch[0]!
  if (mode === 1) return f.pitch.slice(0, p['lines' + layer]!).map(n => base + n)
  if (mode === 2) {
    const shape = chordShapes[cell.chord]!
    const open = p['open' + layer]!
    // Invert first. Spread and Drop 2 count voices from the inverted chord.
    return shape
      .map((degree, k) => root + (degree === 7 ? size : degree) + (k < p['invert' + layer]! ? size : 0))
      .sort((a, b) => a - b)
      .map((n, k) => n + (open === 1 && k % 2 ? size : open === 2 && k === shape.length - 2 ? -size : 0))
      .sort((a, b) => a - b)
  }
  if (mode === 3) {
    const form = arpShapes[p['form' + layer]!]!
    return [root + form[i % form.length]!]
  }
  if (mode !== 5) return [root]
  const source = frames[f.target]!
  if (source.mode >= 5 || !enabledAt(p, source)) return []
  const lead = pitches(p, source, frames, size)[0]!
  const interval = lead - (p['octave' + f.target]! + 1) * size
  const center = Math.floor((source.range - 1) / 2)
  const variation = f.pitch[0]! - Math.floor((f.range - 1) / 2)
  const answer = [
    interval + 2,
    interval + 5,
    2 * center - interval,
    2 * center - interval + variation,
    0,
    mod(interval, size),
  ][p['counter' + layer]!]!
  return [base + answer]
}

function noteNumber(root: number, scale: number[], degree: number) {
  let n = root + 12 * Math.floor(degree / scale.length) + scale[mod(degree, scale.length)]!
  while (n > 127) n -= 12
  while (n < 0) n += 12
  return n
}

export function generate(p: Patch, length: number): Hit[] {
  const scale = scales[p.scale!]!.pitches
  const hits: Hit[] = []
  const previous: Hit[][] = [[], [], [], []]
  for (let step = 0; step < length; step++) {
    const frames = layers.map(layer => context(p, layer, step))
    const segment = Math.floor((8 * step) / length)
    const mix = (p.perform! * p['mix' + segment]!) / 10000
    const amount = (key: string) => (mix * p[key]! * p[key + 'Point' + segment]!) / 100
    for (const f of frames) {
      const { layer, mode, cell, i } = f
      if (mode > 5 || !enabledAt(p, f)) continue
      const unit = (n: number) => draw(900 + layer, step * 16 + n)
      if (unit(0) < amount('skip') / 100) continue
      const chord = pitches(p, f, frames, scale.length)
      if (chord.length === 0) continue
      let shift = 0
      for (const other of frames) if (other.mode >= 6 && other.target === layer) shift += offset(p, other)
      if (unit(1) < amount('leap') / 100) shift += unit(2) < 0.5 ? -scale.length : scale.length
      if (unit(3) < amount('melody') / 100) shift += unit(4) < 0.5 ? -1 : 1
      const count = unit(5) < amount('rolls') / 100 ? Math.min(4, cell.ratchet * 2) : cell.ratchet
      const velocity = cell.velocity + (2 * unit(6) - 1) * amount('accent')
      const strum = (mode === 2 ? p['strum' + layer]! : 0) + amount('spread')
      const drift = (unit(7) * amount('drift')) / 500
      const gate = (cell.gate / 100) * (1 - amount('short') / 100)
      const duration = count > 1 ? 1 / count : cell.duration
      const boundary = Math.min(length, step + f.length - i)
      // A new onset takes over held notes of this layer without touching another layer's sustain.
      const group = previous[layer]!
      for (const hit of group) hit.length = Math.min(hit.length, step - hit.at)
      group.length = 0
      for (let r = 0; r < count; r++) {
        for (const [voice, degree] of chord.entries()) {
          const delay = drift + ((strum / 320) * voice) / chord.length
          const at = step + (r + delay) / count
          const hit = {
            at,
            note: noteNumber(p.root!, scale, degree + shift),
            velocity: clamp(Math.round(velocity - r * 6 - voice * 3), 1, 127),
            length: Math.min(duration * gate, boundary - at),
          }
          hits.push(hit)
          group.push(hit)
        }
      }
    }
  }
  hits.sort((a, b) => a.at - b.at || a.note - b.note)
  // One MIDI output. Coalesce identical attacks and close held unisons before a retrigger.
  const result: Hit[] = []
  const active = new Map<number, Hit>()
  for (const hit of hits) {
    const last = active.get(hit.note)
    if (last?.at === hit.at) {
      last.velocity = Math.max(last.velocity, hit.velocity)
      last.length = Math.max(last.length, hit.length)
      continue
    }
    if (last) last.length = Math.min(last.length, hit.at - last.at)
    result.push(hit)
    active.set(hit.note, hit)
  }
  if (result.length <= 512) return result
  return Array.from({ length: 512 }, (_, i) => result[Math.floor((i * result.length) / 512)]!)
}

const cream = '#fff0c1'
const teal = '#85f8da'
const coral = '#ff8a73'
const gold = '#ffce65'
const ink = '#172737'
const dark = '#10202c'
const panel = 'display:grid;gap:6px;min-width:0;'
const rack = panel + 'grid-template-columns:repeat(auto-fit,minmax(min(100%,105px),1fr));align-items:end;'
const row = 'display:flex;flex-wrap:wrap;gap:5px;align-items:center;min-width:0;'
const labelStyle = 'display:grid;gap:3px;min-width:0;font-size:12px;color:#ffecc3'
const toggleStyle = (on: boolean, color: string = teal) =>
  `flex:1 0 auto;padding:3px 6px;min-height:32px;border:1px solid ${on ? color : '#537575'};
  color:${on ? ink : cream};background:${on ? color : '#233f4b'};font-size:12px;font-weight:bold;
  box-shadow:inset 0 -3px #00101e40,0 2px #07111a;border-radius:5px`
const selectorStyle =
  'color:#fff2c9;background:#142d3b;padding:3px;border:1px solid #678a89;width:100%;font-weight:600'
const noteText = (n: number) => keys[n % 12]! + (Math.floor(n / 12) - 1)

function sign({ html, svg, tick, notes }: Face, pinned: number, vacant: number) {
  const note = notes.find(n => n.at <= tick && tick < n.at + n.length)
  const lamp = Math.floor(Math.max(0, tick))
  return html`<svg viewBox="0 0 570 105" width="100%" role="img" aria-label=${`Selection, ${pinned} pinned, ${vacant} free`} style="display:block;background:#1e5159;border-radius:9px">
    <path fill="#387a76" d="M0 79L72 41L106 56L142 50L302 77L384 40L412 47L489 21L570 49V105H0Z"/>
    <path fill="#f9ae73" d="M0 81L48 66L92 82L313 78L369 65L429 75L499 50L570 72V105H0Z"/>
    <path d="M0 90H570V105H0Z" fill="#162639"/>
    ${steps.slice(0, 12).map(i => svg`<path d=${`M${i * 50 - (lamp % 4) * 12} 99h25`} stroke="#fcd898" stroke-width="2"/>`)}
    <g transform="translate(88 12) rotate(-3 111 40)">
      <path d="M-31 22L247 4L226 79L-20 75Z" fill="#692d41" stroke="#162838" stroke-width="5"/>
      <path d="M-37 15L243 0L222 70L-26 68Z" fill="#c04a4e" stroke="#ffd797" stroke-width="4"/>
      <path d="M-10 58Q104 73 215 49" fill="none" stroke="#ffac7c" stroke-width="3"/>
      <text x="99" y="55" font-size="58" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="bold" letter-spacing="-3" fill="#702e43">Sunbreak</text>
      <text x="97" y="52" font-size="58" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="bold" letter-spacing="-3" fill="#fff4c8">Sunbreak</text>
      ${steps.slice(0, 11).map(i => svg`<circle cx=${-19 + i * 24} cy=${18 - i * 1.27} r="2.4" fill=${(lamp + i) % 3 ? gold : '#fffbea'}/>`)}
    </g>
    <g transform="translate(48 34)">
      <path d="M-33 -23L-6 -8L0 -32L6 -9L30 -19L11 0L34 18L5 9L-1 36L-8 9L-31 22L-12 0Z" fill="#ffcc64" stroke="#fffac6" stroke-width="2"/>
      <circle r="12" fill="#ad3c48"/><circle r=${note ? 9 : 6} fill=${note ? '#fff' : '#ffb962'}/>
    </g>
    <g font-family="monospace" font-weight="bold" font-size="27" text-anchor="middle">
      <rect x="340" y="12" width="169" height="76" rx="9" fill="#142536" stroke="#8afbdd" stroke-width="4"/>
      <text x="425" y="43" fill=${gold}>${pinned} PINNED</text>
      <text x="425" y="75" fill="#b0ffe0">${vacant} FREE</text>
    </g>
    <g transform="translate(213 64)">
      ${steps.slice(0, 5).map(
        i => svg`<rect x=${i * 24} y="2" width="21" height="29" rx="3" fill="#142536" stroke="#ffde9f" stroke-width="2"/>
      <text x=${10 + i * 24} y="24" text-anchor="middle" fill=${i === lamp % 5 ? '#fff' : '#ffb670'} font-size="19" font-family="sans-serif" font-weight="bold">${'MOTEL'[i]}</text>`,
      )}
    </g>
    <g transform="translate(546 20)" fill="#122d38">
      <path d="M8 77Q19 40 0 1Q9 38 -3 77Z"/>
      ${[-74, -38, 9, 54, 110, 165].map(deg => svg`<path transform=${`rotate(${deg})`} d="M0 0Q24 -13 39 8L24 4L26 7L17 3L18 6Z"/>`)}
    </g>
  </svg>`
}

function editor(p: Patch) {
  const layer = p.layer!
  const pattern = p.pattern!
  const count = p['steps' + layer]!
  const cells = steps.slice(0, count).map(i => context(p, layer, i, pattern))
  const first = Math.min(count - 1, p.first!, p.last!)
  const last = Math.min(count - 1, Math.max(p.first!, p.last!))
  const focus = cells[first]!
  const line = focus.mode === 1 ? Math.min(p.line!, p['lines' + layer]! - 1) : 0
  const selection = cells.slice(first, last + 1)
  const derived =
    (focus.mode === 5 && p['counter' + layer] !== 3) || (focus.mode === 7 && p['wave' + layer] !== 4)
  return { layer, pattern, count, cells, first, last, focus, line, selection, derived }
}
type Editor = ReturnType<typeof editor>
const updateCells = (frames: Frame[], update: (f: Frame) => Cell): Patch =>
  Object.fromEntries(frames.map(f => [f.key, pack(update(f))]))

function transpose(ed: Editor, delta: number) {
  return updateCells(ed.selection, f => {
    if (!delta || ed.derived) return f.cell
    const pitch = [...f.cell.pitch]
    pitch[ed.line] = clamp(f.pitch[ed.line]! + delta, 0, f.range - 1)
    return { ...f.cell, pitch, trigger: f.mode === 4 && f.active ? 1 : f.cell.trigger }
  })
}

/** Horizontal displacement moves all selected columns. Vertical displacement transposes one voice. */
export function moveSelection(p: Patch, dx: number, dy: number) {
  const ed = editor(p)
  const shift = clamp(dx, -ed.first, ed.count - 1 - ed.last)
  const moved = transpose(ed, dy)
  const changes: Patch = {}
  for (const f of ed.selection) changes[f.key] = pack({ ...f.cell, trigger: 2, pinned: false })
  for (const f of ed.selection) changes[ed.cells[f.i + shift]!.key] = moved[f.key]!
  return { ...transaction(p, changes), first: ed.first + shift, last: ed.last + shift }
}

function gesture(state: Face, ed: Editor, event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  const { patch: p, change } = state
  const current = event.currentTarget as SVGSVGElement
  const surfaces = Array.from(current.closest('[data-sunrise]')!.querySelectorAll('svg[data-start]'))
  const read = (e: PointerEvent) => {
    const svg =
      surfaces.find(node => {
        const b = node.getBoundingClientRect()
        return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom
      }) ?? current
    const b = svg.getBoundingClientRect()
    const start = Number(svg.getAttribute('data-start'))
    const n = Math.min(8, ed.count - start)
    const range = ed.focus.range
    return {
      step: start + clamp(Math.floor(((e.clientX - b.left) / b.width) * n), 0, n - 1),
      degree: clamp(Math.floor(((b.bottom - e.clientY) / b.height) * range), 0, range - 1),
    }
  }
  const anchor = read(event)
  let previous = anchor
  const drawing: Patch = {}
  // Build each preview from the pointer-down state. A reverse drag must put back
  // destinations that were visited only in an earlier preview.
  let restore: Patch = {}
  const preview = (values: Patch) => {
    change({ ...restore, ...values })
    restore = Object.fromEntries(Object.keys(values).map(key => [key, p[key]!]))
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== event.pointerId) return
    const { step, degree } = read(e)
    const first = Math.min(anchor.step, step)
    const last = Math.max(anchor.step, step)
    if (p.tool === 0) change({ first, last })
    if (p.tool === 1) {
      const span = Math.max(1, Math.abs(step - previous.step))
      for (let k = 1; k <= span; k++) {
        const i = previous.step + Math.sign(step - previous.step) * k
        const f = ed.cells[i]!
        const cell = unpack(p[f.key]!)
        if (!ed.derived)
          cell.pitch[ed.line] = Math.round(previous.degree + (k / span) * (degree - previous.degree))
        cell.trigger = 1
        drawing[f.key] = pack(cell)
      }
      preview({ ...transaction(p, drawing), first, last })
    }
    if (p.tool === 2) preview(moveSelection(p, step - anchor.step, degree - anchor.degree))
    if (p.tool === 3) {
      const selected = anchor.step >= ed.first && anchor.step <= ed.last && ed.selection.length < ed.count
      const group = selected ? ed.selection : [ed.cells[anchor.step]!]
      const values = updateCells(group, f => ({ ...f.cell, duration: Math.max(1, step - anchor.step + 1) }))
      preview({ ...transaction(p, values), first: group[0]!.i, last: group[group.length - 1]!.i })
    }
    previous = { step, degree }
  }
  const end = (e: PointerEvent) => {
    if (e.pointerId !== event.pointerId) return
    current.removeEventListener('pointermove', move)
    current.removeEventListener('lostpointercapture', end)
    if (e.type === 'pointercancel') change({ ...restore, first: p.first!, last: p.last! })
    current.removeEventListener('pointercancel', end)
  }
  current.focus({ preventScroll: true })
  current.setPointerCapture(event.pointerId)
  current.addEventListener('pointermove', move)
  current.addEventListener('lostpointercapture', end)
  current.addEventListener('pointercancel', end)
  if (p.tool !== 2) move(event)
}

function keyboard(state: Face, ed: Editor, e: KeyboardEvent) {
  const { patch: p, change } = state
  const delta = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1
  const span = ed.selection.length
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (p.tool === 2) change(moveSelection(p, delta, 0))
    else if (p.tool === 3)
      change(
        transaction(
          p,
          updateCells(ed.selection, f => ({ ...f.cell, duration: clamp(f.cell.duration + delta, 1, 24) })),
        ),
      )
    else if (e.shiftKey) change({ last: clamp(ed.last + delta, ed.first, ed.count - 1) })
    else {
      const next = mod(ed.first + (span > 1 ? 0 : delta), ed.count)
      change({ first: next, last: next })
    }
  } else if (!ed.derived && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))
    change(transaction(p, transpose(ed, delta)))
  else if (e.key === 'Enter' || e.key === 'Delete')
    change(
      transaction(
        p,
        updateCells(ed.selection, f => ({ ...f.cell, trigger: e.key === 'Delete' ? 2 : 1 })),
      ),
    )
  else return
  e.preventDefault()
  e.stopPropagation()
}

// A linked melody can change on every pass if its source has a different loop length.
// Keep rests in the preview, and keep the editable pitch memory separate from the derived result.
function contour(p: Patch, ed: Editor, tick: number) {
  const { cells, line, derived, layer, count } = ed
  const size = scales[p.scale!]!.pitches.length
  const start = Math.floor(Math.max(0, tick) / count) * count
  const values = cells.map(f => {
    if (!derived) return f.pitch[line]!
    if (f.mode === 7) return lineOffset(p, f)
    const frames = layers.map(i => context(p, i, start + f.i))
    const value = pitches(p, f, frames, size)[0]
    return value === undefined ? null : value - (p['octave' + layer]! + 1) * size
  })
  const points = values.map(n => n ?? 0)
  const low = Math.min(0, ...points)
  const high = Math.max(derived ? 1 : ed.focus.range - 1, ...points)
  return { values, low, rows: high - low + 1 }
}

function sunrise(state: Face, ed: Editor) {
  const { html, svg, patch: p, tick, change } = state
  const { layer, line, count, cells, first, last, pattern, focus } = ed
  const now = context(p, layer, Math.floor(Math.max(tick, 0)))
  const indicator = now.pattern === pattern && tick >= 0 ? now.i : -1
  const { values, low, rows } = contour(p, ed, tick)
  return html`<div data-sunrise style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,216px),1fr));gap:5px">
    ${[0, 8, 16]
      .filter(start => start < count)
      .map(start => {
        const group = cells.slice(start, start + 8)
        const width = 400 / group.length
        const height = 150 / rows
        const y = (degree: number) => 150 - (degree - low + 0.5) * height
        return html`<div style="min-width:0;background:#0b202b;border:1px solid #6b9086;border-radius:6px;padding:3px">
        <svg role="application" tabindex="0" aria-label=${`Steps ${start + 1}–${start + group.length}, selected ${first + 1}–${last + 1}`}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Delete"
          viewBox="0 0 400 150" preserveAspectRatio="none" data-start=${start}
          style="border-radius:4px;touch-action:none;display:block;cursor:crosshair;width:100%;height:clamp(125px,24cqi,155px);background:linear-gradient(#333050,#b5505e 56%,#f59969 79%,#202f43 80%);user-select:none"
          @keydown=${(e: KeyboardEvent) => keyboard(state, ed, e)}
          @pointerdown=${(e: PointerEvent) => gesture(state, ed, e)}>
          <path d="M111 119A89 89 0 0 1 289 119Z" fill="#ffbc67" opacity=".78"/>
          ${steps.slice(0, 9).map(i => svg`<path d=${`M117 ${64 + i * 7}H283`} stroke="#b85657" opacity=".6" stroke-width=${1 + i * 0.5}/>`)}
          <path d="M0 80L28 91L81 66L128 97L166 112L198 103L273 111L300 98L348 71L400 94V150H0Z" fill="#783f54"/>
          <path d="M0 96L59 119L116 99L219 126L259 119L293 124L379 85L400 90V150H0Z" fill="#213746"/>
          <rect width="400" height="150" fill="#0c1d34" opacity=".33"/>
          ${Array.from({ length: rows }, (_, i) => svg`<path d=${`M0 ${height * i}H400`} stroke="#ffe3bf" opacity=".23"/>`)}
          ${group.map((f, j) => {
            const selected = f.i >= first && f.i <= last && ed.selection.length !== count
            return svg`<rect x=${width * j} width=${width} height="150" fill=${indicator === f.i ? '#fffdde' : cream}
              fill-opacity=${indicator === f.i ? 0.27 : selected ? 0.16 : 0} stroke=${selected ? cream : '#fff2d5'} stroke-opacity=${selected ? 0.75 : 0.22}/>
              ${focus.mode < 6 ? svg`<rect x=${width * j + 3} y="145" width=${((width - 6) * f.cell.velocity) / 127} height="3" fill=${coral} opacity=${f.active ? 0.9 : 0.25}/>` : null}`
          })}
          ${group.map((f, j) => {
            const x = width * j
            const playing = indicator === f.i
            const fill = playing ? '#fff' : f.cell.pinned ? gold : teal
            const value = values[f.i]
            if (value == null)
              return svg`<path d=${`M${x + width * 0.35} 75h${width * 0.3}`} stroke=${cream} stroke-width="2"/>`
            const cy = y(value)
            const h = Math.min(15, height * 0.78)
            const gate = f.mode < 6 ? f.cell.gate / 100 : 1
            const ratchet = f.mode < 6 ? f.cell.ratchet : 1
            return svg`<g>
              ${
                f.mode === 1
                  ? f.pitch
                      .slice(0, p['lines' + layer]!)
                      .map((degree, k) =>
                        k !== line
                          ? svg`<rect x=${x + 4} y=${y(degree) - 2} width=${width - 8} height="4" rx="2" fill="#ffd9b2" opacity=".64"/>`
                          : null,
                      )
                  : null
              }
              ${f.mode < 6 && f.cell.duration > 1 && f.active && ratchet === 1 ? svg`<path d=${`M${x + 5} ${cy}h${width * f.cell.duration * gate - 5}`} stroke=${fill} stroke-width="4" opacity=".7"/>` : null}
              ${layers.slice(0, ratchet).map(
                r => svg`<rect
                x=${x + 2 + (width * r) / ratchet} y=${cy - h / 2} width=${Math.max(4, (width / ratchet - 4) * gate)}
                height=${h} rx="3" stroke=${f.active ? dark : cream} stroke-width="1.7" stroke-dasharray=${f.active ? 'none' : '3 3'}
                fill=${f.active ? fill : dark} opacity=${f.active ? 0.55 + f.cell.chance / 220 : 0.52}/>`,
              )}
              ${f.cell.pinned ? svg`<circle cx=${x + 7} cy=${cy} r="2.4" fill=${ink}/>` : null}
              ${playing ? svg`<path d=${`M${x + width / 2 - 6} 0h12l-6 9Z`} fill="#fff"/>` : null}
            </g>`
          })}
        </svg>
        <div style=${`display:grid;grid-template-columns:repeat(${group.length},minmax(0,1fr));gap:2px;margin-top:3px`}>
          ${group.map(
            f => html`<button type="button" aria-label=${`Pin step ${f.i + 1}`}
            aria-pressed=${f.cell.pinned} title=${`${f.cell.pinned ? 'Unpin' : 'Pin'} step ${f.i + 1}`}
            style=${`padding:3px 0;display:grid;justify-items:center;gap:3px;min-width:0;font:bold 11px monospace;background:${f.cell.pinned ? '#593a2d' : '#1c363f'};color:${f.cell.pinned ? gold : cream};border:1px solid ${f.i === indicator ? cream : '#44606b'}`}
            @click=${() => {
              const cell = { ...f.cell, pinned: !f.cell.pinned }
              if (cell.pinned && f.mode === 4) cell.pitch[0] = f.pitch[0]!
              change(transaction(p, { [f.key]: pack(cell) }))
            }}>
            <span style=${`height:9px;width:9px;border-radius:50%;background:${f.cell.pinned ? '#ffe593' : '#13212e'};box-shadow:${f.cell.pinned ? '0 0 8px 2px #ffad31,inset 2px 2px white' : 'inset 1px 2px #0007,0 1px #7bb4af'}`}></span>
            ${f.i + 1}</button>`,
          )}
        </div>
      </div>`
      })}
  </div>`
}

function controls(state: Face, ed: Editor) {
  const { html, patch: p, change, length, tick } = state
  const { layer, line, count, selection, focus, derived } = ed
  const { cell, mode, target, range } = focus
  const set = (values: Patch) => change(transaction(p, values))
  const choose = (
    label: string,
    choices: string[],
    value: number,
    save: (n: number) => void,
    disabled: number[] = [],
  ) => html`<label style=${labelStyle}>${label}
      <select aria-label=${label} style=${selectorStyle}
        @change=${(e: Event) => save(Number((e.currentTarget as HTMLSelectElement).value))}>
        ${choices.map((name, i) => html`<option value=${i} .selected=${value === i} ?disabled=${disabled.includes(i)}>${name}</option>`)}
      </select></label>`
  const numeric = (label: string, min: number, max: number, n: number, save: (value: number) => void) =>
    html`<label style=${labelStyle}>${label}
      <input type="number" min=${min} max=${max} step="1" aria-label=${label} .value=${String(n)}
        style="min-width:0;padding:4px 6px;width:100%;font:bold 14px monospace;background:#132633;color:#a2ffde;border:1px solid #557a7e;border-radius:4px;min-height:32px"
        @change=${(e: Event) => {
          const el = e.currentTarget as HTMLInputElement
          const value = Number.isFinite(el.valueAsNumber) ? clamp(Math.round(el.valueAsNumber), min, max) : n
          el.value = String(value)
          save(value)
        }}/></label>`
  const property = (key: string, label: string, min: number, max: number) =>
    numeric(label, min, max, p[key + layer]!, n => set({ [key + layer]: n }))
  const choice = (key: string, label: string, names: string[]) =>
    choose(label, names, p[key + layer]!, n => set({ [key + layer]: n }))
  const modify = (fields: Partial<Cell>) => set(updateCells(selection, f => ({ ...f.cell, ...fields })))
  const note = (
    key: 'velocity' | 'chance' | 'gate' | 'ratchet' | 'duration',
    label: string,
    min: number,
    max: number,
  ) => numeric(label, min, max, cell[key], n => modify({ [key]: n }))
  const quality = Object.keys(chords)
  const slot = 'fav' + p.slot!
  const notes = () => html`<div style=${rack}>
      ${
        derived
          ? null
          : numeric(mode >= 5 ? 'Control point' : 'Scale degree', 1, range, focus.pitch[line]! + 1, n =>
              set(
                updateCells(selection, f => {
                  f.cell.pitch[line] = n - 1
                  if (mode === 4) f.cell.trigger = 1
                  return f.cell
                }),
              ),
            )
      }
      ${choose('Timing', ['Euclidean', 'Note', 'Rest'], cell.trigger, trigger => modify({ trigger }))}
      ${note('chance', 'Chance %', 0, 100)}
      ${
        mode < 6
          ? html`${note('duration', 'Duration', 1, 24)}${note('velocity', 'Velocity', 1, 127)}
        ${note('gate', 'Gate %', 1, 100)}${note('ratchet', 'Ratchets', 1, 4)}`
          : null
      }
      ${mode === 2 ? choose('Chord', quality, cell.chord, chord => modify({ chord })) : null}
    </div>
    ${
      mode === 2
        ? html`<div style=${rack}>
      ${choose(
        'Favourite',
        steps.slice(0, 16).map(i => `${i + 1} · ${quality[p['fav' + i]!]}`),
        p.slot!,
        slot => change({ slot }),
      )}
      <button type="button" style=${toggleStyle(false)} @click=${() => set({ [slot]: cell.chord })}>Store chord</button>
      <button type="button" style=${toggleStyle(false)} @click=${() => modify({ chord: p[slot]! })}>Recall chord</button>
    </div>`
        : null
    }`
  const invalidTargets = layers.filter(i => i === layer || p['mode' + i]! >= (mode === 5 ? 5 : 6))
  const link = mode >= 5
  const layerPanel = () => html`<div style=${rack}>
    ${property('steps', 'Loop steps', 1, 24)}
    ${numeric('Pulses', 0, count, Math.min(count, p['pulses' + layer]!), n => set({ ['pulses' + layer]: n }))}
    ${numeric('Rotation', 0, count - 1, p['rotate' + layer]! % count, n => set({ ['rotate' + layer]: n }))}
    ${mode < 6 ? property('octave', 'Register', 1, 5) : null}
    ${!derived ? html`${property('range', 'Range · degrees', 2, 15)}${property('jump', 'Reroll leap', 1, 14)}` : null}
    ${mode === 1 ? property('lines', 'Voices', 2, 4) : null}
    ${
      mode === 2
        ? html`${property('invert', 'Inversion', 0, 2)}
       ${choice('open', 'Voicing', ['Close', 'Spread', 'Drop 2'])}${property('strum', 'Strum %', 0, 100)}`
        : null
    }
    ${mode === 3 ? choice('form', 'Arp form', Object.keys(arps)) : null}
    ${
      link
        ? choose(
            mode === 5 ? 'Follow' : 'Modulate',
            layers.map(i => `${i + 1} · ${modes[p['mode' + i]!]}`),
            target,
            n => set({ ['target' + layer]: n }),
            invalidTargets,
          )
        : null
    }
    ${mode === 5 ? choice('counter', 'Response', counters) : null}
    ${mode >= 6 ? property('depth', 'Depth ±', -7, 7) : null}
    ${mode === 7 ? choice('wave', 'Curve', waves) : null}
  </div>
  ${
    link && (invalidTargets.includes(target) || !p['on' + target])
      ? html`<span style="color:${gold}">Layer ${target + 1} · ${invalidTargets.includes(target) ? 'Incompatible' : 'Muted'}</span>`
      : null
  }`
  const chainPanel = () => html`<div style=${panel}>
    ${layers.map(i => {
      const n = p['steps' + i]!
      const chain = chains[p['chain' + i]!]!
      return html`<div style="display:grid;align-items:center;gap:6px;grid-template-columns:60px 70px 1fr">
        ${numeric('Steps ' + (i + 1), 1, 24, n, v => set({ ['steps' + i]: v }))}
        ${choose('Chain ' + (i + 1), chains, p['chain' + i]!, n => set({ ['chain' + i]: n }))}
        <div style="display:flex;min-width:0;height:30px;border-radius:4px;overflow:hidden;margin-top:18px">
        ${steps
          .filter(step => step < length && step % n === 0)
          .map(step => {
            const letter = chain[Math.floor(step / n) % chain.length]!
            return html`<span style=${`display:grid;place-items:center;overflow:hidden;flex:${Math.min(n, length - step)} 1 0;min-width:0;color:${ink};font:bold 13px monospace;background:${step <= tick && tick < step + n ? cream : letter === 'A' ? teal : coral};border-right:1px solid ${ink}`}>${n / length > 0.1 ? letter : ''}</span>`
          })}
        </div>
      </div>`
    })}
    <span>Loop · ${length} steps</span>
  </div>`
  const livePanel = () => html`<div style=${row}>
    <button type="button" style=${toggleStyle(!!p.perform, gold)} aria-pressed=${!!p.perform}
      @click=${() => set(p.perform ? { perform: 0, resume: p.perform } : { perform: p.resume! })}>${p.perform ? 'Bypass Perform' : 'Engage Perform'}</button>
    <span>Mix ${p.perform}%</span>
    ${choose('Automate', envelopes, p.lane!, lane => change({ lane }))}
  </div>
  <span>${envelopes[p.lane!]} (%) · ⅛ loop</span>
  <div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px">
    ${steps.slice(0, 8).map(i => {
      const key = pointKey(p.lane!, i)
      return html`<label style="display:grid;justify-items:center;font:11px monospace">
      <input type="range" min="0" max="100" step="1" aria-label=${envelopes[p.lane!] + ' point ' + (i + 1)}
        style=${`width:100%;height:62px;writing-mode:vertical-lr;direction:rtl;accent-color:${Math.floor((8 * tick) / length) === i ? cream : coral};margin:0`}
        .value=${String(p[key])}
        @input=${(e: Event) => {
          const edit = { [key]: (e.currentTarget as HTMLInputElement).valueAsNumber }
          // A drag sends one input per tick. Keep the undo value from before its first step.
          const dragging = p.history === 1 && p.key1 === -1 && dataDials[p.key0!]?.key === key
          change(dragging ? edit : transaction(p, edit))
        }}/>
      ${p[key]}</label>`
    })}
  </div><div style=${rack}>${performance.map(d => numeric(d.label, d.min, d.max, p[d.key]!, n => set({ [d.key]: n })))}</div>`
  return [notes, layerPanel, chainPanel, livePanel][p.page!]!()
}

function face(state: Face) {
  const { html, patch: p, change, tick } = state
  const ed = editor(p)
  const { layer, line, pattern, count, first, last, selection, focus, derived } = ed
  const { mode, range } = focus
  const now = context(p, layer, Math.floor(Math.max(0, tick)))
  const vacant = selection.filter(f => !f.cell.pinned).length
  const counter = mode === 5
  const scale = scales[p.scale!]!
  const base = (p['octave' + layer]! + 1) * scale.pitches.length
  const pitch = (degree: number) => noteText(noteNumber(p.root!, scale.pitches, base + degree))
  const group = first === last ? `Step ${first + 1}` : `Steps ${first + 1}–${last + 1}`
  const playing = !!p['on' + layer]
  const tab = (key: string, names: string[]) => html`<div style=${row}>
    ${names.map(
      (
        name,
        i,
      ) => html`<button type="button" style=${toggleStyle(p[key] === i, key === 'tool' ? coral : teal)}
      aria-pressed=${p[key] === i} @click=${() => change({ [key]: i })}>${name}</button>`,
    )}
  </div>`
  const selectLayer = (i: number) =>
    change({
      layer: i,
      first: 0,
      last: p['steps' + i]! - 1,
      tool: 0,
      line: 0,
      pattern: Number(chains[p['chain' + i]!]![0] === 'B'),
    })
  const modeSelect = (e: Event) => {
    const next = Number((e.currentTarget as HTMLSelectElement).value)
    const values: Patch = { ['mode' + layer]: next }
    if (next >= 5) {
      const source = layers.find(i => i !== layer && p['on' + i] && p['mode' + i]! < (next === 5 ? 5 : 6))
      if (source !== undefined) values['target' + layer] = source
    }
    change({ ...transaction(p, values), line: 0, page: 1, tool: 0 })
  }
  return html`<div style=${panel + `padding:7px;background:linear-gradient(125deg,#214650,#112536 70%);color:${cream};border:2px solid #78ada2;box-shadow:inset 0 0 0 2px #0c1725;border-radius:12px;font:12px/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums`}>
    ${sign(state, selection.length - vacant, vacant)}
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
      ${layers.map(
        i => html`<button type="button" aria-pressed=${i === layer} aria-label=${`Edit layer ${i + 1}, ${modes[p['mode' + i]!]}, ${p['on' + i] ? 'enabled' : 'muted'}`}
        style=${toggleStyle(i === layer) + ';display:grid;place-items:center;gap:3px;padding:4px 1px;min-height:46px;font-size:clamp(11px,4cqi,12px)'}
        @click=${() => selectLayer(i)}>
        <span style=${`display:inline-grid;place-items:center;background:#10232f;border-radius:50%;width:17px;height:17px;color:${p['on' + i] ? gold : '#99a3a5'};box-shadow:0 0 0 1px ${p['on' + i] ? gold : '#839a99'}`}>${i + 1}</span>
        ${p['mode' + i] === 4 ? 'C&R' : modes[p['mode' + i]!]}</button>`,
      )}
    </div>
    <div style=${row}>
      <button type="button" style=${toggleStyle(playing, gold)} aria-pressed=${playing}
        @click=${() => change(transaction(p, { ['on' + layer]: Number(!playing) }))}>${playing ? 'Mute' : 'Enable'} ${layer + 1}</button>
      <select aria-label="Layer type" style=${selectorStyle + ';flex:2 1 99px'} @change=${modeSelect}>
        ${modes.map((m, i) => html`<option value=${i} .selected=${i === mode}>${m}</option>`)}
      </select>
      <select aria-label="Edit pattern" style=${selectorStyle + ';flex:1 1 68px'}
        @change=${(e: Event) => change({ pattern: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${['A', 'B'].map((letter, i) => html`<option value=${i} .selected=${i === pattern}>Edit ${letter}</option>`)}
      </select>
      ${
        mode === 1
          ? html`<select aria-label="Edit voice" style=${selectorStyle + ';flex:1 1 80px'}
        @change=${(e: Event) => change({ line: Number((e.currentTarget as HTMLSelectElement).value) })}>
        ${layers.slice(0, p['lines' + layer]!).map(i => html`<option value=${i} .selected=${line === i}>Voice ${i + 1}</option>`)}
      </select>`
          : null
      }
    </div>
    <div style=${row + ';justify-content:space-between;font:12px monospace'}>
      <strong style="color:${teal}">${keys[p.root!]} ${scale.name} ${mode < 5 ? `· ${pitch(0)}–${pitch(range - 1)}` : ''}</strong>
      <span>${chains[p['chain' + layer]!]} · ${now.pattern ? 'B' : 'A'} ${now.i + 1}/${count}</span>
    </div>
    ${sunrise(state, ed)}
    <div style=${row}>
      <strong style="margin-right:auto">${group}</strong>
      <button type="button" style=${toggleStyle(false)} @click=${() => change({ first: 0, last: count - 1 })}>All</button>
      ${
        derived
          ? html`<button type="button" style=${toggleStyle(true, gold)}
         @click=${() => change({ ...transaction(p, counter ? { ['counter' + layer]: 3 } : { ['wave' + layer]: 4 }), page: 1 })}>
         ${counter ? 'Use contrary' : 'Use drawn'}</button>`
          : html`<button type="button" style=${toggleStyle(!!vacant, gold)} ?disabled=${!vacant}
         @click=${() => change(transaction(p, reroll(p, layer, pattern, line, first, last)))}>
         ${vacant ? 'Reroll gaps' : 'All pinned'}</button>`
      }
      <button type="button" style=${toggleStyle(false) + (p.history ? '' : ';opacity:.62')} ?disabled=${!p.history}
        @click=${() => change(undoEdit(p))}>${p.history === 2 ? 'Redo' : 'Undo'}</button>
    </div>
    ${tab('tool', mode >= 6 ? tools.slice(0, 3) : tools)}
    ${derived ? html`<span style="color:#d7e4da">Pitch · ${counter ? 'Linked layer' : 'Curve'}</span>` : null}
    ${tab('page', pages)}
    ${controls(state, ed)}
  </div>`
}

export const generator: Generator = {
  id: 'sunbreak',
  title: 'Sunbreak Motel',
  help: 'Pin favorite steps with the numbered lights, then reroll the gaps. Choose Layer to set range and pulses. Each chain starts again with the track loop.',
  accent: gold,
  dials,
  presets: [
    { name: 'Desert check-in', patch: { ...defaults } },
    {
      name: 'Poolside reply',
      patch: {
        ...defaults,
        scale: 35,
        root: 5,
        mode0: 4,
        steps0: 16,
        pulses0: 13,
        last: 15,
        chain0: 0,
        on1: 0,
        on2: 1,
        counter2: 1,
        steps2: 7,
        pulses2: 5,
        perform: 35,
        ...roll(0, 0, 203, 8, 2),
      },
    },
    {
      name: 'Key return',
      patch: {
        ...defaults,
        root: 9,
        scale: 7,
        mode0: 3,
        form0: 8,
        pulses0: 8,
        steps0: 7,
        last: 6,
        chain0: 3,
        steps1: 12,
        pulses1: 3,
        on3: 1,
        depth3: -2,
        wave3: 1,
        perform: 43,
        mix0: 0,
        mix1: 15,
        mix2: 36,
        mix3: 58,
        mix7: 13,
        ...roll(0, 0, 37, 5, 1),
      },
    },
    {
      name: 'Courtyard choir',
      patch: {
        ...defaults,
        mode0: 1,
        lines0: 4,
        scale: 3,
        root: 0,
        pulses0: 4,
        range0: 11,
        on1: 0,
        on3: 1,
        mode3: 6,
        depth3: 2,
        ...roll(0, 0, 901, 11, 2),
        ...roll(0, 1, 199, 11, 2),
      },
    },
  ],
  generate,
  face,
}
