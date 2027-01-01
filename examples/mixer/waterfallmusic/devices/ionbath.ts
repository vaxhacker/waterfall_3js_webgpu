import { endLoop, noteLimit } from '@waterfallmusic/sdk/devices/types'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import type { AudioFrame, Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { choiceMenu } from '@waterfallmusic/sdk/choice'

const divisions = [2, 1, 0.5, 2 / 3]
const speeds = [0.25, 0.5, 1, 2, 4]
const families = ['Metal', 'Liquid', 'Electric']
const pulses = Array.from({ length: 16 }, (_, i) => i)
const gains = [0, 58, 100, 124]
const levels = ['Rest', 'Soft', 'Hit', 'Pinned']
const tau = 2 * Math.PI
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const wrap = (x: number, count: number) => ((x % count) + count) % count
const family = (slot: number) => (slot <= 43 ? 0 : slot <= 85 ? 1 : 2)
const sequence = (line: string): Patch => Object.fromEntries(pulses.map(i => ['gate' + i, Number(line[i])]))
const pattern = sequence('3010201203102121')
const dial = (
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  advanced = true,
): Dial => ({ key, label, min, max, step: 1, value, unit, advanced })
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value),
  choices,
})
const toggle = (key: string, label: string, value = 0) => menu(key, label, ['Off', 'On'], value)
const dials = [
  dial('slot', 'Sample', 1, 127, 92),
  menu('mode', 'Selection', ['Single', 'Random'], 1),
  dial('width', 'Range', 1, 127, 121),
  dial('seed', 'Draw seed', 1, 999, 137),
  menu('trigger', 'Trigger', ['Grid', 'MIDI']),
  dial('steps', 'Steps', 1, 16, 16),
  menu('division', 'Sync', ['1/8', '1/16', '1/32', '1/16 T'], 1),
  menu('direction', 'Direction', ['Forward', 'Reverse', 'Bounce']),
  dial('offset', 'Rotate', -15, 15, 0),
  ...pulses.map(i => menu('gate' + i, 'Pulse ' + (i + 1), levels, pattern['gate' + i]!)),
  dial('pitch', 'Pitch', -24, 24, -3, 'st', false),
  dial('speed', 'Speed', 25, 250, 112, '%', false),
  dial('grain', 'Grain', 5, 110, 34, 'ms', false),
  dial('smooth', 'Smooth', 0, 100, 72, '%', false),
  dial('attack', 'Attack', 0, 100, 1, 'ms', false),
  dial('decay', 'Decay', 1, 240, 89, 'ms', false),
  dial('sustain', 'Sustain', 0, 100, 58, '%', false),
  dial('release', 'Release', 1, 700, 168, 'ms', false),
  menu('effect', 'Processor', ['Bypass', 'Pitch shift', 'Distortion', 'Ring mod', 'Bit crush'], 2),
  dial('x', 'Effect X', 0, 100, 32),
  dial('y', 'Effect mix', 0, 100, 28, '%'),
  toggle('record', 'Write motion'),
  toggle('play', 'Play motion'),
  toggle('glide', 'Interpolate', 1),
  dial('span', 'Motion steps', 1, 16, 16),
  dial('cursor', 'Write cell', 1, 16, 1),
  menu('rate', 'Motion rate', ['¼×', '½×', '1×', '2×', '4×'], 2),
  ...pulses.flatMap(i => [
    dial('mx' + i, 'Motion X ' + (i + 1), -1, 100, [16, 58, 90, 42][i / 4] ?? -1),
    dial('my' + i, 'Motion Y ' + (i + 1), -1, 100, [20, 88, 54, 31][i / 4] ?? -1),
  ]),
  menu('filter', 'Main filter', ['Bypass', 'Low pass', 'Band pass', 'High pass', 'Notch'], 1),
  dial('cut', 'Cutoff', 0, 100, 89),
  dial('peak', 'Resonance', 0, 100, 17),
  toggle('loop', 'Repeat'),
  menu('interval', 'Loop length', ['1/128', '1/64', '1/32', '1/16', '1/8'], 2),
  dial('softness', 'Loop softness', 0, 100, 33, '%'),
  toggle('space', 'Space', 1),
  dial('wet', 'Space mix', 0, 100, 20, '%'),
  dial('size', 'Size', 0, 100, 61, '%'),
  dial('position', 'Position', 0, 100, 32, '%'),
  toggle('compress', 'Compressor', 1),
  dial('makeup', 'Comp out', -12, 15, 3, 'dB'),
  dial('pan', 'Pan', -100, 100, 0),
  dial('level', 'Level', 0, 150, 86, '%'),
]
const fields = new Map(dials.map(d => [d.key, d]))

