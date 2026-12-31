import { held, preparedSample, sampleDial } from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

// Intervals above the shared root. A voicing holds scale degrees, so a
// change of key or collection can retune the next stroke without a reroll.
const collections = {
  Major: [0, 2, 4, 5, 7, 9, 11],
  'Natural minor': [0, 2, 3, 5, 7, 8, 10],
  'Major pentatonic': [0, 2, 4, 7, 9],
  'Minor pentatonic': [0, 3, 5, 7, 10],
  'Harmonic minor': [0, 2, 3, 5, 7, 8, 11],
  'Melodic minor': [0, 2, 3, 5, 7, 9, 11],
  Hijaz: [0, 1, 4, 5, 7, 8, 10],
  Hirajoshi: [0, 2, 3, 7, 8],
  Yo: [0, 2, 5, 7, 9],
  'Hungarian minor': [0, 2, 3, 6, 7, 8, 11],
  Lydian: [0, 2, 4, 6, 7, 9, 11],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  'Whole tone': [0, 2, 4, 6, 8, 10],
  Phrygian: [0, 1, 3, 5, 7, 8, 10],
  Locrian: [0, 1, 3, 5, 6, 8, 10],
}
export const scales = Object.keys(collections)
const degrees = Object.values(collections)
const steps = [16, 8, 4, 2, 1]
const strings = [0, 1, 2, 3, 4, 5]
const axes = ['spacing', 'ring', 'shine', 'delay']
const hidden = (key: string, label: string, value: number, max = 100): Dial => ({
  key,
  label,
  value,
  min: 0,
  max,
  step: 1,
  hidden: true,
})
const dials: Dial[] = [
  sampleDial('sourceCard', 'Plectrum', held(2)),
  { key: 'blend', label: 'Sample pick', value: 38, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'scale', label: 'Scale', value: 2, min: 0, max: scales.length - 1, step: 1, choices: scales },
  { key: 'transpose', label: 'Transpose', value: 0, min: -12, max: 12, step: 1, unit: ' st' },
  {
    key: 'rate',
    label: 'Stroke every',
    value: 2,
    min: 0,
    max: 4,
    step: 1,
    choices: ['4 beats', '2 beats', '1 beat', '½ beat', '¼ beat'],
  },
  { key: 'vary', label: 'Vary rate', value: 30, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'strum', label: 'String gap', value: 0.5, min: 0.25, max: 4, step: 0.25, unit: ' × 1/16' },
  { key: 'band', label: 'Band width', value: 1620, min: 200, max: 2200, step: 10, unit: ' Hz' },
  { key: 'spread', label: 'Stereo spread', value: 74, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'space', label: 'Spring room', value: 47, min: 0, max: 100, step: 1, unit: '%' },
  hidden('spacing', 'Extra spacing', 12),
  hidden('ring', 'Reflection', 68),
  hidden('shine', 'Release and cutoff', 72),
  hidden('delay', 'Echo length', 40),
  hidden('auto', 'Move pads', 0, 1),
  hidden('seed', 'Voicing seed', 77, 65535),
  hidden('pin', 'Pinned voicing', 0, 65536),
]

function random(seed: number, stream: number) {
  let word = Math.imul(seed + 31, 0x9e3779b1) ^ Math.imul(stream + 79, 0x85ebca6b)
  word = Math.imul(word ^ (word >>> 16), 0x7feb352d)
  word = Math.imul(word ^ (word >>> 15), 0x846ca68b)
  return ((word ^ (word >>> 16)) >>> 0) / 4294967296
}

// Reconstruct only the current bar. Random subdivisions cannot shift the
// following downbeat, and seeking never consumes another player's randomness.
export function strokeAt(p: Patch, tick: number, barSteps = 16) {
  if (!(barSteps > 0) || !Number.isFinite(barSteps)) barSteps = 16
  let start = Math.floor(Math.max(0, tick) / barSteps) * barSteps
  const end = start + barSteps
  while (true) {
    const varied = random(p.seed!, start * 2) * 100 < p.vary!
    const speed = varied ? Math.floor(5 * random(p.seed!, start * 2 + 1)) : p.rate!
    const next = Math.min(end, start + steps[speed]!)
    if (next > tick || next === end) return { start, next }
    start = next
  }
}

