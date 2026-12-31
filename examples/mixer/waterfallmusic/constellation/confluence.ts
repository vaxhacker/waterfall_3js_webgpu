import type { Dial, Frame, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import { bufferNotes } from '@waterfallmusic/sdk/constellation/voices'
import { preparedSample, sampleNames } from '@waterfallmusic/sdk/constellation/legowelt'

export const sources = ['Original strike', ...sampleNames]
export const columns = 8
export const rows = 6
export const anchors = ['A', 'B', 'C', 'D']
const cells = Array.from({ length: columns * rows }, (_, i) => i)
const rate = 16000
const length = 4096
const reference = 220
type Feature = { edge: number; breath: number; body: number }
type Slice = { id: number; card: number; feature: Feature; wave: number[] }

function noise(n: number) {
  const mixed = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  const hash = Math.imul(mixed ^ (mixed >>> 15), 0x846ca68b)
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296
}

// Synthesize one continuous source with varied, regularly spaced strikes.
// The reference frequency is the recorded sample key. The host supplies the playing pitch.
function makeTape() {
  const tape = new Float32Array(cells.length * length)
  for (const id of cells) {
    const offset = id * length
    const bright = noise(id + 43)
    const metal = noise(id + 64)
    const breath = noise(id + 122) ** 2
    const decay = 7 + 32 * noise(id + 911)
    const overtone = 2 + Math.floor(bright * 7)
    const attack = 180 + 950 * noise(id + 787)
    let peak = 0
    for (let i = 0; i < length; i++) {
      const t = i / rate
      const phase = t * 2 * Math.PI * reference
      const edge = Math.sin(phase * overtone + metal * 2 * Math.sin(phase * 2.29))
      const hit = Math.sin(phase) + 0.38 * Math.sin((1 + Math.floor(metal * 4)) * phase)
      const air = (noise(offset + i + 1) * 2 - 1) * breath * Math.exp(-t * 19)
      const level = (1 - Math.exp(-attack * t)) * Math.exp(-t * decay) * Math.min(1, (length - i) / 150)
      const sample = (hit + bright * edge * 1.4 + air) * level
      tape[offset + i] = sample
      peak = Math.max(peak, Math.abs(sample))
    }
    for (let i = offset; i < offset + length; i++) tape[i] = (tape[i] ?? 0) / peak
  }
  return tape
}

// Measure the rendered PCM, independent of the control values that created it.
// First and second differences emphasize upper partials and broad noise respectively.
function describe(tape: Float32Array, id: number, card = 0): Slice {
  const wave: number[] = []
  let power = 0,
    slope = 0,
    rough = 0,
    time = 0
  let last = 0,
    previous = 0,
    peak = 0
  for (let i = 0; i < length; i++) {
    const sample = tape[id * length + i] ?? 0
    power += sample ** 2
    slope += (sample - last) ** 2
    rough += (sample - 2 * last + previous) ** 2
    time += i * sample ** 2
    previous = last
    last = sample
    peak = Math.max(peak, Math.abs(sample))
    if (i % 32 === 31) {
      wave.push(peak)
      peak = 0
    }
  }
  const feature = {
    edge: power ? Math.min(1, Math.sqrt(slope / power) * 1.35) : 0,
    breath: slope ? Math.min(1, Math.sqrt(rough / slope) / 1.75) : 0,
    body: power ? Math.min(1, (time / (length * power)) * 3.7) : 0,
  }
  return { id, card, feature, wave }
}

// The same short mono window is measured, displayed and played. Prepared PCM
// stays read-only, and each source needs at most one window across all maps.
const cuts = new Map<number, { signal: Float32Array; slice: Slice; pitch: number }>()
function cut(card: number) {
  const found = cuts.get(card)
  if (found) return found
  const sample = preparedSample(card - 1)
  const signal = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const j = Math.floor((i * sample.rate) / rate)
    const next = Math.max(j + 1, Math.floor(((i + 1) * sample.rate) / rate))
    let sum = 0
    for (let k = j; k < next; k++) sum += sample.signal[k] ?? 0
    signal[i] = (sum / (next - j)) * Math.min(1, (length - i) / 64)
  }
  const pitch = 440 * 2 ** ((sample.root - 69) / 12)
  const entry = { signal, slice: describe(signal, 0, card), pitch }
  cuts.set(card, entry)
  return entry
}

function distance(a: Feature, b: Feature, shape: boolean) {
  return (a.edge - b.edge) ** 2 + (a.breath - b.breath) ** 2 + (a.body - b.body) ** 2 * (shape ? 7 : 0.4)
}
export function point(cell: number) {
  return { x: cell % columns, y: Math.floor(cell / columns) }
}