// Address each draw independently so editing a gate cannot shift later draws.
function draw(n: number) {
  let u = Math.imul(n ^ (n >>> 16), 0x21f0aaad)
  u = Math.imul(u ^ (u >>> 15), 0x735a2d97)
  return ((u ^ (u >>> 15)) >>> 0) / 4294967296
}
function cell(p: Patch, k: number) {
  const n = p.steps!
  const phase = k % Math.max(1, 2 * n - 2)
  const index = p.direction === 2 ? Math.min(phase, 2 * n - 2 - phase) : p.direction ? n - 1 - k : k
  return wrap(index + p.offset!, n)
}
function slotFor(p: Patch, at: number, pin: boolean) {
  if (pin || !p.mode) return p.slot!
  const rand = draw(p.seed! * 65537 + Math.round(at * 960))
  return 1 + ((p.slot! - 1 + Math.floor(p.width! * rand)) % 127)
}
function vary(p: Patch) {
  let key = 31
  for (const i of pulses) key = Math.imul(key, 7) + p['gate' + i]!
  const next: Patch = {}
  for (const i of pulses) {
    if (p['gate' + i] === 3) continue
    const u = draw(key + i)
    next['gate' + i] = i !== 0 && u < 0.44 ? 0 : u < 0.69 ? 1 : 2
  }
  return next
}
function process(p: Patch, score: Score) {
  if (p.trigger) return { notes: score.notes.slice(0, noteLimit(score)) }
  const notes: Hit[] = []
  const step = divisions[p.division!]!
  for (let k = 0; k < 512 && k * step < score.length; k++) {
    const at = k * step
    const gate = p['gate' + cell(p, k)]!
    if (!gate) continue
    const slot = slotFor(p, at, gate === 3)
    notes.push({
      at,
      length: Math.min(step * 0.78, score.length - at),
      velocity: gains[gate]!,
      note: 60,
      articulation: 'ionbath-' + slot,
    })
  }
  return { notes }
}
function material(p: Patch, h: Hit) {
  const a = h.articulation?.match(/^ionbath-(\d+)$/)
  const n = Number(a?.[1])
  return n >= 1 && n <= 127 ? n : slotFor(p, h.at, false)
}

// A filter drag renders the same strikes over and over. Keep a small bank of
// immutable one-shots, keyed by their only inputs, including the panel's 12 kHz.
const strikes = new Map<string, Float32Array>()
function strike(slot: number, hz: number) {
  const key = slot + '/' + hz
  const sample = strikes.get(key) ?? makeStrike(slot, hz)
  strikes.delete(key)
  strikes.set(key, sample)
  if (strikes.size > 32) strikes.delete(strikes.keys().next().value!)
  return sample
}

// Inharmonic bell modes, delayed rising bubbles and phase-modulated
// capacitor discharges have distinct envelopes.
function makeStrike(slot: number, hz: number) {
  const group = family(slot)
  const color = (lane: number) => draw(263 * slot + lane)
  const f = [146, 168, 54][group]! * 2 ** (color(1) * [2.8, 2, 2.6][group]!)
  const life = 0.16 + 0.26 * color(2)
  const out = new Float32Array(Math.ceil(life * hz) + 2)
  const splash = color(3)
  const take = recording([9, 8, 15][group]!)
  const speed = (take.rate / hz) * (0.65 + color(1))
  let state = 739 * slot,
    previous = 0
  const depth = 1 + color(4) * 5
  const alloy = 2.19 + 0.77 * color(5)
  const bend = color(6) * 5
  const bubbles = [0.012 + 0.03 * color(7), 0.063 + 0.037 * color(8)]
  for (let i = 0; i < out.length - 2; i++) {
    state = (Math.imul(1664525, state) + 1013904223) | 0
    const noise = state / 2147483648
    const t = i / hz
    const fall = Math.exp((-4.8 * t) / life)
    const phi = tau * f * t
    const snap = (noise - previous) * Math.exp(-t * (190 + 400 * splash)) * 0.24
    previous = noise
    let body = 0
    if (group === 0) {
      const ring =
        Math.sin(phi * alloy) +
        0.66 * Math.sin(phi * (alloy * 1.56 + 0.11)) +
        0.43 * Math.sin(phi * (alloy * 2.53 + 0.24))
      body = 0.36 * Math.sin(phi) + ring * fall * 0.24 + noise * 0.26 * Math.exp(-t * (39 + 90 * splash))
    } else if (group === 1) {
      body = 0.75 * Math.sin(phi * (1.6 - 0.72 * Math.exp(-t * 57))) * Math.exp(-t * 24)
      for (const delay of bubbles) {
        const u = t - delay
        if (u > 0) body += 0.69 * Math.exp(-u * 29) * Math.sin(tau * f * u * (1 + 0.93 * splash + 2 * u))
      }
      body += noise * 0.065
    } else {
      const sweep = phi + tau * f * 0.013 * bend * (1 - Math.exp(-t / 0.013))
      const spark = Math.sin(phi * alloy) * depth * Math.exp(-t * (44 + 78 * splash))
      body = 0.79 * Math.sin(sweep + spark) + 0.16 * noise * Math.exp(-t * 66)
    }
    out[i] =
      ((readTake(take, i * speed) + 0.45 * body) * fall + snap) *
      Math.min(1, i / (hz * 0.00065), (life - t) / 0.005)
  }
  return out
}
function read(a: Float32Array, t: number) {
  const i = Math.floor(t)
  return i < 0 || i + 1 >= a.length ? 0 : a[i]! + (a[i + 1]! - a[i]!) * (t - i)
}

