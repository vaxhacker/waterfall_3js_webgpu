import { hostFourier, separate } from '@waterfallsim/sdk/audio/fourier'
import { held, preparedSample, sampleDial, samplePitch } from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export type Point = { x: number; y: number }
export const trails = [1, 2, 3, 4, 5, 6, 7, 8]
export const capacity = 72
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const words = range(capacity / 3)
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
const unit = (x: number) => clamp(x, 0, 1)
const tau = 2 * Math.PI
const radix = 65536
const wordMax = radix ** 3 - 1
const tag = (n: number, k: number) => 'tag' + n + '_' + k
const ink = (n: number, k: number) => 'ink' + n + '_' + k

// Three 16-bit words fit in one exact patch integer, either three XY pairs or three UTF-16 units.
function pack(value: (i: number) => number, offset: number) {
  return value(offset) + radix * (value(offset + 1) + radix * value(offset + 2))
}
function unpack(word: number, i: number) {
  return Math.floor(word / radix ** (i % 3)) % radix
}
export function rename(n: number, text: string) {
  const edits: Patch = {}
  const label = text.trim().slice(0, 12)
  for (let k = 0; k < 4; k++) edits[tag(n, k)] = pack(i => label.charCodeAt(i) || 0, k * 3)
  return edits
}
export function trailName(p: Patch, n: number) {
  const codes = range(12)
    .map(i => unpack(p[tag(n, Math.floor(i / 3))]!, i))
    .filter(code => code >= 32)
  return String.fromCharCode(...codes).trim() || 'Path ' + n
}
export function writeTrail(n: number, points: readonly Point[]): Patch {
  const count = Math.min(capacity, points.length)
  const edits: Patch = { ['count' + n]: count }
  const pair = (i: number) => {
    if (i >= count) return 0
    // Retain the first and last points, including on long strokes.
    const pt = points[Math.round((i * (points.length - 1)) / Math.max(1, count - 1))]!
    return Math.round(255 * unit(pt.x)) + 256 * Math.round(255 * unit(pt.y))
  }
  for (const k of words) edits[ink(n, k)] = pack(pair, k * 3)
  return edits
}
export function readTrail(p: Patch, n: number): Point[] {
  return range(p['count' + n]!).map(i => {
    const v = unpack(p[ink(n, Math.floor(i / 3))]!, i)
    return { x: (v % 256) / 255, y: Math.floor(v / 256) / 255 }
  })
}

// Time advances by point index, never by distance or by horizontal position.
export function along(points: readonly Point[], phase: number): Point {
  if (!points.length) return { x: 0, y: 0.5 }
  const index = unit(phase) * (points.length - 1)
  const i = Math.floor(index)
  const a = points[i]!,
    b = points[i + 1] ?? a
  return { x: a.x + (b.x - a.x) * (index - i), y: a.y + (b.y - a.y) * (index - i) }
}

