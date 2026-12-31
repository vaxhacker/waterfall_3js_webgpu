import { choiceMenu, keyButton } from '@waterfallmusic/sdk/choice'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { inputNotes, noteLimit, soundBars, soundRun } from '@waterfallmusic/sdk/devices/types'

// A height of zero follows the width, including on older square drawings.
type Grid = { size: number; height: number; rows: number[] }
const gridHeight = (grid: Grid) => grid.height || grid.size
type Bank = 'tone' | 'echo'
type Field = [key: string, label: string, min: number, max: number, values: number[], unit: string]

const indices = (count: number) => Array.from({ length: count }, (_, i) => i)
const lanes = indices(8)
const lines = indices(32)
const colors = ['#72faff', '#569bff', '#b699ff', '#fb91d6', '#ffaf7a', '#ffeb77', '#95f484', '#35e5bd']
// The length of one step in sixteenths. Songs store the place in this list.
const pulses = [4, 2, 1.5, 1, 2 / 3, 0.5, 16, 32 / 3, 8, 16 / 3, 8 / 3, 4 / 3, 1 / 3, 1 / 6]
const steps = [
  ...['1/4', '1/8', '1/16 ·', '1/16', '1/16 T', '1/32'],
  ...['1/1', '1/1 T', '1/2', '1/2 T', '1/4 T', '1/8 T', '1/32 T', '1/64 T'],
]
// Turns of an LFO in a bar of the song for the choices named in bars, and in 16
// sixteenths for the note values after them. The first choice counts steps instead.
const turns = [0, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 3, 4, 6, 8, 12, 16]
const noteValue = 6
const speeds = [
  ...['Steps', '16 bars', '8 bars', '4 bars', '2 bars', '1 bar'],
  ...['1/2', '1/2 T', '1/4', '1/4 T', '1/8', '1/8 T', '1/16'],
]
const tau = 2 * Math.PI
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
function random(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

const banks: Record<Bank, Field[]> = {
  tone: [
    ['pitch', 'Pitch', 22, 106, [31, 51, 83, 93, 42, 57, 70, 76], 'MIDI'],
    ['kick', 'Kick', 0, 100, [81, 54, 6, 17, 68, 25, 15, 40], '%'],
    ['fm', 'FM', 0, 100, [9, 65, 94, 83, 26, 33, 18, 72], '%'],
    ['ring', 'Ring', 0, 100, [2, 52, 88, 100, 6, 40, 43, 85], '%'],
    ['decay', 'Decay', 15, 950, [345, 205, 49, 234, 338, 158, 410, 100], 'ms'],
    ['gain', 'Level', 0, 100, [95, 71, 46, 37, 69, 55, 42, 45], '%'],
  ],
  echo: [
    ['shift', 'Shift', -24, 24, [0, -5, 7, 12, -12, 0, 7, -7], 'st'],
    ['grain', 'Grain', 6, 120, [60, 38, 14, 22, 69, 35, 49, 17], 'ms'],
    ['delay', 'Delay', 0, 32, [8, 12, 3, 6, 10, 5, 12, 7], '× 1/64'],
    ['filter', 'Filter', 0, 100, [54, 67, 72, 71, 42, 90, 86, 66], '%'],
    ['tail', 'Decay', 0, 100, [40, 58, 49, 71, 69, 81, 73, 89], '%'],
    ['return', 'Level', 0, 100, [14, 59, 42, 52, 35, 61, 79, 76], '%'],
  ],
}
/** The drums of a new device, where they differ from the middle values above,
 * which New kit varies. Eight free-running pairs, with short metal hits above
 * the two lower drums. */
const drumkit: Record<string, number[]> = {
  pitch: [32, 54, 86, 91, 40, 62, 73, 79],
  kick: [68, 34, 6, 17, 50, 25, 15, 40],
  fm: [6, 46, 94, 83, 14, 33, 31, 72],
  ring: [2, 40, 88, 100, 6, 40, 22, 69],
  decay: [328, 222, 76, 234, 338, 158, 327, 100],
}

function read(p: Patch, key: string): Grid {
  const size = p[key + 'Size']!
  const mask = 2 ** size - 1
  const height = p[key + 'Height'] ?? 0
  return { size, height, rows: lines.map(y => (y < (height || size) ? p[key + y]! & mask : 0)) }
}
function store(grid: Grid, key: string): Patch {
  const values: Patch = { [key + 'Size']: grid.size, [key + 'Height']: grid.height }
  for (const y of lines) values[key + y] = (grid.rows[y] ?? 0) >>> 0
  return values
}
function draw(size: number, shapes: [number, number, string][]): Grid {
  const rows = lines.map(() => 0)
  for (const [x, y, pattern] of shapes) {
    for (const [dy, line] of pattern.split('/').entries()) {
      for (const [dx, value] of [...line].entries()) {
        if (value === 'x' && x + dx < size && y + dy < size) rows[y + dy] = rows[y + dy]! | (1 << (x + dx))
      }
    }
  }
  return { size, height: 0, rows }
}

const drift = '.x./..x/xxx'
const bloom = '.xx/xx./.x.'
const block = 'xx/xx'
const rotor = '.x../...x/x.../..x.'
const designs = [
  draw(17, [
    [1, 1, block],
    [10, 2, drift],
    [5, 7, bloom],
    [12, 10, 'xxx'],
    [2, 12, 'xxx/x../.x.'],
    [13, 14, block],
  ]),
  draw(13, [
    [2, 1, 'xxx'],
    [8, 2, 'x/x/x'],
    [1, 7, block],
    [6, 7, 'xx./x.x/.xx'],
    [9, 10, 'xxx'],
  ]),
  draw(23, [
    [3, 3, drift],
    [17, 3, '.x./x../xxx'],
    [9, 10, bloom],
    [5, 16, rotor],
    [16, 17, 'xxx/x../.x.'],
  ]),
  draw(31, [
    [5, 6, bloom],
    [23, 5, 'x.x/x.x/xxx'],
    [11, 13, '.xxx./x...x/x...x/.xxx.'],
    [23, 19, drift],
    [3, 24, 'xxx'],
    [17, 25, bloom],
  ]),
]
const initial = (grid: Grid) => ({ ...store(grid, 'seed'), ...store(grid, 'live') })
const defaults = initial(designs[0]!)
const dials: Dial[] = []
function field(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  advanced = true,
  choices?: string[],
) {
  dials.push({
    ...{ key, label, min, max, value, step: 1, unit, advanced },
    ...(choices ? { choices } : {}),
  })
}
function menu(key: string, label: string, choices: string[], value = 0) {
  field(key, label, 0, choices.length - 1, value, '', true, choices)
}
const switcher = (key: string, label: string, value = 0) => menu(key, label, ['Off', 'On'], value)
for (const key of ['seed', 'live']) {
  const label = key === 'seed' ? 'Drawing' : 'Player'
  field(key + 'Size', label + ' width', 3, 32, defaults[key + 'Size']!)
  menu(key + 'Height', label + ' height', ['Square', ...lines.map(y => String(y + 1))])
  dials.at(-1)!.reserved = [1, 2]
  for (const y of lines) field(key + y, label + ' row ' + (y + 1), 0, 4294967295, defaults[key + y]!)
}
menu('copy', 'Copy seed', ['Manual', 'Start', 'Loop'], 2)
menu('step', 'Step', steps, 3)
field('length', 'Cycle', 1, 128, 32, 'steps')
field('offset', 'Step offset', 0, 127, 0, 'steps')
// The drawing grows on over two bars.
dials.push({ ...soundRun, value: 2, advanced: true })
// Manual hold stores only an age. The longest run is 16 bars of 24 sixteenths
// in steps of 1/64 T, so 2304 steps, and the offset comes on top.
field('heldAge', 'Held generation', 0, 2431, 0)
menu('edge', 'Edge', ['Open', 'Joined'], 1)
// In percent of a voice per column or row. 800% would be a full turn, so the
// colours turn about four voices per cell.
field('wrapX', 'Wrap X', 0, 797, 397, '%')
field('wrapY', 'Wrap Y', 0, 797, 422, '%')
field('rotate', 'Voice offset', 0, 7, 0)
menu('strike', 'Hits', ['Chance', 'New cells'], 1)
menu('drums', 'Drums', ['Kit', 'Linked'], 1)
field('sens', 'Sensitivity', 0, 100, 100, '%')
field('boardDice', 'Drawing seed', 1, 65535, 373)
field('soundDice', 'Kit seed', 1, 65535, 2457)
switcher('run', 'Run', 1)
switcher('mute', 'Master mute')
for (const key of ['tone', 'echo'] as const) {
  const label = key === 'tone' ? 'Tone' : 'Echo'
  menu(
    key + 'Page',
    label + ' page',
    banks[key].map(f => f[1]),
    key === 'tone' ? 5 : 2,
  )
  menu(key + 'Speed', label + ' rate', speeds, key === 'tone' ? 5 : 4)
  field(key + 'Rate', label + ' period', 1, 64, key === 'tone' ? 8 : 13, 'steps')
  field(key + 'Depth', label + ' depth', 0, 100, key === 'tone' ? 13 : 22, '%')
  field(key + 'Phase', label + ' phase', 0, 359, key === 'tone' ? 0 : 90, '°')
  // From one drum to the next. 45° puts the eight evenly around the circle.
  field(key + 'Spread', label + ' spread', 0, 180, 45, '°')
  for (const i of lanes) switcher(key + 'Mute' + i, label + ' ' + (i + 1) + ' mute')
  for (const [name, title, min, max, values, unit] of banks[key]) {
    switcher(name + 'Mod', label + ' ' + title + ' modulation', Number(name === 'fm' || name === 'filter'))
    const start = drumkit[name] ?? values
    for (const i of lanes) field(name + i, label + ' ' + (i + 1) + ' ' + title, min, max, start[i]!, unit)
  }
}
field('transpose', 'Pitch', -24, 24, 0, 'st', false)
field('pitchSpan', 'Pitch motion', -200, 200, 100, '%', false)
field('fmScale', 'FM scale', 0, 200, 100, '%', false)
field('decayScale', 'Decay scale', 10, 200, 102, '%', false)
field('drive', 'Drive', 0, 100, 24, '%', false)
field('feedback', 'Feedback', 0, 95, 58, '%', false)
field('cutoff', 'Filter offset', -100, 100, 0, '%', false)
field('release', 'Tail offset', -100, 100, 0, '%', false)
// Dry, which leaves headroom for the full two-bar board on the audio thread.
field('mix', 'Wet mix', 0, 100, 0, '%', false)
field('level', 'Output', 0, 100, 100, '%', false)

// A drawing keeps its stored coordinates when switching kits. In Linked
// the same strokes set a fraction of a range or a clock division. Only the
// drawing editor shows those translated units, never the old ms/st sliders.
const linkedUnits: Record<string, [number, number, string]> = {
  pitch: [18, 124, 'MIDI'],
  decay: [0, 100, '%'],
  shift: [0, 100, '%'],
  grain: [1, 32, '/32 step'],
  delay: [0, 8, 'steps'],
}
for (const d of dials) {
  if (/^pitch\d$/.test(d.key)) {
    d.min = 18
    d.max = 124
  }
  if (/^(decay|shift|grain|delay)\d$/.test(d.key)) d.shown = p => !p.drums
  if (d.key === 'offset') d.shown = p => !p.strike || !!p.copy
  if (d.key === 'length') d.shown = p => p.copy === 2
  if (d.key === 'pitchSpan') d.shown = p => !p.drums && !!p.pitchMod
  for (const key of ['tone', 'echo']) {
    if (d.key === key + 'Rate') d.shown = p => !p[key + 'Speed']
    if (d.key === key + 'Spread') d.shown = p => !!p[key + 'Speed']
  }
}
function kit(seed: number) {
  const rng = random(seed)
  const patch: Patch = { soundDice: seed }
  for (const [name, , min, max, values] of [...banks.tone, ...banks.echo]) {
    for (const i of lanes) {
      const v = values[i]!
      const span = name === 'pitch' ? 22 : name === 'decay' ? 330 : max - min
      const rounded = Math.round(clamp(v + (rng() - 0.5) * span, name === 'gain' ? 24 : min, max))
      // A small negative shift rounds to -0, which cannot survive a JSON save.
      patch[name + i] = rounded === 0 ? 0 : rounded
    }
  }
  return patch
}

// Nothing lives beyond an open rim. Joined edges make the board a ring both
// ways. A whole row is counted at once, one bit per cell, because a drawing can
// grow for hundreds of generations. Three bits per cell hold the count of its
// eight neighbours. A count of eight reads as zero, and both leave a cell dead.
function evolve(grid: Grid, joined: boolean): Grid {
  const { size, rows } = grid
  const height = gridHeight(grid)
  const next = lines.map(() => 0)
  const mask = 2 ** size - 1
  const row = (y: number) => (joined ? rows[(y + height) % height]! : (rows[y] ?? 0))
  const east = (r: number) => ((r << 1) | (joined ? r >>> (size - 1) : 0)) & mask
  const west = (r: number) => (r >>> 1) | (joined ? (r & 1) << (size - 1) : 0)
  for (let y = 0; y < height; y++) {
    const above = row(y - 1)
    const here = rows[y]!
    const below = row(y + 1)
    let one = 0
    let two = 0
    let four = 0
    for (const r of [
      above,
      below,
      east(above),
      east(here),
      east(below),
      west(above),
      west(here),
      west(below),
    ]) {
      const pair = one & r
      one ^= r
      four ^= two & pair
      two ^= pair
    }
    next[y] = two & ~four & (one | here) & mask
  }
  return { ...grid, rows: next }
}
function voice(p: Patch, x: number, y: number) {
  const lane = (x * p.wrapX! + y * p.wrapY!) / 100
  return ((p.strike ? Math.round(lane) : Math.floor(lane)) + p.rotate!) % 8
}
const stepsIn = (p: Patch, length: number) => Math.max(1, Math.ceil(length / pulses[p.step!]! - 1e-9))
/** Strike before copying. At offset zero the loop plays generation
 * length, then 1, 2, ... length-1. Manual steps advance that board. */
function generation(p: Patch, index: number, count: number) {
  if (!p.strike) return (p.copy === 2 ? index % p.length! : index) + p.offset!
  if (p.copy === 0) return index + 1 + p.heldAge!
  const round = p.copy === 2 ? p.length! : count
  // A manual strike advances the copy clock too. It must not push
  // generation 16 to 17 when generation 1 follows the copy.
  return ((((index + p.heldAge! - p.offset! - 1) % round) + round) % round) + 1
}
/** The board after any number of generations. */
type Growth = (age: number) => Grid
// The panel asks again on every frame, so the last few drawings are kept.
const grown = new Map<string, Growth>()
function growth(p: Patch, from: 'seed' | 'live' = p.copy === 0 ? 'live' : 'seed') {
  const first = read(p, from)
  const key = [p.edge, first.size, first.height, ...first.rows].join()
  const boards = [first]
  const board =
    grown.get(key) ??
    ((age: number) => {
      while (boards.length <= age) boards.push(evolve(boards.at(-1)!, !!p.edge))
      return boards[age]!
    })
  grown.delete(key)
  grown.set(key, board)
  if (grown.size > 8) grown.delete(grown.keys().next().value!)
  return board
}

/** Cells per drum. Give the board of the step before to count only new ones. */
function census(p: Patch, grid: Grid, before?: Grid) {
  const weights = lanes.map(() => 0)
  for (let y = 0; y < gridHeight(grid); y++) {
    let row = grid.rows[y]! & ~(before?.rows[y] ?? 0)
    while (row) {
      const x = 31 - Math.clz32(row & -row)
      const lane = voice(p, x, y)
      weights[lane] = weights[lane]! + 1
      row &= row - 1
    }
  }
  return weights
}
/** A drum strikes when more of its cells are born than one step earlier. Still
 * shapes stay silent and a burst of growth is heard. Full sensitivity asks for
 * one more birth, none for eleven. The first step follows the last one, because
 * the pass repeats. Every hit is as strong as the next. */
function births(p: Patch, board: Growth, index: number, count: number) {
  const at = (step: number) => board(generation(p, (step + 2 * count) % count, count))
  return increases(p, at(index), at(index - 1), at(index - 2))
}
function increases(p: Patch, current: Grid, before: Grid, earlier: Grid) {
  const now = census(p, current, before)
  const last = census(p, before, earlier)
  const more = (100 - p.sens!) / 10
  return now.map((born, i) => (born > last[i]! + more ? 100 : 0))
}

// Collapse simultaneous strikes of a drum into a single velocity. The gate
// is deterministic for a generation, so increasing sensitivity only adds hits.
function strikes(p: Patch, grid: Grid, age: number) {
  return census(p, grid).map((count, i) => {
    if (!count) return 0
    const dice = random(((age + 7) * (19777 + i * 13121 + age * 637)) ^ ((i + 5) * 29357))
    const accent = age % 4 === 0 ? 1 : age % 2 === 0 ? 0.75 : 0.52
    const pulse = (i === 0 && age % 4 === 0) || (i === 1 && age % 8 === 4) || (i === 2 && age % 4 === 2)
    const gate = pulse ? 0.2 : dice()
    const threshold =
      Math.pow(p.sens! / 100, 1.6) * (1 + 0.15 * Math.min(4, count - 1)) * (0.37 + accent * 0.74)
    if (p.sens !== 100 && gate >= threshold) return 0
    return Math.round(
      clamp(22 + accent * 46 + Math.min(count, 6) * 7 + dice() * 17 + (pulse ? 18 : 0), 1, 127),
    )
  })
}
// The clock and the manual button use the same lane, velocity and mute rules.
function strikeStep(p: Patch, hits: number[], at: number, duration: number) {
  const notes: Hit[] = []
  for (const i of lanes) {
    const velocity = hits[i]!
    if (!velocity || (p['toneMute' + i] && p['echoMute' + i])) continue
    notes.push({ at, note: 36 + i, lane: i, velocity, length: duration })
  }
  return notes
}
function process(p: Patch, score: Score) {
  const notes: Hit[] = []
  if (!p.run || p.mute) return { notes }
  const step = pulses[p.step!]!
  const count = stepsIn(p, score.length)
  const board = growth(p)
  for (let index = 0; index < count; index++) {
    const at = index * step
    const age = generation(p, index, count)
    const hits = p.strike ? births(p, board, index, count) : strikes(p, board(age), age)
    notes.push(...strikeStep(p, hits, at, Math.min(score.length - at, step * 0.62)))
  }
  if (p.strike) return { notes: [...inputNotes({ ...score, notes })] }
  // Steps of 1/64 T on a full board can pass the room of a bar. Drop the softest.
  const most = noteLimit(score)
  if (notes.length <= most) return { notes }
  const kept = new Set([...notes].sort((a, b) => b.velocity - a.velocity).slice(0, most))
  return { notes: notes.filter(hit => kept.has(hit)) }
}

/** The LFO of one drum at a step, from -1 to 1 times its depth. With a rate
 * other than Steps it is a triangle, and the spread moves each drum on from the
 * one before. `score` tells how long a bar is. */
function wave(p: Patch, key: Bank, step: number, i: number, score: Pick<Score, 'length' | 'bars'>) {
  const choice = p[key + 'Speed']!
  const speed = turns[choice]!
  if (!speed)
    return (Math.sin(tau * (step / p[key + 'Rate']! + p[key + 'Phase']! / 360)) * p[key + 'Depth']!) / 100
  const bars = (step * pulses[p.step!]!) / (choice < noteValue ? score.length / (score.bars ?? 1) : 16)
  // The first drum already stands eight spreads on, as in the original.
  const turn = speed * bars + (p[key + 'Phase']! + (8 + i) * p[key + 'Spread']!) / 360 + 0.25
  return ((1 - 4 * Math.abs(turn - Math.floor(turn) - 0.5)) * p[key + 'Depth']!) / 100
}
function setting(p: Patch, i: number, field: Field, motion: number) {
  const [name, , min, max] = field
  const value = p[name + i]!
  if (!p[name + 'Mod']) return value
  if (p.drums && name === 'pitch') return clamp(Math.floor(value + 53.5 * motion), 18, 124)
  const range = name === 'pitch' ? (12 * p.pitchSpan!) / 100 : (max - min) * 0.5
  return clamp(value + motion * range, min, max)
}

/** The steps that the song has played when this sound begins. The LFOs count on from there. */
const played = (p: Patch, f: AudioFrame) =>
  ((f.part?.first ?? 0) * f.length) / (f.bars ?? 1) / pulses[p.step!]!

// The bend and modulator fall away faster than the carrier. A short, high
// passed noise burst at the head of the strike gives the ring a harder edge.
function excite(p: Patch, f: AudioFrame, i: number, hit: Hit, dry: Float32Array) {
  const motion = wave(p, 'tone', played(p, f) + hit.at / pulses[p.step!]!, i, f)
  const value = (n: number) => setting(p, i, banks.tone[n]!, motion)
  const rate = f.rate
  const duration = (0.001 * value(4) * p.decayScale!) / 100
  const pitch = value(0) + hit.note - (36 + i) + (hit.bend ?? 0) + p.transpose!
  const frequency = f.root * 2 ** ((pitch - 69) / 12)
  const gain = (value(5) * hit.velocity) / 12700
  const start = Math.round((hit.at * rate * 15) / f.tempo)
  const end = Math.min(dry.length, start + Math.ceil(duration * rate))
  const drive = 1 + p.drive! * 0.043,
    level = gain / Math.tanh(drive)
  const ratio = [1, 1.77, 3.83, 2.96, 1.5, 2.04, 2.53, 4.14][i]!
  const ring = value(3) * 0.01
  const take = recording([4, 14, 6, 8, 5, 7, 9, 13][i]!)
  // Each recording plays at its native speed at the drum's default pitch.
  // The kick envelope and oscillator frequency limit only affect the synth.
  const nativePitch = banks.tone[0]![4][i]!
  const sampleStep = (take.rate / rate) * (f.root / 440) * 2 ** ((pitch - nativePitch) / 12)
  const fade = Math.exp(-6 / (duration * rate)),
    drop = Math.exp(-1 / (0.018 * rate)),
    snap = Math.exp(-1 / (0.008 * rate))
  let body = 0,
    mod = 0,
    bend = value(1) * 0.047,
    depth = value(2) * p.fmScale! * 0.00042
  let amp = 1,
    attack = 1,
    last = 0
  for (let n = start; n < end; n++) {
    const speed = tau * Math.min(0.41, (frequency * (1 + bend)) / rate)
    body += speed
    mod += Math.min(tau * 0.43, speed * ratio)
    const overtone = Math.sin(mod)
    const carrier = Math.sin(body + depth * overtone)
    const grit = readTake(take, (n - start) * sampleStep)
    const tone =
      grit + carrier * 0.45 * (1 - ring + ring * overtone * 1.32) + (grit - last) * ring * attack * 0.94
    dry[n] = dry[n]! + Math.tanh(tone * drive) * level * amp * Math.min(1, (n - start + 1) / (rate * 0.00065))
    amp *= fade
    depth *= fade
    bend *= drop
    attack *= snap
    last = grit
  }
}
function tap(line: Float32Array, pos: number) {
  if (pos < 0) pos += line.length
  const a = Math.floor(pos)
  return line[a]! + (line[a + 1 === line.length ? 0 : a + 1]! - line[a]!) * (pos - a)
}
// Two complementary windows read the same recirculating delay. The read
// heads traverse a grain at the requested pitch ratio and reset at zero gain.
function send(p: Patch, f: AudioFrame, i: number, dry: Float32Array, wet: Float32Array) {
  const tick = (f.rate * 15) / f.tempo
  const step = tick * pulses[p.step!]!
  const line = new Float32Array(Math.ceil(tick * 8 + f.rate * 0.12) + 5)
  const since = played(p, f)
  const params = (sample: number) => {
    const motion = wave(p, 'echo', since + sample / step, i, f)
    const value = (n: number) => setting(p, i, banks.echo[n]!, motion)
    const size = (value(1) * f.rate) / 1000
    const speed = (1 - 2 ** (value(0) / 12)) / size
    const lag = 1 + value(2) * tick * 0.25
    const cutoff = 80 * 2 ** (clamp(value(3) + p.cutoff!, 0, 100) * 0.079)
    const filter = 1 - Math.exp(-tau * Math.min(0.46, cutoff / f.rate))
    const tail = clamp(value(4) + p.release!, 0, 100) * 0.01
    return { size, speed, lag, filter, back: p.feedback! * 0.01 * tail, gain: value(5) * 0.01 }
  }
  let env = params(0),
    phase = 0,
    pos = 0,
    low = 0,
    smooth = 0,
    feedback = 0
  const stride = 32
  for (let start = 0; start < dry.length; start += stride) {
    const end = Math.min(dry.length, start + stride)
    const next = params(end)
    for (let n = start; n < end; n++) {
      const t = (n - start) / (end - start)
      const size = env.size + t * (next.size - env.size)
      const speed = env.speed + t * (next.speed - env.speed)
      const at = pos - env.lag - t * (next.lag - env.lag)
      const coefficient = env.filter + t * (next.filter - env.filter)
      const other = phase < 0.5 ? phase + 0.5 : phase - 0.5
      const mix = Math.abs(1 - 2 * phase)
      const sample =
        speed === 0 && phase === 0
          ? tap(line, at)
          : tap(line, at - phase * size) * (1 - mix) + tap(line, at - other * size) * mix
      low += coefficient * (sample - low)
      smooth += coefficient * (low - smooth)
      wet[n] = smooth * (env.gain + t * (next.gain - env.gain))
      feedback = smooth * (env.back + t * (next.back - env.back))
      line[pos] = dry[n]! + feedback / (1 + Math.abs(feedback) * 0.25)
      if (++pos === line.length) pos = 0
      phase += speed
      phase -= Math.floor(phase)
    }
    env = next
  }
}
// The linked kit has no recordings. Eight pairs of oscillators run without a
// break, and each bends all the others through a filter at its own pitch. Every
// echo hears the whole kit and is opened by the hits of its own drum. In all
// lists of 16, drum i has its left side at i and its right side at i + 8.
type Sides = [Float64Array, Float64Array]
const list = (size = 8) => new Float64Array(size)
/** Bends a signal over from 2 on and holds it at 2 from 4 up. */
const saturate = (x: number) => (x > 4 ? 2 : x < -4 ? -2 : x - (x * Math.abs(x)) / 8)
/** A sine made of two parabolas, for a phase from 0 to 1. */
const parabola = (t: number) => (t < 0.5 ? 16 * t * (0.5 - t) : -16 * (t - 0.5) * (1 - t))
const between = (t: number, a: number, b: number) => a + (b - a) * t
/** Samples of a time constant given in decibels over a millisecond. */
const constant = (db: number, rate: number) => 0.001 * rate * 10 ** (db / 20)
/** Follows a gate in a third of a millisecond, so that a strike does not click. */
const attack = (rate: number) => 1 - Math.exp(-1 / (0.00033 * rate))
/** The drawn values of a bank with its LFO, read from the patch once. */
function drawn(p: Patch, key: Bank, f: AudioFrame) {
  const since = played(p, f)
  const fields = banks[key]
  const still = fields.map(([name]) => lanes.map(i => p[name + i]!))
  const moving = fields.map(([name]) => !!p[name + 'Mod'])
  return {
    moves: !!p[key + 'Depth'] && moving.some(Boolean),
    at(step: number, i: number) {
      const motion = moving.some(Boolean) ? wave(p, key, since + step, i, f) : 0
      return (n: number) => (moving[n] ? setting(p, i, fields[n]!, motion) : still[n]![i]!)
    },
  }
}
/** The hits of each drum in time, at whole samples. */
const queues = (notes: readonly Hit[], tick: number) =>
  lanes.map(i =>
    notes
      .filter(h => (h.lane ?? (((h.note - 36) % 8) + 8) % 8) === i)
      .map(hit => ({ hit, at: Math.round(hit.at * tick) }))
      .sort((a, b) => a.at - b.at),
  )
/** Runs a kit in blocks of 16 samples at most, and starts one at every hit. */
function blocks(
  notes: readonly Hit[],
  tick: number,
  size: number,
  strike: (i: number, hit: Hit, start: number) => void,
  run: (start: number, end: number) => void,
) {
  const waiting = queues(notes, tick)
  for (let start = 0; start < size; ) {
    let end = Math.min(size, start + 16)
    for (const i of lanes) {
      const next = waiting[i]!
      while (next.length && next[0]!.at <= start) strike(i, next.shift()!.hit, start)
      if (next.length) end = Math.min(end, next[0]!.at)
    }
    run(start, end)
    start = end
  }
}
/** Eight drums that are never at rest. A hit only opens one and bends its pitch. */
function drums(p: Patch, f: AudioFrame, notes: readonly Hit[], [left, right]: Sides) {
  const { rate } = f
  const tick = (rate * 15) / f.tempo
  const step = tick * pulses[p.step!]!
  const edge = attack(rate)
  const drive = 10 ** ((p.drive! * 0.36) / 20)
  const held = Math.min(4, drive)
  const makeup = Math.min(1, 1 / (held - (held * held) / 8))
  const tones = drawn(p, 'tone', f)
  // Unlike phases at the start, or both sides would play the same.
  const phase = list(16).map((_, c) => (c * 0.618034) % 1)
  const [band, first, second] = [list(16), list(16), list(16)]
  const [tune, rise, fall, turn, warp, damp] = [list(), list(), list(), list(), list(), list()]
  const [bend, ring, gain, env, amp, drop, force] = [list(), list(), list(), list(), list(), list(), list()]
  // Keep the previous sample's stereo sums. Subtract the partner
  // before advancing either side, so the pair never modulates itself.
  let sumLeft = 0,
    sumRight = 0
  function oscillator(c: number, i: number, other: number) {
    const push = saturate(other)
    let t = phase[c]! + Math.min(0.41, turn[i]! * Math.exp(bend[i]! * push))
    if (t >= 1) t -= 1
    phase[c] = t
    const x = parabola(t) * (1 + push * ring[i]!)
    const g = warp[i]!
    const own = (first[c]! + g * (x - second[c]!)) * damp[i]!
    const low = second[c]! + g * own
    first[c] = 2 * own - first[c]!
    second[c] = 2 * low - second[c]!
    band[c] = own
    return saturate(low * drive)
  }
  // A drum that has not struck yet already bends the others at its own pitch.
  for (const i of lanes) tune[i] = tones.at(0, i)(0) + p.transpose!
  const strike = (i: number, hit: Hit, start: number) => {
    const value = tones.at(start / step, i)
    const part = (n: number) => {
      const [, , min, max] = banks.tone[n]!
      return (value(n) - min) / (max - min)
    }
    // High drums fall faster and by less, and are up to 15 dB softer.
    const high = clamp((value(0) - 18) / 107, 0, 1)
    const kick = part(1)
    const decay = part(4)
    tune[i] = value(0) + hit.note - (36 + i) + (hit.bend ?? 0) + p.transpose!
    turn[i] = 0 // Refresh the pitch and filter even on a strike without a kick.
    rise[i] = between(high, 124 * kick, 12 * kick)
    fall[i] = constant(between(high, between(kick, 44, 10), between(kick, 12, 1)), rate)
    const short = between(high, between(decay, 20, 40), between(decay, -10, 20))
    const long = between(high, between(decay, 50, 80), between(decay, 10, 60))
    drop[i] = Math.exp(-1 / constant(between(p.decayScale! / 200, short, long), rate))
    force[i] = (hit.velocity / 127) * 10 ** ((-15 * high) / 20)
    env[i] = 1
  }
  let refresh = 0
  const run = (start: number, end: number) => {
    // The LFO moves everything but pitch, kick and decay while a drum rings.
    const moved = start >= refresh
    if (moved) refresh = tones.moves ? start + 64 : left.length
    for (let i = 0; i < 8; i++) {
      // Below -160 dB a gate is shut. Numbers near zero are slow to work with.
      if (env[i]! < 1e-8) env[i] = 0
      if (amp[i]! < 1e-8) amp[i] = 0
      if (moved) {
        const value = tones.at(start / step, i)
        // The FM knob runs to 3 and is squared.
        bend[i] = 0.5 * Math.log(1 + (value(2) / banks.tone[2]![3]) * ((p.fmScale! / 200) * 3) ** 2)
        ring[i] = value(3) / 100
        gain[i] = p['toneMute' + i] ? 0 : (value(5) / 100) * makeup
      }
      // Once the kick has fallen below a trillionth of a semitone,
      // reuse the oscillator step and both filter coefficients.
      if (turn[i] && !rise[i]) continue
      if (rise[i]! < 1e-12) rise[i] = 0
      const pitch = f.root * 2 ** ((tune[i]! + rise[i]! - 69) / 12)
      if (fall[i]) rise[i] = rise[i]! * Math.exp((start - end) / fall[i]!)
      turn[i] = Math.min(0.41, pitch / rate)
      const g = Math.tan(Math.PI * turn[i]!)
      warp[i] = g
      damp[i] = 1 / (1 + g * (g + 1))
    }
    for (let n = start; n < end; n++) {
      let a = 0
      let b = 0
      let l = 0
      let r = 0
      for (let i = 0; i < 8; i++) {
        const open = amp[i]! + (env[i]! - amp[i]!) * edge
        amp[i] = open
        env[i] = env[i]! * drop[i]!
        const level = open * gain[i]! * force[i]!
        const otherLeft = sumLeft - band[i]!
        const otherRight = sumRight - band[i + 8]!
        l += oscillator(i, i, otherRight) * level
        r += oscillator(i + 8, i, otherLeft) * level
        a += band[i]!
        b += band[i + 8]!
      }
      sumLeft = a
      sumRight = b
      left[n] = l
      right[n] = r
    }
  }
  blocks(notes, tick, left.length, strike, run)
}
/** Eight echoes of the whole kit, each with two heads that fade over while they
 * change the pitch. They feed each other, at one level however quiet they are. */
function echoes(p: Patch, f: AudioFrame, notes: readonly Hit[], dry: Sides, [left, right]: Sides) {
  const { rate } = f
  const tick = (rate * 15) / f.tempo
  const step = tick * pulses[p.step!]!
  const edge = attack(rate)
  const sends = drawn(p, 'echo', f)
  // The longest echo and the longest grain fit on the tape.
  const size = Math.ceil(tick * 9) + 5
  const tape = Array.from({ length: 16 }, () => new Float32Array(size))
  const [lag, grain, speed, head] = [list(), list(), list(), list()]
  const [gate, open, tail, gain] = [list(), list(), list(), list()]
  // One filter below the band and one above it, with a resonance of 0.6.
  const [highWarp, highDamp, lowWarp, lowDamp] = [list(), list(), list(), list()]
  const [highFirst, highSecond, lowFirst, lowSecond] = [list(16), list(16), list(16), list(16)]
  const round = 0.8
  const even = list(16)
  const loud = list(16).fill(0.01)
  const share = (p.feedback! / 95) * 0.9
  // The loudest moment of an echo is forgotten by a factor of ten in 2.3 s.
  const forget = 10 ** (-1 / (2.3 * rate))
  const slope = (note: number) =>
    Math.tan(Math.PI * Math.min(0.45, (f.root * 2 ** ((note - 69) / 12)) / rate))
  let pos = 0
  let refresh = 0
  const run = (start: number, end: number) => {
    if (start >= refresh) {
      refresh = sends.moves ? start + 64 : left.length
      for (const i of lanes) {
        const value = sends.at(start / step, i)
        // Normalized drawing axes. Shift and filter move pitch in
        // opposite directions, each across five octaves. Grain counts
        // 32nds of a sixteenth and delay counts whole sixteenths.
        const shift = (value(0) + 24) / 48
        const semitones = 60 * (shift - value(3) / 100)
        grain[i] = (tick * (1 + Math.round(((value(1) - 6) * 31) / 114))) / 32
        speed[i] = (1 - 2 ** (semitones / 12)) / grain[i]!
        lag[i] = 1 + Math.round(value(2) / 4) * tick
        // The band is three octaves wide, around a note from 12 to 130.
        const centre = between(clamp(p.cutoff! / 200 + value(3) / 100, 0, 1), 12, 130)
        const [high, low] = [slope(centre - 18), slope(centre + 18)]
        highWarp[i] = high
        highDamp[i] = 1 / (1 + high * (high + round))
        lowWarp[i] = low
        lowDamp[i] = 1 / (1 + low * (low + round))
        const knob = (p.release! + 100) / 400
        tail[i] = Math.exp(-1 / constant(between(knob * (1 + value(4) / 100), 5, 75), rate))
        // Echoes shifted up are softer, 15 dB at the most.
        gain[i] = p['echoMute' + i] ? 0 : (value(5) / 100) * 10 ** ((-15 * shift) / 20)
      }
    }
    for (const i of lanes) {
      if (gate[i]! < 1e-8) gate[i] = 0
      if (open[i]! < 1e-8) open[i] = 0
    }
    for (let n = start; n < end; n++) {
      let a = 0
      let b = 0
      for (let i = 0; i < 8; i++) {
        a += even[i]!
        b += even[i + 8]!
      }
      let l = 0
      let r = 0
      for (let i = 0; i < 8; i++) {
        open[i] = open[i]! + (gate[i]! - open[i]!) * edge
        gate[i] = gate[i]! * tail[i]!
        const level = open[i]! * gain[i]!
        const t = head[i]!
        const other = t < 0.5 ? t + 0.5 : t - 0.5
        // A head jumps back while the other one is heard alone.
        const mix = 0.5 + 0.5 * parabola(t < 0.25 ? t + 0.75 : t - 0.25)
        const near = pos - lag[i]!
        // Both sides read the same places, so work those out once.
        const from = near - t * grain[i]!
        const to = near - other * grain[i]!
        let x = Math.floor(from)
        let y = Math.floor(to)
        const xb = (from - x) * mix
        const xa = mix - xb
        const yb = (to - y) * (1 - mix)
        const ya = 1 - mix - yb
        if (x < 0) x += size
        if (y < 0) y += size
        const x1 = x + 1 === size ? 0 : x + 1
        const y1 = y + 1 === size ? 0 : y + 1
        const old = even[i]!
        for (let c = i; c < 16; c += 8) {
          const line = tape[c]!
          const heard = (c < 8 ? dry[0][n]! : dry[1][n]!) + share * (c < 8 ? b - even[c + 8]! : a - old)
          const high = highWarp[i]!
          const upper = (highFirst[c]! + high * (heard - highSecond[c]!)) * highDamp[i]!
          const under = highSecond[c]! + high * upper
          highFirst[c] = 2 * upper - highFirst[c]!
          highSecond[c] = 2 * under - highSecond[c]!
          const low = lowWarp[i]!
          const inner = (lowFirst[c]! + low * (heard - round * upper - under - lowSecond[c]!)) * lowDamp[i]!
          const out = lowSecond[c]! + low * inner
          lowFirst[c] = 2 * inner - lowFirst[c]!
          lowSecond[c] = 2 * out - lowSecond[c]!
          const echo = saturate(line[x]! * xa + line[x1]! * xb + line[y]! * ya + line[y1]! * yb)
          line[pos] = saturate(out)
          const peak = Math.min(10, Math.max(0.01, Math.abs(echo), loud[c]! * forget))
          loud[c] = peak
          even[c] = echo / peak
          if (c < 8) l += echo * level
          else r += echo * level
        }
        const moved = t + speed[i]!
        head[i] = moved - Math.floor(moved)
      }
      if (++pos === size) pos = 0
      left[n] = l
      right[n] = r
    }
  }
  blocks(notes, tick, left.length, i => (gate[i] = 1), run)
}
/** Seconds until the longest echo has come back once. What the feedback adds after that
 * changes a program by less than half a decibel, and would take as long again to render. */
function echoTime(p: Patch, { tempo }: Score) {
  if (!p.mix) return 0
  const step = 15 / tempo
  // Delay counts quarters of a sixteenth, and its LFO moves it by half of its range.
  const swing = p.delayMod ? 0.16 * p.echoDepth! : 0
  const longest = Math.max(
    ...lanes.map(i => (p['echoMute' + i] ? 0 : Math.min(32, p['delay' + i]! + swing) / 4)),
  )
  // Its heads read up to a grain further back: one sixteenth, or 120 ms in Kit.
  const grain = p.drums ? step : 0.12
  return longest * step + grain
}
function linked(p: Patch, f: AudioFrame, notes: readonly Hit[]) {
  const pair = (): Sides => [list(f.left.length), list(f.left.length)]
  const dry = pair()
  const share = p.mix! * 0.01
  drums(p, f, notes, dry)
  if (share) {
    const wet = pair()
    echoes(p, f, notes, dry, wet)
    for (const [i, side] of [f.left, f.right].entries())
      for (let n = 0; n < side.length; n++) side[n] = dry[i]![n]! * (1 - share) + wet[i]![n]! * share
  } else {
    f.left.set(dry[0])
    f.right.set(dry[1])
  }
  finish(p, f, x => 0.5 * saturate(x * 1.2))
}
/** The output dial, and a short fade at an end that nothing follows. */
function finish(p: Patch, { left, right, rate, open }: AudioFrame, shape: (x: number) => number) {
  const fade = Math.max(1, Math.round(rate * 0.0025))
  for (let n = 0; n < left.length; n++) {
    const level = p.level! * 0.01 * (open ? 1 : Math.min(1, (left.length - 1 - n) / fade))
    left[n] = level * shape(left[n]!)
    right[n] = level * shape(right[n]!)
  }
}
function render(p: Patch, f: AudioFrame) {
  const { left, right } = f
  left.fill(0)
  right.fill(0)
  if (p.mute || !p.run || !p.level) return
  const notes = f.scheduled ? f.notes : process(p, f).notes
  if (!notes.length) return
  if (p.drums) return linked(p, f, notes)
  const dry = new Float32Array(left.length),
    wet = new Float32Array(left.length)
  const share = p.mix! * 0.01
  for (const i of lanes) {
    const direct = p['toneMute' + i] ? 0 : 1 - share
    const sendLevel = p['echoMute' + i] ? 0 : share
    if (!direct && !sendLevel) continue
    const hits = notes.filter(h => (h.lane ?? (((h.note - 36) % 8) + 8) % 8) === i)
    if (!hits.length) continue
    dry.fill(0)
    for (const h of hits) excite(p, f, i, h, dry)
    if (sendLevel) send(p, f, i, dry, wet)
    const pan = [0, -0.09, 0.37, -0.56, 0.17, -0.32, 0.58, -0.44][i]!
    for (let n = 0; n < dry.length; n++) {
      const body = dry[n]! * direct,
        echo = wet[n]! * sendLevel
      left[n] = left[n]! + body * (1 - pan) + echo * (1 + pan)
      right[n] = right[n]! + body * (1 + pan) + echo * (1 - pan)
    }
  }
  finish(p, f, x => Math.tanh(x * 0.63))
}

// One drag is one edit. Keep the preview on the captured surface until
// release, so crossing several cells or faders never loses a partial stroke.
function drag(event: PointerEvent, paint: (x: number, y: number) => void, finish: (commit: boolean) => void) {
  if (event.button !== 0 || !event.isPrimary) return
  event.preventDefault()
  const target = event.currentTarget as Element
  const box = target.getBoundingClientRect()
  const move = (e: Event) => {
    const point = e as PointerEvent
    if (point.pointerId === event.pointerId)
      paint(
        clamp((point.clientX - box.left) / box.width, 0, 0.99999),
        clamp((point.clientY - box.top) / box.height, 0, 0.99999),
      )
  }
  const end = (e: Event) => {
    if ((e as PointerEvent).pointerId !== event.pointerId) return
    target.removeEventListener('pointermove', move)
    target.removeEventListener('pointerup', end)
    target.removeEventListener('lostpointercapture', end)
    target.removeEventListener('pointercancel', end)
    finish(e.type === 'pointerup')
  }
  target.setPointerCapture(event.pointerId)
  target.addEventListener('pointermove', move)
  target.addEventListener('pointerup', end)
  target.addEventListener('lostpointercapture', end)
  target.addEventListener('pointercancel', end)
  move(event)
}

function tile(x: number, y: number) {
  return 'M' + (x + 0.19) + ' ' + (y + 0.11) + 'h.62l.08 .08v.62l-.08 .08h-.62l-.08-.08v-.62Z'
}
function paintBoard(e: PointerEvent, grid: Grid, state: Face) {
  const expected: Patch = { seedSize: grid.size, seedHeight: grid.height }
  for (const y of lines) expected['seed' + y] = state.patch['seed' + y]!
  const preview = (e.currentTarget as Element).querySelector('.cm-stroke')!
  const rows = grid.rows.slice()
  let previous: number[] | undefined,
    erase = false,
    path = ''
  drag(
    e,
    (u, v) => {
      const x = Math.floor(grid.size * u),
        y = Math.floor(gridHeight(grid) * v)
      if (!previous) {
        erase = !!(rows[y]! & (1 << x))
        preview.setAttribute('fill', erase ? '#0b1f3d' : '#d8ffff')
      }
      const x0 = previous?.[0] ?? x,
        y0 = previous?.[1] ?? y
      const distance = Math.max(1, Math.abs(x - x0), Math.abs(y - y0))
      for (let j = 1; j <= distance; j++) {
        const col = Math.round(x0 + ((x - x0) * j) / distance),
          row = Math.round(y0 + ((y - y0) * j) / distance)
        if (!!(rows[row]! & (1 << col)) === erase) {
          rows[row] = rows[row]! ^ (1 << col)
          path += tile(col, row)
        }
      }
      preview.setAttribute('d', path)
      previous = [x, y]
    },
    commit => {
      preview.removeAttribute('d')
      if (commit) state.change(store({ ...grid, rows }, 'seed'), expected)
    },
  )
}
function keyBoard(e: KeyboardEvent, grid: Grid, change: Face['change']) {
  const cursor = (e.currentTarget as Element).querySelector('.cm-cursor')!
  const x = clamp(Number(cursor.getAttribute('x')), 0, grid.size - 1)
  const y = clamp(Number(cursor.getAttribute('y')), 0, gridHeight(grid) - 1)
  if (e.key === ' ' || e.key === 'Enter') change({ ['seed' + y]: (grid.rows[y]! ^ (1 << x)) >>> 0 })
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
    cursor.setAttribute('x', String(clamp(x + (e.key === 'ArrowRight' ? 1 : -1), 0, grid.size - 1)))
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
    cursor.setAttribute('y', String(clamp(y + (e.key === 'ArrowDown' ? 1 : -1), 0, gridHeight(grid) - 1)))
  else return
  e.preventDefault()
  e.stopPropagation()
}

function matrix(state: Face, grid: Grid, isSeed: boolean) {
  const { html, svg, patch: p, change } = state
  const off = lanes.map(() => ''),
    on = lanes.map(() => '')
  let count = 0
  for (let y = 0; y < gridHeight(grid); y++)
    for (let x = 0; x < grid.size; x++) {
      const lane = isSeed ? 0 : voice(p, x, y)
      const active = grid.rows[y]! & (1 << x)
      if (active) count++
      const layer = active ? on : off
      layer[lane] = layer[lane]! + tile(x, y)
    }
  const height = gridHeight(grid)
  const view = '0 0 ' + grid.size + ' ' + height
  const dimensions =
    'aspect-ratio:' + grid.size + '/' + height + ';max-width:' + 353 * Math.min(1, grid.size / height) + 'px'
  const lights = html`<span class="cm-count">${count} CELLS</span>`
  const art = svg`<g opacity=${isSeed ? '.125' : '.24'}>${off.map((d, i) => svg`<path fill=${colors[i]} d=${d}/>`)}</g>
    <g class="cm-luma">${on.map((d, i) => svg`<path fill=${colors[i]} d=${d}/>`)}</g>`
  return html`<div class="cm-screen">
    <div class="cm-caption"><strong>${isSeed ? 'SEED' : 'PLAYER'}</strong>${lights}</div>
    ${
      isSeed
        ? html`<svg class="cm-grid cm-pen" role="application" aria-label="Seed drawing. Arrows move, space toggles a cell." tabindex="0" viewBox=${view} style=${dimensions}
      @pointerdown=${(e: PointerEvent) => paintBoard(e, grid, state)} @keydown=${(e: KeyboardEvent) => keyBoard(e, grid, change)}>
      ${art}<path class="cm-stroke"/><rect class="cm-cursor" x="0" y="0" width="1" height="1" fill="none" stroke="#ffffbb" stroke-width=".14"/>
      </svg>`
        : html`<svg class="cm-grid" role="img" aria-label=${'Player, ' + grid.size + ' by ' + height + ', ' + count + ' cells'} viewBox=${view} style=${dimensions}>${art}</svg>`
    }
  </div>`
}
function fader(state: Face, key: string, title: string) {
  const { html, patch: p, change } = state
  const d = dials.find(f => f.key === key)!
  if (d.shown?.(p) === false) return null
  return html`<label class="cm-trim"><span>${title} <output>${p[key]}${d.unit === 'steps' ? '' : d.unit}</output></span>
    <input aria-label=${d.label} type="range" min=${d.min} max=${d.max} .value=${String(p[key])}
    @input=${(e: Event) => change({ [key]: Number((e.target as HTMLInputElement).value) })}></label>`
}
function choose(state: Face, key: string, title: string) {
  const { html, patch: p, change } = state
  const d = dials.find(f => f.key === key)!
  return html`<label class="cm-select">${title}${choiceMenu(html, d, p[key]!, n => change({ [key]: n }))}</label>`
}
/** Pitch uses MIDI directly. Convert the other Linked drawings back to
 * stored units on both keyboard and pointer edits. */
function scale(p: Patch, field: Field) {
  const [name, , lo, hi, , suffix] = field
  const [min, max, unit]: [number, number, string] = (p.drums && linkedUnits[name]) || [lo, hi, suffix]
  const same = name === 'pitch' || (lo === min && hi === max)
  const display = (v: number) =>
    same ? clamp(v, min, max) : Math.round(min + ((v - lo) * (max - min)) / (hi - lo))
  const store = (v: number) => (same ? v : Math.round(lo + ((v - min) * (hi - lo)) / (max - min)))
  return { min, max, unit, display, store }
}
function keyValue(e: KeyboardEvent, state: Face, name: string, field: Field) {
  const { min, max, display, store } = scale(state.patch, field)
  const delta: Record<string, number> = {
    ArrowUp: 1,
    ArrowRight: 1,
    ArrowLeft: -1,
    ArrowDown: -1,
    PageUp: 10,
    PageDown: -10,
  }
  // Shift has 49 drawing positions. Move by a full position even
  // when a one-percent edit would round back to the current value.
  const change = delta[e.key]
  if (change === undefined && e.key !== 'Home' && e.key !== 'End') return
  e.preventDefault()
  e.stopPropagation()
  state.change({
    [name]: store(
      e.key === 'Home'
        ? min
        : e.key === 'End'
          ? max
          : clamp(
              display(state.patch[name]!) + change! * (state.patch.drums && field[0] === 'shift' ? 2 : 1),
              min,
              max,
            ),
    ),
  })
}
function drawValues(e: PointerEvent, state: Face, field: Field) {
  const bars = (e.currentTarget as Element).querySelectorAll<HTMLElement>('.cm-bar')
  const [key] = field
  const { min, max, display, store } = scale(state.patch, field)
  const patch: Patch = {}
  const reset: Patch = {}
  const show = (i: number, value: number) => {
    bars[i]!.style.setProperty('--v', (100 * (value - min)) / (max - min) + '%')
    bars[i]!.dataset.value = String(value)
  }
  let last: number | undefined
  drag(
    e,
    (x, y) => {
      const lane = Math.floor(x * 8)
      const value = Math.round(max - y * (max - min))
      const from = last ?? lane,
        before = patch[key + from] === undefined ? value : display(patch[key + from]!)
      const distance = Math.max(1, Math.abs(lane - from))
      for (let j = 1; j <= distance; j++) {
        const i = Math.round(from + ((lane - from) * j) / distance)
        const v = Math.round(before + ((value - before) * j) / distance)
        reset[key + i] = state.patch[key + i]!
        patch[key + i] = store(v)
        show(i, display(patch[key + i]!))
      }
      last = lane
    },
    commit => {
      for (const i of lanes) show(i, display(state.patch[key + i]!))
      if (commit) state.change(patch, reset)
    },
  )
}

function bank(state: Face, key: Bank, hits: number[]) {
  const { html, patch: p, change } = state
  const pages = banks[key]
  const page = p[key + 'Page']!
  const selected = pages[page]!
  const [param, title] = selected
  const { min, max, unit, display } = scale(p, selected)
  const heading = key === 'tone' ? 'TONE' : 'ECHO'
  const toggle = param + 'Mod'
  return html`<div class="cm-bank">
    <div class="cm-caption"><strong>${heading}</strong><span>${title} · ${unit}</span>
      ${keyButton(
        html,
        { label: heading + ' ' + title + ' sine modulation', pressed: !!p[toggle] },
        '∿ LFO',
        () => change({ [toggle]: 1 - p[toggle]! }),
      )}</div>
    <div class="cm-tabs">${pages.map(([name, label], i) =>
      keyButton(
        html,
        { label: heading + ' ' + label + ' page', pressed: page === i },
        html`${label}<i ?data-lit=${!!p[name + 'Mod']}></i>`,
        () => change({ [key + 'Page']: i }),
      ),
    )}</div>
    <div class="cm-bars" @pointerdown=${(e: PointerEvent) => drawValues(e, state, selected)}>
    ${lanes.map(i => {
      const name = param + i
      const value = display(p[name]!)
      return html`<div class="cm-bar" role="slider" tabindex="0" aria-label=${heading + ' ' + (i + 1) + ' ' + title}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${value + ' ' + unit}
      aria-orientation="vertical" data-value=${value} style=${'--v:' + (100 * (value - min)) / (max - min) + '%;--hue:' + colors[i]}
      @keydown=${(e: KeyboardEvent) => keyValue(e, state, name, selected)}><i></i></div>`
    })}
    </div>
    <div class="cm-mutes">${lanes.map(i => {
      const name = key + 'Mute' + i
      const label = 'Mute ' + heading + ' ' + (i + 1)
      return keyButton(
        html,
        { label, hint: label, pressed: !!p[name], style: '--hue:' + colors[i] },
        html`<i ?data-lit=${!!hits[i] && !p[name]}></i>${i + 1}`,
        () => change({ [name]: 1 - p[name]! }),
      )
    })}</div>
    <div class="cm-lfo">${choose(state, key + 'Speed', 'Rate')}
      ${p[key + 'Speed'] ? fader(state, key + 'Spread', 'Spread') : fader(state, key + 'Rate', 'Steps')}
      ${fader(state, key + 'Depth', 'Depth')}${fader(state, key + 'Phase', 'Phase')}</div>
  </div>`
}

// Face.change edits a saved patch. A button strike must happen once, even
// while stopped, and must never be added to the sequencer or the export.
function face(state: Face) {
  const { patch: p, html, change } = state
  const editor = read(p, 'seed')
  const pulse = pulses[p.step!]!
  const count = stepsIn(p, state.length)
  const board = growth(p)
  const current = (tick: number) => {
    const playing = tick >= 0 && !!p.run
    if (!playing) {
      const age = p.run && !p.strike ? 0 : (p.heldAge ?? 0)
      return { grid: growth(p, 'live')(age), age, index: 0, playing }
    }
    const index = clamp(Math.floor(tick / pulse + 1e-9), 0, count - 1)
    const age = generation(p, index, count)
    return { grid: board(age), age, index, playing }
  }
  const snap = () => current(state.now?.() ?? state.tick)
  const { grid, age, index, playing } = snap()
  const cycle = p.copy === 2 ? p.length! : count
  const silent = !p.run || p.mute || (p.strike && !playing)
  const hits = silent ? lanes.map(() => 0) : p.strike ? births(p, board, index, count) : strikes(p, grid, age)
  const throwSeed = () => {
    const seed = ((p.boardDice! + 1016) % 65535) + 1
    const rng = random(seed)
    const size = editor.size
    const rows = lines.map(y => {
      let row = 0
      if (y < gridHeight(editor)) for (let x = 0; x < size; x++) if (rng() < 0.24) row |= 1 << x
      return row
    })
    change({ ...store({ ...editor, rows }, 'seed'), boardDice: seed })
  }
  const copy = () => change({ ...store(editor, 'live'), heldAge: 0 })
  const capture = () => change(store(snap().grid, 'seed'))
  const park = (step: boolean) => {
    const { grid, age } = snap()
    // Manual playback always starts from live. Baking the visible grid into
    // that origin would apply the transport time and offset twice on rearm.
    if (p.copy === 0) {
      const origin = step ? store(growth(p, 'live')(1), 'live') : {}
      change({ ...origin, heldAge: age, run: 0 })
    } else {
      change({ ...store(step ? evolve(grid, !!p.edge) : grid, 'live'), heldAge: 0, run: 0 })
    }
  }
  const next = () => {
    const shown = snap()
    // One generation on. While the clock runs, the next strikes follow it.
    if (p.strike) change({ heldAge: Math.min(2431, p.heldAge! + 1) })
    else if (!shown.playing) park(true)
    else if (p.copy === 0) change(store(growth(p, 'live')(1), 'live'))
    else change({ offset: Math.min(127, p.offset! + 1) })
  }
  const play = () => {
    if (p.run) park(false)
    else change({ ...(p.copy === 0 ? {} : store(editor, 'live')), heldAge: 0, run: 1 })
  }
  return html`<style>
  .cellarium {
    --ion:#8feaff;--deep:#030d1f;--gap:clamp(5px,1.12cqi,12px);
    padding:var(--gap);font:600 12px/1.2 Arial,sans-serif;color:#eaf6ff;
    display:grid;gap:var(--gap);border:1px solid #010710;border-radius:8px;
    background:linear-gradient(110deg,#a5bdda45,transparent 33%),
      repeating-linear-gradient(0deg,#fff0 0 2px,#fff1 2px 3px),linear-gradient(165deg,#385374,#1b2744 70%,#364c65);
    box-shadow:inset 0 2px 1px #bedcff80,inset 0 -2px 2px #07101e,0 4px 8px #0006;
  }
  .cellarium *{min-width:0;box-sizing:border-box}
  .cellarium :is(button, music-key),.cellarium :is(select, music-dropdown){
    min-height:32px;padding:4px 3px;font:700 12px/1.1 Arial,sans-serif;letter-spacing:.012em;
    border:1px solid #020812;border-radius:4px;color:#ecf8ff;text-shadow:0 1px 1px #0009;
    background:linear-gradient(#637b96,#364c67 46%,#213750 52%,#2c3c59);
    box-shadow:0 1px 1px #030d19,inset 0 1px #b0dafe8c,inset 0 -2px #0d1b2c66;
  }
  .cellarium :is(select, music-dropdown){--drop-focus:#ffe27a;background:#08142a;color:var(--ion);width:100%;font:700 12px monospace}
  .cellarium :is(button, music-key, select, music-dropdown):hover{border-color:var(--ion)}
  .cellarium :is(:focus-visible, [data-ring]){outline:2px solid #ffe27a;outline-offset:1px;z-index:1}
  .cellarium :is(button, music-key)[aria-pressed=true],.cellarium :is(button, music-key):is(:active, [data-down]){
    color:#001630;text-shadow:none;background:linear-gradient(#eafbff,#7aeeff 45%,#51c4f9 51%,#86f8ff);
    box-shadow:0 0 6px #3bdafa70,inset 0 -2px #1299c3,inset 0 1px white
  }
  .cellarium .cm-top{display:grid;align-items:center;gap:var(--gap);grid-template-columns:minmax(0,1fr) clamp(186px,22cqi,226px) minmax(0,1fr)}
  .cellarium .cm-panel{display:grid;gap:6px}
  .cellarium .cm-screen,.cellarium .cm-bank,.cellarium .cm-sync,.cellarium .cm-map{
    border:1px solid #060b1a;border-radius:6px;
    background:linear-gradient(129deg,#203454,#101e3a 43%,#081122);
    box-shadow:0 1px #9ac2e67a,inset 0 2px 5px #020915cc,inset 0 0 1px 2px #61739859;
    padding:clamp(6px,1cqi,11px)
  }
  .cellarium .cm-screen{background:linear-gradient(150deg,#38568855,transparent 44%),radial-gradient(ellipse at 50% 72%,#0d2746,#041021 78%)}
  .cellarium .cm-caption{display:flex;align-items:center;gap:6px;justify-content:space-between;
    font:700 12px/1.3 monospace;color:var(--ion);text-shadow:0 0 5px #58cfff60}
  .cellarium .cm-caption strong{letter-spacing:.14em;color:#ebfbff;font:900 italic 14px Arial,sans-serif}
  .cellarium .cm-grid{display:block;width:100%;margin:7px auto 0}
  .cellarium .cm-pen,.cellarium .cm-bars{touch-action:none;cursor:crosshair;user-select:none}
  .cellarium .cm-pen:not(:focus-visible) .cm-cursor{display:none}
  .cellarium .cm-luma{filter:drop-shadow(0 0 2px #65baff)}
  .cellarium .cm-buttons{display:grid;grid-template-columns:1fr 1fr;gap:4px}
  .cellarium .cm-sync{display:grid;align-self:stretch;grid-template-columns:1fr 1fr;align-content:center;gap:7px}
  .cellarium .cm-river{
    overflow:hidden;grid-column:1/-1;border-radius:4px;position:relative;
    min-height:clamp(85px,14cqi,161px);border:1px solid #000b1c;
    background:repeating-linear-gradient(0deg,#0b174731 0 1px,transparent 1px 3px),
      linear-gradient(100deg,#001330df 7%,#092c5c20 74%),var(--cascade) center 48%/cover,#184575;
    box-shadow:inset 0 2px 5px #000c,0 1px #fff4;
    display:flex;flex-direction:column;align-items:start;justify-content:center;padding:9px
  }
  .cellarium .cm-meter{
    display:flex;align-items:end;gap:3px;position:absolute;bottom:6px;right:6px;height:75%;width:37%;
  }
  .cellarium .cm-meter i{width:100%;box-shadow:0 0 3px #00162c;
    background:repeating-linear-gradient(0deg,var(--hue) 0 3px,#061932 3px 5px)}
  .cellarium .cm-river output{font:700 clamp(29px,4.6cqi,48px)/1 monospace;color:#dbffff;letter-spacing:-.07em;text-shadow:0 0 9px #40cbff,0 1px 3px #002133}
  .cellarium .cm-river span{font:700 11px monospace;letter-spacing:.06em;color:#d2f7ff;text-shadow:0 1px 3px #000}
  .cellarium .cm-select,.cellarium .cm-trim{display:grid;gap:3px;font:700 11px/1.2 Arial,sans-serif;color:#c5d9f0}
  .cellarium .cm-trim span{display:flex;gap:2px;justify-content:space-between;align-items:center}
  .cellarium .cm-trim output{font:700 12px/1.2 monospace;color:var(--ion)}
  .cellarium .cm-trim input{width:100%;margin:0;height:23px;cursor:ew-resize;accent-color:#82ebff}
  .cellarium .cm-map{display:grid;grid-template-columns:repeat(8,minmax(0,1fr)) minmax(64px,.92fr) minmax(61px,.9fr);gap:var(--gap);align-items:center}
  .cellarium .cm-banks{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap)}
  .cellarium .cm-bank{display:grid;gap:6px}
  .cellarium .cm-bank .cm-caption :is(button, music-key){padding-inline:9px}
  .cellarium .cm-tabs{display:grid;grid-template-columns:repeat(6,1fr);gap:3px}
  .cellarium .cm-tabs :is(button, music-key){position:relative;padding-bottom:7px}
  .cellarium .cm-tabs i{position:absolute;bottom:3px;left:37%;width:26%;height:3px;background:#03132670;border-radius:2px}
  .cellarium .cm-tabs i[data-lit]{background:#ffe589;box-shadow:0 0 3px #ffbc49}
  .cellarium .cm-bars,.cellarium .cm-mutes{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}
  .cellarium .cm-bar{
    display:flex;align-items:end;justify-content:center;position:relative;height:clamp(88px,12cqi,132px);
    background:repeating-linear-gradient(0deg,#2b4974 0 1px,#0b1c33 1px 5px);
    box-shadow:inset 0 2px 5px #000b,0 1px #fff3;border-radius:2px
  }
  .cellarium .cm-bar i{width:76%;height:var(--v);min-height:2px;border-top:2px solid white;
    background:repeating-linear-gradient(0deg,transparent 0 4px,#0011288c 4px 5px),linear-gradient(var(--hue),color-mix(in srgb,var(--hue) 55%,#081c47));
    box-shadow:0 -1px 6px color-mix(in srgb,var(--hue) 60%, transparent)}
  .cellarium .cm-bar::after{content:attr(data-value);position:absolute;top:3px;padding:1px 0;border-radius:2px;background:#07122acc;color:white;text-align:center;font:700 11px/1.24 monospace;width:95%}
  .cellarium .cm-mutes :is(button, music-key){display:flex;align-items:center;justify-content:center;gap:3px;font:700 12px monospace;padding-inline:0;border-bottom:2px solid var(--hue)}
  .cellarium .cm-mutes i{width:5px;height:9px;background:#061429;border-radius:1px}
  .cellarium .cm-mutes i[data-lit]{background:var(--hue);box-shadow:0 0 6px var(--hue)}
  .cellarium .cm-mutes :is(button, music-key)[aria-pressed=true],.cellarium .cm-map :is(button, music-key)[aria-pressed=true]{
    background:linear-gradient(#ffbf9d,#ef6a65 60%,#ff9483);border-color:#671919;color:#3f0616;box-shadow:inset 0 1px #fff6,0 0 5px #ff6d5866}
  .cellarium .cm-lfo{display:grid;align-items:center;grid-template-columns:minmax(0,1.2fr) repeat(3,minmax(0,1fr));gap:8px}
  @container (width < 805px){
    .cellarium .cm-tabs{grid-template-columns:repeat(3,1fr)}
    .cellarium .cm-map{grid-template-columns:repeat(3,1fr)}
  }
  @container (width < 622px){
    .cellarium .cm-top{grid-template-columns:1fr 1fr}
    .cellarium .cm-sync{grid-row:2;grid-column:1/-1;grid-template-columns:1.2fr 1fr 1fr;gap:5px}
    .cellarium .cm-river{grid-column:1;grid-row:span 3}
    .cellarium .cm-banks{grid-template-columns:1fr}
    .cellarium .cm-tabs{grid-template-columns:repeat(6,1fr)}
  }
  @container (width < 438px){
    .cellarium .cm-top{grid-template-columns:1fr}
    .cellarium .cm-sync{grid-row:2;grid-template-columns:1fr 1fr}
    .cellarium .cm-river{grid-column:1/-1;grid-row:auto}
    .cellarium .cm-tabs{grid-template-columns:repeat(3,1fr)}
    .cellarium .cm-lfo{gap:5px;grid-template-columns:minmax(0,1.35fr) repeat(3,minmax(0,1fr))}
    .cellarium :is(.cm-map,.cm-lfo) :is(select, music-dropdown){font-size:11px}
    .cellarium .cm-map{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) minmax(0,1fr)}
    .cellarium .cm-lfo span{display:grid;justify-content:center;text-align:center}
    .cellarium .cm-mutes :is(button, music-key){min-height:36px}
  }
  </style>
  <section class="cellarium" aria-label="Cellarium percussion">
    <div class="cm-top">
      <div class="cm-panel">
        ${matrix(state, editor, true)}
        <div class="cm-buttons">
          ${keyButton(html, { label: 'Clear' }, 'Clear', () => change(store({ ...editor, rows: [] }, 'seed')))}
          ${keyButton(html, { label: 'New seed' }, 'New seed', throwSeed)}
        </div>
      </div>
      <div class="cm-sync">
        <div class="cm-river" role="img" aria-label=${'Step ' + ((index % cycle) + 1) + ' of ' + cycle}>
          <span>STEP</span>
          <output>${String((index % cycle) + 1).padStart(2, '0')}</output>
          <span>${p.run ? 'SYNC' : 'HOLD'}</span>
          <div class="cm-meter">${hits.map((v, i) => html`<i style=${'--hue:' + colors[i] + ';height:' + Math.max(4, (100 * v) / 127) + '%'}></i>`)}</div>
        </div>
        ${choose(state, 'copy', 'Copy')}${choose(state, 'step', 'Step')}
        ${fader(state, 'length', 'Cycle')}${fader(state, 'offset', 'Offset')}
        ${choose(state, soundRun.key, 'Repeats')}${choose(state, 'edge', 'Edge')}
        ${keyButton(html, { label: 'Load' }, 'Load', copy)}
        ${keyButton(html, { label: 'Capture' }, 'Capture', capture)}
      </div>
      <div class="cm-panel">
        ${matrix(state, grid, false)}
        <div class="cm-buttons">
          ${keyButton(html, { label: 'Run', pressed: !!p.run }, 'Run', play)}
          ${keyButton(html, { label: 'Next' }, 'Next', next)}
        </div>
      </div>
    </div>
    <div class="cm-map">
      ${fader(state, 'seedSize', 'Width')}${choose(state, 'seedHeight', 'Height')}
      ${fader(state, 'wrapX', 'Wrap X')}${fader(state, 'wrapY', 'Wrap Y')}
      ${fader(state, 'rotate', 'Voice shift')}${choose(state, 'strike', 'Hits')}${fader(state, 'sens', 'Sensitivity')}
      ${choose(state, 'drums', 'Drums')}
      ${keyButton(html, { label: 'New kit' }, 'New kit', () => change(kit(((p.soundDice! + 721) % 65535) + 1)))}
      ${keyButton(html, { label: 'Mute', pressed: !!p.mute }, 'Mute', () => change({ mute: 1 - p.mute! }))}
    </div>
    <div class="cm-banks">${bank(state, 'tone', hits)}${bank(state, 'echo', hits)}</div>
  </section>`
}

export const device: Device = {
  id: 'cellarium',
  title: 'Cellarium',
  kind: 'generator',
  help: 'Draw a seed and load it into the player. Next advances one generation. Capture copies it back. Draw over the bars to shape each drum. Numbered buttons mute individual drums and echoes.',
  accent: '#8ae8ff',
  surface: '#15263d',
  dials,
  presets: [
    { name: 'Ice current', patch: {} },
    {
      name: 'Tin switches',
      patch: {
        ...initial(designs[1]!),
        ...kit(2861),
        drums: 0,
        length: 24,
        step: 5,
        sens: 90,
        wrapX: 335,
        wrapY: 559,
        level: 90,
        rotate: 2,
        drive: 52,
        mix: 14,
        decayScale: 46,
        feedback: 26,
        ringMod: 1,
        toneRate: 7,
        toneDepth: 34,
      },
    },
    {
      name: 'Drift chamber',
      patch: {
        ...initial(designs[2]!),
        ...kit(9328),
        drums: 0,
        step: 2,
        copy: 1,
        level: 71,
        drive: 22,
        mix: 57,
        decayScale: 158,
        feedback: 83,
        release: 16,
        filterMod: 0,
        shiftMod: 1,
        echoDepth: 18,
        echoRate: 14,
        toneDepth: 22,
        pitchMod: 1,
        pitchSpan: -65,
      },
    },
    {
      name: 'Basalt springs',
      patch: {
        ...initial(designs[3]!),
        ...kit(8767),
        drums: 0,
        length: 12,
        sens: 90,
        wrapX: 217,
        wrapY: 346,
        level: 71,
        decayScale: 100,
        drive: 64,
        mix: 32,
        cutoff: -19,
        fmScale: 42,
        feedback: 75,
        echoRate: 6,
        delayMod: 1,
        echoDepth: 9,
        kickMod: 1,
        toneRate: 5,
        toneDepth: 38,
      },
    },
    {
      name: 'Geyser field',
      patch: {
        ...initial(designs[3]!),
        ...kit(5119),
        sens: 90,
        wrapX: 248,
        wrapY: 511,
        // Two bars of these drums take twice as long to work out as of the others.
        length: 16,
        repeats: 1,
        level: 96,
        mix: 38,
        fmScale: 90,
        ringMod: 1,
        decayScale: 70,
        drive: 34,
        feedback: 48,
        shiftMod: 1,
        toneDepth: 30,
        echoDepth: 24,
      },
    },
  ],
  cycle: soundBars,
  carries: p => (p[soundRun.key] ? 0.05 : 0),
  settles: echoTime,
  process,
  render,
  face,
}