// Two overlapping grains. Jump distance controls time, local slope controls
// pitch. Release always starts at the envelope's current height.
function sound(p: Patch, f: AudioFrame, h: Hit, sample: Float32Array, start: number, rateRatio: number) {
  const hz = f.rate
  const speed = (p.speed! / 100) * rateRatio
  const ratio =
    rateRatio * clamp((f.root / 440) * 2 ** ((h.note - 60 + p.pitch! + (h.bend ?? 0)) / 12), 0.0625, 8)
  const hop = Math.round((hz * p.grain!) / 1000)
  const fade = Math.max(1, (hop * p.smooth!) / 100)
  const attack = Math.max(1, (p.attack! * hz) / 1000),
    decay = (p.decay! * hz) / 1000
  const sustain = p.sustain! / 100
  const height = (n: number) =>
    n < attack ? n / attack : 1 - (1 - sustain) * Math.min(1, (n - attack) / decay)
  const gate = Math.max(1, Math.round((h.length * hz * 15) / f.tempo))
  const release = Math.max(1, (hz * p.release!) / 1000)
  const top = height(gate)
  const duration = Math.min(gate + release, sample.length / speed)
  const count = Math.min(f.left.length - start, Math.ceil(duration))
  for (let i = 0; i < count; i++) {
    const phase = i % hop
    const position = (i - phase) * speed + phase * ratio
    let y = read(sample, position)
    if (i >= hop && phase < fade) {
      const w = phase / fade
      const last = read(sample, position + hop * (ratio - speed))
      y = last + (y - last) * w * w * (3 - 2 * w)
    }
    const gain = i < gate ? height(i) : top * (1 - (i - gate) / release) ** 2
    const index = start + i
    f.left[index] =
      f.left[index]! + ((y * gain * h.velocity) / 127) * Math.min(1, ((duration - i) * 350) / hz)
  }
}

// Record the start of each strike and repeat that audio up to the next gate.
// Equal-power fades at the seams keep the original transient intact.
function repeat(p: Patch, f: AudioFrame, starts: number[]) {
  const span = Math.max(8, Math.round((15 / f.tempo) * f.rate * 2 ** (p.interval! - 3)))
  const fade = Math.round((p.softness! / 100) * span * 0.28)
  for (const [j, at] of starts.entries()) {
    const stop = starts[j + 1] ?? f.left.length
    if (at + span >= stop) continue
    const source = f.left.slice(at, Math.min(stop, at + span + fade))
    for (let i = at + span; i < stop; i++) {
      const pos = (i - at) % span
      const x = source[pos]!
      if (pos < fade) {
        const angle = ((pos + 0.5) / fade) * Math.PI * 0.5
        f.left[i] = Math.sin(angle) * x + Math.cos(angle) * source[span + pos]!
      } else f.left[i] = x
    }
  }
}