export const templates = ['Climb', 'Lasso', 'Ripple', 'Switchback']
export function shape(index: number): Point[] {
  return range(49).map(i => {
    const t = i / 48,
      theta = t * tau
    if (index === 1) return { x: 0.34 - 0.3 * Math.cos(theta), y: 0.49 + 0.33 * Math.sin(theta) }
    if (index === 2) return { x: 0.02 + 0.94 * t, y: 0.44 + 0.24 * Math.sin(theta * 2.5) }
    if (index === 3) return { x: 0.32 - 0.29 * Math.cos(theta * 2), y: 0.16 + 0.7 * t }
    return { x: 0.015 + 0.71 * t, y: 0.18 + 0.58 * t }
  })
}

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, value, unit, min, max, step: 1 }
}
function hidden(key: string, label: string, min: number, max: number, value: number): Dial {
  return { ...dial(key, label, min, max, value), hidden: true }
}
const fields = [
  dial('mute', 'Mute', 0, 1, 0),
  dial('volume', 'Gain', 0, 100, 76, '%'),
  dial('every', 'Trigger interval', 0, 16, 4),
  dial('key', 'Launch key', 0, 127, 60),
  dial('duration', 'Travel', 1, 24, 8),
  dial('limit', 'Voices', 1, 12, 4),
  dial('direction', 'Direction', 0, 3, 0),
  dial('offset', 'Start', 0, 99, 0, '%'),
  dial('scatter', 'Start variation', 0, 100, 0, '%'),
  dial('jitter', 'Trigger delay variation', 0, 95, 0, '%'),
  dial('mode', 'Reader', 0, 1, 0),
  dial('grain', 'Grain size', 9, 180, 78, ' ms'),
  dial('pitch', 'Transpose', -24, 24, 0, ' st'),
  dial('fine', 'Fine', -100, 100, 0, ' ct'),
  dial('axis', 'Height target', 0, 1, 0),
  dial('pan', 'Pan', -100, 100, 0, '%'),
  dial('center', 'Filter center', 0, 100, 45, '%'),
  dial('width', 'Passband', 4, 96, 66, ' st'),
  dial('resonance', 'Resonance', 0, 100, 21, '%'),
]
const initial: Patch = {
  ...writeTrail(1, shape(2)),
  ...rename(1, 'Fireweed'),
  pan1: -33,
  direction1: 2,
  ...writeTrail(2, shape(1)),
  ...rename(2, 'Moonbow'),
  mode2: 1,
  pitch2: 7,
  fine2: 5,
  axis2: 1,
  every2: 6,
  duration2: 10,
  volume2: 57,
  direction2: 1,
}
const global = [
  sampleDial(),
  dial('transpose', 'Pitch offset', -12, 12, 0, ' st'),
  dial('focus', 'Filter shift', -24, 24, 0, ' st'),
  dial('space', 'Stereo width', 0, 100, 84, '%'),
  dial('attack', 'Fade in', 2, 240, 18, ' ms'),
]
const dials: Dial[] = [
  ...global,
  hidden('edit', 'Selected path', 1, 8, 1),
  hidden('solo', 'Solo path', 0, 8, 0),
  hidden('tool', 'Drawing tool', 0, 2, 0),
  hidden('point', 'Selected point', 0, capacity - 1, 0),
  { ...hidden('strike', 'Launch key action', 0, 65535, 0), actionOnly: true },
  ...trails.flatMap(n => {
    const name = 'Path ' + n + ' '
    return [
      ...fields.map(d => ({
        ...d,
        hidden: true,
        key: d.key + n,
        label: name + d.label,
        value: initial[d.key + n] ?? (d.key === 'key' ? 59 + n : d.value),
      })),
      hidden('count' + n, name + 'points', 0, capacity, initial['count' + n] ?? 0),
      ...words.map(k => hidden(ink(n, k), name + 'coordinates ' + k, 0, wordMax, initial[ink(n, k)] ?? 0)),
      ...range(4).map(k => hidden(tag(n, k), name + 'label ' + k, 0, wordMax, initial[tag(n, k)] ?? 0)),
    ]
  }),
]
export function duplicate(p: Patch, from: number): Patch {
  const to = trails.find(n => !p['count' + n])
  if (!to || !p['count' + from]) return {}
  const edits: Patch = {
    edit: to,
    point: 0,
    ...writeTrail(to, readTrail(p, from)),
    ...rename(to, trailName(p, from).slice(0, 10) + ' ' + to),
  }
  for (const d of fields) edits[d.key + to] = p[d.key + from]!
  return edits
}

function random(index: number) {
  let x = Math.imul(index + 1, 0x9e3779b1)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
export function launch(p: Patch, n: number, ordinal: number) {
  const k = (ordinal * 8 + n) * 3
  const direction = p['direction' + n]!
  const reverse =
    direction === 1 || (direction === 2 && ordinal % 2 !== 0) || (direction === 3 && random(k) < 0.5)
  const start = ((p['offset' + n]! + p['scatter' + n]! * random(k + 1)) % 100) / 100
  const delay = (p['jitter' + n]! * random(k + 2)) / 100
  return { start, reverse, delay }
}
type Launch = ReturnType<typeof launch>
export function location(points: readonly Point[], motion: Launch, time: number) {
  const t = motion.start + unit(time)
  const u = t > 1 ? t - 1 : t
  return along(points, motion.reverse ? 1 - u : u)
}
export const frequency = (height: number) => 70 * 160 ** unit(height)
export function audible(p: Patch, n: number) {
  return !!p['count' + n] && !p['mute' + n] && (!p.solo || p.solo === n) && !!p['volume' + n]
}

const size = 512
const half = size / 2
const hop = size / 4
const windowing = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((tau * i) / size))
const sample = (signal: Float32Array, at: number) => {
  if (at < 0 || at >= signal.length - 1) return 0
  const k = Math.floor(at)
  return signal[k]! + (signal[k + 1]! - signal[k]!) * (at - k)
}

