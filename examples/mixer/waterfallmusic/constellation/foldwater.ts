import { gestureAt, pulseSpan } from '@waterfallmusic/sdk/constellation/pulse-queue'
import { fourier } from '@waterfallsim/sdk/audio/fourier'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { voicePool, type Voice } from '@waterfallmusic/sdk/constellation/voices'

export const strands = ['A', 'B', 'C', 'D'] as const
export const sources = ['Slope', 'Jitter', 'Slide', 'Pressure'] as const
export const outputs = ['Pitch', 'Tone', 'AM', 'Gain'] as const
export const expression = [
  { key: 'note', label: 'Interval', min: -12, max: 24, unit: ' st' },
  { key: 'fine', label: 'Fine', min: -100, max: 100, unit: ' ct' },
  { key: 'pitch', label: 'Pitch bend', min: -200, max: 200, unit: ' ct' },
  { key: 'slide', label: 'Slide', min: -100, max: 100, unit: '%' },
  { key: 'press', label: 'Pressure', min: 0, max: 100, unit: '%' },
] as const

const dials: Dial[] = [
  { key: 'bend', label: 'Bend', min: 0, max: 100, step: 1, value: 27, unit: '%' },
  { key: 'fold', label: 'Fold', min: 0, max: 100, step: 1, value: 33, unit: '%' },
  { key: 'sync', label: 'Sync', min: 1, max: 8, step: 0.01, value: 2.32, unit: '×' },
  { key: 'window', label: 'Hann', min: 0, max: 100, step: 1, value: 87, unit: '%' },
  { key: 'size', label: 'Windows', min: 1, max: 4, step: 1, value: 1 },
  { key: 'noise', label: 'Cycle noise', min: 0, max: 100, step: 1, value: 0, unit: '%' },
  { key: 'am', label: 'AM depth', min: 0, max: 100, step: 1, value: 28, unit: '%' },
  { key: 'ratio', label: 'AM offset', min: -90, max: 90, step: 1, value: 30, unit: '%' },
  { key: 'feedback', label: 'AM feedback', min: 0, max: 100, step: 1, value: 16, unit: '%' },
  { key: 'attack', label: 'Attack', min: 1, max: 750, step: 1, value: 7, unit: ' ms' },
  { key: 'decay', label: 'Decay', min: 2, max: 1200, step: 1, value: 140, unit: ' ms' },
  { key: 'sustain', label: 'Sustain', min: 0, max: 100, step: 1, value: 48, unit: '%' },
  { key: 'release', label: 'Release', min: 5, max: 2400, step: 1, value: 330, unit: ' ms' },
  {
    key: 'mode',
    label: 'Slope mode',
    min: 0,
    max: 2,
    step: 1,
    value: 2,
    choices: ['Free', 'Retrigger', 'Once'],
  },
  { key: 'length', label: 'Slope cycle', min: 1, max: 32, step: 1, value: 3, unit: ' steps' },
  { key: 'angle', label: 'Slope angle', min: -95, max: 95, step: 1, value: -75, unit: '%' },
  {
    key: 'curve',
    label: 'Slope curve',
    min: 0,
    max: 1,
    step: 1,
    value: 1,
    choices: ['Linear', 'Exponential'],
  },
  {
    key: 'signed',
    label: 'Slope range',
    min: 0,
    max: 1,
    step: 1,
    value: 0,
    choices: ['Unipolar', 'Bipolar'],
  },
  { key: 'jitter', label: 'Jitter', min: 0, max: 100, step: 1, value: 21, unit: '%' },
  { key: 'tone', label: 'Tone', min: 0, max: 100, step: 1, value: 66, unit: '%' },
  { key: 'space', label: 'Space', min: 0, max: 100, step: 1, value: 24, unit: '%' },
  { key: 'gravity', label: 'Gravity', min: 0, max: 100, step: 1, value: 45, unit: '%' },
  { key: 'trail', label: 'Trail', min: 0, max: 100, step: 1, value: 52, unit: '%' },
  { key: 'dirt', label: 'Dirt', min: 0, max: 100, step: 1, value: 17, unit: '%' },
  { key: 'gate', label: 'Pulse gate', min: 10, max: 400, step: 1, value: 126, unit: '%' },
  { key: 'spacing', label: 'Pulse spacing', min: 1, max: 4, step: 1, value: 1, unit: ' steps' },
  { key: 'drone', label: 'Hold root', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'edit', label: 'Edit strand', min: 0, max: 3, step: 1, value: 0, hidden: true },
  ...strands.flatMap((name, i) => [
    {
      key: 'hits' + i,
      label: name + ' pulse mask',
      min: 0,
      max: 255,
      step: 1,
      hidden: true,
      value: [0b01001001, 0b00010000, 0b00100100, 0b10000000][i]!,
    },
    ...expression.map(({ key, label, ...range }, j) => ({
      ...range,
      key: key + i,
      label: name + ' ' + label,
      step: 1,
      hidden: true,
      value: [[0, 7, 12, 16][i]!, [0, 2, 0, -14][i]!, 0, [0, -20, 32, 58][i]!, 65][j]!,
    })),
  ]),
  ...sources.flatMap((source, row) =>
    outputs.map((out, column) => ({
      key: source + out,
      label: source + ' to ' + out,
      min: -100,
      max: 100,
      step: 1,
      hidden: true,
      value: [
        [0, 38, 30, 0],
        [17, 9, 0, 0],
        [0, 15, 24, 0],
        [0, 0, 0, 35],
      ][row]![column]!,
    })),
  ),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const unit = (n: number) => Math.min(1, Math.max(0, n))
const fract = (n: number) => n - Math.floor(n)
const tau = 2 * Math.PI
const samples = 2048

function grain(n: number) {
  let x = Math.imul(n + 0x4fb, 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return (x ^ (x >>> 16)) / 2147483648
}

/** Compress phase towards the leading edge. At the midpoint a reflected
 * quarter-wave fills both halves, then the added drive folds at ±1. */
export function shape(p: Patch, phase: number) {
  const u = fract(phase) * p.size!
  const t = fract(u)
  const x = fract(t * p.sync!)
  const strength = p.bend! * 0.065
  const sine = Math.sin((tau * x * (1 + strength)) / (1 + strength * x))
  const q = 1 - Math.abs(2 * fract(2 * x) - 1)
  const mirror =
    (x < 0.5 ? 1 : -1) * Math.sin(((Math.PI / 2) * q * (3 + strength)) / (1 + (2 + strength) * q))
  let y = sine + (mirror - sine) * unit(p.fold! / 50)
  if (p.fold! > 50) y = 1 - Math.abs(4 * fract((y * (1 + (p.fold! - 50) * 0.08) + 1) / 4) - 2)
  const z = x * 128
  const noise = grain(Math.floor(z)) * (1 - fract(z)) + grain((Math.floor(z) + 1) % 128) * fract(z)
  const window = 1 - ((0.5 + 0.5 * Math.cos(tau * t)) * p.window!) / 100
  return (Math.floor(u) % 2 ? -1 : 1) * window * (y + ((noise - y) * p.noise!) / 100)
}

/** The scope and Fourier table share the same DC-free source. */
export function cycle(p: Patch) {
  const values = Float32Array.from({ length: samples }, (_, i) => shape(p, i / samples))
  const mean = values.reduce((sum, v) => sum + v, 0) / samples
  const scale = values.reduce((peak, v) => Math.max(peak, Math.abs(v - mean)), 1)
  for (let i = 0; i < samples; i++) values[i] = (values[i]! - mean) / scale
  return values
}

export function slope(p: Patch, tick: number, age: number) {
  const phase = (p.mode === 0 ? tick : age) / p.length!
  if (p.mode === 2 && phase >= 1) return 0
  const x = fract(phase)
  const peak = 0.5 + p.angle! / 200
  const ramp = x < peak ? x / peak : (1 - x) / (1 - peak)
  const y = p.curve ? ramp * ramp * ramp : ramp
  return p.signed ? y * 2 - 1 : y
}

export function triggers(p: Patch, step: number) {
  if (p.drone) return [0]
  if (step % p.spacing!) return []
  const bit = 1 << ((step / p.spacing!) % 8)
  return strands.flatMap((_, i) => (p['hits' + i]! & bit ? [i] : []))
}

export function movement(
  p: Patch,
  i: number,
  step: number,
  age: number,
  gesture?: Frame['gesture'],
  phase = 0,
) {
  const bend = gestureAt(gesture, 'bend', phase) ?? 0
  const timbre = gestureAt(gesture, 'timbre', phase)
  const pressure = gestureAt(gesture, 'pressure', phase)
  const slide = timbre === undefined ? p['slide' + i]! : (100 * (timbre - 64)) / (timbre < 64 ? 64 : 63)
  const press = pressure === undefined ? p['press' + i]! : (100 * pressure) / 127
  const pos = 3 * age
  const seed = (step * 4 + i) * 509 + Math.floor(pos)
  const jitter = ((grain(seed) * (1 - fract(pos)) + grain(seed + 1) * fract(pos)) * p.jitter!) / 100
  const ramp = slope(p, step + age, age)
  const route = (name: (typeof outputs)[number]) =>
    (p['Slope' + name]! * ramp +
      p['Jitter' + name]! * jitter +
      (p['Slide' + name]! * slide) / 100 +
      (p['Pressure' + name]! * press) / 100) /
    100
  const cents =
    (p.drone ? 0 : 100 * p['note' + i]!) + p['fine' + i]! + p['pitch' + i]! + (bend + route('Pitch')) * 100
  return {
    ratio: 2 ** (cents / 1200),
    tone: unit(p.tone! / 100 + route('Tone')),
    am: unit(p.am! / 100 + route('AM')),
    gain: unit(0.65 + route('Gain')),
  }
}

export function envelope(p: Patch, age: number, gate: number) {
  const t = 1000 * Math.min(age, gate)
  const held = t < p.attack! ? t / p.attack! : 1 - unit((t - p.attack!) / p.decay!) * (1 - p.sustain! / 100)
  return held * (1 - unit(((age - gate) * 1000) / p.release!)) ** 2
}

// PeriodicWave lets the browser discard upper partials as notes ascend.
// The feedback oscillator settles over complete cycles before sampling.
function tables(ctx: BaseAudioContext) {
  const transform = fourier(samples)
  function periodic(values: Float32Array) {
    const re = Float64Array.from(values)
    const im = new Float64Array(samples)
    transform(re, im)
    const cosine = new Float32Array(samples / 2)
    const sine = new Float32Array(samples / 2)
    for (let k = 1; k < cosine.length; k++) {
      cosine[k] = (2 * re[k]!) / samples
      sine[k] = (-2 * im[k]!) / samples
    }
    return ctx.createPeriodicWave(cosine, sine, { disableNormalization: true })
  }
  let shapeKey = '',
    feedback = -1
  let carrier: PeriodicWave, mod: PeriodicWave
  return (p: Patch) => {
    const key = [p.bend, p.fold, p.sync, p.window, p.size, p.noise].join(',')
    if (shapeKey !== key) {
      carrier = periodic(cycle(p))
      shapeKey = key
    }
    if (feedback !== p.feedback) {
      feedback = p.feedback!
      let y = 0
      const values = new Float32Array(samples)
      for (let i = 0; i < samples * 2; i++) {
        y = Math.sin((tau * i) / samples + 0.0098 * feedback * y)
        values[i % samples] = y
      }
      mod = periodic(values)
    }
    return { carrier, mod }
  }
}

/** Short stereo diffusion followed by four damped, recirculating reflections.
 * A final soft knee sees the sum of dry and reverberant signals. */
function finish(ctx: BaseAudioContext, output: AudioNode) {
  const input = ctx.createGain(),
    dry = ctx.createGain(),
    wet = ctx.createGain()
  const drive = ctx.createGain(),
    dirt = ctx.createWaveShaper(),
    trim = ctx.createGain()
  const diffuse = ctx.createConvolver()
  const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 0.095), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c)
    for (let i = 0; i < data.length; i++)
      data[i] = (grain(i + c * ir.length) * Math.exp((-3 * i) / data.length) * 3) / Math.sqrt(data.length)
  }
  diffuse.normalize = false
  diffuse.buffer = ir
  input.connect(diffuse)
  input.connect(dry).connect(drive)
  wet.connect(drive).connect(dirt).connect(trim).connect(output)
  dirt.oversample = '2x'
  dirt.curve = Float32Array.from({ length: 2049 }, (_, i) => {
    const x = (i - 1024) / 1024
    return x - Math.sign(x) * Math.max(0, Math.abs(x) - 0.5) ** 2
  })
  const lines = [0.051, 0.063, 0.079, 0.097].map(size => {
    const delay = ctx.createDelay(0.2),
      damping = ctx.createBiquadFilter(),
      send = ctx.createGain()
    damping.Q.value = -4
    diffuse.connect(delay).connect(damping).connect(send).connect(delay)
    damping.connect(wet)
    return { size, delay, damping, send }
  })
  let first = true
  function set(param: AudioParam, value: number) {
    if (first) param.value = value
    else param.setTargetAtTime(value, ctx.currentTime, 0.018)
  }
  let last = ''
  function update(p: Patch) {
    const stamp = [p.gravity, p.trail, p.dirt, p.space].join(',')
    if (stamp === last) return
    last = stamp
    for (const { size, delay, damping, send } of lines) {
      set(delay.delayTime, size * (0.21 + p.gravity! * 0.012))
      set(damping.frequency, Math.min(ctx.sampleRate * 0.45, 1600 + 68 * p.trail!))
      set(send.gain, 0.09 + 0.0082 * p.trail!)
    }
    const depth = p.space! / 100
    const boost = 1 + 32 * (p.dirt! / 100) ** 2
    set(dry.gain, 1 - depth)
    set(wet.gain, depth * 0.38)
    set(drive.gain, boost)
    set(trim.gain, 0.85 / boost ** 0.46)
    first = false
  }
  return {
    input,
    update,
    close() {
      for (const line of lines) {
        line.send.disconnect()
        line.delay.disconnect()
        line.damping.disconnect()
      }
      for (const node of [input, diffuse, wet, dry, drive, dirt, trim]) node.disconnect()
    },
  }
}

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const effects = finish(ctx, output)
  const waves = tables(ctx)
  type Strand = Voice & {
    play(patch: Patch, frame: Frame): void
    stop(at: number, fade: number): void
  }
  // Sixteen strands at most, for the pattern and for notes.
  const pool = voicePool<Strand>(ctx, 16, 0.004)
  let drone: Strand | undefined
  function strike(p: Patch, f: Frame, index: number, velocity = 1, hold?: number): Strand {
    const osc = ctx.createOscillator(),
      mod = ctx.createOscillator()
    const depth = ctx.createGain(),
      am = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    const amp = ctx.createGain(),
      safety = ctx.createGain()
    filter.Q.value = -3
    osc.connect(am).connect(filter).connect(amp).connect(safety).connect(effects.input)
    mod.connect(depth).connect(am.gain)
    const gate = p.drone ? Infinity : (hold ?? pulseSpan(f, (p.spacing! * p.gate!) / 100))
    const duration = gate + p.release! / 1000
    let previous: ReturnType<typeof waves> | undefined
    function play(patch: Patch, frame: Frame) {
      const next = waves(patch)
      if (previous?.carrier !== next.carrier) osc.setPeriodicWave(next.carrier)
      if (previous?.mod !== next.mod) mod.setPeriodicWave(next.mod)
      previous = next
      // Pulses include their entire release even if no further ticks arrive.
      // Held notes extend to each fresh host pulse, including swung intervals.
      const held = !Number.isFinite(gate)
      const begin = held ? frame.time - f.time : 0
      const span = held ? begin + frame.seconds : duration
      if (held && voice.started) {
        for (const param of [osc.frequency, mod.frequency, depth.gain, am.gain, filter.frequency, amp.gain])
          param.cancelScheduledValues(frame.time)
      }
      const count = Math.max(1, Math.min(300, Math.ceil((span - begin) / 0.011)))
      const points = Array.from({ length: count + 1 }, (_, k) => begin + ((span - begin) * k) / count)
      points.push(patch.attack! / 1000, (patch.attack! + patch.decay!) / 1000, gate)
      points.sort((a, b) => a - b)
      let last = -1
      for (const age of points) {
        if (age < begin || age > span || age === last) continue
        last = age
        const steps = held ? frame.step - f.step + (age - begin) / frame.seconds : age / frame.seconds
        const move = movement(
          patch,
          index,
          f.step,
          Math.max(0, steps),
          f.gesture,
          age / Math.max(gate, 0.002),
        )
        const env = envelope(patch, age, gate)
        const hz = frame.root * move.ratio
        const cutoff = 110 * 2 ** (move.tone * 7.25) * (0.26 + 0.74 * env)
        const time = f.time + age
        const set = (param: AudioParam, value: number) => {
          if (!voice.started) param.setValueAtTime(value, time)
          else param.linearRampToValueAtTime(value, time)
        }
        set(osc.frequency, hz)
        set(mod.frequency, Math.min(ctx.sampleRate * 0.45, hz * 2 ** (patch.ratio! / 30)))
        set(depth.gain, 0.5 * move.am)
        set(am.gain, 1 - 0.5 * move.am)
        set(filter.frequency, Math.min(ctx.sampleRate * 0.45, cutoff))
        set(amp.gain, 0.16 * env * move.gain * velocity)
        voice.started = true
      }
    }
    const voice = {
      started: false,
      at: f.time,
      end: f.time + duration,
      play,
      releaseAt: Infinity,
      stop(at: number, fade: number) {
        if (fade === 0) {
          osc.stop(at)
          mod.stop(at)
          return
        }
        const level = Number.isFinite(voice.releaseAt)
          ? unit((voice.end - at) / (voice.end - voice.releaseAt))
          : 1
        safety.gain.cancelScheduledValues(at)
        safety.gain.setValueAtTime(level, at)
        safety.gain.linearRampToValueAtTime(0, at + fade)
        osc.stop(at + fade)
        mod.stop(at + fade)
        voice.releaseAt = at
        voice.end = at + fade
      },
      yield(at: number) {
        // A note that has not begun stays silent.
        voice.stop(at, at > f.time ? 0.004 : 0)
      },
      // Only notes are taken back, and they have a natural end.
      resume() {
        safety.gain.cancelScheduledValues(voice.releaseAt)
        voice.releaseAt = Infinity
        voice.end = f.time + duration
        voice.stop(voice.end, 0)
      },
      close() {
        voice.stop(ctx.currentTime, 0)
        osc.onended = null
        leave()
      },
    }
    const leave = () => {
      for (const node of [osc, mod, depth, am, filter, amp, safety]) node.disconnect()
    }
    play(p, f)
    osc.onended = leave
    osc.start(f.time)
    mod.start(f.time)
    if (Number.isFinite(duration)) {
      osc.stop(voice.end)
      mod.stop(voice.end)
    }
    return pool.add(voice)
  }
  function start(p: Patch, f: Frame, index: number, velocity?: number, hold?: number) {
    pool.room(f.time)
    return strike(p, f, index, velocity, hold)
  }
  return {
    /** Every note pulls the first strand, with note 45 at the shared root. It
     * uses the key duration when available, independent of the pattern drone. */
    trigger(p, f, note, velocity, duration) {
      if (!Number.isInteger(note) || note < 0 || note > 127) return
      if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
      effects.update(p)
      const root = f.root * 2 ** ((note - 45) / 12)
      start({ ...p, drone: 0, note0: 0 }, { ...f, root }, 0, velocity / 127, duration)
    },
    recall: pool.recall,
    update: effects.update,
    pulse(p, f) {
      effects.update(p)
      if (drone && p.drone) {
        drone.play(p, f)
        return
      }
      if (drone) {
        drone.stop(f.time, p.release! / 1000)
        drone = undefined
      }
      for (const i of triggers(p, f.step)) {
        const voice = start(p, f, i)
        if (p.drone) drone = voice
      }
    },
    close() {
      pool.close()
      drone = undefined
      effects.close()
    },
  }
}