type Point = { at: number; x: number; y: number }
function trace(p: Patch): Point[] {
  const points = []
  for (let i = 0; i < p.span!; i++) {
    const x = p['mx' + i]!,
      y = p['my' + i]!
    if (x >= 0 && y >= 0) points.push({ at: i, x, y })
  }
  return points
}
function location(p: Patch, tick: number) {
  return (tick * speeds[p.rate!]!) % p.span!
}
function motion(p: Patch, path: Point[], tick: number) {
  if (!p.play || !path.length || p.record) return { x: p.x!, y: p.y! }
  const t = location(p, tick)
  const end = path.findIndex(point => point.at > t)
  const a = path[(end === -1 ? path.length : end) - 1] ?? path[path.length - 1]!
  if (!p.glide || path.length === 1) return a
  const b = path[end] ?? path[0]!
  const alpha = wrap(t - a.at, p.span!) / wrap(b.at - a.at, p.span!)
  return { x: a.x + alpha * (b.x - a.x), y: a.y + alpha * (b.y - a.y) }
}
function effect(p: Patch, f: AudioFrame, starts: number[]) {
  const path = trace(p)
  const kind = p.effect!
  const pitch = kind === 1 ? f.left.slice() : undefined
  const hop = Math.ceil(0.027 * f.rate)
  let amount = 0,
    mix = 0,
    phase = 0,
    held = 0,
    window = 0,
    cursor = 0,
    anchor = 0
  for (let i = 0; i < f.left.length; i++) {
    if (i % 16 === 0) {
      const v = motion(p, path, (i * f.tempo) / (15 * f.rate))
      mix = v.y / 100
      if (pitch) amount = 2 ** ((v.x - 50) / 50)
      else if (kind === 2) amount = 1 + v.x * v.x * 0.002
      else if (kind === 3) amount = (tau * 31 * 2 ** (v.x / 17)) / f.rate
      else {
        amount = 2 ** (12 - Math.round(v.x * 0.09))
        window = Math.max(1, Math.round(1 + (f.rate * v.x * v.x) / 24000000))
      }
    }
    const dry = f.left[i]!
    let wet = dry
    if (pitch) {
      // Keep both time anchors inside this strike. A lookahead could
      // otherwise pull a future attack into a rest.
      while (cursor < starts.length && starts[cursor]! <= i) anchor = starts[cursor++]!
      const t = (i - anchor) % hop
      const w = 0.5 - 0.5 * Math.cos((Math.PI * t) / hop)
      const end = (starts[cursor] ?? pitch.length) - 1
      const a = i + t * (amount - 1),
        b = i + (t - hop) * (amount - 1)
      wet = (1 - w) * (a > end ? dry : read(pitch, a)) + w * (b < anchor || b > end ? dry : read(pitch, b))
    } else if (kind === 2) wet = 0.57 * Math.tanh(dry * amount)
    else if (kind === 3) {
      phase += amount
      wet = Math.sin(phase) * dry
    } else {
      if (i % window === 0) {
        // Companding preserves low-level attacks even at the coarsest depth.
        const code = Math.round(Math.sqrt(Math.abs(dry)) * amount)
        held = Math.sign(dry) * (code / amount) ** 2
      }
      wet = held
    }
    f.left[i] = dry + mix * (wet - dry)
  }
}
const cutoff = (value: number) => 65 * 2 ** (value * 0.081)
function filter(p: Patch, f: AudioFrame) {
  // Trapezoidal state-variable filter with two integrator states.
  const g = Math.tan(Math.PI * Math.min(0.44, cutoff(p.cut!) / f.rate))
  const k = 1.98 - (1.86 * p.peak!) / 100
  const d = 1 / (1 + g * (g + k))
  let a = 0,
    b = 0
  for (let i = 0; i < f.left.length; i++) {
    const band = (a + g * (f.left[i]! - b)) * d
    const low = b + g * band
    const high = f.left[i]! - k * band - low
    a = 2 * band - a
    b = 2 * low - b
    f.left[i] = p.filter === 1 ? low : p.filter === 2 ? band : p.filter === 3 ? high : high + low
  }
}
function room(p: Patch, f: AudioFrame) {
  const depth = p.position! / 100,
    size = p.size! / 100,
    mix = p.wet! / 100
  const lengths = [0.023, 0.0311, 0.0393, 0.0449].map(t => Math.ceil(t * f.rate * (0.48 + size)))
  const lines = lengths.map(n => new Float32Array(n))
  const feedback = 0.45 + 0.46 * size
  // Three of the four lines take the input upside down, and each side hears two
  // lines. That keeps one resonance from standing out in a long tail.
  const gains = [0.55, -0.55, -0.55, -0.55]
  const damp = 0.86 - depth * 0.5
  const heard = new Float64Array(4)
  const pre = new Float32Array(Math.ceil(f.rate * (0.002 + depth * 0.051)))
  for (let i = 0; i < f.left.length; i++) {
    const raw = f.left[i]!
    const send = pre[i % pre.length]!
    pre[i % pre.length] = raw
    let sum = 0
    for (let j = 0; j < 4; j++) {
      const line = lines[j]!
      const value = heard[j]! + damp * (line[i % line.length]! - heard[j]!)
      heard[j] = value
      sum += value
    }
    // Orthogonal reflection across the diagonal couples four delay lines.
    for (let j = 0; j < 4; j++) {
      const line = lines[j]!
      line[i % line.length] = send * gains[j]! + (sum * 0.5 - heard[j]!) * feedback
    }
    f.left[i] = raw * (1 - mix) + mix * (heard[0]! + heard[3]!)
    f.right[i] = raw * (1 - mix) + mix * (heard[1]! + heard[2]!)
  }
}
function output(p: Patch, f: AudioFrame) {
  const gain = (p.level! / 100) * (p.compress ? 10 ** (p.makeup! / 20) : 1)
  const theta = ((p.pan! + 100) * Math.PI) / 400
  const gl = p.pan === 100 ? 0 : Math.cos(theta) * gain
  const gr = p.pan === -100 ? 0 : Math.sin(theta) * gain
  const recovery = Math.exp(-1 / (0.055 * f.rate))
  // Instant gain cuts put sharp corners back into a resonant low pass.
  // Average the next millisecond of linked gain, leaving the audio on its beat.
  const attack = p.compress ? Math.max(1, Math.round(f.rate * 0.001)) : 1
  const envelope = new Float64Array(attack)
  let peak = 0
  let sum = 0
  for (let i = 1 - attack; i < f.left.length; i++) {
    if (p.compress) {
      const next = i + attack - 1
      if (next < f.left.length)
        peak = Math.max(Math.abs(f.left[next]!), Math.abs(f.right[next]!), peak * recovery)
      const target = peak > 0.21 ? (0.21 / peak) ** 0.78 : 1
      const slot = next % attack
      sum += target - envelope[slot]!
      envelope[slot] = target
      if (i < 0) continue
    }
    const scale = p.compress ? sum / attack : 1
    f.left[i] = Math.tanh(f.left[i]! * scale * gl)
    f.right[i] = Math.tanh(f.right[i]! * scale * gr)
  }
}
function render(p: Patch, f: AudioFrame) {
  f.left.fill(0)
  f.right.fill(0)
  const hits = f.scheduled ? f.notes : process(p, f).notes
  if (!hits.length || !p.level) return
  const bank = new Map<number, Float32Array>()
  const starts: number[] = []
  const rate = Math.min(f.rate, 48000)
  for (const h of hits.slice(0, noteLimit(f))) {
    const start = Math.round((h.at * f.rate * 15) / f.tempo)
    if (start < 0 || start >= f.left.length) continue
    starts.push(start)
    const slot = material(p, h)
    let sample = bank.get(slot)
    if (!sample) {
      sample = strike(slot, rate)
      bank.set(slot, sample)
    }
    sound(p, f, h, sample, start, rate / f.rate)
  }
  if (p.loop || p.effect === 1) starts.sort((a, b) => a - b)
  if (p.loop) repeat(p, f, starts)
  if (p.effect) effect(p, f, starts)
  if (p.filter) filter(p, f)
  if (p.space && p.wet) room(p, f)
  else f.right.set(f.left)
  output(p, f)
  endLoop(f)
}