// One image per immutable sample. Only spectral display data is shared, never voice state.
export const columns = 104
export const rows = 32
const images = new WeakMap<Float32Array, readonly string[]>()
export function spectrogram(index: number) {
  const { signal, rate } = preparedSample(index)
  const old = images.get(signal)
  if (old) return old
  const transform = hostFourier(size)
  const re = new Float64Array(size),
    im = new Float64Array(size)
  const picture = new Float64Array(columns * rows)
  const bands = range(rows + 1).map(i => Math.round((size * frequency(i / rows)) / rate))
  let peak = 1e-8
  for (let x = 0; x < columns; x++) {
    const middle = Math.floor(((signal.length - 1) * x) / (columns - 1))
    for (let j = 0; j < size; j++) re[j] = (signal[middle + j - half] ?? 0) * windowing[j]!
    im.fill(0)
    transform(re, im)
    for (let y = 0; y < rows; y++) {
      let power = 0
      const end = Math.min(half, Math.max(bands[y]! + 1, bands[y + 1]!))
      for (let k = bands[y]!; k < end; k++) power = Math.max(power, re[k]! ** 2 + im[k]! ** 2)
      picture[y * columns + x] = power
      peak = Math.max(peak, power)
    }
  }
  const paths = range(9).map(() => '')
  for (const [i, power] of picture.entries()) {
    const shade = Math.floor(8 + 1.5 * Math.log10(power / peak))
    if (shade < 0) continue
    paths[shade] += 'M' + (i % columns) + ' ' + (rows - 1 - Math.floor(i / columns)) + 'h1v1h-1Z'
  }
  images.set(signal, paths)
  return paths
}

type Scan = (phase: number) => number
/** A grain begins every third of a Hann window. Together the three envelopes sum to one. */
export function grains(signal: Float32Array, out: Float32Array, scan: Scan, pitch: number, width: number) {
  const stride = Math.max(1, Math.round(width / 3))
  const length = stride * 3
  const curve = Float32Array.from({ length }, (_, i) => (1 - Math.cos((tau * i) / length)) / 3)
  for (let at = -2 * stride; at < out.length; at += stride) {
    const center = at + length / 2
    const read = scan(unit(center / out.length)) * (signal.length - 1)
    const stop = Math.min(at + length, out.length)
    for (let i = Math.max(0, at); i < stop; i++)
      out[i] = out[i]! + curve[i - at]! * sample(signal, read + (i - center) * pitch)
  }
}

/** Phase vocoder. Analyze a pair of local frames in one FFT. Even on a stationary
 * or reversing path the phase increment comes from one forward hop at the chosen pitch. */
export function vocode(signal: Float32Array, out: Float32Array, scan: Scan, pitch: number) {
  const transform = hostFourier(size)
  const re = new Float64Array(size),
    im = new Float64Array(size)
  const pair = new Float32Array((half + 1) * 4)
  const real = new Float64Array(half),
    imag = new Float64Array(half)
  for (let at = -3 * hop; at < out.length; at += hop) {
    const center = scan(unit((at + half) / out.length)) * (signal.length - 1)
    for (let i = 0; i < size; i++) {
      const pos = center + (i - half) * pitch
      re[i] = windowing[i]! * sample(signal, pos)
      im[i] = windowing[i]! * sample(signal, pos - hop * pitch)
    }
    transform(re, im)
    separate(re, im, pair, 0, 1)
    re[0] = im[0] = re[half] = im[half] = 0
    for (let k = 1; k < half; k++) {
      const j = k * 4
      const a = pair[j]!,
        b = pair[j + 1]!,
        c = pair[j + 2]!,
        d = pair[j + 3]!
      // Rotate the current spectrum by the phase difference between the previous
      // synthesis frame and the local predecessor. Unit magnitude keeps the new envelope.
      let x = real[k]! * c + imag[k]! * d
      let y = imag[k]! * c - real[k]! * d
      // Neighbouring bins of a moving partial share its phase correction.
      for (let i = Math.max(1, k - 1); i <= Math.min(half - 1, k + 1); i++) {
        if (i === k) continue
        const u = pair[i * 4 + 2]!,
          v = pair[i * 4 + 3]!
        x += real[i]! * u + imag[i]! * v
        y += imag[i]! * u - real[i]! * v
      }
      const m = Math.sqrt(x * x + y * y)
      re[k] = re[size - k] = m > 1e-10 ? (a * x - b * y) / m : a
      im[size - k] = m > 1e-10 ? (a * y + b * x) / m : b
      im[k] = -im[size - k]!
    }
    for (let k = 1; k < half; k++) {
      real[k] = re[k]!
      imag[k] = im[size - k]!
    }
    // Inverse via conjugation. Four overlapping squared Hann windows sum to 3/2.
    transform(re, im)
    for (let i = Math.max(0, -at); i < Math.min(size, out.length - at); i++)
      out[at + i] = out[at + i]! + re[i]! * windowing[i]! * (2 / (3 * size))
  }
}

