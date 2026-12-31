import { voicePool, type Voice } from '@waterfallmusic/sdk/constellation/voices'
import { addPitchedSample, held, heldNames } from '@waterfallmusic/sdk/constellation/legowelt'
import {
  breed as cross,
  gene,
  libraryDials,
  origin,
  pinned,
  replaceCandidate,
  seedPool as sow,
  undoBrood as drop,
} from '@waterfallmusic/sdk/constellation/spawning'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export { gene, origin, pinned }

const lanes = [0, 1, 2, 3]
const locks = ['holdTone', 'holdTone', 'holdRhythm', 'holdSequence']
const selected = (p: Patch) => Math.min(p.selected!, p.rows! * 8 - 1)
const fraction = (x: number) => Math.max(0, Math.min(1, x))
const pack = (digits: number[], base: number) => digits.reduceRight((tail, n) => tail * base + n, 0)

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Keep each trait and its provenance together. Manual edits and fresh mutations
// have no parent. The family uses Spawning Pool's four base-101 digits per fish.
type Trait = { value: number; parent: number }

function fish(id: number, read: (lane: number) => Trait): Patch {
  const traits = lanes.map(read)
  return {
    [`cell${id}`]: pack(
      traits.map(t => Math.round(fraction(t.value) * 100)),
      101,
    ),
    [`from${id}`]: pack(
      traits.map(t => t.parent + 1),
      33,
    ),
  }
}

export function editGene(p: Patch, lane: number, value: number): Patch {
  const id = selected(p)
  const next = fish(id, i =>
    i === lane ? { value, parent: -1 } : { value: gene(p, id, i), parent: origin(p, id, i) },
  )
  return replaceCandidate(p, next['cell' + id]!, next['from' + id]!)
}

// Sweep and blend are modulation modes specific to Spawning Pool. The
// instrument only needs the family fields from its patch operations.
function familyFields({ mode: _mode, ...fields }: Patch): Patch {
  return fields
}

export function breed(p: Patch): Patch {
  // Let the pool choose each ancestor, retire old rows and remap pins. Apply
  // bounded variation here, after crossover, so a lock excludes both changes.
  const changes = familyFields(cross({ ...p, mutation: 0 }))
  if (!changes.rows) return {}
  const start = changes.selected!
  const source = selected(p)
  const ancestor = Math.max(-1, source - (p.rows === 4 ? 8 : 0))
  const draw = random(p.seed! + changes.generation! * 17713)
  for (let id = start; id < start + 8; id++) {
    Object.assign(
      changes,
      fish(id, lane => {
        const mutate = draw() * 100 < p.mutation! && p.variance! > 0
        const target = draw()
        if (p[locks[lane]!]) return { value: gene(p, source, lane), parent: ancestor }
        const value = gene(changes, id, lane)
        return mutate
          ? { value: value + ((target - value) * p.variance!) / 100, parent: -1 }
          : { value, parent: origin(changes, id, lane) }
      }),
    )
  }
  return changes
}

export function undoBrood(p: Patch): Patch {
  return familyFields(drop(p))
}

function startPool(seed: number, spread: number, centers: number[]): Patch {
  const settings: Patch = { seed, spread }
  for (const lane of lanes) {
    settings[`lo${lane}`] = 0
    settings[`hi${lane}`] = 100
  }
  return familyFields(sow(settings, centers))
}

export function seedPool(p: Patch, randomized = false): Patch {
  const centers = lanes.map(i => gene(p, selected(p), i))
  const seed = (p.seed! % 9999) + 1
  const changes = startPool(seed, randomized ? 100 : p.variance!, centers)
  for (let id = 0; id < 8; id++) {
    Object.assign(
      changes,
      fish(id, lane => ({
        value: (!randomized && !id) || p[locks[lane]!] ? centers[lane]! : gene(changes, id, lane),
        parent: -1,
      })),
    )
  }
  return { ...changes, seed }
}

