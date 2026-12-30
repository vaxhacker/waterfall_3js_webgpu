import type { AudioFrame, Device, Dial, Face, Hit, Patch, Source } from '@waterfallmusic/sdk/devices/types'

const slots = Array.from({ length: 8 }, (_, i) => i + 1)
const reels = ['Tide glass', 'Silver reed', 'Clay rim', 'Arc wire', 'Rain veil']
const materials = [...reels, ...Array.from({ length: 16 }, (_, i) => 'Pad ' + (i + 1))]
const ticks = [4, 2, 4 / 3, 1, 2 / 3, 0.5, 0.25]
const white = [0, 2, 4, 5, 7, 9, 11, 12]
const tau = Math.PI * 2
const bound = (v: number, hi = 1) => Math.min(hi, Math.max(0, v))
const lerp = (a: number, b: number, x: number) => a + (b - a) * x
const smooth = (x: number) => x * x * (3 - 2 * x)
const field = (
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  advanced = false,
  step = 1,
): Dial => ({ key, label, min, max, value, unit, advanced, step })
const menu = (key: string, label: string, choices: string[], value: number, advanced = false): Dial => ({
  ...field(key, label, 0, choices.length - 1, value, '', advanced),
  choices,
})

// Each row is a complete viewpoint into the same stereo source.
const fields = [
  field('start', 'Start', 0, 100, 0, '%', true, 0.1),
  field('size', 'Grain', 8, 420, 124, 'ms', true),
  field('span', 'Dwell', 1, 64, 2, '', true),
  field('gain', 'Level', 0, 125, 96, '%', true),
  field('density', 'Density', 0, 100, 52, '%', true),
  field('transpose', 'Transpose', -24, 24, 0, 'st', true),
  field('shift', 'Shift', -12, 12, 0, 'st', true, 0.01),
  field('jitter', 'Pitch scatter', 0, 12, 0.08, 'st', true, 0.01),
  field('glide', 'Glide', 0, 100, 24, '%', true),
  field('fade', 'Level fade', 0, 100, 16, '%', true),
]
type View = {
  start: number
  size: number
  span: number
  gain: number
  density: number
  transpose: number
  shift: number
  jitter: number
  glide: number
  fade: number
}
const initial = [
  [2, 152, 4, 100, 64, 0, 0, 0.07, 0, 16],
  [26, 93, 2, 90, 45, 0, 0.03, 0.19, 42, 20],
  [49, 65, 1, 80, 33, 12, 0, 0.3, 12, 25],
  [64, 238, 3, 116, 74, 0, -0.07, 0.11, 28, 42],
  [13, 120, 2, 86, 42, 0, 0.04, 0.13, 12, 21],
  [71, 185, 1, 120, 59, 0, 0.03, 0.07, 27, 16],
  [34, 62, 1, 98, 37, 12, 0, 0.1, 51, 40],
  [86, 215, 2, 106, 70, 0, -0.04, 0.12, 40, 32],
]
const groups = [
  { label: 'Scene', keys: fields.map(d => d.key) },
  {
    label: 'Notes',
    keys: ['track', 'keySelect', 'octave', 'envelope', 'attack', 'decay', 'sustain', 'release'],
  },
  {
    label: 'Echo',
    keys: ['low', 'lowReturn', 'high', 'highReturn', 'split', 'resonance', 'sweep', 'period'],
  },
]
const dials = [
  menu('source', 'Material', materials, 0, true),
  menu('path', 'Path', ['Forward', 'Reverse', 'Mirror', 'Shuffle'], 0, true),
  menu('division', 'Pulse', ['1/4', '1/8', '1/8 T', '1/16', '1/16 T', '1/32', '1/64'], 3, true),
  field('count', 'Scenes', 1, 8, 8, '', true),
  field('scene', 'Edit scene', 1, 8, 1, '', true),
  menu('hold', 'Hold', ['Run', 'Hold'], 0, true),
  menu('trigger', 'Play', ['Drone', 'Notes'], 1, true),
  menu('track', 'Pitch', ['Fixed', 'Keyboard'], 1),
  menu('keySelect', 'Scene keys', ['Off', 'White keys'], 0),
  field('octave', 'First key octave', -1, 8, 3),
  field('rise', 'Grain rise', 1, 100, 38, '%'),
  field('fall', 'Grain fall', 1, 100, 61, '%'),
  field('width', 'Pan scatter', 0, 100, 68, '%'),
  field('spray', 'Time scatter', 0, 120, 12, 'ms'),
  field('seed', 'Seed', 1, 9999, 813),
  menu('envelope', 'Note shape', ['Gate', 'ADSR'], 1),
  field('attack', 'Attack', 0, 1800, 12, 'ms'),
  field('decay', 'Decay', 1, 3000, 330, 'ms'),
  field('sustain', 'Sustain', 0, 100, 78, '%'),
  field('release', 'Release', 1, 3600, 470, 'ms'),
  field('mix', 'Echo mix', 0, 100, 23, '%'),
  field('low', 'Low steps', 1, 16, 6, '× 1/16'),
  field('lowReturn', 'Low feedback', 0, 91, 38, '%'),
  field('high', 'High steps', 1, 16, 3, '× 1/16'),
  field('highReturn', 'High feedback', 0, 91, 47, '%'),
  field('split', 'Crossover', 65, 6800, 880, 'Hz'),
  field('resonance', 'Resonance', 0, 100, 21, '%'),
  field('sweep', 'Filter sweep', 0, 4, 0.8, 'oct', false, 0.01),
  field('period', 'Sweep steps', 1, 64, 24, '× 1/16'),
  ...slots.flatMap(n =>
    fields.map((dial, index) => ({
      ...dial,
      key: dial.key + n,
      label: 'Scene ' + n + ' · ' + dial.label,
      value: initial[n - 1]![index]!,
    })),
  ),
].map(d => (groups.slice(1).some(group => group.keys.includes(d.key)) ? { ...d, advanced: true } : d))
function cloud(views: Partial<View>[]) {
  const patch: Patch = {}
  views.forEach((view, i) => {
    for (const [k, v] of Object.entries(view)) if (v !== undefined) patch[k + (i + 1)] = v
  })
  return patch
}
const presets: Device['presets'] = [
  { name: 'Glass inlet', patch: {} },
  {
    name: 'Reed current',
    patch: {
      source: 1,
      path: 2,
      count: 4,
      division: 1,
      spray: 18,
      attack: 132,
      release: 990,
      low: 8,
      high: 5,
      mix: 33,
      split: 1250,
      period: 13,
      sweep: 1.9,
      ...cloud([
        { start: 50, size: 311, density: 82, span: 3 },
        { start: 4, size: 190, glide: 81, span: 2 },
        { start: 63, size: 226, transpose: 0, glide: 68, shift: -0.06, span: 1 },
        { start: 85, size: 336, transpose: -12, glide: 92, span: 2 },
      ]),
    },
  },
  {
    name: 'Kiln fragments',
    patch: {
      source: 2,
      path: 3,
      count: 6,
      division: 5,
      spray: 1,
      width: 84,
      attack: 1,
      decay: 80,
      sustain: 48,
      release: 70,
      rise: 5,
      fall: 94,
      low: 5,
      high: 2,
      mix: 27,
      lowReturn: 55,
      highReturn: 29,
      split: 510,
      ...cloud([
        { start: 0, size: 51, span: 2, density: 7 },
        { start: 20, size: 37, span: 1, density: 20, glide: 0 },
        { start: 40, size: 94, span: 3, transpose: -12, glide: 0 },
        { start: 80, size: 24, span: 1, gain: 80, density: 12, glide: 0 },
        { start: 60, size: 75, span: 1, gain: 110, glide: 0 },
        { start: 43, size: 38, span: 2, jitter: 3, density: 28, glide: 0 },
      ]),
    },
  },
  {
    name: 'Cobalt filament',
    patch: {
      source: 3,
      path: 1,
      count: 5,
      division: 3,
      spray: 2,
      width: 33,
      attack: 4,
      release: 160,
      fall: 49,
      mix: 14,
      split: 390,
      resonance: 68,
      sweep: 2.25,
      period: 8,
      ...cloud([
        { start: 25, size: 194, span: 2, transpose: -12 },
        { start: 65, size: 150, density: 68, transpose: -12 },
        { start: 81, size: 69, span: 1, transpose: 0 },
        { start: 28, size: 81, shift: 0.05, span: 1 },
        { start: 0, size: 105, density: 60, span: 2, transpose: -12 },
      ]),
    },
  },
  {
    name: 'Suspended rain',
    patch: {
      source: 4,
      trigger: 0,
      count: 5,
      division: 4,
      spray: 55,
      width: 100,
      rise: 71,
      fall: 68,
      attack: 220,
      release: 1450,
      mix: 39,
      split: 1940,
      sweep: 1.2,
      period: 19,
      highReturn: 62,
      lowReturn: 54,
      ...cloud([
        { start: 5, size: 331, span: 6, density: 80, jitter: 0.34 },
        { start: 36, size: 315, span: 5, glide: 91 },
        { start: 82, size: 219, span: 4, jitter: 1.4, glide: 63 },
        { start: 52, size: 248, span: 6, glide: 95 },
        { start: 9, size: 371, span: 3, transpose: -12, glide: 56 },
      ]),
    },
  },
]
function generator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2147483648 - 1
  }
}