const presets: Device['presets'] = [
  {
    name: 'Violet rain',
    patch: {
      ...sequence('3101201002102120'),
      slot: 50,
      width: 36,
      speed: 69,
      rate: 1,
      effect: 1,
      play: 1,
      peak: 31,
      size: 90,
      position: 59,
      wet: 36,
      release: 290,
      pitch: 2,
    },
  },
  {
    name: 'Nickel foil',
    patch: {
      ...sequence('3020012002010001'),
      slot: 14,
      width: 24,
      seed: 882,
      direction: 2,
      grain: 12,
      speed: 145,
      sustain: 17,
      pitch: 4,
      effect: 3,
      play: 1,
      filter: 3,
      cut: 52,
      peak: 34,
      wet: 17,
      pan: 12,
    },
  },
  {
    name: 'Low voltage',
    patch: {
      ...sequence('3001012030001010'),
      slot: 107,
      width: 18,
      pitch: -12,
      decay: 132,
      seed: 5,
      speed: 91,
      cut: 62,
      x: 52,
      y: 46,
      space: 0,
      makeup: 5,
    },
  },
  {
    name: 'Frozen current',
    patch: {
      ...sequence('2000000020010000'),
      slot: 39,
      mode: 0,
      speed: 47,
      pitch: -16,
      division: 0,
      loop: 1,
      softness: 79,
      interval: 1,
      effect: 4,
      play: 1,
      glide: 0,
      span: 8,
      rate: 3,
      mx2: 88,
      my2: 100,
      mx6: 70,
      my6: 60,
      filter: 2,
      cut: 68,
      size: 76,
      wet: 24,
      release: 385,
      position: 91,
    },
  },
  {
    name: 'Arc fountain',
    patch: {
      ...sequence('3020201032002012'),
      slot: 89,
      width: 112,
      steps: 13,
      division: 3,
      direction: 1,
      pitch: 1,
      speed: 76,
      attack: 6,
      sustain: 39,
      effect: 1,
      x: 87,
      y: 39,
      filter: 4,
      cut: 55,
      peak: 41,
      size: 41,
      wet: 28,
      pan: -14,
    },
  },
]