// A small deterministic self-organizing map. Contract the neighborhood as
// training progresses, then give each strike a unique, selectable home.
function initialWeights() {
  return cells.map(i => ({ edge: (i % columns) / (columns - 1), breath: 0.5, body: point(i).y / (rows - 1) }))
}
function train(weights: Feature[], slices: Slice[], shape: boolean, first: number, end: number) {
  for (let epoch = first; epoch < end; epoch++) {
    const reach = 3 * Math.exp(-epoch / 8) + 0.28
    for (const { feature } of slices) {
      let winner = 0,
        best = Infinity
      for (const [i, weight] of weights.entries()) {
        const error = distance(weight, feature, shape)
        if (error < best) {
          winner = i
          best = error
        }
      }
      const center = point(winner)
      for (const [i, weight] of weights.entries()) {
        const { x, y } = point(i)
        const delta = (x - center.x) ** 2 + (y - center.y) ** 2
        const pull = 0.38 * Math.exp(-delta / (2 * reach ** 2) - epoch / 11)
        weight.edge += (feature.edge - weight.edge) * pull
        weight.body += (feature.body - weight.body) * pull
        weight.breath += (feature.breath - weight.breath) * pull
      }
    }
  }
}
function assign(weights: Feature[], slices: Slice[], shape: boolean) {
  const pairs = weights.flatMap((w, cell) =>
    slices.map(slice => ({
      slice,
      cell,
      error: distance(w, slice.feature, shape),
    })),
  )
  pairs.sort((a, b) => a.error - b.error)
  const taken = new Set<number>()
  const map: Slice[] = []
  for (const { slice, cell } of pairs) {
    if (map[cell] || taken.has(slice.id)) continue
    map[cell] = slice
    taken.add(slice.id)
  }
  return map
}

export const initialPasses = 18
export const batch = 6
export const limit = 48
function build() {
  const tape = makeTape()
  const slices = cells.map(i => describe(tape, i))
  const timbre = initialWeights()
  const envelope = initialWeights()
  train(timbre, slices, false, 0, initialPasses)
  train(envelope, slices, true, 0, initialPasses)
  return {
    tape,
    slices,
    timbre,
    envelope,
    tone: assign(timbre, slices, false),
    shape: assign(envelope, slices, true),
  }
}

// Only immutable PCM and its analysis are shared. Cursors and voices belong to the host instance.
let cache: ReturnType<typeof build> | undefined
function library() {
  cache ??= build()
  return cache
}

// Store three normalized coordinates as one exact 48-bit integer per cell.
// The zero-pass sentinel keeps the original factory maps at full precision.
const radix = 65536
function pack(w: Feature) {
  const code = (v: number) => Math.round(v * (radix - 1))
  return code(w.edge) + radix * (code(w.breath) + radix * code(w.body))
}
function unpack(code: number): Feature {
  const value = (place: number) => (Math.floor(code / radix ** place) % radix) / (radix - 1)
  return { edge: value(0), breath: value(1), body: value(2) }
}
function memory(key: string, label: string, max: number): Dial {
  return { key, label, max, min: 0, step: 1, value: 0, legacyValue: 0, hidden: true }
}
const training = [
  memory('passes', 'Full training passes', limit),
  ...cells.flatMap(i => [
    memory('card' + i, 'Slice source ' + (i + 1), sources.length - 1),
    memory('timbre' + i, 'Timbre weight ' + (i + 1), radix ** 3 - 1),
    memory('envelope' + i, 'Envelope weight ' + (i + 1), radix ** 3 - 1),
  ]),
]

function restore(p: Patch) {
  const slices = library().slices.map(slice => {
    const card = p['card' + slice.id] ?? 0
    return card ? { ...cut(card).slice, id: slice.id } : slice
  })
  const timbre = cells.map(i => unpack(p['timbre' + i] ?? 0))
  const envelope = cells.map(i => unpack(p['envelope' + i] ?? 0))
  return {
    slices,
    timbre,
    envelope,
    tone: assign(timbre, slices, false),
    shape: assign(envelope, slices, true),
  }
}

// Cache only learned data. Host patches can be cloned or edited in place.
const recent: { values: number[]; model: ReturnType<typeof restore> }[] = []
function trained(p: Patch) {
  if (!p.passes) return library()
  const found = recent.find(entry => training.every(({ key }, i) => entry.values[i] === (p[key] ?? 0)))
  if (found) return found.model
  const model = restore(p)
  recent.unshift({ values: training.map(({ key }) => p[key] ?? 0), model })
  if (recent.length > 4) recent.pop()
  return model
}