// Render the selected timbre once at concert pitch. All tuning happens in the reader,
// which keeps both the grain length and the sample map independent of key and tuning.
const cache: Source[] = []
function reel(index: number): Source {
  if (cache[index]) return cache[index]!
  const rate = 24000
  const left = new Float32Array(rate * 2)
  const right = new Float32Array(left.length)
  const noise = generator(851 + index)
  const hz = 440 * 2 ** (-9 / 12)
  let breath = 0,
    spray = 0,
    pulse = 0
  for (let i = 0; i < left.length; i++) {
    const t = i / rate,
      phase = t * tau * hz
    const speck = noise()
    breath += 0.11 * (speck - breath)
    spray += 0.027 * (speck - spray)
    const section = Math.floor(t * 2.5)
    const age = t - section * 0.4
    const hit = Math.exp(-age * 14)
    const bloom = 0.5 - 0.5 * Math.cos(t * Math.PI)
    const gate = bound(t * 540) * bound((2 - t) * 26)
    let core: number, side: number
    if (index === 0) {
      const bell = Math.sin(phase * 4.04 + 0.21 * Math.sin(phase * 1.41)) * Math.exp(-t * 2.6)
      const shimmer = Math.sin(phase * 2.005 + 0.83 * Math.sin(t * 9)) * Math.exp(-t * 0.52)
      core =
        0.41 * Math.sin(phase + 0.28 * shimmer) +
        0.24 * shimmer +
        0.18 * bell +
        0.16 * hit * Math.sin(phase * (section + 3)) +
        0.07 * bloom * breath
      side = 0.09 * Math.sin(phase * 3.002) * Math.cos(11 * t) + 0.08 * bloom * spray
    } else if (index === 1) {
      const reed = phase + 0.54 * Math.sin(t * 33) * bloom + 0.04 * breath
      const push = 0.75 + 0.25 * Math.sin(7 * t)
      core =
        push *
        (0.46 * Math.sin(reed + 0.56 * bloom * Math.sin(2 * reed)) +
          0.17 * Math.sin(3 * reed) +
          0.13 * Math.sin(5 * reed) * Math.cos(t * 4) +
          0.24 * breath)
      side = 0.12 * Math.sin(reed * 2 + 0.34 * Math.sin(10 * t)) + 0.12 * spray
    } else if (index === 2) {
      const rim = tau * hz * (age * (1 + section * 0.045) + 0.008 * (1 - Math.exp(-125 * age)))
      core =
        hit * (0.34 * Math.sin(rim * 2.69) + 0.21 * speck) +
        0.52 * Math.sin(rim) * Math.exp(-age * (6 + section))
      side = hit * 0.19 * Math.sin(3.312 * rim + section)
    } else if (index === 3) {
      const wrap = phase + 1.12 * bloom * Math.sin(2 * phase) + 0.23 * Math.sin(phase * 0.5)
      core = 0.58 * Math.tanh(1.28 * Math.sin(wrap) + 0.52 * Math.sin(phase * 3.005) * (1 - bloom))
      side = 0.13 * Math.sin(phase + 0.19 * Math.sin(phase * 5)) * Math.sin(t * 14)
    } else {
      pulse = pulse * 0.9992 + (speck > 0.9992 ? 0.28 : 0)
      core =
        0.39 * breath +
        0.52 * spray +
        0.25 * Math.sin(phase + 3 * spray) +
        0.12 * Math.sin(phase * 2.01 + 3 * breath) +
        pulse * Math.sin(phase * (4 + section))
      side = 0.22 * breath + 0.14 * Math.sin(phase * 3.001 + 2 * spray) * bloom
    }
    left[i] = gate * (core + side)
    right[i] = gate * (core - side)
  }
  const sample = { id: reels[index]!, left, right, rate }
  cache[index] = sample
  return sample
}
function material(index: number, sources: readonly Source[]) {
  if (index < reels.length) return reel(index)
  const pad = sources.find(s => s.id === 'pad-' + (index - reels.length + 1))
  return pad &&
    pad.rate > 0 &&
    Number.isFinite(pad.rate) &&
    pad.left.length > 0 &&
    pad.right.length === pad.left.length
    ? pad
    : undefined
}