function makeReader(ctx: BaseAudioContext) {
  // Recall can rewind several scattered launches on one key. Keep their
  // distinct starts, limiting the 32 passes together to 16 MiB of mono PCM.
  const cache = new Map<string, { key: string; buffer: AudioBuffer }>()
  const maxFrames = (16 * 1024 * 1024) / Float32Array.BYTES_PER_ELEMENT
  function read(
    p: Patch,
    n: number,
    points: Point[],
    motion: Launch,
    seconds: number,
    root: number,
    by: number,
  ) {
    const { rate, signal, root: recorded } = preparedSample(p.sourceCard!)
    const length = Math.max(1, Math.round(seconds * rate))
    const shift = p.transpose! + p['pitch' + n]! + p['fine' + n]! / 100 + by
    const pitch = clamp(samplePitch(recorded, root) * 2 ** (shift / 12), 1 / 8, 8)
    const mode = p['mode' + n]!,
      width = p['grain' + n]!
    const slot = [n, motion.reverse, by, motion.start].join('/')
    const key = [
      p.sourceCard,
      length,
      pitch,
      mode,
      mode ? 0 : width,
      points.length,
      // Only X selects source frames. Each voice schedules fresh filter and pan curves from Y.
      ...points.map(point => Math.round(255 * point.x)),
    ].join('/')
    const saved = cache.get(slot)
    if (saved?.key === key) {
      // A fixed path can sound on every strike beside a scattered one.
      // Keep that pass ahead of the scattered starts we no longer use.
      cache.delete(slot)
      cache.set(slot, saved)
      return saved.buffer
    }
    const buffer = ctx.createBuffer(1, length, rate)
    const out = buffer.getChannelData(0)
    const scan = (t: number) => location(points, motion, t).x
    if (mode) vocode(signal, out, scan, pitch)
    else grains(signal, out, scan, pitch, (width * rate) / 1000)
    if (length > maxFrames) return buffer
    cache.delete(slot)
    let frames = length
    for (const entry of cache.values()) frames += entry.buffer.length
    for (const [id, entry] of cache) {
      if (cache.size < 32 && frames <= maxFrames) break
      cache.delete(id)
      frames -= entry.buffer.length
    }
    cache.set(slot, { key, buffer })
    return buffer
  }
  return { read, clear: () => cache.clear() }
}

export function strikeKey(p: Patch, key: number) {
  return { strike: (1 + (Math.floor(p.strike! / 128) % 511)) * 128 + key }
}