export function trainMap(p: Patch, action: 'restart' | 'continue' | { card: number }) {
  const model = trained(p)
  const passes = p.passes || initialPasses
  const selected = anchors[p.edit ?? 0] ?? 'A'
  const layout = p.map ? model.shape : model.tone
  const original = layout[p[selected] ?? 0]!
  const patch: Patch = {}
  let examples = model.slices
  let first = action === 'restart' ? 0 : passes
  let end = Math.min(first + batch, limit)
  if (typeof action === 'object') {
    const { card } = action
    if (!Number.isInteger(card) || !sources[card]) throw RangeError('Unknown slice source')
    patch['card' + original.id] = card
    const replacement = card ? { ...cut(card).slice, id: original.id } : library().slices[original.id]!
    // A focused update sees only the changed example, using a contracted
    // neighborhood. It does not advance the full-corpus training schedule.
    examples = [replacement]
    first = initialPasses - batch
    end = initialPasses
  }
  if (first === end) return { patch, examples: [] }
  patch.passes = typeof action === 'object' ? passes : end
  const timbre = first ? model.timbre.map(w => ({ ...w })) : initialWeights()
  const envelope = first ? model.envelope.map(w => ({ ...w })) : initialWeights()
  train(timbre, examples, false, first, end)
  train(envelope, examples, true, first, end)
  for (const i of cells) {
    patch['timbre' + i] = pack(timbre[i]!)
    patch['envelope' + i] = pack(envelope[i]!)
  }
  if (typeof action === 'object') {
    const updated = trained({ ...p, ...patch })
    patch[selected] = (p.map ? updated.shape : updated.tone).findIndex(s => s.id === original.id)
  }
  return { patch, examples: examples.map(s => s.id) }
}

export function position(p: Patch, tick: number) {
  const { map = 0, mode = 1, speed = 1, edit = 0, leg = 4, radius = 1.4, seed = 13 } = p
  const corpus = trained(p)
  const layout = map ? corpus.shape : corpus.tone
  const interval = 2 ** speed
  const pulse = Math.floor(Math.max(0, tick) / interval)
  const route = anchors.map(key => point(p[key] ?? 0))
  const path = mode >= 2
  const index = path ? (mode === 2 ? Math.floor(pulse / leg) : pulse) % anchors.length : edit
  const a = route[index] ?? point(0)
  const b = route[(index + 1) % anchors.length] ?? a
  const t = mode === 2 ? (pulse % leg) / leg : 0
  const center = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
  const spread = mode === 0 ? 0 : radius
  const neighbors = cells.filter(i => {
    const { x, y } = point(i)
    return (center.x - x) ** 2 + (center.y - y) ** 2 <= spread ** 2
  })
  const pick = Math.floor(noise(seed * 65537 + pulse) * neighbors.length)
  const cell = neighbors[pick] ?? Math.round(center.y) * columns + Math.round(center.x)
  const slice = layout[cell]
  if (!slice) throw new Error('Missing Confluence slice')
  return { cell, slice, layout, center, route, neighbors, pulse, interval, index }
}

const start: Patch = {
  ...Object.fromEntries(training.map(d => [d.key, d.value])),
  edit: 0,
  A: 8,
  B: 6,
  C: 39,
  D: 42,
  mode: 2,
  map: 0,
  speed: 1,
  radius: 1.3,
  leg: 4,
  seed: 13,
  span: 85,
  attack: 4,
  motion: 0,
  width: 63,
}
const presets = [
  { name: 'Amber channel', patch: start },
  {
    name: 'Spray field',
    patch: { ...start, A: 21, mode: 1, speed: 0, radius: 3.2, span: 34, attack: 1, width: 95 },
  },
  {
    name: 'Backwater',
    patch: {
      ...start,
      A: 40,
      B: 43,
      C: 46,
      D: 36,
      mode: 3,
      speed: 2,
      map: 1,
      motion: 1,
      span: 100,
      radius: 0,
      attack: 12,
      width: 45,
    },
  },
]
function dial(key: string, label: string, min: number, max: number, step = 1): Dial {
  return { key, label, min, max, step, value: start[key] ?? 0 }
}