export const device: Module = {
  tone: ['fold', 'noise', 'tone', 'space'],
  id: 'foldwater',
  title: 'Foldwater Taffy',
  kind: 'instrument',
  midi: true,
  sustains: true,
  accent: '#ff9db5',
  help: 'Pull the ribbon sideways for Bend or up for Fold. Hold the root for a drone or punch out pulses for four strands.',
  dials,
  create,
  presets: [
    { name: 'Berry twist', patch: initial },
    {
      name: 'Sea glass',
      patch: {
        ...initial,
        drone: 1,
        bend: 13,
        fold: 62,
        sync: 1.17,
        window: 72,
        am: 47,
        ratio: -60,
        attack: 180,
        sustain: 90,
        release: 1220,
        tone: 51,
        dirt: 7,
        space: 57,
        gravity: 82,
        trail: 86,
        mode: 0,
        angle: 12,
        signed: 1,
        curve: 0,
        length: 16,
        SlopeTone: 19,
        SlopePitch: 5,
        jitter: 12,
      },
    },
    {
      name: 'Pepper snaps',
      patch: {
        ...initial,
        bend: 72,
        fold: 77,
        sync: 1.42,
        size: 2,
        window: 100,
        am: 72,
        feedback: 89,
        ratio: 17,
        noise: 8,
        attack: 2,
        decay: 48,
        sustain: 12,
        release: 78,
        gate: 67,
        hits0: 153,
        hits1: 33,
        hits2: 84,
        hits3: 2,
        note3: 19,
        fine3: 2,
        dirt: 69,
        space: 12,
        tone: 41,
        jitter: 45,
        length: 1,
        angle: -91,
      },
    },
    {
      name: 'Spun sugar',
      patch: {
        ...initial,
        bend: 0,
        fold: 0,
        sync: 1,
        window: 0,
        am: 0,
        attack: 42,
        decay: 540,
        sustain: 64,
        release: 780,
        tone: 95,
        dirt: 0,
        space: 34,
        hits0: 17,
        hits1: 65,
        hits2: 20,
        hits3: 136,
        spacing: 2,
        gate: 210,
        mode: 1,
        SlopeAM: 0,
        SlideAM: 0,
        JitterPitch: 0,
      },
    },
  ],
}