const scales = {
  Pentatonic: [0, 2, 4, 7, 9],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Hirajoshi: [0, 2, 3, 7, 8],
  'Whole tone': [0, 2, 4, 6, 8, 10],
}
const degrees = Object.values(scales)

// Rhythm and melody have separate random streams. Moving the gate cannot
// consume a pitch draw, and seeking into a bar reproduces its exact note.
export function stepAt(p: Patch, tick: number) {
  const id = selected(p)
  const rhythm = gene(p, id, 2)
  const sequence = gene(p, id, 3)
  const step = ((Math.floor(tick) % 16) + 16) % 16
  const phase = (step + 16 - p.skew!) % 16
  const count = 3 + Math.round(12 * rhythm)
  const gate = random(Math.round(100 * rhythm) * 7919)
  for (let i = 0; i < phase * 2; i++) gate()
  const roll = gate()
  const on = p.gate === 0 ? (phase * count) % 16 < count : phase === 0 || roll < count / 16
  const velocity = phase === 0 ? 1 : 0.52 + gate() * 0.4
  const scale = degrees[p.scale!]!
  const walk = random(Math.round(sequence * 100) * 9941 + 71)
  let degree = 0
  const span = Math.round((0.6 + 1.6 * sequence) * scale.length)
  for (let i = 0; i < step; i++) {
    const leap = Math.round((walk() - 0.48) * (3 + sequence * 6))
    degree = span - Math.abs(span - Math.abs(degree + leap))
  }
  const pitch = p.transpose! + scale[degree % scale.length]! + 12 * Math.floor(degree / scale.length)
  return { on, pitch, velocity }
}

const synthesis = ['Morph', 'Resonator', 'Pluck', 'Wavetable', 'Noise']
const models = [...synthesis, ...heldNames]
const formants = [
  [800, 1150, 2900],
  [500, 1750, 2450],
  [300, 2200, 3000],
  [500, 850, 2400],
  [330, 680, 2200],
]
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  key,
  label,
  choices,
  value,
  min: 0,
  max: choices.length - 1,
  step: 1,
})
const knob = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const hidden = (key: string, label: string, max: number, min = 0): Dial => ({
  ...knob(key, label, min, max, min),
  hidden: true,
})

const dials: Dial[] = [
  menu('sourceA', 'Source A', models, synthesis.length),
  menu('sourceB', 'Source B', models, synthesis.length + 1),
  knob('blend', 'Blend to B', 0, 100, 41, '%'),
  knob('partials', 'Partials', 1, 5, 3),
  knob('spread', 'Spread', 0, 100, 19, ' ct'),
  menu('vowel', 'Vowel', ['Open', 'A', 'E', 'I', 'O', 'U']),
  knob('decay', 'Decay', 90, 2400, 960, ' ms'),
  menu('gate', 'Gate', ['Euclid', 'Chance']),
  knob('skew', 'Rotation', 0, 15, 0, ' steps'),
  menu('scale', 'Scale', Object.keys(scales)),
  knob('transpose', 'Transpose', -24, 24, 12, ' st'),
  { ...knob('mutation', 'Mutation', 0, 100, 44, '%'), actionOnly: true },
  { ...knob('variance', 'Variation', 0, 100, 68, '%'), actionOnly: true },
  { ...knob('seed', 'Seed', 1, 9999, 341), actionOnly: true },
  hidden('holdTone', 'Preserve tone', 1),
  hidden('holdRhythm', 'Preserve rhythm', 1),
  hidden('holdSequence', 'Preserve sequence', 1),
  hidden('rows', 'Generations shown', 4, 1),
  hidden('selected', 'Audition', 31),
  hidden('generation', 'Generation', 99999),
  ...lanes.map(i => hidden(`pins${i}`, `Parents row ${i + 1}`, 255)),
  ...Array.from({ length: 32 }, (_, i) => [
    hidden(`cell${i}`, `Candidate ${i + 1}`, 101 ** 4 - 1),
    hidden(`from${i}`, `Ancestry ${i + 1}`, 33 ** 4 - 1),
  ]).flat(),
]