export const device: Module = {
  id: 'confluence',
  title: 'Confluence',
  kind: 'instrument',
  midi: true,
  accent: '#ffb951',
  tone: ['span', 'attack', 'motion', 'width'],
  help: 'Train maps of 48 strikes by timbre or envelope, then play clocked paths and shifting clouds.',
  dials: [
    { ...dial('mode', 'Travel', 0, 3), choices: ['Point', 'Cloud', 'Trace', 'Hop'] },
    { ...dial('map', 'Group by', 0, 1), choices: ['Timbre', 'Envelope'] },
    { ...dial('speed', 'Pulse', 0, 3), choices: ['1/16', '1/8', '1/4', '1/2'] },
    dial('radius', 'Radius', 0, 4, 0.1),
    dial('leg', 'Pulses per leg', 1, 12),
    { ...dial('span', 'Slice length', 10, 100), unit: '%' },
    { ...dial('attack', 'Fade in', 1, 60), unit: ' ms' },
    { ...dial('motion', 'Direction', 0, 2), choices: ['Forward', 'Reverse', 'Alternate'] },
    { ...dial('width', 'Stereo width', 0, 100), unit: '%' },
    dial('seed', 'Seed', 0, 999),
    { ...dial('edit', 'Edit point', 0, 3), hidden: true },
    ...anchors.map(key => ({ ...dial(key, `Point ${key}`, 0, cells.length - 1), hidden: true })),
    ...training,
  ],
  presets,
  // The first note of all synthesizes the strikes and trains the map.
  prepare(_ctx, _patch, _frame, _note, ask) {
    const missing = !cache
    if (!ask) library()
    return missing
  },
  create(ctx, output) {
    const buffers = new Map<number, AudioBuffer>()
    function buffer(reverse: boolean, card: number) {
      const key = 2 * card + Number(reverse)
      let result = buffers.get(key)
      if (!result) {
        const source = card ? cut(card).signal : library().tape
        result = ctx.createBuffer(1, source.length, rate)
        result.getChannelData(0).set(reverse ? source.slice().reverse() : source)
        buffers.set(key, result)
      }
      return result
    }
    const voices = new Set<AudioBufferSourceNode>()
    const notes = bufferNotes(ctx, output)

    function play(p: Patch, { step, time, seconds, root }: Frame, velocity?: number) {
      const { slice, pulse, cell, interval } = position(p, step)
      const reverse = p.motion === 1 || (p.motion === 2 && pulse % 2 === 1)
      const sample = buffer(reverse, slice.card)
      const ratio = root / (slice.card ? cut(slice.card).pitch : reference)
      // A key keeps its pitch all the way down.
      const speed = velocity ? ratio : Math.max(0.1, ratio)
      const full = length / rate
      const duration = Math.min((full * (p.span ?? 85)) / (100 * speed), seconds * interval * 1.42)
      // Reverse the same window, including its transient, even for short notes.
      const startAt = slice.card ? 0 : slice.id * full
      const offset = reverse ? sample.length / rate - startAt - duration * speed : startAt
      const voice = ctx.createBufferSource()
      const gain = ctx.createGain()
      const pan = ctx.createStereoPanner()
      voice.buffer = sample
      voice.playbackRate.value = speed
      pan.pan.value = (((2 * point(cell).x) / (columns - 1) - 1) * (p.width ?? 0)) / 100
      const rise = Math.min((p.attack ?? 4) / 1000, duration * 0.32)
      gain.gain.setValueAtTime(0, time)
      gain.gain.linearRampToValueAtTime(0.24, time + rise)
      gain.gain.setValueAtTime(0.24, time + duration * 0.86)
      gain.gain.linearRampToValueAtTime(0, time + duration)
      if (velocity)
        return notes.play(
          voice,
          { at: time, seconds: duration, velocity, offset: Math.max(0, offset) },
          gain,
          pan,
        )
      voice.connect(gain).connect(pan).connect(output)
      voices.add(voice)
      voice.onended = () => {
        voices.delete(voice)
        voice.disconnect()
        gain.disconnect()
        pan.disconnect()
      }
      voice.start(time, Math.max(0, offset))
      voice.stop(time + duration)
    }
    return {
      /** Note 45 is the shared root. The path still picks which strike sounds. */
      trigger(p, frame, note, velocity) {
        if (!Number.isInteger(note) || note < 0 || note > 127) return
        if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
        play(p, { ...frame, root: frame.root * 2 ** ((note - 45) / 12) }, velocity)
      },
      recall: notes.recall,
      update() {},
      pulse(p, frame) {
        if (frame.step % 2 ** (p.speed ?? 1) === 0) play(p, frame)
      },
      close() {
        for (const voice of voices) {
          voice.stop()
          voice.disconnect()
        }
        notes.close()
        voices.clear()
        buffers.clear()
      },
    }
  },
}