export function pads(p: Patch, tick: number) {
  const read = (key: string, period: number) => {
    const base = p[key]!
    if (!p.auto) return base
    const motion = 29 * Math.sin((tick / period) * 2 * Math.PI)
    return 100 - Math.abs(100 - Math.abs(base + motion))
  }
  const spacing = read('spacing', 31)
  const ring = read('ring', 43)
  const shine = read('shine', 25)
  const delay = read('delay', 37)
  return {
    spacing,
    ring,
    shine,
    delay,
    gap: p.strum! + ((4 - p.strum!) * spacing) / 100,
    reflect: 0.956 + (0.043 * ring) / 100,
    feedback: 0.12 + (0.55 * ring) / 100,
    release: 0.1 + (1.9 * shine) / 100,
    cutoff: 200 * 35 ** (shine / 100),
    echo: 0.2 + (0.05 * delay) / 100,
  }
}

export function voicingSeed(p: Patch, start: number) {
  return p.pin ? p.pin - 1 : (p.seed! + start * 127) % 65536
}

export function stroke(p: Patch, start: number) {
  const pad = pads(p, start)
  const scale = degrees[p.scale!]!
  const seed = voicingSeed(p, start)
  return strings.map(i => {
    const index = Math.floor(((i + random(seed, i)) * scale.length) / 3)
    const key = p.seed! + start * 13 + i
    return {
      at: start + i * pad.gap,
      offset: p.transpose! + scale[index % scale.length]! + 12 * Math.floor(index / scale.length),
      pan: ((2 * random(key, 11) - 1) * p.spread!) / 100,
      send: 0.14 + random(key, 12) * 0.26,
      position: 0.12 + 0.35 * random(key, 13),
      curve: 1.2 + 1.5 * random(key, 14),
      key,
    }
  })
}
type Strike = ReturnType<typeof stroke>[number]
type Pad = ReturnType<typeof pads>

// Seed one delay period with a position-dependent comb. The prepared attack
// excites this same string, so changing source does not change the tuning.
function pluck(ctx: BaseAudioContext, p: Patch, pad: Pad, hit: Strike, root: number) {
  const rate = Math.min(ctx.sampleRate, 32000)
  const hz = Math.max(24, Math.min(rate / 8, root * 2 ** (hit.offset / 12)))
  const period = rate / hz
  // Two-point averaging adds half a sample of group delay to the return.
  const size = Math.floor(period - 0.5)
  const fraction = period - 0.5 - size
  const loop = new Float32Array(size)
  const pick = Math.max(1, Math.round(hit.position * size))
  const mix = p.blend! / 100
  const sample = mix ? preparedSample(p.sourceCard!) : undefined
  const stride = sample ? sample.rate / rate : 0
  let start = 0
  if (sample) {
    const limit = Math.min(sample.signal.length - Math.ceil(size * stride), Math.round(sample.rate * 0.12))
    while (start < limit && Math.abs(sample.signal[start]!) < 0.02) start++
  }
  const excitation = (i: number) => {
    const noise = 2 * random(hit.key, i + 100) - 1
    if (!sample) return noise
    const v = sample.signal[start + Math.floor(i * stride)] ?? 0
    return noise * (1 - mix * 0.96) + v * mix * 2
  }
  let peak = 0
  for (let i = 0; i < size; i++) {
    const x = excitation(i) - excitation((i + pick) % size)
    loop[i] = x
    peak = Math.max(peak, Math.abs(x))
  }
  const amplitude = 0.24 / Math.max(0.2, peak)
  const buffer = ctx.createBuffer(1, Math.ceil(rate * pad.release), rate)
  const samples = buffer.getChannelData(0)
  let previous = loop[size - 1]!
  let smoothed = (previous + loop[size - 2]!) * 0.5
  let pos = 0
  const sustain = pad.reflect ** (160 / hz)
  for (let i = 0; i < samples.length; i++) {
    const x = loop[pos]!
    const avg = (x + previous) * 0.5
    loop[pos] = sustain * (avg + (smoothed - avg) * fraction)
    previous = x
    smoothed = avg
    if (++pos === size) pos = 0
    const remaining = 1 - i / (samples.length - 1)
    samples[i] = x * amplitude * Math.min(1, i / (rate * 0.002)) * remaining ** hit.curve
  }
  return buffer
}