export const toneKeys = ['sourceA', 'sourceB', 'blend', 'partials', 'spread', 'vowel', 'decay']
dials.push(...libraryDials(dials.filter(d => toneKeys.includes(d.key))))

function family(settings: Patch, centers: number[]): Patch {
  const p: Patch = { ...Object.fromEntries(dials.map(d => [d.key, d.value])), ...settings }
  Object.assign(p, startPool(p.seed!, p.variance!, centers))
  Object.assign(
    p,
    fish(0, lane => ({ value: centers[lane]!, parent: -1 })),
  )
  Object.assign(p, breed(p))
  return { ...p, selected: 0 }
}

const coral = family({}, [0.78, 0.22, 0.38, 0.73])
const kelp = family(
  {
    seed: 4872,
    sourceA: 0,
    sourceB: 3,
    vowel: 4,
    decay: 1960,
    blend: 64,
    scale: 1,
    spread: 8,
    transpose: 0,
    variance: 45,
  },
  [0.41, 0.86, 0.12, 0.58],
)
const spray = family(
  {
    seed: 2289,
    sourceA: 4,
    sourceB: 2,
    blend: 32,
    partials: 4,
    vowel: 3,
    gate: 1,
    scale: 2,
    skew: 3,
    spread: 73,
    decay: 390,
    mutation: 66,
  },
  [0.92, 0.19, 0.73, 0.83],
)
const glass = family(
  {
    seed: 7027,
    sourceA: 1,
    sourceB: 3,
    blend: 27,
    partials: 5,
    vowel: 1,
    gate: 0,
    scale: 3,
    spread: 42,
    decay: 1540,
    transpose: 7,
  },
  [0.65, 0.48, 0.2, 0.94],
)

// Four spectra make up the scanned wavetable. The other periodic model
// morphs continuously from a sine through odd harmonics to a bright ramp.
const sine = Float32Array.from({ length: 1024 }, (_, i) => Math.sin((2 * Math.PI * i) / 1024))
const spectra = [
  [1, 0.12, 0.38, 0, 0.07],
  [1, -0.5, 0.12, 0.3, -0.07, 0.18],
  [1, 0.7, 0.45, 0, -0.48, 0, 0.28, 0, 0.19],
  [1, 0, 0.32, -0.3, 0.74, 0.3, -0.1, 0.4, 0.1, 0, -0.19],
]

function periodic(data: Float32Array, frequency: number, color: number, level: number, scan: boolean) {
  const table = new Float32Array(sine.length)
  const position = color * (spectra.length - 1)
  const a = Math.floor(position)
  const b = Math.min(spectra.length - 1, a + 1)
  const mix = position - a
  let power = 0
  for (let h = 1; h <= 16 && frequency * h < 0.47; h++) {
    const odd = h % 2 ? Math.sin((h * Math.PI) / 2) / h : 0
    const morph = color < 0.5 ? (h === 1 ? 1 : odd * 2 * color) : odd * (2 - color * 2) + (2 * color - 1) / h
    const gain = scan ? (spectra[a]![h - 1] ?? 0) * (1 - mix) + (spectra[b]![h - 1] ?? 0) * mix : morph
    if (gain === 0) continue
    power += gain * gain
    for (let i = 0; i < table.length; i++) table[i] = table[i]! + gain * sine[(h * i) % sine.length]!
  }
  const amplitude = level / Math.sqrt(power)
  let phase = 0
  for (let i = 0; i < data.length; i++) {
    const j = Math.floor(phase)
    const x = table[j]!
    const y = table[(j + 1) % table.length]!
    data[i] = data[i]! + (x + (phase - j) * (y - x)) * amplitude
    phase += frequency * table.length
    if (phase >= table.length) phase -= table.length
  }
}