function route(p: Patch) {
  const bank = slots.map(n => Object.fromEntries(fields.map(d => [d.key, p[d.key + n]!])) as View)
  const order = slots.slice(0, p.count!)
  if (p.path === 1) order.reverse()
  if (p.path === 2) order.push(...order.slice(1, -1).reverse())
  if (p.path === 3) {
    const draw = generator(p.seed!)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor((draw() + 1) * 0.5 * (i + 1))
      const item = order[i]!
      order[i] = order[j]!
      order[j] = item
    }
  }
  const total = order.reduce((sum, n) => sum + bank[n - 1]!.span, 0)
  const step = ticks[p.division!]!
  function at(tick: number, key = 0) {
    const lock = key || (p.hold ? p.scene! : 0)
    if (lock) {
      const view = bank[lock - 1]!
      return { n: lock, view, previous: view, phase: 1, remaining: Infinity }
    }
    let phase = (tick / step) % total
    for (let i = 0; i < order.length; i++) {
      const n = order[i]!
      const view = bank[n - 1]!
      if (phase < view.span || i === order.length - 1) {
        const previous = bank[order[(i + order.length - 1) % order.length]! - 1]!
        return {
          n,
          view,
          previous: tick < step * view.span && i === 0 ? view : previous,
          phase: phase / view.span,
          remaining: (view.span - phase) * step,
        }
      }
      phase -= view.span
    }
    throw RangeError('Empty scene route')
  }
  return { order, total, step, at }
}
function keyed(p: Patch, note: number) {
  return p.keySelect ? white.indexOf(note - 12 * (p.octave! + 1)) + 1 : 0
}
function playNotes(notes: readonly Hit[], length: number) {
  return notes
    .slice(0, 512)
    .filter(n => n.at >= 0 && n.at < length && n.length > 0 && n.velocity > 0)
    .sort((a, b) => a.at - b.at)
}

// Estimate a local repetition period by the first clear minimum of normalized
// squared difference. Only strong periodic segments get phase alignment.
// This keeps the pitch of sustained material independent of the grain hop.
function period(source: Source, fraction: number) {
  const skip = Math.max(1, Math.ceil(source.rate / 12000))
  const distance = Math.ceil(source.rate / (skip * 60))
  const width = 192
  const start = Math.round((source.left.length - 1) * fraction)
  if (start + (width + distance) * skip >= source.left.length) return 0
  let before = 0,
    previous = 0
  for (let lag = 1; lag <= distance; lag++) {
    let energy = 0,
      error = 0
    for (let j = 0; j < width; j++) {
      const a = source.left[start + j * skip]!,
        b = source.left[start + (j + lag) * skip]!
      energy += a * a + b * b
      error += (a - b) * (a - b)
    }
    const cost = energy > 1e-9 ? error / energy : 1
    if (lag >= 4 && previous < 0.12 && previous < before && previous <= cost) {
      const offset = (0.5 * (before - cost)) / (before - 2 * previous + cost)
      return (lag - 1 + offset) * skip
    }
    before = previous
    previous = cost
  }
  return 0
}