// Six finite echo passes followed by a cascade of short diffusers. Each
// stage only feeds the next, leaving no feedback cycle to survive a stop.
function chamber(ctx: BaseAudioContext, output: AudioNode) {
  const nodes: AudioNode[] = []
  function keep<T extends AudioNode>(node: T) {
    nodes.push(node)
    return node
  }
  const body = keep(ctx.createGain())
  const send = keep(ctx.createGain())
  body.connect(output)
  let echo = send
  const repeats = Array.from({ length: 6 }, (_, i) => {
    const line = keep(ctx.createDelay(0.26))
    const gain = keep(ctx.createGain())
    echo.connect(line).connect(gain)
    gain.connect(body)
    echo = gain
    return { line, gain, i }
  })
  const wet = keep(ctx.createGain())
  let source = body
  const springs = [0.007, 0.011, 0.017, 0.029, 0.047, 0.071].map((time, i) => {
    const out = keep(ctx.createGain())
    const line = keep(ctx.createDelay(0.35))
    const tap = keep(ctx.createGain())
    source.connect(line).connect(tap).connect(out)
    if (i) source.connect(out)
    source = out
    return { line, tap, time, i }
  })
  source.connect(wet).connect(output)
  const settings = new Map<AudioParam, number>()
  function set(param: AudioParam, value: number, at: number) {
    if (settings.get(param) === value) return
    if (settings.has(param)) param.setTargetAtTime(value, at, 0.018)
    else param.setValueAtTime(value, at)
    settings.set(param, value)
  }
  return {
    body,
    send,
    tune(pad: Pad, space: number, at: number) {
      for (const { line, gain, i } of repeats) {
        set(line.delayTime, pad.echo, at)
        set(gain.gain, i ? pad.feedback : 1, at)
      }
      const size = space / 100
      for (const { line, tap, time, i } of springs) {
        set(line.delayTime, time * (0.42 + 3.6 * size), at)
        set(tap.gain, i ? (i % 2 ? 1 : -1) * (0.23 + 0.43 * size) : 1, at)
      }
      set(wet.gain, size * 0.21, at)
    },
    close() {
      for (const node of nodes) node.disconnect()
    },
  }
}

export interface Harp extends Processor {
  /** Optional MIDI adapter. Note-offs leave the last root latched. */
  latch(note: number, velocity: number, time?: number): void
}