// A fractional delay compensates for the phase of the string's damping
// filter, keeping different brightness settings close to the same pitch.
function pluck(data: Float32Array, frequency: number, color: number, level: number, seed: number) {
  const damping = 0.47 - color * 0.42
  const period = 1 / frequency - damping
  const delay = Math.floor(period)
  const mix = period - delay
  const line = new Float32Array(delay + 1)
  const draw = random(seed)
  let mean = 0
  for (let i = 0; i < line.length; i++) {
    line[i] = 2 * draw() - 1
    mean += line[i]! / line.length
  }
  for (let i = 0; i < line.length; i++)
    line[i] = 0.62 * (line[i]! - mean) + 0.62 * Math.sin(2 * Math.PI * i * frequency)
  let previous = 0
  let head = 0
  for (let i = 0; i < data.length; i++) {
    const next = head === delay ? 0 : head + 1
    const x = line[next]! * (1 - mix) + line[head]! * mix
    line[head] = (x + damping * (previous - x)) * 0.998
    data[i] = data[i]! + level * x
    previous = x
    head = next
  }
}

// A two-pole resonator receives either a single impulse or continuous
// noise. Normalize the noise drive by bandwidth as the pole radius changes.
function resonate(data: Float32Array, frequency: number, color: number, level: number, seed?: number) {
  const omega = 2 * Math.PI * frequency
  const draw = seed === undefined ? undefined : random(seed)
  const radius = draw ? Math.exp(-omega * (0.035 + 0.27 * color)) : Math.exp(-(7 - 6 * color) / data.length)
  const c = 2 * radius * Math.cos(omega)
  const r2 = radius * radius
  const drive = Math.sin(omega) * Math.sqrt(3 * (1 - r2))
  let last = 0
  let older = 0
  for (let i = 0; i < data.length; i++) {
    const input = draw ? (2 * draw() - 1) * drive : i === 0 ? Math.sin(omega) : 0
    const x = c * last - r2 * older + input
    data[i] = data[i]! + x * level
    older = last
    last = x
  }
}

