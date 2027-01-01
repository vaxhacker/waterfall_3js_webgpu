import { addDrum, kitNames } from '@waterfallmusic/sdk/constellation/legowelt'
import { kitDials, kitPrograms } from '@waterfallmusic/sdk/constellation/parameters'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const tracks = ['Ram', 'Gong', 'Grit', 'Chips', 'Silo']
export const divisions = ['1/32', '1/16 T', '1/16', '1/8 T', '1/8', '1/8 dotted', '1/4']
const strides = [0.5, 2 / 3, 1, 4 / 3, 2, 3, 4]
export const travel = ['Forward', 'Reverse', 'Bounce', 'Scatter']
export const rules = [
  'Always',
  'Odd loops',
  'Even loops',
  '1 in 3',
  '1 in 4',
  'Last of 4',
  'First only',
  'After first',
]
export const reels = ['Stone reel', 'Last Ram', 'Last Gong', 'Last Grit']
const clip = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
const tau = 2 * Math.PI
const semitones = (n: number) => 2 ** (n / 12)
const count = 128

// One safe integer per cell. Mixed radices leave room for six independently
// inheritable values without adding thousands of keys to saved scenes.
const fields = {
  on: [0, 1],
  power: [1, 100],
  chance: [0, 100],
  condition: [0, 7],
  roll: [1, 4],
  offset: [-8, 8],
  pitch: [-25, 24],
  bend: [-25, 24],
  tone: [-1, 20],
  shape: [-1, 20],
  decay: [-1, 20],
  pan: [-11, 10],
} as const
type Field = keyof typeof fields
export type Cell = Record<Field, number>
const keys = Object.keys(fields) as Field[]
const cellLimit = Object.values(fields).reduce((n, [lo, hi]) => n * (hi - lo + 1), 1) - 1
export const emptyCell: Cell = {
  on: 0,
  power: 84,
  chance: 100,
  condition: 0,
  roll: 1,
  offset: 0,
  pitch: -25,
  bend: -25,
  tone: -1,
  shape: -1,
  decay: -1,
  pan: -11,
}
export const cellKey = (lane: number, step: number) => 'h' + lane + '_' + step
export function packCell(cell: Cell) {
  let word = 0
  for (const key of keys) {
    const [lo, hi] = fields[key]
    word = word * (hi - lo + 1) + clip(Math.round(cell[key]), lo, hi) - lo
  }
  return word
}

export function readCell(p: Patch, lane: number, step: number): Cell {
  let word = p[cellKey(lane, step)]!
  const cell = { ...emptyCell }
  for (let i = keys.length - 1; i >= 0; i--) {
    const key = keys[i]!
    const [lo, hi] = fields[key]
    const base = hi - lo + 1
    cell[key] = lo + (word % base)
    word = Math.floor(word / base)
  }
  return cell
}

export const axes = ['pitch', 'bend', 'tone', 'shape', 'decay', 'pan'] as const
type Axis = (typeof axes)[number]
export const bounds = (key: Axis) => {
  const [low, max] = fields[key]
  return { min: low + 1, max }
}
export function hasLocks(cell: Cell) {
  return axes.some(key => cell[key] > fields[key][0])
}

// Each cam is an independent 128-position control strip, read at the
// addressed track's cursor. A neutral tooth contributes exactly zero.
export const camCount = 10
const rest = (31 ** camCount - 1) / 2
export function camValue(p: Patch, number: number, step: number) {
  return (Math.floor(p['cams' + step]! / 31 ** number) % 31) - 15
}
export function setCam(p: Patch, number: number, step: number, value: number): Patch {
  const key = 'cams' + step
  return { [key]: p[key]! + (clip(Math.round(value), -15, 15) - camValue(p, number, step)) * 31 ** number }
}