export function createHarp(ctx: BaseAudioContext, output: AudioNode): Harp {
  const room = chamber(ctx, output)
  type Voice = {
    at: number
    end: number
    player: AudioBufferSourceNode
    stolen?: number
    fade: (at: number) => void
    resume: () => void
    close: () => void
  }
  const live = new Set<Voice>()
  let sounding: Voice[] = []
  // The scheduler can deliver several keys in a pulse before its first
  // pluck. Keep the keys in time order and sample the latch at each string.
  let keys: { time: number; ratio: number }[] = []
  let queued: { time: number; previous: number; pending: Strike[] }[] = []
  let pending: Strike[] = []
  let previous = -1
  let closed = false

  function strike(p: Patch, frame: Frame, pad: Pad, hit: Strike) {
    const at = frame.time + (hit.at - frame.step) * frame.seconds
    sounding = sounding.filter(voice => voice.end > at)
    if (sounding.length >= 14) sounding.shift()!.fade(at)
    const player = ctx.createBufferSource()
    const ratio = keys.findLast(key => key.time <= at + 1e-9)?.ratio ?? 1
    const buffer = pluck(ctx, p, pad, hit, frame.root * ratio)
    player.buffer = buffer
    const gate = ctx.createGain()
    const tone = ctx.createBiquadFilter()
    tone.type = 'lowpass'
    tone.frequency.value = Math.min(ctx.sampleRate * 0.45, pad.cutoff)
    tone.Q.value = -3
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 700
    band.Q.value = 700 / p.band!
    const pan = ctx.createStereoPanner()
    pan.pan.value = hit.pan
    const echo = ctx.createGain()
    echo.gain.value = hit.send
    player.connect(tone).connect(band).connect(gate).connect(pan)
    pan.connect(room.body)
    pan.connect(echo).connect(room.send)
    const voice: Voice = {
      at,
      player,
      end: at + buffer.duration,
      fade(time) {
        voice.stolen = time
        const end = Math.min(voice.end, time + 0.006)
        gate.gain.setValueAtTime(1, time)
        gate.gain.linearRampToValueAtTime(0, end)
        player.stop(end)
      },
      resume() {
        gate.gain.cancelScheduledValues(voice.stolen!)
        player.stop(voice.end)
        delete voice.stolen
      },
      close() {
        player.onended = null
        for (const node of [player, tone, band, gate, pan, echo]) node.disconnect()
        live.delete(voice)
      },
    }
    sounding.push(voice)
    live.add(voice)
    player.onended = voice.close
    player.start(at)
  }

  return {
    latch(note, velocity, time = ctx.currentTime) {
      if (!closed && velocity > 0 && Number.isInteger(note) && note >= 0 && note <= 127)
        keys.push({ time, ratio: 2 ** ((note - 45) / 12) })
    },
    recall(now) {
      keys = keys.filter(key => key.time < now - 1e-9)
      const restore = queued.find(q => q.time >= now - 1e-9)
      if (restore) {
        previous = restore.previous
        pending = restore.pending
        const from = restore.time - 1e-9
        for (const voice of live) {
          if (voice.at >= from) {
            voice.player.stop()
            voice.close()
          } else if ((voice.stolen ?? -1) >= from) voice.resume()
        }
        sounding = [...live].filter(v => v.end > from && v.stolen === undefined)
      }
      queued = []
    },
    update() {
      /* All edits are sampled at the next host pulse. */
    },
    pulse(p, frame) {
      if (closed) return
      const { step } = frame
      const offline = 'startRendering' in ctx
      const past = keys.findLastIndex(key => key.time < (offline ? frame.time : ctx.currentTime) - 1e-9)
      if (past > 0) keys.splice(0, past)
      if (!offline) {
        queued = queued.filter(q => q.time >= ctx.currentTime - 1e-9)
        queued.push({ time: frame.time, previous, pending: pending.slice() })
      }
      if (step !== previous + 1) pending = []
      previous = step
      const pad = pads(p, step)
      room.tune(pad, p.space!, frame.time)
      if (strokeAt(p, step, frame.barSteps).start === step) pending.push(...stroke(p, step))
      // Sort overlapping sweeps before stealing voices. Each attack waits
      // for its own host pulse. A pending string is never over 20 steps away.
      pending.sort((a, b) => a.at - b.at)
      pending = pending.filter(hit => {
        if (hit.at >= step + 1) return true
        if (hit.at >= step) strike(p, frame, pad, hit)
        return false
      })
    },
    close() {
      if (closed) return
      closed = true
      pending = []
      sounding = []
      for (const voice of live) {
        voice.player.stop()
        voice.close()
      }
      room.close()
    },
  }
}

export const device: Module = {
  id: 'tinharp',
  title: 'Tin Harp Springs',
  kind: 'instrument',
  accent: '#ffc16f',
  help: 'Six plucked strings share a scale. Drag the two brass picks to shape each stroke and its echoes.',
  patterns: true,
  tone: ['sourceCard', 'blend', 'band', 'spread', 'space', ...axes],
  dials,
  presets: [
    { name: 'Honey wire', patch: { sourceCard: held(2), scale: 2, seed: 77 } },
    {
      name: 'Porcelain',
      patch: {
        sourceCard: held(6),
        scale: 7,
        seed: 382,
        blend: 83,
        rate: 1,
        vary: 0,
        strum: 0.25,
        spacing: 7,
        shine: 94,
        ring: 87,
        delay: 18,
        band: 980,
        spread: 92,
        space: 84,
      },
    },
    {
      name: 'Wire brush',
      patch: {
        sourceCard: held(3),
        scale: 12,
        seed: 891,
        blend: 0,
        rate: 3,
        vary: 12,
        strum: 0.25,
        spacing: 0,
        shine: 38,
        ring: 34,
        delay: 0,
        band: 2130,
        spread: 40,
        space: 16,
      },
    },
    {
      name: 'Night ferry',
      patch: {
        sourceCard: held(5),
        scale: 6,
        seed: 1405,
        blend: 68,
        rate: 1,
        vary: 54,
        transpose: -5,
        strum: 1.25,
        spacing: 32,
        shine: 62,
        ring: 75,
        delay: 66,
        band: 1270,
        spread: 100,
        space: 72,
        auto: 1,
      },
    },
  ],
  create: createHarp,
}