function render(ctx: BaseAudioContext, p: Patch, hz: number, color: number, seconds: number) {
  const rate = Math.min(ctx.sampleRate, 48000)
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate)
  const data = buffer.getChannelData(0)
  const ratio = Math.min(0.4, Math.max(18, hz) / rate)
  const blend = p.blend! / 100
  for (const [side, model] of [p.sourceA!, p.sourceB!].entries()) {
    const amount = side === 0 ? 1 - blend : blend
    if (!amount) continue
    for (let h = 1; h <= p.partials!; h++) {
      const cents = h === 1 ? 0 : (h % 2 ? -1 : 1) * p.spread!
      const stretch = model === 1 ? 1 + 0.014 * (h - 1) ** 2 * color : 1
      const frequency = ratio * h * stretch * 2 ** (cents / 1200)
      if (frequency >= 0.46) continue
      const level = amount / h ** (2.1 - 1.12 * color)
      const seed = 127 * h + Math.round(1e6 * ratio)
      if (model >= synthesis.length) {
        addPitchedSample(data, rate, 0, held(model - synthesis.length), frequency * rate, level)
      } else if (model === 1) resonate(data, frequency, color, level)
      else if (model === 2) pluck(data, frequency, color, level, seed)
      else if (model === 4) resonate(data, frequency, color, level, seed)
      else periodic(data, frequency, color, level, model === 3)
    }
  }
  return buffer
}

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const pool = voicePool<Voice>(ctx, 16)
  const cache = new Map<string, AudioBuffer>()
  const bus = ctx.createWaveShaper()
  bus.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i - 1024) / 1024))
  bus.connect(output)
  let closed = false

  function strike(p: Patch, frame: Frame, pitch: number, velocity: number) {
    if (closed || !Number.isFinite(velocity) || velocity <= 0 || !Number.isFinite(pitch)) return
    const hz = frame.root * 2 ** (pitch / 12)
    if (!Number.isFinite(hz) || hz <= 0 || !Number.isFinite(frame.time)) return
    const start = Math.max(ctx.currentTime, frame.time)
    const color = gene(p, selected(p), 0)
    const contour = gene(p, selected(p), 1)
    const seconds = (p.decay! * (0.5 + 0.5 * contour)) / 1000
    const attack = Math.min(seconds * 0.25, 0.002 + 0.145 * contour ** 3)
    const end = start + seconds
    pool.room(start)

    // Include only synthesis inputs. Vowel filters, velocity, clock and
    // envelope are applied outside the cache, separately for each attack.
    const key = [hz, color, seconds, p.sourceA, p.sourceB, p.blend, p.partials, p.spread].join('/')
    let buffer = cache.get(key)
    if (!buffer) {
      buffer = render(ctx, p, hz, color, seconds)
      if (cache.size >= 12) cache.delete(cache.keys().next().value!)
      cache.set(key, buffer)
    }
    const player = ctx.createBufferSource()
    player.buffer = buffer
    const envelope = ctx.createGain()
    const steal = ctx.createGain()
    const cutoff = ctx.createBiquadFilter()
    cutoff.type = 'lowpass'
    cutoff.Q.value = -3
    const top = Math.min(ctx.sampleRate * 0.45, hz * (1.7 + 24 * color ** 2) + 250)
    cutoff.frequency.setValueAtTime(top, start)
    cutoff.frequency.exponentialRampToValueAtTime(top * (0.35 + 0.62 * contour), end)
    player.connect(cutoff)
    let tail = cutoff
    const filters = [cutoff]
    for (const frequency of formants[p.vowel! - 1] ?? []) {
      const peak = ctx.createBiquadFilter()
      peak.type = 'peaking'
      peak.frequency.value = Math.min(ctx.sampleRate * 0.45, frequency)
      peak.Q.value = 5
      peak.gain.value = 8
      tail.connect(peak)
      filters.push(peak)
      tail = peak
    }
    tail.connect(envelope).connect(steal).connect(bus)
    const level = fraction(velocity) * (p.vowel ? 0.107 : 0.15)
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(level, start + attack)
    envelope.gain.exponentialRampToValueAtTime(level * 0.001, end - 0.004)
    envelope.gain.linearRampToValueAtTime(0, end)

    const naturalEnd = start + buffer.duration
    let cut = 0
    const voice: Voice = {
      at: start,
      end,
      yield(at) {
        cut = at
        const stop = Math.min(end, at + 0.005)
        steal.gain.setValueAtTime(1, at)
        steal.gain.linearRampToValueAtTime(0, stop)
        player.stop(stop)
      },
      resume() {
        steal.gain.cancelScheduledValues(cut)
        player.stop(naturalEnd)
      },
      close() {
        player.onended = null
        player.stop()
        dispose()
      },
    }
    function dispose() {
      for (const node of [player, ...filters, envelope, steal]) node.disconnect()
      pool.remove(voice)
    }
    pool.add(voice)
    player.onended = dispose
    player.start(start)
  }

  return {
    recall: pool.recall,
    update() {
      // Host attacks sample current settings. Voices already ringing retain their snapshot.
    },
    pulse(p, frame) {
      const step = stepAt(p, frame.step)
      if (step.on) strike(p, frame, step.pitch, step.velocity)
    },
    trigger(p, frame, note, velocity) {
      if (Number.isInteger(note) && note >= 0 && note <= 127)
        strike(p, frame, note - 45 + p.transpose!, velocity / 127)
    },
    close() {
      if (closed) return
      closed = true
      bus.disconnect()
      pool.close()
      cache.clear()
    },
  }
}

export const device: Module = {
  id: 'darwin',
  title: "Darwin's Aquarium",
  kind: 'instrument',
  midi: true,
  patterns: false,
  accent: '#82e7cf',
  help: 'Pin parents to breed eight new voices. Preserve tone, rhythm or pitch order from the selected fish.',
  dials: dials.map(d => ({ ...d, value: coral[d.key]! })),
  presets: [
    { name: 'Coral nursery', patch: coral },
    { name: 'Kelp forest', patch: kelp },
    { name: 'Silver spray', patch: spray },
    { name: 'Glass minnows', patch: glass },
  ],
  create,
}
