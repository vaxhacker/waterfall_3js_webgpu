import type {
  AudioFrame,
  Device,
  Dial,
  Face,
  Hit,
  Patch,
  Score,
  Source,
} from '@waterfallmusic/sdk/devices/types'

const slots = Array.from({ length: 8 }, (_, i) => i)
const pins = ['A', 'B', 'C', 'D']
const voices = ['Quartz', 'Buckle', 'Mica', 'Reed']
const sources = [...voices, ...Array.from({ length: 16 }, (_, i) => 'Pad ' + (i + 1))]
const divisions = [2, 1, 0.5, 4]
const strides = [1, 0.5, 2, 4]
const cycles = [0.5, 1, 2, 4, 8, 16, 32, 64]
const clamp = (n: number, max = 100) => Math.max(0, Math.min(n, max))
const turn = Math.PI * 2
const roll = (n: number) => Math.min(4, 1 + Math.floor(n / 25))
const dial = (
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  advanced = false,
): Dial => ({ key, label, min, max, value, step: 1, unit, advanced })
const menu = (key: string, label: string, choices: string[], value = 0, advanced = false): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value, '', advanced),
  choices,
})
const bit = (key: string, label: string, value = 0) => menu(key, label, ['Off', 'On'], value, true)
const rows = [
  { id: 'gate', title: 'Gate', max: 1, values: [1, 1, 1, 0, 1, 1, 0, 1] },
  { id: 'start', title: 'Start', max: 95, values: [0, 0, 5, 10, 0, 0, 0, 12] },
  { id: 'level', title: 'Level', max: 100, values: [100, 56, 82, 68, 97, 63, 48, 70] },
  { id: 'loop', title: 'Roll', max: 4, values: [0, 0, 0, 0, 0, 0, 3, 0] },
  { id: 'cut', title: 'Cutoff', max: 100, values: [87, 68, 91, 63, 79, 84, 97, 91] },
  { id: 'pick', title: 'Take', max: 8, values: [0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'x', title: 'X', max: 100, values: [0, 42, 15, 100, 0, 72, 57, 88] },
  { id: 'y', title: 'Y', max: 100, values: [5, 40, 9, 41, 8, 18, 67, 62] },
  { id: 'lock', title: 'Lock', max: 1, values: [0, 0, 0, 0, 0, 0, 0, 0] },
]
const dials: Dial[] = [
  menu('source', 'Source', sources, 0, true),
  menu('division', 'Division', ['1/8', '1/16', '1/32', '1/4'], 0, true),
  menu('trigger', 'Run', ['Sequence', 'MIDI pins'], 0, true),
  menu('view', 'Panel', ['Edit', 'Perform'], 0, true),
  bit('trace', 'Write gesture'),
  bit('store', 'Store pin'),
  dial('cursor', 'Edit step', 1, 8, 1, '', true),
  dial('padX', 'Pad X', 0, 100, 0, '%', true),
  dial('padY', 'Pad Y', 0, 100, 0, '%', true),
  dial('ccX', 'X controller · 0 off', 0, 119, 16, '', true),
  dial('ccY', 'Y controller · 0 off', 0, 119, 17, '', true),
  dial('tail', 'Tail', 5, 100, 93, '%', true),
  dial('mutate', 'Mutation', 0, 100, 14, '%', true),
  dial('seed', 'Seed', 1, 999, 42, '', true),
  dial('res', 'Resonance', 0, 100, 22, '%', true),
  menu('fit', 'Slice length', ['Natural', 'Fit gate'], 0, true),
  menu('reverse', 'Direction', ['Forward', 'Reverse', 'Mirror rolls'], 0, true),
  menu('pitch', 'Pitch input', ['Off', 'Manual', 'MIDI', 'Both'], 3),
  dial('coarse', 'Transpose', -24, 24, 0, 'st'),
  dial('fine', 'Fine', -100, 100, 0, 'ct'),
  dial('sensitivity', 'Key tracking', 0, 200, 100, '%'),
  menu('shape', 'Pitch motion', ['Off', 'Sine', 'Triangle', 'Square', 'Sweep'], 4),
  dial('depth', 'Depth', -24, 24, 3, 'st'),
  menu('period', 'Motion cycle', ['1/32', '1/16', '1/8', '1/4', '1/2', '1 bar', '2 bars', '4 bars'], 1),
  menu('reset', 'Motion phase', ['Transport', 'Retrigger'], 1),
  dial('drive', 'Drive', 0, 100, 19, '%'),
  dial('width', 'Width', 0, 100, 42, '%'),
  dial('output', 'Output', 0, 100, 76, '%'),
  ...['x', 'y'].flatMap(a => [
    bit(a + 'Play', a.toUpperCase() + ' play', 1),
    dial(a + 'Length', a.toUpperCase() + ' steps', 1, 8, 8, '', true),
    menu(a + 'Speed', a.toUpperCase() + ' speed', ['1×', '½×', '2×', '4×'], 0, true),
    menu(a + 'Way', a.toUpperCase() + ' travel', ['Fwd', 'Back', 'Fold'], 0, true),
  ]),
  ...rows.flatMap(row =>
    slots.map(i => dial(row.id + i, row.title + ' ' + (i + 1), 0, row.max, row.values[i]!, '', true)),
  ),
  ...pins.flatMap((name, i) => [
    menu('bank' + i, name + ' source', sources, i, true),
    dial('pos' + i, name + ' onset', 0, 100, [0, 42, 72, 100][i]!, '%', true),
    dial('trim' + i, name + ' start', 0, 95, 0, '%', true),
    dial('hits' + i, name + ' rolls', 1, 4, [1, 2, 1, 4][i]!, '', true),
    dial('decay' + i, name + ' tail', 5, 100, 90, '%', true),
  ]),
]
const lane = (key: string, ...values: number[]): Patch =>
  Object.fromEntries(values.map((v, i) => [key + i, v]))
const presets: Device['presets'] = [
  { name: 'Chip Quarry', patch: {} },
  {
    name: 'Nickel Grid',
    patch: {
      source: 1,
      division: 1,
      yLength: 5,
      xWay: 2,
      reverse: 2,
      res: 48,
      coarse: -5,
      shape: 2,
      depth: 2,
      period: 3,
      reset: 0,
      tail: 76,
      ...lane('gate', 1, 0, 1, 1, 1, 0, 1, 1),
      ...lane('x', 0, 31, 13, 65, 44, 87, 72, 100),
      ...lane('pick', 0, 0, 3, 0, 0, 1, 0, 4),
    },
  },
  {
    name: 'Glass Wires',
    patch: {
      source: 2,
      division: 1,
      fit: 1,
      xLength: 7,
      yLength: 3,
      mutate: 32,
      seed: 76,
      res: 57,
      period: 2,
      reset: 0,
      shape: 3,
      depth: 7,
      drive: 32,
      ...lane('y', 12, 49, 3, 9, 89, 54, 0, 8),
      ...lane('cut', 99, 55, 93, 34, 77, 65, 80, 62),
    },
  },
  {
    name: 'Long Spill',
    patch: {
      source: 3,
      division: 3,
      coarse: -12,
      fit: 1,
      yPlay: 0,
      xWay: 1,
      tail: 100,
      mutate: 0,
      shape: 4,
      depth: -19,
      period: 6,
      reset: 0,
      width: 85,
      ...lane('gate', 1, 1, 1, 1, 1, 1, 1, 1),
      ...lane('loop', 0, 0, 0, 0, 1, 0, 0, 0),
      ...lane('start', 5, 0, 2, 7, 12, 10, 0, 21),
    },
  },
  {
    name: 'Splice Sparks',
    patch: {
      source: 1,
      division: 2,
      reverse: 2,
      tail: 69,
      mutate: 55,
      seed: 3,
      shape: 1,
      depth: 12,
      period: 0,
      drive: 47,
      width: 94,
      ...lane('lock', 1, 0, 0, 0, 1, 0, 0, 0),
      ...lane('pick', 1, 0, 7, 0, 4, 0, 0, 3),
      ...lane('gate', 1, 1, 0, 0, 1, 0, 1, 0),
    },
  },
  {
    name: 'Briar Choir',
    patch: {
      source: 3,
      division: 0,
      xSpeed: 1,
      ySpeed: 1,
      yWay: 2,
      coarse: 5,
      fine: -18,
      shape: 1,
      period: 5,
      depth: 5,
      reset: 0,
      mutate: 0,
      fit: 1,
      ...lane('pick', 0, 0, 6, 0, 0, 4, 7, 0),
      ...lane('gate', 1, 0, 1, 1, 0, 1, 1, 1),
      ...lane('x', 72, 15, 100, 43, 57, 87, 27, 0),
    },
  },
  {
    name: 'Four Stamps',
    patch: {
      division: 1,
      mutate: 0,
      shape: 0,
      depth: 0,
      ...lane('pick', 5, 6, 8, 6, 5, 7, 8, 7),
      ...lane('gate', 1, 0, 1, 1, 1, 0, 1, 0),
    },
  },
]
function axis(p: Patch, a: string, n: number) {
  const length = p[a + 'Length']!
  const phase = Math.floor(n * strides[p[a + 'Speed']!]!)
  const way = p[a + 'Way']!
  if (way === 1) return length - 1 - (phase % length)
  if (way === 2 && length > 1) return length - 1 - Math.abs((phase % (2 * length - 2)) - length + 1)
  return phase % length
}
function noise(n: number) {
  let x = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
function point(p: Patch, score: Score, n: number) {
  const get = (a: string) => {
    const name = a.toUpperCase()
    const cc = p['cc' + name]!
    let value = p[a + 'Play'] ? p[a + axis(p, a, n)]! : p['pad' + name]!
    if (cc) {
      let last = -1
      for (const c of score.controls ?? []) {
        if (c.cc === cc && c.at >= last && c.at <= n * divisions[p.division!]!) {
          last = c.at
          value = Math.round((100 * c.value) / 127)
        }
      }
    }
    return value
  }
  return { x: get('x'), y: get('y') }
}
function pin(p: Patch, i: number) {
  return {
    bank: p['bank' + i]!,
    pos: p['pos' + i]!,
    hits: p['hits' + i]!,
    trim: p['trim' + i]!,
    decay: p['decay' + i]!,
  }
}
function step(p: Patch, score: Score, n: number) {
  const i = n % 8
  const { x, y } = point(p, score, n)
  const pick = p['pick' + i]!
  const random = p.seed! * 211 + n * 7
  const mutate = !p['lock' + i] && noise(random) < p.mutate! / 100
  const open = Boolean(p['gate' + i])
  const gate = open && !(mutate && noise(random + 1) < 0.21)
  const slice =
    pick >= 5
      ? pin(p, pick - 5)
      : {
          bank: pick ? pick - 1 : p.source!,
          pos: mutate ? Math.round(noise(random + 2) * 100) : x,
          hits: mutate ? 1 + Math.floor(noise(random + 3) * 4) : p['loop' + i]! || roll(y),
          trim: p['start' + i]!,
          decay: p.tail!,
        }
  return { ...slice, gate, level: p['level' + i]!, cut: p['cut' + i]!, mutate }
}
const mode = 'shardpad'
const eventLimit = 512
function spread(hits: Hit[], count: number) {
  if (hits.length <= count) return hits
  if (count === 1) return [hits[Math.floor(hits.length / 2)]!]
  return Array.from({ length: count }, (_, i) => hits[Math.round((i * (hits.length - 1)) / (count - 1))]!)
}
function process(p: Patch, score: Score) {
  const notes: Hit[] = []
  const div = divisions[p.division!]!
  function burst(
    at: number,
    span: number,
    n: number,
    count: number,
    level: number,
    key: number,
    velocity: number,
  ) {
    const gap = span / count
    for (let i = 0; i < count; i++) {
      const start = at + i * gap
      if (start >= score.length || level === 0) break
      notes.push({
        at: start,
        length: Math.min(gap, score.length - start),
        note: key,
        velocity: Math.max(1, Math.round(((velocity * level) / 100) * 0.84 ** i)),
        lane: n,
        articulation: mode + i,
      })
    }
  }
  if (p.trigger) {
    for (const h of score.notes) {
      const slot = h.note % 4
      burst(h.at, Math.min(h.length, div), slot, pin(p, slot).hits, 100, h.note, h.velocity)
    }
  } else {
    for (let n = 0; n * div < score.length && n < eventLimit; n++) {
      const s = step(p, score, n)
      if (!s.gate) continue
      const at = n * div
      const played = score.notes.findLast(h => h.at <= at && h.at + h.length > at)
      burst(at, div, n, s.hits, s.level, played?.note ?? 60, played?.velocity ?? 112)
    }
  }
  notes.sort((a, b) => a.at - b.at)
  if (notes.length <= eventLimit) return { notes }
  // Reserve the original attacks. Thin only the rolls across the entire pass,
  // keeping each retained hit's timing, decay and mirror direction intact.
  const attacks = notes.filter(hit => hit.articulation === mode + '0')
  if (attacks.length >= eventLimit) return { notes: spread(attacks, eventLimit) }
  const repeats = notes.filter(hit => hit.articulation !== mode + '0')
  const kept = attacks.concat(spread(repeats, eventLimit - attacks.length))
  return { notes: kept.sort((a, b) => a.at - b.at) }
}

// An eight-strike strip. The same function draws the scope and fills only the
// strips requested by the current render. Each strike excites a different body.
const rate = 24000
const frames = 5760
const ratios = [1, 3.75, 1.52, 7.8, 1.12, 2.02, 5.15, 2.84]
function strike(bank: number, at: number) {
  const i = Math.floor(at / frames)
  const t = (at % frames) / rate
  const pitch = ratios[i]!
  const haze = noise(1 + at + bank * 85031) * 2 - 1
  const tap = haze * Math.exp(-t * 420)
  const s = Math.sin,
    e = Math.exp
  const phase = turn * (52 * pitch * t + (1.22 + 0.12 * i) * (1 - e(-t * 120)))
  if (bank === 0) {
    const shell = 0.76 * s(phase + 0.31 * s(phase * 2.67) * e(-t * 52)) * e(-t * (13 + 2 * i))
    return shell + (0.06 + 0.09 * (i % 4)) * haze * e(-t * 32) + 0.31 * tap
  }
  if (bank === 1) {
    const snap = t % (0.007 + 0.001 * i)
    const brush = haze * (0.19 + 0.7 * e(-snap * 390)) * e(-t * 21)
    return brush + 0.36 * s(phase * 2.31) * e(-t * 17) + 0.21 * s(phase * 4.16) * e(-t * 43) + 0.23 * tap
  }
  if (bank === 2) {
    const tines = phase * 3.03
    return (
      (0.36 * s(tines) + 0.31 * s(tines * 1.483) + 0.19 * s(tines * 2.171)) * e(-t * (9 + 2 * (i % 3))) +
      0.29 * tap
    )
  }
  const pipe = turn * t * pitch * 72
  return (
    0.71 * s(pipe + 3.2 * e(-t * 19) * s(pipe * 1.96)) * e(-t * 11) +
    0.17 * s(pipe * 2.008) * e(-t * 9) +
    0.17 * tap
  )
}
type Tape = Source & { marks: number[] }
function strip(bank: number): Tape {
  const left = Float32Array.from({ length: frames * 8 }, (_, i) => strike(bank, i))
  return { id: voices[bank]!, rate, left, right: left, marks: slots.map(i => i * frames) }
}
// Ignore sustained energy and transient ripples immediately after an attack.
// Keep a single isolated impulse intact. Flat envelopes get uniform slices.
function detect(source: Source) {
  const end = Math.min(source.left.length, source.right.length)
  const window = Math.max(1, Math.round(source.rate * 0.004))
  const marks: number[] = []
  let prev = 0
  for (let j = 0; j < end; j += window) {
    let power = 0
    for (let k = j; k < Math.min(end, j + window); k++) {
      power += source.left[k]! ** 2 + source.right[k]! ** 2
    }
    power /= window
    if (power > Math.max(1e-7, prev * 3.2) && (marks.length === 0 || j - marks.at(-1)! > window * 7)) {
      let attack = j
      while (
        attack < Math.min(end, j + window) - 1 &&
        source.left[attack]! ** 2 + source.right[attack]! ** 2 < power * 0.05
      )
        attack++
      marks.push(attack)
    }
    prev = 0.67 * prev + 0.33 * power
  }
  if (marks.length === 1 && marks[0]! < window && prev > 0.00001) marks.length = 0
  if (!marks.length) return slots.slice(0, end).map(i => Math.floor((i * end) / Math.min(end, 8)))
  return marks
}
function nearest(marks: number[], percent: number) {
  const goal = marks[0]! + ((marks.at(-1)! - marks[0]!) * percent) / 100
  let idx = 0
  while (idx < marks.length - 1 && (marks[idx]! + marks[idx + 1]!) / 2 <= goal) idx++
  return idx
}
function modulation(shape: number, phase: number) {
  const cycle = phase % 1
  if (shape === 1) return Math.sin(turn * cycle)
  if (shape === 2) return 1 - 4 * Math.abs(cycle - 0.5)
  if (shape === 3) return cycle < 0.5 ? 1 : -1
  if (shape === 4) return 1 - 2 * cycle
  return 0
}
function render(p: Patch, frame: AudioFrame) {
  const { left, right, rate, tempo } = frame
  const tick = (rate * 15) / tempo
  const notes = frame.scheduled ? frame.notes : process(p, frame).notes
  const pool = new Map<number, Tape | null>()
  const filterQ = 0.54 + 4.8 * (p.res! / 100) ** 2
  const drive = 1 + p.drive! * 0.044
  const master = (p.output! * 0.007) / Math.sqrt(drive)
  left.fill(0)
  right.fill(0)
  if (!master) return
  for (const [voice, hit] of notes.slice(0, eventLimit).entries()) {
    const marked = hit.articulation?.startsWith(mode)
    const n = marked && hit.lane !== undefined ? hit.lane : Math.floor(hit.at / divisions[p.division!]!)
    const rep = marked ? Number(hit.articulation!.slice(mode.length)) : 0
    const s = p.trigger ? { ...pin(p, marked ? n % 4 : hit.note % 4), cut: 94 } : step(p, frame, n)
    if (!pool.has(s.bank)) {
      const source = frame.sources.find(o => o.id === 'pad-' + (s.bank - 3))
      pool.set(s.bank, s.bank < 4 ? strip(s.bank) : source ? { ...source, marks: detect(source) } : null)
    }
    const tape = pool.get(s.bank)
    if (!tape?.marks.length) continue
    const slice = nearest(tape.marks, s.pos)
    const end = tape.marks[slice + 1] ?? Math.min(tape.left.length, tape.right.length)
    const pos = tape.marks[slice]!
    const start = pos + Math.floor(((end - pos) * s.trim) / 100)
    const size = end - start
    const offset = Math.round(hit.at * tick)
    // Keep at most eight active voices in a dense MIDI passage.
    const steal = notes[voice + 8]
    const stop = steal ? Math.min(left.length, Math.round(steal.at * tick)) : left.length
    const duration = Math.min(stop - offset, Math.round((hit.length * tick * s.decay) / 100))
    if (size <= 0 || duration <= 0) continue
    const backwards = p.reverse === 1 || (p.reverse === 2 && rep % 2)
    const manual = p.pitch! & 1 ? p.coarse! + p.fine! / 100 : 0
    const key = p.pitch! & 2 ? ((hit.note - 60) * p.sensitivity!) / 100 : 0
    const base = (tape.rate / rate) * (frame.root / 440) * 2 ** ((manual + key) / 12)
    const phase0 = p.reset ? 0 : hit.at
    const cycle = cycles[p.period!]!
    const pan = Math.sin((slice + rep * 1.55) * 1.833) * p.width! * 0.009
    const gain = hit.velocity / 127
    const gl = gain * Math.sqrt(1 - pan),
      gr = gain * Math.sqrt(1 + pan)
    // Resonant two-pole low pass, restarted with each cut. Both channels
    // keep separate delay elements, even on hard-panned sampler material.
    const w = turn * Math.min(0.44, (165 * 100 ** (s.cut / 100)) / rate)
    const c = Math.cos(w),
      scale = 1 / (1 + Math.sin(w) / (2 * filterQ))
    const b = ((1 - c) * scale) / 2,
      a = 2 * c * scale,
      d = 1 - 2 * scale
    let l1 = 0,
      l2 = 0,
      r1 = 0,
      r2 = 0,
      head = 0
    const sample = (buf: Float32Array, k: number) => {
      if (k < 0 || k >= size) return 0
      const idx = backwards ? Math.max(start, end - 1 - k) : start + k
      const floor = Math.floor(idx)
      const x = buf[floor]!
      return x + ((buf[Math.min(end - 1, floor + 1)] ?? x) - x) * (idx - floor)
    }
    // Two overlapping playback heads in fit mode. Their anchors move at
    // the gate rate. Within a grain the increment follows pitch alone.
    const hop = Math.max(1, Math.round(rate * 0.016))
    let oldHead = 0,
      newHead = 0
    for (let i = 0; i < duration; i++) {
      const inc = base * 2 ** ((p.depth! * modulation(p.shape!, (phase0 + i / tick) / cycle)) / 12)
      let l = 0,
        r = 0
      if (p.fit) {
        if (i % hop === 0) {
          oldHead = newHead
          newHead = (i * size) / duration
        }
        const mix = (i % hop) / hop
        l = sample(tape.left, oldHead) * (1 - mix) + sample(tape.left, newHead) * mix
        r = sample(tape.right, oldHead) * (1 - mix) + sample(tape.right, newHead) * mix
        oldHead += inc
        newHead += inc
      } else {
        if (head >= size) break
        const release = clamp((size - head) / (tape.rate * 0.002), 1)
        l = sample(tape.left, head) * release
        r = sample(tape.right, head) * release
      }
      head += inc
      const yl = b * l + l1,
        yr = b * r + r1
      l1 = 2 * b * l + a * yl + l2
      r1 = 2 * b * r + a * yr + r2
      l2 = b * l + d * yl
      r2 = b * r + d * yr
      const env = Math.min(1, (i + 1) / (0.00054 * rate), (duration - i) / (0.002 * rate))
      left[offset + i] = left[offset + i]! + gl * yl * env
      right[offset + i] = right[offset + i]! + gr * yr * env
    }
  }
  for (let i = 0; i < left.length; i++) {
    left[i] = master * Math.tanh(drive * left[i]!)
    right[i] = master * Math.tanh(drive * right[i]!)
  }
}

// A drag is one patch operation. A stopped trace is resampled by travelled
// distance, a running trace is quantized against the transport (including wrap).
type Point = { x: number; y: number; at: number }
function write(p: Patch, delta: Patch, n: number, x: number, y: number) {
  for (const a of ['x', 'y']) {
    const idx = axis(p, a, n)
    if (!p['lock' + idx]) delta[a + idx] = a === 'x' ? x : y
  }
}
function gesture(state: Face, path: Point[]) {
  const p = state.patch
  const last = path.at(-1)!
  if (!p.trace) return { padX: last.x, padY: last.y, xPlay: 0, yPlay: 0 }
  const patch: Patch = { xPlay: 1, yPlay: 1 }
  const div = divisions[p.division!]!
  if (path[0]!.at < 0) {
    let length = 0
    const distances = path.map((pt, i) => {
      if (i) length += Math.hypot(pt.x - path[i - 1]!.x, pt.y - path[i - 1]!.y)
      return length
    })
    if (!length) write(p, patch, p.cursor! - 1, last.x, last.y)
    else {
      let j = 1
      for (const i of slots) {
        const d = (length * i) / 7
        while (j < path.length - 1 && distances[j]! < d) j++
        const a = path[j - 1]!,
          b = path[j]!
        const mix = (d - distances[j - 1]!) / (distances[j]! - distances[j - 1]! || 1)
        write(p, patch, i, Math.round(a.x + mix * (b.x - a.x)), Math.round(a.y + mix * (b.y - a.y)))
      }
    }
  } else {
    let prev = -1
    for (const pt of path) {
      if (pt.at < 0) break
      const n = Math.floor(pt.at / div)
      if (prev >= 0) {
        const end = n < prev ? Math.ceil(state.length / div) + n : n
        for (let i = prev + 1; i < end; i++) write(p, patch, i % Math.ceil(state.length / div), pt.x, pt.y)
      }
      write(p, patch, n, pt.x, pt.y)
      prev = n
    }
  }
  return patch
}

function face(state: Face) {
  const { html, svg, patch: p, change, now, tick } = state
  const division = divisions[p.division!]!
  const active = (now?.() ?? tick) >= 0
  const n = active ? Math.floor(tick / division) : p.cursor! - 1
  const cursor = n % 8
  const current = step(p, state, n)
  const xy = point(p, state, n)
  const path = slots.map(i => point(p, state, Math.floor(n / 8) * 8 + i))
  const selection = (key: string) => {
    const f = dials.find(d => d.key === key)!
    return html`<select aria-label=${'Shard Pad ' + f.label} title=${f.label}
      @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${f.choices!.map((v, i) => html`<option value=${i} ?selected=${p[key] === i}>${v}</option>`)}
    </select>`
  }
  const press = (label: string, text: string, run: () => void, lit?: boolean) =>
    lit === undefined
      ? html`<button type="button" title=${label} aria-label=${label} @click=${run}>${text}</button>`
      : html`<button type="button" title=${label} aria-label=${label} aria-pressed=${String(lit)} @click=${run}>${text}</button>`
  const toggle = (key: string, label: string, text: string) =>
    press(label, text, () => change({ [key]: 1 - p[key]! }), !!p[key])
  const editPoint = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return
    const node = event.currentTarget as HTMLElement
    const rect = node.getBoundingClientRect()
    const trace: Point[] = []
    const move = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return
      const x = Math.round(clamp((100 * (e.clientX - rect.left)) / rect.width))
      const y = Math.round(clamp((100 * (rect.bottom - e.clientY)) / rect.height))
      node.style.setProperty('--sx', x + '%')
      node.style.setProperty('--sy', 100 - y + '%')
      const next = { x, y, at: now?.() ?? -1 }
      if (trace.length < 2048) trace.push(next)
      else trace[2047] = next
    }
    const finish = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerup', finish)
      node.removeEventListener('lostpointercapture', finish)
      node.removeEventListener('pointercancel', finish)
      if (e.type === 'pointerup') move(e)
      node.style.removeProperty('--sx')
      node.style.removeProperty('--sy')
      if (e.type === 'pointerup') change(gesture(state, trace), p)
    }
    node.setPointerCapture(event.pointerId)
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerup', finish)
    node.addEventListener('pointercancel', finish)
    node.addEventListener('lostpointercapture', finish)
    move(event)
  }
  const arrow = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 1 : 5
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
    const dy = e.key === 'ArrowDown' ? -step : e.key === 'ArrowUp' ? step : 0
    if (!dx && !dy) return
    e.preventDefault()
    e.stopPropagation()
    change(gesture(state, [{ x: clamp(xy.x + dx), y: clamp(xy.y + dy), at: now?.() ?? -1 }]))
  }
  const field = (a: string) => {
    const other = a === 'x' ? 'y' : 'x'
    const label = a.toUpperCase()
    const transfer = (copy: boolean) => {
      const delta: Patch = {}
      for (const i of slots) if (!p['lock' + i]) delta[(copy ? other : a) + i] = copy ? p[a + i]! : 0
      change(delta)
    }
    return html`<div class="sp-axis">
      ${toggle(a + 'Play', 'Play ' + label + ' path', label + ' ' + (p[a + 'Play'] ? 'On' : 'Off'))}
      <label>Len <select aria-label=${label + ' length'}
       @change=${(e: Event) => change({ [a + 'Length']: Number((e.currentTarget as HTMLSelectElement).value) })}>
       ${slots.map(i => html`<option value=${i + 1} ?selected=${p[a + 'Length'] === i + 1}>${i + 1}</option>`)}
      </select></label>
      ${selection(a + 'Speed')} ${selection(a + 'Way')}
      ${press('Copy ' + label + ' to ' + other.toUpperCase(), 'Copy', () => transfer(true))}
      ${press('Clear ' + label, 'Clear', () => transfer(false))}
    </div>`
  }
  const cell = (row: (typeof rows)[number], i: number) => {
    const key = row.id + i
    const value = p[key]!
    const xyRow = row.id === 'x' || row.id === 'y'
    const locked = xyRow && p['lock' + i] !== 0
    const play = xyRow ? p[row.id + 'Play'] && i === axis(p, row.id, n) : i === cursor
    const pick = row.id === 'pick'
    const binary = row.max === 1
    const show = pick
      ? ['•', '1', '2', '3', '4', 'A', 'B', 'C', 'D'][value]
      : row.id === 'gate'
        ? value
          ? '●'
          : '–'
        : row.id === 'lock'
          ? value
            ? '◆'
            : '◇'
          : row.id === 'loop'
            ? value
              ? value + '×'
              : 'Y'
            : value
    const desc = pick
      ? ['Source', ...voices, ...pins.map(s => 'Pin ' + s)][value]
      : binary
        ? value
          ? 'On'
          : 'Off'
        : row.id === 'loop' && !value
          ? 'Follow Y'
          : value
    const name = row.title + ' step ' + (i + 1) + ' · ' + desc
    const set = (v: number) => change({ [key]: v, cursor: i + 1 })
    if (row.max <= 8)
      return html`<button type="button" title=${name} aria-label=${name}
       class=${(play ? 'sp-mark ' : '') + (binary && value ? 'sp-led' : pick && value >= 5 ? 'sp-pin' : '')}
       @click=${(e: MouseEvent) => set((value + (e.shiftKey ? row.max : 1)) % (row.max + 1))}>${show}</button>`
    return html`<div class=${'sp-fader' + (play ? ' sp-mark' : '') + (locked ? ' sp-hold' : '')}
      style=${'--fill:' + (100 * value) / row.max + '%'} title=${name}>
      <input type="range" min="0" max=${row.max} .value=${String(value)} ?disabled=${locked}
        aria-label=${row.title + ' step ' + (i + 1)}
        @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}>
      ${value}</div>`
  }
  const rowPanel = p.view
    ? null
    : html`<div class="sp-grid">
    <b>Step</b>${slots.map(i => press('Edit step ' + (i + 1), String(i + 1), () => change({ cursor: i + 1 }), i === cursor))}
    ${rows.map(row => html`<b>${row.title}</b>${slots.map(i => cell(row, i))}`)}
  </div>`
  const bank = current.bank
  const index = nearest(slots, current.pos)
  const scope =
    bank < 4
      ? Array.from({ length: 256 }, (_, i) => {
          const at = (i * frames) / 32
          let peak = 0
          for (let j = 0; j < frames / 32; j += 19) peak = Math.max(peak, Math.abs(strike(bank, at + j)))
          const h = Math.min(23, peak * 24)
          return 'M' + i + ' ' + (24 - h).toFixed(1) + 'v' + (h * 2).toFixed(1)
        }).join('')
      : ''
  const choosePin = (i: number) => {
    if (p.store)
      change({
        ['bank' + i]: bank,
        ['pos' + i]: current.pos,
        ['hits' + i]: current.hits,
        ['trim' + i]: current.trim,
        ['decay' + i]: current.decay,
        store: 0,
      })
    else change({ ['pick' + cursor]: 5 + i, ['gate' + cursor]: 1, trigger: 0 })
  }
  const slider = (
    key: string,
    label: string,
  ) => html`<label class="sp-track">${label} <output>${p[key]}%</output>
    <input type="range" aria-label=${label} min=${key === 'tail' ? 5 : 0} max="100" .value=${String(p[key])}
       @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
  </label>`
  return html`<style>
.shardpad {
  --led:#c2ffb6; --lamp:#ffb48c; --dark:#100e12;
  position:relative; isolation:isolate; border:1px solid #170a0f; border-radius:15px;
  padding:clamp(8px,1.5cqi,16px); display:grid; gap:10px;
  font:600 12px/1.2 system-ui,sans-serif; color:#ffe6d3;
  background:
    radial-gradient(ellipse at 0 0,#fc9264aa,transparent 25%),
    radial-gradient(ellipse at 100% 90%,#df403875,transparent 32%),
    repeating-linear-gradient(4deg,#efffff0b 0 1px,transparent 1px 3px),
    linear-gradient(125deg,#420f18,#882633 14%,#4a141f 35%,#2b121b 60%,#7a2331 85%,#37101d);
  box-shadow:inset 0 2px #ffb09999,inset 0 -3px #180811cc, inset 3px 0 5px #fc937973,
    inset -4px 0 6px #16060c,0 2px 6px #10070b9e;
}
.shardpad::before,.shardpad::after {
  content:''; pointer-events:none; position:absolute; z-index:2; inset:5px 7px auto; height:6px;
  background:radial-gradient(circle at 3px 3px,#fffbd8,#f86 1px,#fa4726 2px,#270912 3px,transparent 3px),
    radial-gradient(circle at calc(100% - 3px) 3px,#fffbd8,#f86 1px,#fa4726 2px,#270912 3px,transparent 3px);
  filter:drop-shadow(0 0 4px #ff6925);
}
.shardpad::after {top:auto; bottom:5px}
.shardpad * {min-width:0; box-sizing:border-box}
.shardpad :is(button,select) {
  background:linear-gradient(#524a4a 0%,#352e31 42%,#211c21 48%,#272328);
  font:650 12px/1.1 system-ui,sans-serif; color:#ffead9;
  min-height:31px; padding:3px 6px; border-radius:4px; border:1px solid #140c11;
  box-shadow:inset 0 1px #ffe5c670,0 1px 2px #000b,0 2px #ffbab52a;
}
.shardpad select {padding:3px 2px; background:#201d21;color:#f7eabf}
.shardpad button:hover,.shardpad select:hover {border-color:var(--lamp); color:white}
.shardpad button[aria-pressed=true] {
  color:#132320; background:linear-gradient(#e4ffcc,#a9ed9a 45%,#76ce8e 62%,#9ce7a9);
  text-shadow:0 1px #fff5;box-shadow:inset 0 1px #fff8,0 0 7px #a1ff8266;
}
.shardpad button:active {transform:translateY(1px)}
.shardpad .sp-rail,.shardpad .sp-foot,.shardpad .sp-axis {
  display:flex; align-items:center; flex-wrap:wrap; gap:5px; padding:4px;
}
.shardpad .sp-rail {padding:5px 7px 0; text-shadow:0 1px #311}
.shardpad .sp-rail label,.shardpad .sp-axis label {display:flex; align-items:center; gap:4px}
.shardpad .sp-rail label {flex:1 1 105px}
.shardpad .sp-rail select {flex:1 1 64px}
.shardpad .sp-rail button {flex:0.4 1 65px}
.shardpad .sp-split {display:grid; gap:10px;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)}
.shardpad .sp-split.sp-live {grid-template-columns:1fr}
.shardpad .sp-left {display:flex;flex-direction:column; gap:6px; min-width:0}
.shardpad .sp-glass {
  flex:1; display:flex; flex-direction:column; min-width:0; padding:9px 10px 7px;
  font:700 12px/1.1 ui-monospace,monospace; letter-spacing:.04em;
  color:var(--led); text-shadow:0 0 6px #41ff96a1;
  border:4px solid #281516; border-color:#140e12 #5a4544 #977772 #493434; border-radius:13px;
  background:linear-gradient(165deg,#2a453b,#0e201e 28%,#061514 65%,#142621);
  box-shadow:0 0 0 2px #2d070f,0 2px #f5999288,inset 0 0 10px 3px #000b;
}
.shardpad .sp-read,.shardpad .sp-caption {display:flex;gap:6px;align-items:center;justify-content:space-between}
.shardpad .sp-read strong {text-transform:uppercase;letter-spacing:.12em;font-size:13px}
.shardpad .sp-read em {font:700 15px/1 monospace;color:var(--lamp);text-shadow:0 0 6px #ff683c7a}
.shardpad .sp-caption {letter-spacing:0;font-size:11px;padding-top:8px}
.shardpad .sp-scope,.shardpad .sp-missing {display:block;width:100%;height:46px;margin:5px 0 7px}
.shardpad .sp-missing {display:grid;place-content:center;color:var(--lamp)}
.shardpad .sp-xy {
  position:relative; flex:auto; cursor:crosshair; min-height:clamp(160px,26cqi,256px);
  touch-action:none;user-select:none;outline:1px solid #72bca066;
  background:linear-gradient(120deg,#2b63517d,transparent 50%),
    linear-gradient(160deg,#052522e8,#0a2922cf),var(--cascade) center 55%/cover,#0b261e;
  box-shadow:inset 0 0 14px #00100d;
}
.shardpad .sp-xy::before {
  content:'';position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(90deg,#96ffc73b 1px,transparent 1px) 0 0/14.2857% 100%,
    linear-gradient(#96ffc73b 1px,transparent 1px) 0 0/100% 25%,
    repeating-linear-gradient(#0002 0 1px,transparent 1px 3px);
}
.shardpad .sp-xy:focus-visible {outline:2px solid var(--lamp)}
.shardpad .sp-xy svg {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.shardpad .sp-head {
  position:absolute; pointer-events:none; left:var(--sx,var(--x));top:var(--sy,var(--y));
  width:16px;height:16px;transform:translate(-50%,-50%);border-radius:100%;
  border:2px solid #ffddad;background:radial-gradient(#fffcca 1px,#ff7948 2px,#f83c2677 4px,#73101c66 5px);
  box-shadow:0 0 9px #ff6f39,0 0 0 2px #351301aa;
}
.shardpad .sp-head::before,.shardpad .sp-head::after {content:'';position:absolute;background:#ffbb84}
.shardpad .sp-head::before {left:-7px;right:-7px;height:1px;top:6px}
.shardpad .sp-head::after {top:-7px;bottom:-7px;width:1px;left:6px}
.shardpad .sp-play,.shardpad .sp-pins {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.shardpad .sp-play button:nth-child(n+3)[aria-pressed=true] {background:linear-gradient(#ffe7cd,#ff9981 44%,#fb624c 58%,#fb9876);color:#341310}
.shardpad .sp-pins button {padding:4px; min-height:52px; border-radius:5px 5px 8px 8px;
  background:linear-gradient(145deg,#855955,#552d35 50%,#341c26);box-shadow:inset 0 2px #ffddbf50,inset 0 -3px #25091388,0 2px #14090b}
.shardpad .sp-pins b {font:900 16px/1 ui-monospace,monospace}
.shardpad .sp-pins small {display:block;font:600 11px/1.25 system-ui;padding-top:2px}
.shardpad .sp-right,.shardpad .sp-foot {padding:6px;border-radius:8px;background:#1c181cd9;border:1px solid #32131b;box-shadow:inset 0 3px 6px #100a0d,0 1px #f6998266}
.shardpad .sp-right {display:flex;flex-direction:column;gap:5px}
.shardpad .sp-grid {display:grid;grid-template-columns:46px repeat(8,minmax(0,1fr));gap:3px;flex:1}
.shardpad .sp-grid b {align-self:center;padding-left:1px;font:650 11px/1 system-ui,sans-serif;color:#fddcc4}
.shardpad .sp-grid button,.shardpad .sp-fader {
  min-height:32px; padding:0; font:700 12px/1 monospace; border-radius:3px; color:#d6c4b9;
}
.shardpad .sp-grid button[aria-pressed=true] {color:#172417}
.shardpad .sp-grid button.sp-led {background:linear-gradient(#ffdcc1,#fda377 46%,#d77058 50%,#e2927b);color:#441c23;box-shadow:0 0 5px #e672355e}
.shardpad .sp-grid button.sp-pin {color:var(--led)}
.shardpad .sp-fader {
  position:relative;display:grid; place-items:center; color:#e0ffe5; text-shadow:0 1px 2px #000,0 0 2px #071913;
  background:linear-gradient(to top,#2c664f 0 var(--fill),#9fecbd var(--fill) calc(var(--fill) + 2px),#0e201d calc(var(--fill) + 2px));
  box-shadow:inset 0 0 0 1px #0b110f,0 1px #cefff427;
}
.shardpad .sp-grid .sp-mark {outline:1px solid var(--led);outline-offset:-1px;color:white}
.shardpad .sp-grid .sp-hold {filter:sepia(.9)}
.shardpad .sp-fader input {
  cursor:ns-resize; opacity:0; position:absolute; inset:0; margin:0; width:100%; min-width:0; height:100%;
  writing-mode:vertical-lr;direction:rtl; touch-action:none;
}
.shardpad .sp-grid .sp-fader:focus-within {outline:2px solid #ffc888;z-index:2}
.shardpad .sp-axis {padding:0;gap:3px}
.shardpad .sp-axis>* {flex:1 0 auto}
.shardpad .sp-axis :is(select,button) {padding:3px;font-size:11px}
.shardpad .sp-foot {padding:8px;gap:8px}
.shardpad .sp-track {flex:1 1 106px;display:grid;grid-template-columns:1fr auto;gap:4px; font-size:11px}
.shardpad .sp-track output {font:600 11px monospace;color:var(--led)}
.shardpad .sp-track input {width:100%;margin:0;grid-column:1/-1;accent-color:#ff996c;cursor:ew-resize}
.shardpad .sp-foot :is(select,button) {flex:1 1 86px}
@container (width < 660px) {
  .shardpad .sp-split {grid-template-columns:1fr}
  .shardpad .sp-grid {gap:2px;grid-template-columns:38px repeat(8,minmax(0,1fr))}
  .shardpad .sp-grid button,.shardpad .sp-fader {font-size:11px}
  .shardpad .sp-grid b {font-size:11px}
  .shardpad .sp-foot {gap:7px}
}
@container (width < 380px) {
  .shardpad .sp-right {padding:4px}
  .shardpad .sp-axis {display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
  .shardpad .sp-axis label select {flex:1}
  .shardpad .sp-pins button,.shardpad .sp-play button {padding:2px}
  .shardpad .sp-rail {display:grid;grid-template-columns:1fr 1fr}
  .shardpad .sp-foot {display:grid;grid-template-columns:1fr 1fr}
}
</style>
  <div class="shardpad">
    <div class="sp-rail">
      <label>Take ${selection('source')}</label>
      <label>Grid ${selection('division')}</label>
      ${selection('trigger')}
      ${press('Switch panel', p.view ? 'Edit' : 'Perform', () => change({ view: 1 - p.view! }), !!p.view)}
    </div>
    <div class=${p.view ? 'sp-split sp-live' : 'sp-split'}>
      <div class="sp-left">
        <div class="sp-glass">
          <div class="sp-read">
            <strong>${sources[bank]}</strong>
            <span>${bank < 4 ? 'CUT 0' + (index + 1) : 'X ' + current.pos + '%'}</span>
            <em>${current.hits}×</em>
          </div>
          ${
            bank < 4
              ? html`<svg class="sp-scope" viewBox="0 0 256 48" preserveAspectRatio="none" role="img"
            aria-label=${sources[bank] + ' waveform · slice ' + (index + 1)}>
            <rect x=${index * 32} width="32" height="48" fill="#235749"></rect>
            <path d=${scope} fill="none" stroke="#93ffcf" stroke-width=".8"></path>
            <path d=${'M' + (index * 32 + 0.32 * current.trim) + ' 0v48'} stroke="#ffab89" stroke-width="1.6"></path>
          </svg>`
              : html`<div class="sp-missing">Sampler · empty pads are silent</div>`
          }
          <div class="sp-xy" role="group" tabindex="0"
            aria-label=${'X onset ' + xy.x + '%, Y repeats ' + roll(xy.y) + '. Arrow keys adjust position.'}
            @pointerdown=${editPoint} @keydown=${arrow}>
            <svg viewBox="0 0 320 180" preserveAspectRatio="none" aria-hidden="true">
              <g fill="none" stroke="#8dd7b5" opacity=".33" stroke-width=".8">
              ${Array.from({ length: 17 }, (_, i) => svg`<path d=${'M' + (318 - i * 2) + ' ' + (21 + i * 0.8) + ' Q' + (205 + i * 4) + ' ' + (6 + i) + ' ' + (208 + i * 3) + ' ' + (65 + i * 1.5) + ' T' + (168 + i * 3) + ' ' + (139 + i * 0.35) + ' q-6 5 -25 6 l-45 8'}></path>`)}
              ${Array.from({ length: 6 }, (_, i) => svg`<ellipse cx="194" cy="149" rx=${30 + 16 * i} ry=${2 + 2 * i}></ellipse>`)}
              </g>
              <polyline points=${path.map(q => 3.2 * q.x + ',' + (180 - 1.8 * q.y)).join(' ')}
                stroke="#e0ffae" stroke-width="1.55" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"></polyline>
              ${path.map(
                (q, i) => svg`<rect x=${q.x * 3.2 - 2.75} y=${177.25 - 1.8 * q.y} width="5.5" height="5.5"
                fill=${p['lock' + i] ? '#ff9975' : '#dcffc1'} stroke="#142c20"></rect>`,
              )}
            </svg>
            <i class="sp-head" style=${'--x:' + xy.x + '%;--y:' + (100 - xy.y) + '%'}></i>
          </div>
          <div class="sp-caption"><span>X · Onset ${xy.x}%</span><span>Y · Roll ${roll(xy.y)}×</span></div>
        </div>
        <div class="sp-play">
          ${press('Use live pad', 'Live', () => change({ xPlay: 0, yPlay: 0, trace: 0, padX: xy.x, padY: xy.y }), !p.xPlay && !p.yPlay)}
          ${press('Replay both axes', 'Path', () => change({ xPlay: 1, yPlay: 1, trace: 0 }), !!(p.xPlay && p.yPlay && !p.trace))}
          ${press('Write gesture', 'Trace', () => change({ trace: 1 - p.trace!, xPlay: 1, yPlay: 1 }), !!p.trace)}
          ${toggle('store', 'Store current slice on next pin', 'Store')}
        </div>
        <div class="sp-pins">${pins.map((name, i) => {
          const q = pin(p, i)
          const label =
            (p.store ? 'Store on ' : 'Place ') + name + (p.store ? '' : ' on step ' + (cursor + 1))
          return html`<button type="button" aria-label=${label} title=${label + ' · ' + sources[q.bank] + ' ' + q.pos + '% · ' + q.hits + '×'}
           aria-pressed=${String(p['pick' + cursor] === i + 5)} @click=${() => choosePin(i)}>
           <b>${name}</b> ${q.hits}×<small>${sources[q.bank]}</small>
          </button>`
        })}</div>
      </div>
      ${p.view ? null : html`<div class="sp-right">${rowPanel}${field('x')}${field('y')}</div>`}
    </div>
    <div class="sp-foot">
      ${slider('tail', 'Tail')}${slider('res', 'Resonance')}${slider('mutate', 'Mutation')}
      ${press('Change mutation seed', 'Seed ' + p.seed, () => change({ seed: (p.seed! % 999) + 1 }))}
      ${selection('fit')}${selection('reverse')}
    </div>
  </div>`
}

export const device: Device = {
  id: 'shardpad',
  title: 'Shard Pad',
  kind: 'generator',
  surface: '#29141c',
  accent: '#a2ffbb',
  help: 'Drag X for a new attack and Y for repeats. Trace saves a path. Store captures the current cut on A–D. Tap a pin to place it on a step, or play the four pins from MIDI notes 60–63.',
  dials,
  presets,
  process,
  render,
  face,
}