// A grain takes its own snapshot of the shift, random position and stereo balance.
// Reverse direction at either end so even tiny and one-frame pads have legal reads.
function voice(
  p: Patch,
  f: AudioFrame,
  source: Source,
  path: ReturnType<typeof route>,
  cycles: number[],
  h: Hit,
  latches: readonly Hit[],
  stop: number,
  left: Float32Array,
  right: Float32Array,
  draw: () => number,
) {
  const unit = (f.rate * 15) / f.tempo
  const start = Math.round(h.at * unit)
  const gate = Math.max(1, Math.round((h.at + h.length) * unit) - start)
  const release = Math.max(1, Math.round(((p.envelope ? p.release! : 4) * f.rate) / 1000))
  const duration = Math.min(stop - start, gate + release)
  if (duration <= 1) return
  left.fill(0, 0, duration)
  right.fill(0, 0, duration)
  let select = p.trigger ? keyed(p, h.note) : 0
  let keyPitch = p.track && !select ? h.note - 60 : 0
  let cursor = 0
  const end = source.left.length - 1
  const step = ((source.rate / f.rate) * f.root) / 440
  const limit = Math.max(1, end * 2)
  const speedFloor = Math.max(1, Math.round(f.rate * 0.002))
  for (let i = 0; i < duration; ) {
    // Drone keys steer one continuous cloud without restarting its amplitude envelope.
    while (cursor < latches.length && Math.round(latches[cursor]!.at * unit) <= i) {
      const note = latches[cursor++]!.note
      select = keyed(p, note)
      keyPitch = p.track && !select ? note - 60 : 0
    }
    const nextKey = cursor < latches.length ? Math.round(latches[cursor]!.at * unit) - i : Infinity
    const state = path.at((start + i) / unit, select)
    const { view, previous, phase } = state
    const blend = (amount: number) => (amount === 0 ? 1 : smooth(bound((phase * 100) / amount)))
    const glide = blend(view.glide)
    const motion = (k: keyof View) => lerp(previous[k], view[k], glide)
    const frames = Math.max(2, Math.round((motion('size') * f.rate) / 1000))
    const overlap = 0.62 + 0.048 * motion('density')
    const level = lerp(previous.gain, view.gain, blend(view.fade)) / 100
    const scatter = (draw() * p.spray! * source.rate) / 1000
    const pitch = keyPitch + view.transpose + motion('shift') + motion('jitter') * draw()
    const stride = step * 2 ** (pitch / 12)
    const cycle = cycles[state.n - 1]!
    const anchor = (motion('start') * end) / 100 + scatter + (cycle ? (i * stride) % cycle : 0)
    const pan = (draw() * p.width!) / 100
    const amp = level / Math.sqrt(Math.max(1, overlap * 0.49))
    const l = amp * Math.sqrt(1 - pan),
      r = amp * Math.sqrt(1 + pan)
    const rise = 100 / (p.rise! * frames),
      fall = 100 / (p.fall! * frames)
    const remaining = Math.min(nextKey, Math.max(1, Math.round(state.remaining * unit)))
    const count = Math.min(frames, duration - i, remaining + speedFloor * 3)
    for (let j = 0; j < count; j++) {
      const pos = Math.abs((anchor + j * stride) % limit)
      const x = end === 0 ? 0 : pos > end ? limit - pos : pos
      const a = Math.floor(x),
        b = Math.min(a + 1, end)
      const edge = bound((count - j) / speedFloor)
      const w = smooth(bound(j * rise)) * smooth(bound((frames - j) * fall)) * smooth(edge)
      left[i + j] = left[i + j]! + w * l * lerp(source.left[a]!, source.left[b]!, x - a)
      right[i + j] = right[i + j]! + w * r * lerp(source.right[a]!, source.right[b]!, x - a)
    }
    // Always launch at a scene boundary, even when its dwell is shorter than one hop.
    i += Math.min(remaining, Math.max(speedFloor, Math.round(frames / overlap)))
  }
  const attack = Math.max(1, ((p.envelope ? p.attack! : 1) * f.rate) / 1000)
  const decay = (p.decay! * f.rate) / 1000,
    sustain = p.envelope ? p.sustain! / 100 : 1
  const contour = (i: number) =>
    i < attack ? smooth(i / attack) : lerp(1, sustain, smooth(bound((i - attack) / decay)))
  const held = contour(gate)
  const velocity = h.velocity / 127
  for (let i = 0; i < duration; i++) {
    const env = i < gate ? contour(i) : held * smooth(1 - (i - gate) / release)
    const gain = 0.47 * velocity * env * smooth(bound((duration - i) / speedFloor))
    f.left[start + i] = f.left[start + i]! + left[i]! * gain
    f.right[start + i] = f.right[start + i]! + right[i]! * gain
  }
}