function draw(seed: number) {
  let x = Math.imul(seed ^ (seed >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function position(p: Patch, lane: number, hit: number) {
  const length = p['length' + lane]!
  switch (p['travel' + lane]) {
    case 1:
      return length - 1 - (hit % length)
    case 2:
      return length === 1 ? 0 : length - 1 - Math.abs((hit % (2 * length - 2)) - (length - 1))
    case 3:
      return Math.floor(draw(17 + hit * 7 + lane) * length)
    default:
      return hit % length
  }
}
export function cursor(p: Patch, lane: number, tick: number) {
  return position(p, lane, Math.floor(Math.max(0, tick) / strides[p['division' + lane]!]!))
}
export function controlValue(p: Patch, number: number, tick: number) {
  return (15 + camValue(p, number, cursor(p, p['bus' + number]!, tick))) / 30
}

/** External cams follow the selected track clock on every step, including
 * rests. The rack applies depth and handles explicit target assignments. */
export function modulate(p: Patch, tick: number, index: number) {
  return controlValue(p, index, tick)
}

export function settingsFor(p: Patch, lane: number, step: number, cell = readCell(p, lane, step)) {
  const result = {} as Record<Axis, number>
  for (const key of axes) {
    result[key] = cell[key] === fields[key][0] ? p[key + lane]! : cell[key]
  }
  for (let c = 0; c < camCount; c++) {
    if (p['bus' + c] !== lane) continue
    const key = axes[p['axis' + c]!]
    if (!key) continue // External only. No contribution to a drum parameter.
    const { min, max } = bounds(key)
    result[key] += ((max - min) * camValue(p, c, step)) / 30
  }
  for (const key of axes) {
    const { min, max } = bounds(key)
    result[key] = clip(result[key], min, max)
  }
  return result
}

export interface Strike extends Record<Axis, number> {
  lane: number
  step: number
  at: number
  power: number
  seed: number
}
function passes(condition: number, turn: number) {
  return [
    true,
    turn % 2 === 0,
    turn % 2 === 1,
    turn % 3 === 0,
    turn % 4 === 0,
    turn % 4 === 3,
    turn === 0,
    turn > 0,
  ][condition]
}

/** Times are fractions of the host pulse. Inspect adjacent steps so early
 * attacks and delayed ratchets each belong to exactly one pulse. */
export function strikes(p: Patch, tick: number): Strike[] {
  const hits: Strike[] = []
  for (let lane = 0; lane < tracks.length; lane++) {
    if (p['mute' + lane]) continue
    const length = p['length' + lane]!
    const period = p['travel' + lane] === 2 ? Math.max(1, 2 * length - 2) : length
    const stride = strides[p['division' + lane]!]!
    const start = Math.max(0, Math.floor(tick / stride) - 1)
    const end = Math.ceil((tick + 1) / stride)
    for (let n = start; n <= end; n++) {
      const step = position(p, lane, n)
      const cell = readCell(p, lane, step)
      if (!cell.on || !passes(cell.condition, Math.floor(n / period))) continue
      const seed = 1501 + lane + 11 * n
      if (draw(seed) * 100 >= cell.chance) continue
      for (let i = 0; i < cell.roll; i++) {
        const time = Math.max(0, (n + cell.offset / 20 + i / cell.roll) * stride)
        const at = Math.round((time - tick) * 1e8) / 1e8
        if (at >= 0 && at < 1)
          hits.push({
            lane,
            step,
            at,
            power: (cell.power / 100) * 0.82 ** i,
            seed: seed * 5 + i,
            ...settingsFor(p, lane, step, cell),
          })
      }
    }
  }
  return hits.sort((a, b) => a.at - b.at || a.lane - b.lane)
}

function buildDials() {
  const dials: Dial[] = []
  function add(key: string, label: string, value: number, min: number, max: number, hidden = true) {
    dials.push({ key, label, value, min, max, step: 1, hidden })
  }
  add('drive', 'Crush', 18, 0, 100, false)
  add('room', 'Silo reverb', 55, 0, 100, false)
  add('focus', 'Edit track', 0, 0, 4)
  add('chosen', 'Edit step', 0, 0, 127)
  add('editor', 'Edit tool', 0, 0, 3)
  add('solo', 'Solo track', 0, 0, 5)
  add('reel', 'Chips sample', 0, 0, 3)
  add('cam', 'Edit cam', 0, 0, camCount - 1)
  const kit = [
    [-12, 16, 6, 2, 12, 0],
    [7, 2, 16, 8, 13, -3],
    [17, 0, 15, 14, 5, 3],
    [0, -3, 10, 12, 9, -5],
    [-7, 0, 9, 7, 11, 4],
  ]
  const pattern = [
    'X...X..xX...X...',
    '....X.....x.X..x',
    'x.X.x.X.x.X.x.X.',
    '..x..X...x...X.x',
    '......x.......X.',
  ]
  for (const [lane, name] of tracks.entries()) {
    add('level' + lane, name + ' output', [86, 64, 49, 56, 58][lane]!, 0, 100, false)
    add('mute' + lane, name + ' mute', 0, 0, 1)
    add('length' + lane, name + ' length', 16, 1, count)
    add('division' + lane, name + ' division', 2, 0, strides.length - 1)
    add('travel' + lane, name + ' direction', 0, 0, travel.length - 1)
    for (const [i, key] of axes.entries()) {
      const { min, max } = bounds(key)
      add(key + lane, name + ' ' + key, kit[lane]![i]!, min, max)
    }
    for (let i = 0; i < count; i++) {
      const x = pattern[lane]![i]
      const cell = {
        ...emptyCell,
        on: Number(x === 'x' || x === 'X'),
        power: x === 'X' ? 96 : x === 'x' ? 61 : 84,
      }
      if (lane === 0 && i === 7) Object.assign(cell, { pitch: -5, bend: 8, decay: 6, condition: 1 })
      if (lane === 1 && i === 10) Object.assign(cell, { pitch: 14, tone: 11, offset: -2 })
      if (lane === 2 && i === 14) Object.assign(cell, { chance: 76, roll: 3 })
      if (lane === 3 && i === 5) Object.assign(cell, { tone: 3, shape: 11, pan: 6, roll: 2 })
      if (lane === 4 && i === 14) Object.assign(cell, { pitch: 5, shape: 16 })
      add(cellKey(lane, i), name + ' step ' + (i + 1), packCell(cell), 0, cellLimit)
    }
  }
  for (let i = 0; i < camCount; i++) {
    add('bus' + i, 'Cam ' + (i + 1) + ' track', i % 5, 0, 4)
    add('axis' + i, 'Cam ' + (i + 1) + ' parameter', i < 5 ? 2 : 5, 0, axes.length)
  }
  const tooth = [0, 0, 0, 0, 4, 0, 0, 3, -3, 0, 0, 0, 2]
  for (let i = 0; i < count; i++) {
    add('cams' + i, 'Cam values at ' + (i + 1), rest + (tooth[i] ?? 0), 0, rest * 2)
  }
  return dials
}

const dials = buildDials()
const defaults = Object.fromEntries(dials.map(d => [d.key, d.value])) as Patch

function program(
  name: string,
  patterns: string[],
  parameters: Patch,
  overrides: [number, number, Partial<Cell>][],
) {
  const patch = { ...defaults, ...parameters }
  for (let i = 0; i < count; i++) patch['cams' + i] = rest
  for (const [lane, pattern] of patterns.entries()) {
    patch['length' + lane] = pattern.length
    for (let i = 0; i < count; i++) {
      const x = pattern[i]
      const cell = {
        ...emptyCell,
        on: Number(x === 'x' || x === 'X'),
        power: x === 'X' ? 98 : x === 'x' ? 65 : 84,
      }
      patch[cellKey(lane, i)] = packCell(cell)
    }
  }
  for (const [lane, step, values] of overrides) {
    patch[cellKey(lane, step)] = packCell({ ...readCell(patch, lane, step), ...values })
  }
  return { name, patch }
}

const presets = [
  program(
    'Open cut',
    ['X..x..X.', 'X.x..', 'x.X.x.X', '...X..x.', '...x..'],
    {
      pitch0: -17,
      tone0: 4,
      shape1: 17,
      pitch1: 12,
      travel1: 2,
      travel3: 1,
      division4: 4,
      room: 76,
    },
    [
      [1, 2, { pitch: 19, bend: -4 }],
      [2, 6, { roll: 2, condition: 2 }],
      [3, 3, { pitch: 7 }],
    ],
  ),
  program(
    'Ore lift',
    ['X...x.X...x..X..', '..x...X...', '.x..xX.x..xx', 'x...x...X..', '..X.x...'],
    {
      shape0: 5,
      bend0: 21,
      pitch1: -3,
      division2: 1,
      shape2: 4,
      travel3: 3,
      reel: 2,
      room: 26,
      drive: 41,
    },
    [
      [0, 6, { pitch: -7 }],
      [1, 6, { roll: 3 }],
      [2, 5, { offset: 2 }],
      [4, 4, { condition: 1 }],
    ],
  ),
  program(
    'Night shift',
    ['X...x...X..x..x..X......', '.x..X..', '.x.x..', 'x...x.X.x', '....X...'],
    {
      pitch0: -9,
      tone0: 2,
      decay0: 16,
      division1: 4,
      travel1: 1,
      shape1: 2,
      decay1: 19,
      pitch1: 19,
      division2: 3,
      division3: 4,
      pitch3: -11,
      travel3: 2,
      shape4: 4,
      decay4: 19,
      room: 91,
      level4: 78,
    },
    [
      [0, 14, { pitch: -16 }],
      [0, 17, { pitch: -4 }],
      [1, 1, { pitch: 12 }],
      [2, 3, { chance: 55 }],
    ],
  ),
]

/** Original sample stock for the grain head. Hard, hollow and sandy impacts
 * occupy successive parts of a single continuous piece of PCM. */
export function stoneReel(rate: number) {
  const strip = new Float32Array(Math.round(rate * 0.68))
  let last = 0
  for (let i = 0; i < strip.length; i++) {
    const t = i / rate
    const block = Math.floor(t * 10)
    const u = t - block / 10
    const noise = draw(i + 701) * 2 - 1
    const mode = (234 + block * 101) * tau * u
    strip[i] =
      (0.42 * Math.sin(mode) + 0.26 * Math.sin(mode * 3.09) + (noise - last) * (0.09 + 0.033 * block)) *
      Math.exp(-u * (16 + 5 * block))
    last = noise
  }
  return strip
}

function sample(tape: Float32Array, index: number) {
  const x = index % tape.length
  const a = Math.floor(x)
  const b = (a + 1) % tape.length
  return tape[a]! + (tape[b]! - tape[a]!) * (x - a)
}

// A pair of overlapping, half-cosine grains scans an actual PCM buffer.
// Reusing a preceding kit strike never reads the output bus or the picture.
function grains(tape: Float32Array, rate: number, tone: number, shape: number, seed: number) {
  const span = Math.max(8, Math.round(rate * (0.009 + shape * 0.08)))
  const head = (n: number) => tape.length * (tone * 0.82 + draw(seed + n) * 0.05 + n * 0.017)
  return (phase: number) => {
    const grain = Math.floor(phase / span)
    const local = phase % span
    const blend = 0.5 - 0.5 * Math.cos((Math.PI * local) / span)
    return (
      sample(tape, head(grain) + span + local) * (1 - blend) + sample(tape, head(grain + 1) + local) * blend
    )
  }
}

// Four damped combs followed by four all-pass diffusers. Feedback remains
// below unity for every setting. No delay state crosses a processor instance.
function chamber(signal: Float32Array, rate: number, depth: number, tail: number) {
  const wet = new Float32Array(signal.length)
  const feedback = 0.46 + tail * 0.36
  for (const delay of [0.0293, 0.0349, 0.0389, 0.0437]) {
    const line = new Float32Array(Math.round(rate * delay))
    let low = 0
    for (let i = 0; i < signal.length; i++) {
      const pos = i % line.length
      low += (line[pos]! - low) * 0.68
      line[pos] = signal[i]! + low * feedback
      wet[i] = wet[i]! + low * 0.45
    }
  }
  // The two shortest stages fill the gaps between early echoes without
  // changing the first arrival or feeding more energy into the combs.
  for (const delay of [0.0047, 0.0029, 0.0013, 0.00071]) {
    const line = new Float32Array(Math.round(rate * delay))
    for (let i = 0; i < wet.length; i++) {
      const pos = i % line.length
      const y = line[pos]! - wet[i]! * 0.55
      line[pos] = wet[i]! + y * 0.55
      wet[i] = y
    }
  }
  for (let i = 0; i < signal.length; i++) signal[i] = signal[i]! * (1 - depth) + wet[i]! * depth
}

export function renderStrike(hit: Strike, root: number, rate: number, tape: Float32Array, patch: Patch) {
  const tone = hit.tone / 20
  const shape = hit.shape / 20
  const tail = hit.decay / 20
  const room = hit.lane === 4 ? patch.room! / 100 : 0
  const duration = 0.034 + (hit.lane === 2 ? 0.37 : 0.93) * tail ** 1.55
  const signal = new Float32Array(Math.ceil(rate * (duration + (room ? 0.25 + tail * 0.8 : 0))))
  const hz = clip(root * semitones(hit.pitch), 22, rate * 0.12)
  const drive = 1 + patch.drive! * 0.027
  const damping = Math.exp(-6 / (duration * rate))
  const bendDecay = Math.exp(-1 / (rate * (0.008 + tail * 0.04)))
  const modRatio = 0.5 + shape * 4.5
  const read = grains(tape, rate, tone, shape, hit.seed)
  const speed = semitones(hit.pitch) * (hit.lane === 3 && !patch.reel ? root / 110 : 1)
  const loop = Math.max(2, Math.floor(tape.length * (0.12 + 0.88 * shape)))
  const begin = (tape.length - loop) * tone
  const attack = rate * 0.0012
  let env = 1
  let bend = hit.bend
  let phase = 0
  let address = 0
  let low = 0
  for (let i = 0; i < rate * duration; i++) {
    const ratio = semitones(bend)
    const angle = tau * phase
    let value = 0
    if (hit.lane === 0) {
      // Two-operator phase modulation with faster index than amplitude decay.
      value = Math.sin(angle + Math.sin(angle * modRatio) * tone * 6 * env * env)
    } else if (hit.lane === 1) {
      // A short excitation drives four modes with unequal decay rates.
      const ring =
        Math.sin(angle * (1.5 + shape * 0.72)) * 0.49 +
        Math.sin(angle * (2.84 + shape * 0.91)) * 0.36 * env +
        Math.sin(angle * (4.12 + shape * 1.25)) * 0.24 * env * env
      value = Math.sin(angle) * 0.66 + tone * (ring + (draw(hit.seed + i) - 0.5) * env ** 8)
    } else if (hit.lane === 2) {
      const noise = draw(hit.seed + i) * 2 - 1
      low += (noise - low) * 0.38
      const width = 0.08 + shape * 0.91
      const pos = (phase % 1) / width
      const window = pos < 1 ? 0.5 - 0.5 * Math.cos(tau * pos) : 0
      value = (low * (1 - tone) + (noise - low) * tone) * 2.3 * window
    } else if (hit.lane === 3) {
      value = read(address) * 1.65
    } else {
      const x = address % loop
      value = sample(tape, begin + x) * Math.min(1, x / attack, (loop - x) / attack) * 2.5
    }
    signal[i] = value * env * Math.min(1, i / attack)
    phase += Math.min(0.21, (hz * ratio) / rate)
    address += speed * ratio
    env *= damping
    bend *= bendDecay
  }
  if (room) chamber(signal, rate, room, tail)
  for (let i = 0; i < signal.length; i++) {
    const edge = Math.min(1, (signal.length - i - 1) / (rate * 0.006))
    signal[i] = Math.tanh(signal[i]! * drive) * hit.power * edge * 0.51
  }
  return signal
}

type Print = { time: number; buffer: AudioBuffer; level: number }
/** Mix just the dry kit interval preceding the sampling trigger. */
function sampleKit(history: Print[], time: number, rate: number, span: number) {
  const tape = new Float32Array(Math.max(8, Math.round(rate * span)))
  for (const item of history) {
    const signal = item.buffer.getChannelData(0)
    const offset = Math.round((item.time - time) * rate) + tape.length
    const end = Math.min(tape.length, signal.length + offset)
    for (let i = Math.max(0, offset); i < end; i++) {
      tape[i] = tape[i]! + signal[i - offset]! * item.level
    }
  }
  return tape
}

/** A separate post-fader stereo tap per track is available to embedding
 * hosts. The studio's single instrument outlet receives the guarded sum. */
export function createQuarry(
  context: BaseAudioContext,
  output: AudioNode,
  taps: readonly AudioNode[] = [],
): Processor {
  const rate = Math.min(context.sampleRate, 24000)
  const stone = stoneReel(rate)
  const guard = context.createWaveShaper()
  guard.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.9 * Math.tanh((i - 512) / 400))
  guard.connect(output)
  const buses = tracks.map((_, lane) => {
    const bus = context.createGain()
    bus.connect(guard)
    const tap = taps[lane]
    if (tap) bus.connect(tap)
    return bus
  })
  const active = new Map<AudioBufferSourceNode, StereoPannerNode>()
  let history: Print[] = []
  let latest: AudioBuffer[] = []
  // An offline host can also edit the queue before rendering. Keep references
  // to the scheduled buffers, so undo never needs another copy of each hit.
  const queued: {
    time: number
    history: Print[]
    latest: AudioBuffer[]
    sources: AudioBufferSourceNode[]
  }[] = []
  const epsilon = 1e-9
  function stop(source: AudioBufferSourceNode) {
    const pan = active.get(source)
    if (!pan) return
    active.delete(source)
    source.onended = null
    source.stop()
    source.disconnect()
    pan.disconnect()
  }
  let closed = false
  const levels: number[] = []
  function update(p: Patch) {
    if (closed) return
    buses.forEach((bus, i) => {
      const gain = p['mute' + i] || (p.solo && p.solo !== i + 1) ? 0 : p['level' + i]! / 100
      if (gain === levels[i]) return
      if (levels[i] === undefined) bus.gain.value = gain
      else bus.gain.setTargetAtTime(gain, context.currentTime, 0.006)
      levels[i] = gain
    })
  }
  return {
    update,
    pulse(p, frame) {
      if (closed) return
      if (!levels.length) update(p)
      const hits = strikes(p, frame.step)
      const now = context.currentTime - epsilon
      while (queued.length && queued[0]!.time < now) queued.shift()
      if (!hits.length) return
      const sources: AudioBufferSourceNode[] = []
      if (frame.time >= now)
        queued.push({ time: frame.time, history: history.slice(), latest: latest.slice(), sources })
      for (const hit of hits) {
        hit.pitch += frame.gesture?.bend ?? 0
        const time = frame.time + frame.seconds * hit.at
        while (history.length && history[0]!.time < time - 1.7) history.shift()
        let tape: Float32Array = stone
        if (hit.lane === 4) tape = sampleKit(history, time, rate, Math.min(0.6, frame.seconds * 2))
        if (hit.lane === 3 && p.reel) {
          tape = latest[p.reel - 1]?.getChannelData(0) ?? stone
        }
        const signal = renderStrike(hit, frame.root, rate, tape, p)
        if (p.voiceKit && hit.lane < 4) {
          addDrum(signal, rate, 0, p.voiceKit, [0, 1, 4, 10][hit.lane]!, hit.power * 0.55, hit.pitch)
        }
        const buffer = context.createBuffer(1, signal.length, rate)
        buffer.getChannelData(0).set(signal)
        if (hit.lane < 4) {
          latest[hit.lane] = buffer
          history.push({ time, buffer, level: p['level' + hit.lane]! / 100 })
          if (history.length > 64) history.shift()
        }
        const source = context.createBufferSource()
        source.buffer = buffer
        const pan = context.createStereoPanner()
        pan.pan.value = hit.pan / 10
        source.connect(pan)
        pan.connect(buses[hit.lane]!)
        active.set(source, pan)
        sources.push(source)
        source.onended = () => {
          active.delete(source)
          source.disconnect()
          pan.disconnect()
        }
        source.start(Math.max(context.currentTime, time))
      }
    },
    cancelPulses(from) {
      // Keep the whole sounding step, including its remaining ratchets.
      const cutoff = Math.max(from, context.currentTime) - epsilon
      const index = queued.findIndex(item => item.time >= cutoff)
      const before = queued[index]
      if (!before) return
      history = before.history
      latest = before.latest
      for (const pulse of queued.splice(index)) for (const source of pulse.sources) stop(source)
    },
    close() {
      closed = true
      for (const source of active.keys()) stop(source)
      history.length = 0
      latest.length = 0
      queued.length = 0
      for (const bus of buses) bus.disconnect()
      guard.disconnect()
    },
  }
}

export const device: Module = {
  tone: [
    ...kitDials('Synthesis', kitNames).map(d => d.key),
    'drive',
    'room',
    'level0',
    'level1',
    'level2',
    'level3',
    'level4',
  ],
  id: 'slatequarry',
  title: 'Bedrock Beat Co.',
  kind: 'instrument',
  trackGesture: true,
  outputs: camCount,
  modulate,
  accent: '#ffbc53',
  help: 'Pick a pad, then tap a step to add or inspect a hit. Tap the selected hit again to remove it. Silo samples the preceding drum mix. Each cam feeds its numbered output, even on rests.',
  dials: [...kitDials('Synthesis', kitNames), ...dials],
  presets: kitPrograms(presets, kitNames),
  create: (context, output) => createQuarry(context, output),
}