function waveform(slot: number) {
  const samples = strike(slot, 12000)
  let d = ''
  for (let i = 0; i < 180; i++) {
    const end = ((i + 1) * samples.length) / 180
    let lo = 0,
      hi = 0
    for (let j = Math.floor((i * samples.length) / 180); j < end; j++) {
      lo = Math.min(lo, samples[j]!)
      hi = Math.max(hi, samples[j]!)
    }
    d += 'M' + i + ' ' + (25 - 22 * hi).toFixed(1) + 'V' + (25.5 - 22 * lo).toFixed(1)
  }
  return d
}
function face(state: Face) {
  const { html, svg, patch: p, change, tick, now } = state
  const running = (now?.() ?? -1) >= 0
  const pulse = Math.floor(tick / divisions[p.division!]!)
  const active = cell(p, pulse)
  const on = process(p, state).notes.findLast(h => h.at <= tick)
  const current = running && on ? material(p, on) : p.slot!
  const path = trace(p)
  const edit = Math.min(p.cursor!, p.span!) - 1
  const index = running ? Math.floor(location(p, tick)) : edit
  const xy = motion(p, path, tick)
  const set = (key: string) => (event: Event) =>
    change({ [key]: Number((event.currentTarget as HTMLInputElement).value) })
  const range = (key: string, label?: string) => {
    const field = fields.get(key)!
    return html`<label class="ib-range" style=${'--fill:' + (100 * (p[key]! - field.min)) / (field.max - field.min) + '%'}><span>${label ?? field.label}</span>
      <output>${p[key]}${field.unit}</output>
      <input type="range" aria-label=${field.label} min=${field.min} max=${field.max}
        .value=${String(p[key])} @input=${set(key)}></label>`
  }
  const select = (key: string) => {
    const field = fields.get(key)!
    return (
      state.illustratedDial?.(field, p[key]!, n => change({ [key]: n })) ??
      choiceMenu(html, field, p[key]!, n => change({ [key]: n }))
    )
  }
  const toggle = (key: string, label?: string) => {
    const switchIt = () => {
      const values: Patch = { [key]: p[key] ? 0 : 1 }
      if (key === 'record') values.play = 0
      if (key === 'play') values.record = 0
      change(values)
    }
    return html`<button type="button" class="ib-toggle" data-key=${key} aria-pressed=${!!p[key]}
      @click=${switchIt}>${label ?? fields.get(key)!.label}</button>`
  }
  const pad = (main: boolean) => {
    const x = main ? xy.x : p.cut!,
      y = main ? xy.y : p.peak!
    const update = (a: number, b: number) => {
      const u = Math.round(clamp(a, 0, 100)),
        v = Math.round(clamp(b, 0, 100))
      if (!main) return change({ cut: u, peak: v })
      const values: Patch = { x: u, y: v, play: 0 }
      if (p.record) {
        const at = now?.() ?? tick
        const n = at < 0 ? edit : Math.floor(location(p, at))
        values['mx' + n] = u
        values['my' + n] = v
      }
      change(values)
    }
    const point = (e: PointerEvent) => {
      const target = e.currentTarget as HTMLElement
      if (e.type === 'pointerdown' && e.button === 0) target.setPointerCapture(e.pointerId)
      else if (!target.hasPointerCapture(e.pointerId)) return
      const rect = target.getBoundingClientRect()
      update((100 * (e.clientX - rect.left)) / rect.width, 100 * (1 - (e.clientY - rect.top) / rect.height))
    }
    const key = (e: KeyboardEvent) => {
      const step = e.shiftKey ? 1 : 5
      if (e.key === 'ArrowLeft') update(x - step, y)
      else if (e.key === 'ArrowRight') update(x + step, y)
      else if (e.key === 'ArrowUp') update(x, y + step)
      else if (e.key === 'ArrowDown') update(x, y - step)
      else return
      e.preventDefault()
    }
    const effectName = ['Amount', 'Shift', 'Drive', 'Carrier', 'Crush'][p.effect!]!
    const axis = main
      ? effectName + ' ' + (p.effect === 1 ? ((x - 50) * 0.24).toFixed(1) + ' st' : Math.round(x))
      : Math.round(cutoff(x)) + ' Hz'
    const ordinate = (main ? 'Mix ' : 'Res ') + Math.round(y) + '%'
    return html`<div class="ib-display">
      <div class="ib-screen" data-main=${main} role="group" tabindex="0"
        aria-label=${(main ? 'Motion' : 'Filter') + ' XY · ' + axis + ' · ' + ordinate}
        @keydown=${key} @pointerdown=${point} @pointermove=${point}>
        <svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">
          <path d=${'M0 ' + (100 - y) + 'H100 M' + x + ' 0V100'} stroke="currentColor" opacity=".74" stroke-width=".55"/>
          ${
            main
              ? svg`<polyline points=${path.map(a => a.x + ',' + (100 - a.y)).join(' ')}
            stroke="#fff7b4" stroke-dasharray=${p.glide ? 'none' : '2 2'} fill="none" stroke-width="1.1"/>
            ${path.map(a => svg`<rect x=${a.x - 1} y=${99 - a.y} width="2" height="2" fill=${a.at === index ? 'white' : '#ffe979'}/>`)}`
              : svg`<polyline points=${response(p)} stroke="#9ffff9" fill="none" stroke-width="1.6"/>`
          }
        </svg>
        <i style=${`left:${x}%;top:${100 - y}%`}></i>
      </div>
      <div class="ib-read"><span>${axis}</span><span>${ordinate}</span></div></div>`
  }
  const clear = () =>
    change(
      Object.fromEntries(
        pulses.flatMap(i => [
          ['mx' + i, -1],
          ['my' + i, -1],
        ]),
      ),
    )
  return html`<style>
    .ib-lab,.ib-lab *{box-sizing:border-box;min-width:0}
    .ib-lab{color-scheme:light;container:ib / inline-size;font:600 12px/1.24 system-ui,sans-serif;color:#241f44;
      background:linear-gradient(115deg,#9ba3be,#f4ffff 12%,#dbcdea 32%,#e5ecff 54%,#bbb6d8 82%,#ecf9fc);
      border:1px solid #5d5475;border-radius:17px 7px 17px 7px;box-shadow:inset 0 2px white,inset 0 -3px #585c76,0 5px 6px #060721aa;
      padding:clamp(6px,1.15cqi,11px);overflow-wrap:normal}
    .ib-lab .ib-part{border:1px solid #8787a3;border-radius:10px;padding:7px;align-content:start;
      background:linear-gradient(125deg,#ffffffca,#c1c3d95c),repeating-linear-gradient(0deg,#8893ba20 0 1px,#efebff55 1px 2px);
      box-shadow:inset 0 1px 1px white,inset 0 -2px 3px #88819a88,0 1px 1px white}
    .ib-lab button,.ib-lab :is(select, music-dropdown){border-radius:5px;color:#2a2044;background:linear-gradient(#fff,#e6e8f4 46%,#aaaec7 50%,#d1d4e2);
      box-shadow:inset 0 1px white,0 2px 2px #18183942;border:1px solid #77748e;
      font:700 12px/1.1 system-ui,sans-serif;cursor:pointer;padding:5px;min-height:30px}
    .ib-lab :is(select, music-dropdown){--drop-focus:#ff961e;background:#272142;color:#f4f6ff;box-shadow:inset 1px 2px 3px #0e0d24,0 1px white}
    .ib-lab button[aria-pressed=true]{background:linear-gradient(#6f49bc,#413777);box-shadow:inset 1px 2px 3px #292047,0 1px white;
      color:white;border-color:#322356}
    .ib-lab button:hover{filter:brightness(1.09);border-color:#4f2197}
    .ib-lab :focus-visible{outline:3px solid #ff961e;outline-offset:1px;z-index:2}
    .ib-lab .ib-top,.ib-lab .ib-pair,.ib-lab .ib-bottom,.ib-lab .ib-part{display:grid;gap:7px}
    .ib-lab .ib-pair,.ib-lab .ib-bottom{margin-top:7px}
    .ib-lab .ib-head,.ib-lab .ib-row,.ib-lab .ib-read{display:flex;flex-wrap:wrap;align-items:center;gap:5px}
    .ib-lab .ib-head{justify-content:space-between;letter-spacing:.09em;text-transform:uppercase;font-size:11px;font-weight:850}
    .ib-lab .ib-row>*{flex:auto}
    .ib-lab .ib-toggle::before{content:"";display:inline-block;width:8px;height:8px;margin-right:4px;
      background:#564c68;box-shadow:inset 0 1px 2px #15162e,0 1px white;border-radius:50%}
    .ib-lab .ib-toggle[aria-pressed=true]::before{background:#86fff7;box-shadow:0 0 5px cyan}
    .ib-lab .ib-toggle[data-key=record][aria-pressed=true]::before{background:#ffb5bc;box-shadow:0 0 5px red}
    .ib-lab .ib-range{display:grid;grid-template-columns:auto minmax(46px,1fr) 4ch;align-items:center;column-gap:6px;min-height:24px}
    .ib-lab .ib-range input{grid-column:2;grid-row:1;cursor:ew-resize;margin:0;accent-color:#6943ae;
      width:100%;height:24px;background:transparent}
    .ib-lab .ib-range input{appearance:none;--chrome:linear-gradient(100deg,#6e6d87,#e9f3ff 19%,#fff 32%,#80799d 42%,#49326f 50%,#9596b4 60%,#eff3ff 73%,#8889a3);
      --track:linear-gradient(90deg,#724db7,#8359bc var(--fill),#3a3555 var(--fill))}
    .ib-lab .ib-range input::-webkit-slider-runnable-track{height:7px;background:var(--track);border-radius:4px;
      box-shadow:inset 0 2px 2px #1c1b37bf,0 1px white}
    .ib-lab .ib-range input::-moz-range-track{height:7px;background:var(--track);border-radius:4px;
      box-shadow:inset 0 2px 2px #1c1b37bf,0 1px white}
    .ib-lab .ib-range input::-webkit-slider-thumb{appearance:none;width:16px;height:20px;margin-top:-7px;border-radius:5px;
      border:1px solid #656182;box-shadow:0 2px 3px #1e1a3b77,inset 0 1px white;background:var(--chrome)}
    .ib-lab .ib-range input::-moz-range-thumb{width:15px;height:19px;border-radius:5px;
      border:1px solid #656182;box-shadow:0 2px 3px #1e1a3b77,inset 0 1px white;background:var(--chrome)}
    .ib-lab .ib-row .ib-range{flex:1 0 134px}
    .ib-lab .ib-range output{font:700 12px/1 Consolas,monospace;text-align:right;grid-column:3}
    .ib-lab .ib-display,.ib-lab .ib-scope{background:#180f35;box-shadow:inset 0 0 0 2px #211839,0 1px 2px white;
      border-radius:9px;border:2px solid #6c6781;color:#cdfff8;overflow:hidden}
    .ib-lab .ib-scope{display:grid;grid-template-columns:auto 1fr;align-items:center;
      padding:3px 8px;gap:8px;background:linear-gradient(135deg,#1d1436 23%,#4a297d,#12274a)}
    .ib-lab .ib-scope strong{display:grid;font:700 11px/1.1 monospace;letter-spacing:.08em;text-transform:uppercase}
    .ib-lab .ib-scope b{color:white;font:700 25px/1.12 monospace;letter-spacing:.06em;text-shadow:0 0 9px #ba74ff}
    .ib-lab .ib-scope svg{width:100%;height:55px;background:repeating-linear-gradient(90deg,#e7c8ff26 0 1px,transparent 1px 10%)}
    .ib-lab .ib-steps{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;padding:5px;
      border-radius:7px;background:#302853;box-shadow:inset 1px 2px 4px #0c0824,0 1px white}
    .ib-lab .ib-steps button{position:relative;padding:0 2px;height:46px;display:grid;grid-template-rows:1fr 16px;
      align-items:end;background:linear-gradient(#66617c,#4e4b66);border-color:#26213e;box-shadow:inset 0 1px #e2dfff88,0 2px 1px #110e24;
      color:#f7f1ff;font:700 11px/16px monospace}
    .ib-lab .ib-steps button[data-gate="3"]{background:linear-gradient(#914378,#73375e)}
    .ib-lab .ib-steps button:disabled{opacity:.42;cursor:default}
    .ib-lab .ib-steps i{display:block;width:80%;margin:auto auto 0;background:linear-gradient(#d5ffff,#55e3dc);
      border-radius:5px 5px 2px 2px;box-shadow:0 0 5px #70ffff77}
    .ib-lab .ib-steps [data-gate="3"] i{background:linear-gradient(#fff9b6,#f9b264);box-shadow:0 0 8px #ffc960a6}
    .ib-lab .ib-steps [data-current=true]{border-color:white;box-shadow:0 0 7px #9edfff,inset 0 0 4px 2px #cdefff}
    .ib-lab .ib-screen{position:relative;height:clamp(115px,18cqi,166px);margin:9px;isolation:isolate;
      cursor:crosshair;touch-action:none;user-select:none;background:#241744}
    .ib-lab .ib-screen::before,.ib-lab .ib-screen::after{content:"";position:absolute;inset:-8px;z-index:-2;
      background:linear-gradient(118deg,#150f34b8,#5531897c,#191837af),var(--cascade) center 42%/cover}
    .ib-lab .ib-screen[data-main=false]::before{background:linear-gradient(120deg,#102b47c9,#274b6d88,#28164eda),var(--cascade) center 72%/cover}
    .ib-lab .ib-screen::after{z-index:-1;box-shadow:inset 1px 3px 12px #100a28,inset 0 1px #f3faff88;
      background:linear-gradient(160deg,#eef8ff40,transparent 43%),repeating-linear-gradient(90deg,#ecddff39 0 1px,transparent 1px 10%),
      repeating-linear-gradient(0deg,#ecddff39 0 1px,transparent 1px 20%)}
    .ib-lab .ib-screen svg{display:block;width:100%;height:100%;filter:drop-shadow(0 1px 1px #0c0822)}
    .ib-lab .ib-screen i{position:absolute;transform:translate(-50%,-50%);width:17px;height:17px;border-radius:50%;
      background:radial-gradient(circle at 32% 27%,white 0 12%,#f7dfff 19%,#ae64ef 44%,#53318e 66%,#ffe8ff 86%);
      border:1px solid white;box-shadow:0 0 0 2px #1f1027ba,0 0 11px 5px #d891ffa1}
    .ib-lab .ib-screen[data-main=false] i{filter:hue-rotate(-87deg)}
    .ib-lab .ib-read{justify-content:space-between;color:#e9feff;font:700 12px/18px monospace;padding:2px 8px}
    .ib-lab .ib-trace{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:3px;
      padding:5px;border-radius:4px;background:#221939}
    .ib-lab .ib-trace button{padding:0;min-height:24px;border:none;border-radius:2px;box-shadow:none;
      background:linear-gradient(to top,#83f6ff var(--ink),#524272 var(--ink))}
    .ib-lab .ib-trace button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #ffcc65}
    .ib-lab .ib-trace button:disabled{opacity:.28}
    @container ib (min-width:475px){
      .ib-lab .ib-pair,.ib-lab .ib-bottom{grid-template-columns:repeat(2,minmax(0,1fr))}
      .ib-lab .ib-bottom .ib-part:last-child{grid-column:1/-1}
    }
    @container ib (min-width:620px){
      .ib-lab .ib-top{grid-template-columns:minmax(0,4fr) minmax(0,6fr)}
      .ib-lab .ib-bottom{grid-template-columns:repeat(3,minmax(0,1fr))}
      .ib-lab .ib-bottom .ib-part:last-child{grid-column:auto}
    }
    @container ib (max-width:865px){
      .ib-lab .ib-trace{grid-template-columns:repeat(8,minmax(0,1fr))}
    }
    @container ib (max-width:295px){
      .ib-lab .ib-steps{gap:2px;padding:3px}
    }
  </style>
  <div class="ib-lab">
    <div class="ib-top">
      <div class="ib-part">
        <div class="ib-head">Exciter ${select('mode')}</div>
        <div class="ib-scope">
          <strong>${families[family(current)]}<b>${String(current).padStart(3, '0')}</b></strong>
          <svg aria-hidden="true" viewBox="0 0 180 50" preserveAspectRatio="none">
            <path d="M0 25H180" stroke="#bd9efa" opacity=".6"/>
            <path d=${waveform(current)} fill="none" stroke="#b6fafe" stroke-width="1.1"/>
          </svg>
        </div>
        <div class="ib-row">
          ${families.map(
            (name, i) => html`<button type="button" aria-pressed=${family(p.slot!) === i}
            title=${'Select ' + name + ' bank'}
            @click=${() => change({ slot: [1, 44, 86][i]!, width: i === 0 ? 43 : 42 })}>${name}</button>`,
          )}
        </div>
        ${range('slot')}${range('width')}${range('seed', 'Seed')}
      </div>
      <div class="ib-part">
        <div class="ib-row">${select('trigger')}${select('division')}${select('direction')}
          <button type="button" @click=${() => change(vary(p))}>Vary gates</button></div>
        <div class="ib-steps">
          ${pulses.map(i => {
            const key = 'gate' + i,
              gate = p[key]!
            const name = 'Pulse ' + (i + 1) + ' · ' + levels[gate]
            return html`<button type="button" title=${name} aria-label=${name}
              ?disabled=${i >= p.steps!} data-current=${!p.trigger && active === i && running}
              data-gate=${gate} @click=${() => change({ [key]: [2, 0, 3, 1][gate]! })}>
              <i style=${'height:' + [0, 7, 16, 23][gate] + 'px'}></i>${i + 1}</button>`
          })}
        </div>
        <div class="ib-row"><span>Rest · Hit · Pinned · Soft</span><span>${state.tempo} BPM</span></div>
        ${range('steps')}${range('offset')}
      </div>
    </div>
    <div class="ib-pair">
      <div class="ib-part">
        <div class="ib-head">Motion ${select('effect')}</div>
        ${pad(true)}
        <div class="ib-row">${toggle('record', 'Rec')}${toggle('play', 'Play')}${toggle('glide', 'Glide')}
          <button type="button" aria-label="Clear motion" @click=${clear}>Clear</button>
        </div>
        <div class="ib-trace">
          ${pulses.map(
            i => html`<button type="button" ?disabled=${i >= p.span!}
            style=${'--ink:' + (p['my' + i]! < 0 ? 0 : 8 + 0.92 * p['my' + i]!) + '%'}
            aria-label=${'Write motion cell ' + (i + 1)} aria-pressed=${i === index}
            @click=${() => change({ cursor: i + 1 })}></button>`,
          )}
        </div>
        <div class="ib-row">${range('span', 'Length')}${select('rate')}</div>
      </div>
      <div class="ib-part">
        <div class="ib-head">Filter ${select('filter')}</div>
        ${pad(false)}
        <div class="ib-row">${toggle('loop')}${select('interval')}</div>
        ${range('softness', 'Softness')}
        <div class="ib-row">${toggle('compress')}${range('makeup', 'Out')}</div>
      </div>
    </div>
    <div class="ib-bottom">
      <div class="ib-part">${toggle('space')}${range('wet', 'Wet')}</div>
      <div class="ib-part">${range('size')}${range('position')}</div>
      <div class="ib-part">${range('pan')}${range('level')}</div>
    </div>
  </div>`
}

// Magnitude of the corresponding analogue prototype on the cutoff ruler.
function response(p: Patch) {
  const k = 1.98 - (1.86 * p.peak!) / 100
  const points = []
  for (let x = 0; x <= 100; x++) {
    const r = cutoff(x) / cutoff(p.cut!)
    const den = Math.hypot(1 - r * r, k * r)
    const num = [den, 1, r, r * r, Math.abs(1 - r * r)][p.filter!]!
    const y = clamp(32 - 31 * Math.log10(Math.max(0.001, num / den)), 4, 97)
    points.push(x + ',' + y.toFixed(2))
  }
  return points.join(' ')
}

export const device: Device = {
  id: 'ionbath',
  title: 'Ion Bath',
  kind: 'generator',
  surface: '#28243f',
  accent: '#baa8ff',
  help: 'Tap a pulse to cycle its strength. Gold hits keep the selected sample. Random draws forward through the range and wraps at 127. Rec writes effect positions at the playhead or the selected cell while stopped.',
  dials,
  presets,
  process,
  render,
  face,
}