function output(p: Patch, f: AudioFrame) {
  const unit = (f.rate * 15) / f.tempo
  const amount = p.mix! / 100
  const lowFrames = Math.max(1, Math.round(unit * p.low!))
  const highFrames = Math.max(1, Math.round(unit * p.high!))
  const size = f.left.length
  const lows = new Float32Array(amount ? Math.min(lowFrames, size) : 0)
  const highs = new Float32Array(amount ? Math.min(highFrames, size) : 0)
  const damping = 1.86 - p.resonance! * 0.015
  const angular = tau / (p.period! * unit)
  for (const samples of [f.left, f.right]) {
    lows.fill(0)
    highs.fill(0)
    let s1 = 0,
      s2 = 0,
      g = 0
    for (let i = 0; i < size; i++) {
      const dry = samples[i]!
      let y = dry
      if (amount) {
        // State-variable lowpass and its complementary residual. The resonance
        // only colours the two echo returns, so their source sum remains flat.
        if (i % 16 === 0) {
          const hz = p.split! * 2 ** (p.sweep! * Math.sin(i * angular))
          g = Math.tan(Math.PI * bound(hz / f.rate, 0.43))
        }
        const band = (s1 + g * (dry - s2)) / (1 + g * (g + damping))
        const low = s2 + g * band
        s1 = 2 * band - s1
        s2 = 2 * low - s2
        const a = i % lowFrames,
          b = i % highFrames
        const l = lows[a]!,
          r = highs[b]!
        lows[a] = low + (p.lowReturn! * l) / 100
        highs[b] = dry - low + (p.highReturn! * r) / 100
        y = lerp(dry, l + r, amount)
      }
      samples[i] = y / Math.sqrt(1 + y * y)
    }
  }
}
function render(p: Patch, f: AudioFrame) {
  f.left.fill(0)
  f.right.fill(0)
  const notes = playNotes(f.notes, f.length)
  const hits = p.trigger ? notes : [{ at: 0, length: f.length, note: 60, velocity: 108 }]
  if (!hits.length) return
  const source = material(p.source!, f.sources)
  if (!source) return
  const path = route(p)
  const cycles = slots.map(n => period(source, p['start' + n]! / 100))
  const draw = generator(p.seed!)
  const left = new Float32Array(f.left.length),
    right = new Float32Array(left.length)
  for (const [i, hit] of hits.entries()) {
    // Twelve simultaneous clouds, with oldest voice retirement on dense chords.
    const next = hits[i + 12]
    const stop = next ? Math.min(left.length, Math.round((next.at * 15 * f.rate) / f.tempo)) : left.length
    voice(p, f, source, path, cycles, hit, p.trigger ? [] : notes, stop, left, right, draw)
  }
  output(p, f)
}