interface Voice {
  at: number
  lane: number
  limit: number
  launch?: number | undefined
  manual: boolean
  stolen?: number | undefined
  resume: () => void
  end: number
  retire: (at: number, permanent?: boolean) => void
  close: () => void
}
export function createTrailGlass(ctx: BaseAudioContext, output: AudioNode) {
  const reader = makeReader(ctx)
  const voices = new Set<Voice>()
  const strikes = trails.map(() => 0)
  let closed = false,
    tempo = 120
  let card: number | undefined, last: Patch | undefined

  /** `by` semitones away from the pitch of the path. */
  function play(
    p: Patch,
    n: number,
    f: Frame,
    ordinal: number,
    velocity: number,
    keyed: boolean,
    by = 0,
    manual = false,
  ) {
    if (closed || !audible(p, n) || velocity <= 0) return
    const points = readTrail(p, n)
    const motion = launch(p, n, ordinal)
    const time = f.time + (keyed ? 0 : motion.delay * f.seconds)
    const duration = (p['duration' + n]! * 15) / tempo
    const end = time + duration
    const limit = p['limit' + n]!
    const src = ctx.createBufferSource()
    src.buffer = reader.read(p, n, points, motion, duration, f.root, by)
    const low = ctx.createBiquadFilter(),
      high = ctx.createBiquadFilter()
    low.type = 'highpass'
    high.type = 'lowpass'
    low.Q.value = high.Q.value = -3 + 0.11 * p['resonance' + n]!
    const pan = ctx.createStereoPanner()
    const count = Math.max(65, points.length * 3)
    const lower = new Float32Array(count),
      upper = new Float32Array(count),
      stereo = new Float32Array(count)
    const wide = 2 ** (p['width' + n]! / 24)
    const shift = 2 ** (p.focus! / 12)
    const axis = p['axis' + n]!,
      maxHz = ctx.sampleRate * 0.45
    for (let i = 0; i < count; i++) {
      const height = location(points, motion, i / (count - 1)).y
      const hz = frequency(axis ? p['center' + n]! / 100 : height) * shift
      lower[i] = clamp(hz / wide, 20, maxHz * 0.9)
      upper[i] = clamp(hz * wide, 30, maxHz)
      stereo[i] = ((axis ? 2 * height - 1 : p['pan' + n]! / 100) * p.space!) / 100
    }
    low.frequency.setValueCurveAtTime(lower, time, duration)
    high.frequency.setValueCurveAtTime(upper, time, duration)
    pan.pan.setValueCurveAtTime(stereo, time, duration)
    const envelope = ctx.createGain(),
      gate = ctx.createGain()
    const layers = trails.filter(i => audible(p, i)).length
    const overlap = Math.min(limit, Math.ceil(p['duration' + n]! / Math.max(1, p['every' + n]!)))
    const level = (unit(velocity / 127) * p['volume' + n]!) / (100 * Math.sqrt(layers * overlap))
    const fade = Math.min(duration / 3, p.attack! / 1000)
    envelope.gain.setValueAtTime(0, time)
    envelope.gain.linearRampToValueAtTime(level, time + fade)
    envelope.gain.setValueAtTime(level, end - Math.min(duration / 3, 0.06))
    envelope.gain.linearRampToValueAtTime(0, end)
    src.connect(low).connect(high).connect(pan).connect(envelope).connect(gate).connect(output)

    function dispose() {
      src.onended = null
      for (const node of [src, low, high, pan, envelope, gate]) node.disconnect()
      voices.delete(voice)
    }
    const voice: Voice = {
      at: time,
      lane: n,
      limit,
      end,
      launch: keyed ? ordinal : undefined,
      manual,
      resume() {
        gate.gain.cancelScheduledValues(voice.stolen!)
        voice.stolen = undefined
        src.stop(end)
      },
      retire(at, permanent) {
        if (voice.end <= at) return
        if (permanent) {
          voice.end = at
          voice.stolen = undefined
        } else voice.stolen = at
        gate.gain.setTargetAtTime(0, at, 0.002)
        src.stop(Math.min(end, at + 0.014))
      },
      close() {
        src.stop()
        dispose()
      },
    }
    src.onended = dispose
    src.start(time)
    src.stop(end)

    // A panel strike can land between a sounding voice and an attack
    // already booked by the score. Reassign those later cuts in time
    // order. Only the cuts made by the score can be undone on recall.
    const lane = [...voices].filter(v => v.lane === n && v.end > time && (v.stolen ?? Infinity) > time)
    for (const v of lane) if (v.stolen !== undefined) v.resume()
    lane.push(voice)
    lane.sort((a, b) => a.at - b.at)
    for (let i = lane.indexOf(voice); i < lane.length; i++) {
      const next = lane[i]!
      let slots = next.limit - 1
      for (let j = i - 1; j >= 0; j--) {
        const earlier = lane[j]!
        if (earlier.end <= next.at || earlier.stolen !== undefined) continue
        if (slots-- <= 0) earlier.retire(next.at, next.manual)
      }
    }
    voices.add(voice)
  }

  /** MIDI-capable hosts can call this with their own scheduled note timestamp.
   * The standard rack also drives the same entry point from the key on the panel. */
  function strikePath(p: Patch, key: number, velocity: number, f: Frame, manual = false) {
    if (closed || !Number.isInteger(key) || !Number.isFinite(velocity) || velocity <= 0) return
    const heard = trails.filter(n => audible(p, n))
    let struck = heard.filter(n => p['key' + n] === key)
    // A key without a path of its own plays the first path at the pitch of that key, so that a
    // melody sounds.
    if (!struck.length) struck = heard.slice(0, 1)
    for (const n of struck) {
      const index = strikes[n - 1]!
      play(p, n, f, index, velocity, true, key - p['key' + n]!, manual)
      strikes[n - 1] = index + 1
    }
  }
  // The public fifth argument is a scheduled duration. It must never
  // turn a MIDI note into a protected panel strike.
  function noteOn(p: Patch, key: number, velocity: number, f: Frame) {
    strikePath(p, key, velocity, f)
  }
  const processor: Processor & { noteOn: typeof noteOn } = {
    noteOn,
    recall(now) {
      for (const v of voices) {
        // Panel strikes use a short lead. A score edit can withdraw
        // scheduled MIDI in that same interval. The panel key belongs
        // to the player and must survive a recall of the song queue.
        if (v.at >= now - 1e-9 && !v.manual) {
          // Replaying an edit must draw the same direction and start point.
          if (v.launch !== undefined) strikes[v.lane - 1] = Math.min(strikes[v.lane - 1]!, v.launch)
          v.close()
        } else if ((v.stolen ?? -1) >= now - 1e-9) v.resume()
      }
    },
    update(p, root, bpm) {
      if (closed) return
      if (Number.isFinite(bpm)) tempo = clamp(bpm, 30, 300)
      const switched = card !== p.sourceCard
      if (switched) reader.clear()
      card = p.sourceCard
      for (const v of voices) if (switched || !audible(p, v.lane)) v.retire(ctx.currentTime, true)
      const strike = p.strike!
      if (
        !switched &&
        last &&
        strike !== last.strike &&
        strike &&
        strikeKey(last, strike % 128).strike === strike &&
        // A program, an undo or another scene also changes other hidden controls.
        dials.every(d => !d.hidden || d.key === 'strike' || p[d.key] === last?.[d.key])
      ) {
        strikePath(
          p,
          strike % 128,
          112,
          { step: 0, time: ctx.currentTime + 0.005, seconds: 15 / tempo, root },
          true,
        )
      }
      last = { ...p }
    },
    pulse(p, f) {
      if (closed || !(f.seconds > 0) || !Number.isFinite(f.seconds)) return
      for (const n of trails) {
        const every = p['every' + n]!
        if (every && f.step % every === 0) play(p, n, f, f.step / every, 112, false)
      }
    },
    close() {
      if (closed) return
      closed = true
      for (const v of voices) v.close()
      reader.clear()
    },
  }
  return processor
}