// Stereo peak envelope for the source strip. Only the immutable local reels are cached.
const traces = new WeakMap<Source, string>()
function trace(source: Source) {
  const cached = traces.get(source)
  if (cached) return cached
  const width = 360
  let path = ''
  for (let x = 0; x < width; x++) {
    const begin = Math.floor((x * source.left.length) / width)
    const end = Math.ceil(((x + 1) * source.left.length) / width)
    let l = 0,
      r = 0
    for (let i = begin; i < end; i++) {
      l = Math.max(l, Math.abs(source.left[i]!))
      r = Math.max(r, Math.abs(source.right[i]!))
    }
    path += 'M' + (2 * x + 1) + ' ' + Math.round(68 - 66 * l) + 'V' + Math.round(68 + 66 * r)
  }
  if (reels.includes(source.id)) traces.set(source, path)
  return path
}
function face(state: Face) {
  const { html, svg, patch: p, change, tick } = state
  const edit = p.scene!
  const views = route(p)
  const view = views.at(0, edit).view
  const hits = playNotes(state.notes, state.length)
  const current = hits.findLast(h => h.at <= tick && (!p.trigger || h.at + h.length > tick))
  const playing = views.at(tick, current ? keyed(p, current.note) : 0)
  const pick = p.source!
  const builtIn = pick < reels.length
  const source = builtIn ? reel(pick) : undefined
  const gx = 'start' + edit,
    gy = 'size' + edit
  const x = view.start
  const y = (420 - view.size) / 4.12
  const position = (e: PointerEvent) => {
    const target = e.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    const x = bound((e.clientX - rect.left) / rect.width)
    const y = bound((e.clientY - rect.top) / rect.height)
    target.style.setProperty('--probeX', x * 100 + '%')
    target.style.setProperty('--probeY', y * 100 + '%')
    return { [gx]: Math.round(1000 * x) / 10, [gy]: Math.round(420 - 412 * y) }
  }
  function down(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    target.dataset.scanning = String(edit)
    position(e)
  }
  function drag(e: PointerEvent) {
    const target = e.currentTarget as HTMLElement
    if (target.hasPointerCapture(e.pointerId)) position(e)
  }
  function end(e: PointerEvent) {
    const target = e.currentTarget as HTMLElement
    if (target.hasPointerCapture(e.pointerId) && target.dataset.scanning === String(edit)) {
      change(position(e), { scene: edit, source: pick, [gx]: x, [gy]: view.size })
    }
    delete target.dataset.scanning
  }
  function adjust(e: KeyboardEvent) {
    const step = e.shiftKey ? 0.1 : 1
    const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    if (dx || dy) {
      e.preventDefault()
      change({
        [gx]: bound(Math.round((x + dx) * 10) / 10, 100),
        [gy]: Math.max(8, bound(view.size + dy * (e.shiftKey ? 1 : 8), 420)),
      })
    }
  }
  function toggle() {
    const time = state.now?.() ?? tick
    if (p.hold || time < 0) change({ hold: 1 - p.hold! })
    else change({ hold: 1, scene: views.at(time, current ? keyed(p, current.note) : 0).n })
  }
  function select(key: string) {
    const d = dials.find(f => f.key === key)!
    return html`<label>${d.label}
      <select aria-label=${'Drift Bank ' + d.label} @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${(d.choices ?? slots).map((text, i) => html`<option value=${i + d.min} .selected=${i + d.min === p[key]}>${text}</option>`)}
      </select></label>`
  }
  function control(key: string, scene: boolean) {
    const k = scene ? key + edit : key
    const d = (scene ? fields : dials).find(item => item.key === key)!
    if (d.choices) return select(key)
    const name = 'Drift Bank ' + (scene ? 'scene ' + edit + ' ' : '') + d.label
    const value = p[k]!
    return html`<label>
      <span>${d.label}</span><output>${Number(value.toFixed(2))}${d.unit}</output>
      <input type="range" aria-label=${name}
       min=${d.min} max=${d.max} step=${d.step} .value=${String(value)}
       @input=${(e: Event) => change({ [k]: Number((e.currentTarget as HTMLInputElement).value) })}>
    </label>`
  }
  const base = Math.floor((tick / views.step) % views.total)
  const mark = playing.view.start * 7.2
  const ruler = Array.from(
    { length: 65 },
    (_, i) => 'M' + i * 11.25 + ' 0v' + (i % 8 === 0 ? 13 : i % 4 === 0 ? 8 : 4),
  ).join('')
  const region = Math.min(720 - x * 7.2, view.size * 0.36)
  return html`<style>
    .driftFace {
      --gilt:#ffdb86;--phosphor:#79f9dd;--brass:#c69959;
      color:#e9f3ea;font:600 12px/1.25 system-ui;position:relative;isolation:isolate;
      padding:clamp(8px,1.5cqi,16px);border:1px solid #020e12;border-radius:15px 4px 15px 4px;
      box-shadow:inset 0 1px 1px #c6f1ede0,inset 0 -3px #061b1e,0 2px 6px #001416;
      background:repeating-linear-gradient(0deg,#fff1 0,transparent 1px 3px),
        linear-gradient(115deg,#45686b 0,#21494e 27%,#183237 65%,#3e6366 100%);
    }
    .driftFace .dbTools{
      display:grid;align-items:end;grid-template-columns:1.6fr 1.2fr repeat(4,1fr);gap:6px;
    }
    .driftFace .dbTools label{
      min-width:0;text-transform:uppercase;font:700 10px/1.4 system-ui;letter-spacing:.1em;color:#effbf7;
      text-shadow:0 1px #001;
    }
    .driftFace .dbTools select,.driftFace .dbTools button{
      width:100%;min-width:0;border-radius:4px;height:34px;padding:0 4px;font-size:12px;
      border:1px solid #051516;box-shadow:inset 0 1px 3px #000b,0 1px #bdece96b;
      background:#10272b;color:var(--phosphor);
    }
    .driftFace .dbTools button {
      color:#fff5d2;background:linear-gradient(#637477,#364a50 55%,#253b41);
      box-shadow:inset 0 1px 1px #e7f2e4ab,0 2px 2px #080f16;
    }
    .driftFace .dbLed {
      display:inline-block;width:7px;height:7px;border-radius:50%;box-shadow:inset 0 1px 2px #000,0 1px #f3fce859;
      background:#163339;vertical-align:middle;margin-right:5px
    }
    .driftFace .dbTools [aria-pressed=true] .dbLed,.driftFace [data-live] .dbLed{
      background:#fff5aa;box-shadow:0 0 3px 1px #edcf7c,0 0 8px #ffb52a
    }
    .driftFace .dbScreen {
      margin:10px 0 7px;padding:4px;border:1px solid #061016;border-radius:9px;
      background:linear-gradient(160deg,#917a53,#f6dd9c 10%,#77502b 17%,#1d3231 39%,#af894b 77%,#ffe8aa);
      box-shadow:inset 0 1px #fff5,0 2px 3px #01171e;
    }
    .driftFace .dbGlass {
      border:2px solid #030b0d;border-radius:6px;overflow:hidden;background:#041b1e;
      font:600 12px/1.3 ui-monospace,monospace;color:var(--phosphor)
    }
    .driftFace .dbMeter {
      display:flex;gap:4px 10px;align-items:center;flex-wrap:wrap;padding:6px 9px;
      background:#071c1f;text-transform:uppercase;letter-spacing:.035em;
    }
    .driftFace .dbMeter b {color:var(--gilt);font-size:12px}
    .driftFace .dbMeter span:last-child {margin-left:auto}
    .driftFace .dbPlot {
      position:relative;cursor:crosshair;touch-action:none;min-height:124px;height:clamp(124px,21cqi,190px);
      background:
        repeating-linear-gradient(90deg,#91ffde26 0 1px,transparent 1px 6.25%),
        repeating-linear-gradient(0deg,#91ffde12 0 1px,transparent 1px 12.5%),
        linear-gradient(106deg,#041a20c2,#00484170 52%,#00191fb5),
        var(--cascade) center 48%/cover;
      box-shadow:inset 0 1px 9px #000c,inset 0 -1px 6px #001a1b;
      border:0;width:100%;display:block;padding:0;border-radius:0;overflow:hidden;
    }
    .driftFace .dbPlot::after {
      content:'';position:absolute;inset:0;pointer-events:none;
      background:linear-gradient(174deg,#daeac719,transparent 47%,#0317131c 48%),
        repeating-linear-gradient(0deg,#0002 0 1px,transparent 1px 3px)
    }
    .driftFace .dbPlot svg{display:block;width:100%;height:100%;pointer-events:none}
    .driftFace .dbCue {
      width:15px;height:15px;border:2px solid #fffcd5;border-radius:50%;position:absolute;
      transform:translate(-50%,-50%);box-shadow:0 0 0 2px #42250c,0 0 8px 3px #ffc549;
      background:#ffe899;pointer-events:none;z-index:2
    }
    .driftFace .dbPlot[data-scanning] .dbCue {left:var(--probeX)!important;top:var(--probeY)!important}
    .driftFace .dbRoute {display:flex;height:6px;gap:2px;background:#000}
    .driftFace .dbRoute span{background:#28615d;min-width:1px}
    .driftFace .dbRoute span[data-hot]{background:var(--gilt);box-shadow:0 0 7px #ffc7668a}
    .driftFace .dbKeys {display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
    .driftFace .dbKeys button {
      position:relative;display:grid;gap:4px;padding:6px 5px 7px;min-height:68px;width:100%;min-width:0;
      background:linear-gradient(168deg,#487071 0,#243f43 50%,#172e33 85%);
      border:1px solid #000e14;box-shadow:inset 0 1px #b6dfd4a8,inset 0 -3px #112226,0 2px 2px #031517;
      text-shadow:0 1px #000;color:#eafdf3;font:700 12px/1 ui-monospace,monospace;
    }
    .driftFace .dbKeys button[data-idle]{color:#91a9aa;background:linear-gradient(#354d50,#172c2f)}
    .driftFace .dbKeys button[aria-pressed=true]{
      background:linear-gradient(#846835,#4c3a1d 34%,#362917);
      color:#ffebb4;border-color:#ffdb85;box-shadow:inset 0 0 8px #f1ca624a,0 0 5px #ffcc664f;
    }
    .driftFace .dbKeys svg {display:block;height:22px;width:100%;background:#051b1e;box-shadow:0 1px #fff3;border-radius:2px}
    .driftFace .dbKeys small{font:600 11px/1.1 ui-monospace,monospace}
    .driftFace .dbHeading {display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap;margin:12px 0 5px;
      font:700 11px/1.3 system-ui;letter-spacing:.08em;color:var(--gilt);text-shadow:0 1px #000}
    .driftFace .dbPages {
      display:flex;flex-wrap:wrap;align-items:center;gap:4px;
    }
    .driftFace .dbPages > label {
      flex:1;position:relative;text-align:center;cursor:pointer;padding:6px;
      border-radius:5px 5px 1px 1px;font:600 12px/1.4 system-ui;color:#d5f3ed;
      background:linear-gradient(#385257,#142427);border:1px solid #12252a;
      box-shadow:inset 0 1px #bbd2ce66;white-space:nowrap;
    }
    .driftFace .dbPages > label:has(:checked){
      background:linear-gradient(#ffe2a1,#bf9858);color:#152524;
    }
    .driftFace .dbPages > label:focus-within {outline:2px solid white}
    .driftFace .dbPages input[type=radio] {
      position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;margin:0
    }
    .driftFace .dbPages:has(input[type=radio][value="0"]:checked) .dbFields[data-page="0"],
    .driftFace .dbPages:has(input[type=radio][value="1"]:checked) .dbFields[data-page="1"],
    .driftFace .dbPages:has(input[type=radio][value="2"]:checked) .dbFields[data-page="2"]{display:grid}
    .driftFace .dbFields{
      display:none;flex-basis:100%;min-width:0;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px 10px;background:#071a1e99;
      border-radius:6px;padding:8px 9px 3px;box-shadow:inset 0 1px 2px #001014,0 1px #9bc6c764;
    }
    .driftFace .dbFields label {
      display:flex;flex-wrap:wrap;align-content:flex-end;justify-content:space-between;min-width:0;
      font:600 12px/1.3 system-ui;column-gap:3px;color:#f3fff4
    }
    .driftFace output {color:var(--gilt);font:600 12px/1.3 ui-monospace,monospace}
    .driftFace input[type=range] {margin:0;padding:0;width:100%;min-width:0;height:27px;accent-color:var(--gilt);cursor:ew-resize}
    .driftFace .dbFields select {
      width:100%;min-width:0;background:#0e2628;color:var(--phosphor);padding:4px;height:28px;
    }
    .driftFace .dbFields input[type=range] {
      appearance:none;background:linear-gradient(#051215,#07191a) center/100% 6px no-repeat,
        repeating-linear-gradient(90deg,#95d9cf80 0 1px,transparent 1px 10%) center/100% 12px no-repeat;
    }
    .driftFace .dbFields input::-webkit-slider-thumb {
      appearance:none;width:13px;height:19px;border:1px solid #181710;border-radius:3px;
      background:linear-gradient(90deg,#886533,#f4db91 38%,#322912 39% 57%,#e9b854 58%,#a27333);
      box-shadow:inset 0 1px #fff5c8,0 1px 3px #000;
    }
    .driftFace .dbFields input::-moz-range-thumb {
      width:12px;height:18px;background:linear-gradient(90deg,#886533,#f4db91 38%,#322912 39% 57%,#e9b854 58%,#a27333);
    }
    .driftFace :is(button,select,input,.dbPlot):focus-visible {outline:2px solid #fff6cf;outline-offset:1px}
    .driftFace .dbPlot:focus-visible {outline-offset:-3px}
    .driftFace :is(button,select):hover {border-color:var(--gilt)}
    @container (width < 640px) {
      .driftFace .dbTools {grid-template-columns:1.4fr 1fr 1fr}
      .driftFace .dbFields {grid-template-columns:repeat(3,minmax(0,1fr))}
    }
    @container (width < 500px){
      .driftFace .dbKeys {grid-template-columns:repeat(4,minmax(0,1fr))}
      .driftFace .dbFields {grid-template-columns:repeat(2,minmax(0,1fr))}
      .driftFace .dbMeter {font-size:11px;padding:5px;gap:3px 6px}
    }
    @container (width < 340px){
      .driftFace .dbTools {grid-template-columns:repeat(2,minmax(0,1fr))}
      .driftFace .dbKeys button {padding:5px 2px;min-height:62px}
      .driftFace .dbHeading {font-size:10px}
    }
  </style>
  <div class="driftFace">
    <div class="dbTools">
      ${['source', 'path', 'division', 'count', 'trigger'].map(select)}
      <button type="button" aria-pressed=${String(!!p.hold)} @click=${toggle} title="Latch the current scene">
        <i class="dbLed"></i>Hold
      </button>
    </div>
    <div class="dbScreen">
      <div class="dbGlass">
        <div class="dbMeter">
          <b>${materials[pick]}</b>
          <span>${builtIn ? '2.00 s' : 'Pad must be loaded'}</span>
          <span>${p.hold ? 'Held' : current && keyed(p, current.note) ? 'Key' : 'Play'} ${playing.n} · ${p.hold ? '' : (base + 1) + '/'}${views.total}</span>
        </div>
        <div class="dbPlot" role="slider" tabindex="0" aria-label=${'Scene ' + edit + ' start, up and down set grain length'}
          aria-valuemin="0" aria-valuemax="100" aria-valuenow=${x}
          aria-valuetext=${x + ' percent, ' + view.size + ' milliseconds'}
          title="Across sets start, up lengthens the grain"
          @pointerdown=${down} @pointermove=${drag} @pointerup=${end}
          @lostpointercapture=${(e: PointerEvent) => {
            delete (e.currentTarget as HTMLElement).dataset.scanning
          }}
          @keydown=${adjust}>
          <svg aria-hidden="true" viewBox="0 0 720 136" preserveAspectRatio="none">
            <path d=${ruler} stroke="#b3ffe9" fill="none"/>
            <path d="M0 68H720" stroke="#95ffef99"/>
            ${
              source
                ? svg`<path d=${trace(source)} stroke="#051e21" stroke-width="4"/>
              <path d=${trace(source)} stroke="#91ffe1" stroke-width="1.55"/>`
                : slots.map(
                    n =>
                      svg`<path d=${'M' + ((n - 1) * 90 + 45) + ' 21v94'} stroke="#8bf4d7" stroke-dasharray="2 6" />`,
                  )
            }
            ${source ? svg`<rect x=${x * 7.2} y="0" height="136" width=${region} fill="#ffcf51" opacity=".28"/>` : null}
            <path d=${'M' + mark + ' 0v136'} stroke="#fffedf" stroke-width="2" stroke-dasharray="4 4"/>
            <path d=${'M' + x * 7.2 + ' 0v136M0 ' + y * 1.36 + 'h720'} stroke="#ffcf52" stroke-width="2"/>
            <path d=${ruler} stroke="#b3ffe9" fill="none" transform="translate(0 136) scale(1 -1)"/>
          </svg>
          <i class="dbCue" style=${'left:' + x + '%;top:' + y + '%'}></i>
        </div>
        <div class="dbRoute" aria-hidden="true">
          ${views.order.map(n => html`<span style=${'flex:' + p['span' + n]} ?data-hot=${playing.n === n}></span>`)}
        </div>
        <div class="dbMeter"><b>Edit ${edit}</b><span>Start ${x}%</span><span>Grain ${view.size} ms</span></div>
      </div>
    </div>
    <div class="dbKeys">
      ${slots.map(n => {
        const v = views.at(0, n).view
        const a = v.start,
          b = 21 - v.size / 21
        const led = playing.n === n
        return html`<button type="button" ?data-live=${led} ?data-idle=${n > p.count!}
          aria-pressed=${String(edit === n)} aria-label=${'Edit scene ' + n + ', ' + v.span + ' pulses' + (led ? ', playing' : '')}
          @click=${() => change({ scene: n })}>
          <span><i class="dbLed"></i>${String(n).padStart(2, '0')}</span>
          <svg viewBox="0 0 100 22" aria-hidden="true" preserveAspectRatio="none">
            <path d="M0 11H100 M25 0V22 M50 0V22 M75 0V22" stroke="#26504b"/>
            <path d=${'M' + a + ' 0V22 M0 ' + b + 'H100'} stroke=${edit === n ? '#ffdb87' : '#84f0d8'} stroke-width="2"/>
            <rect width=${v.gain * 0.8} y="19" height="3" fill="#8ac8c6"/>
          </svg>
          <small>×${v.span}</small>
        </button>`
      })}
    </div>
    <div class="dbHeading">
      <span>SCENE ${String(edit).padStart(2, '0')}</span>
      <span>${p.hold ? 'HELD' : edit > p.count! ? 'OUTSIDE LOOP' : 'CLOUD'}</span>
    </div>
    <div class="dbPages" role="group" aria-label="Drift Bank editor">
      ${groups.map(
        (group, i) => html`<label>
        <input type="radio" name=${'driftBankEditor' + state.channel} value=${i} ?checked=${i === 0}>
        ${group.label}
      </label>`,
      )}
      ${groups.map(
        (group, i) => html`<div class="dbFields" data-page=${i}>
        ${group.keys.map(key => control(key, i === 0))}
      </div>`,
      )}
    </div>
  </div>`
}
export const device: Device = {
  id: 'driftbank',
  title: 'Drift Bank',
  kind: 'instrument',
  help: 'Play a note or choose Drone. Select a scene and drag across the waveform for start, up for longer grains. Hold locks one scene. Empty pads are silent.',
  accent: '#83f2d7',
  surface: '#113137',
  continuous: p => !p.trigger,
  dials,
  presets,
  render,
  face,
}