export const device: Module = {
  id: 'trailglass',
  title: 'Trail Glass',
  kind: 'instrument',
  accent: '#68ebcf',
  help: 'Draw over the spectrum in time order. Move left to revisit a sound. Height sweeps the filter or pans the voice. Trigger and Travel count sixteenths independently.',
  patterns: true,
  tone: global.map(d => d.key),
  dials,
  presets: [
    { name: 'Fern grotto', patch: {} },
    {
      name: 'Foxfire',
      patch: {
        sourceCard: held(2),
        ...writeTrail(1, shape(3)),
        ...rename(1, 'Lantern'),
        mode1: 1,
        duration1: 12,
        every1: 8,
        pitch1: -12,
        direction1: 2,
        width1: 48,
        ...writeTrail(2, shape(0)),
        ...rename(2, 'Ember'),
        mode2: 0,
        pitch2: 12,
        grain2: 36,
        duration2: 3,
        every2: 3,
        scatter2: 40,
        volume2: 42,
        attack: 34,
      },
    },
    {
      name: 'Moraine',
      patch: {
        sourceCard: held(4),
        ...writeTrail(1, shape(1)),
        ...rename(1, 'Drift'),
        mode1: 0,
        duration1: 16,
        every1: 8,
        grain1: 145,
        pitch1: -7,
        axis1: 1,
        ...writeTrail(2, shape(3)),
        ...rename(2, 'Icefall'),
        mode2: 1,
        pitch2: -12,
        direction2: 2,
        every2: 12,
        duration2: 20,
        axis2: 0,
        pan2: 28,
        attack: 160,
      },
    },
    {
      name: 'Star chart',
      patch: {
        sourceCard: held(1),
        duration1: 4,
        every1: 3,
        grain1: 42,
        jitter1: 19,
        direction1: 3,
        duration2: 6,
        every2: 4,
        scatter2: 28,
        fine2: -11,
        volume2: 52,
        ...writeTrail(3, shape(0)),
        ...rename(3, 'Comet'),
        every3: 8,
        duration3: 12,
        grain3: 100,
        pitch3: -12,
        pan3: 48,
        volume3: 79,
        direction3: 1,
        space: 100,
      },
    },
  ],
  create: createTrailGlass,
}

export function sourceSeconds(index: number) {
  const { signal, rate } = preparedSample(index)
  return signal.length / rate
}
