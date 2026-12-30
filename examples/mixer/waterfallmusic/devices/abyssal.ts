import type { AudioFrame, Device, Dial, Face, Hit, Patch, Source } from '@waterfallmusic/sdk/devices/types'

const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(x, high))
const mod = (x: number, n: number) => ((x % n) + n) % n

// Choices use the rack's immutable takes. The measured roots describe the
// recordings at A440, independently of the song's playback reference.
const takes = [1, 2, 3, 9, 10, 11, 12, 16]
const takeNames = ['Koto', 'FM bass', 'Choir', 'Gong', 'Vocal pad', 'Liquid bass', 'Marble', 'Glass pad']
const rootKeys = [59.97, 36.03, 60, 73.24, 60.08, 36.07, 72.01, 51.16]
const chordNames = ['Fifth', 'Minor', 'Major', 'Suspended', 'Cluster']
const labels = [
  'A1',
  'A2',
  'A3',
  'A4',
  'B1',
  'B2',
  'B3',
  'B4',
  'Drift A',
  'Drift B',
  'Scan A',
  'Scan B',
  'Width A',
  'Width B',
  'Shape A',
  'Shape B',
  'Tape',
  'Pitch',
  'Start',
  'Span',
  'Cutoff',
  'Reso',
  'Bass',
  'Air',
  'Spin',
  'Depth',
  'Chord',
  'Ring',
  'Room',
  'Decay',
  'Drive',
  'Output',
]

function take(f: AudioFrame, index: number) {
  const id = 'pad-' + takes[index]
  return f.sources.find((s) => s.id === id)
}

const driftOptions = ['Fixed', 'Drift A', 'Drift B', 'A + B']
const blends = ['Sum', '25% ring', '50% ring', '75% ring', 'Ring']
const motionSpeeds = ['½×', '1×', '2×', '4×']
const echoTimes = ['Off', '1/16', '2/16', '3/16', '4/16', '5/16', '6/16', '7/16', '8/16']

function routePitch(mask: number, v: Float64Array) {
  return (mask & 1 ? 2 * v[8]! - 1 : 0) + (mask & 2 ? 2 * v[9]! - 1 : 0)
}

// Cross-feedback repeats move to the opposite side with each return.
// The two routes have independent memories within this render.
function createEcho(p: Patch, step: number) {
  if (!p.echo) return
  const samples = Math.max(1, Math.round(step * p.echo))
  const l = new Float32Array(samples),
    r = new Float32Array(samples)
  const feedback = p.returnGain! / 100
  let index = 0
  return (mix: Float64Array) => {
    const a = l[index]!,
      b = r[index]!
    l[index] = mix[0]! + b * feedback
    r[index] = mix[1]! + a * feedback
    mix[0] = mix[0]! + 0.4 * b
    mix[1] = mix[1]! + 0.4 * a
    if (++index === samples) index = 0
  }
}

function motionRate(p: Patch, i: number) {
  const length = clamp(Math.round(p['len' + i] || 0), 0, 64)
  return length ? (8 * 2 ** p.speed!) / length : 0
}

// The harmonic mean preserves a ramp. At a turn or a plateau the tangent is flat.
function motionSlope(left: number, right: number) {
  return left * right > 0 ? (2 * left * right) / (left + right) : 0
}

function motionSegment(p: Patch, i: number, k: number) {
  const key = 'g' + i + '_'
  const before = clamp(p[key + ((k - 1) & 15)] || 0, 0, 100)
  const value = clamp(p[key + (k & 15)] || 0, 0, 100)
  const next = clamp(p[key + ((k + 1) & 15)] || 0, 0, 100)
  const after = clamp(p[key + ((k + 2) & 15)] || 0, 0, 100)
  const delta = next - value
  const slope = motionSlope(value - before, delta)
  const end = motionSlope(delta, after - next)
  return { value, slope, quadratic: 3 * delta - 2 * slope - end, cubic: slope + end - 2 * delta }
}

function motionValue(segment: ReturnType<typeof motionSegment>, x: number) {
  const { value, slope, quadratic, cubic } = segment
  return clamp(value + x * (slope + x * (quadratic + x * cubic)), 0, 100)
}

function laneAt(p: Patch, i: number, tick: number): number {
  const rate = motionRate(p, i)
  if (!rate) return clamp(p['v' + i] || 0, 0, 100)
  const phase = tick * rate
  const k = Math.floor(phase)
  return motionValue(motionSegment(p, i, k), phase - k)
}

function compileMotion(p: Patch): (tick: number, v: Float64Array) => void {
  const base = new Float64Array(32)
  const moving: { index: number; rate: number; segments: ReturnType<typeof motionSegment>[] }[] = []
  for (let i = 0; i < 32; i++) {
    const rate = motionRate(p, i)
    if (!rate) {
      base[i] = clamp(p['v' + i] || 0, 0, 100) / 100
      continue
    }
    const segments = Array.from({ length: 16 }, (_, k) => motionSegment(p, i, k))
    moving.push({ index: i, rate, segments })
  }
  return (tick, v) => {
    v.set(base)
    for (let j = 0; j < moving.length; j++) {
      const { index, rate, segments } = moving[j]!
      const phase = tick * rate
      const k = Math.floor(phase)
      v[index] = motionValue(segments[k & 15]!, phase - k) / 100
    }
  }
}

// A holds open fifths and octaves. B adds a slow beat against A and a high ninth.
const strandIntervals = [1, 0.5, 1.5, 2, 1.002, 0.749, 1.998, 2.25]
const strandSpread = [-0.28, 0.18, 0.72, -0.85, 0.32, -0.52, -0.68, 0.86]

function strandRatio(i: number): number {
  return strandIntervals[i]!
}

// Half-rate copies suppress folded highs on upward shifts. Both grain heads
// keep their own resolution until they fade out, even across a pitch change.
function strandMaterial(source: Source) {
  const pcm = source.left
  const levels = [pcm]
  let input = pcm
  while (input.length >= 64) {
    const half = new Float32Array(input.length >> 1)
    for (let i = 1; i < half.length - 1; i++) {
      const j = i * 2
      half[i] = (input[j - 2]! + 4 * (input[j - 1]! + input[j + 1]!) + 6 * input[j]! + input[j + 2]!) / 16
    }
    levels.push(half)
    input = half
  }
  // A short pluck can leave a long quiet tail. Keep the far end of Scan
  // on the ringing portion, with room for two successive half-windows.
  const limit = (pcm.length - 1) / 12
  let end = pcm.length - 1
  while (end > limit && Math.abs(pcm[end]!) < 0.06) end--
  const travel = clamp(end - limit, limit, 8 * limit)
  return { levels, limit, travel }
}

function strandRead(data: Float32Array, position: number) {
  const i = Math.floor(position)
  const a = data[i]!
  return a + (data[i + 1]! - a) * (position - i)
}

function createBanks(p: Patch, f: AudioFrame) {
  const glide = 1 - Math.exp(-1 / (0.002 * f.rate))
  const voices = [p.bankA!, p.bankB!].flatMap((index, bank) => {
    const source = take(f, index)
    if (!source || source.left.length < 2 || !(source.rate > 0)) return []
    const { levels, limit, travel } = strandMaterial(source)
    const nativeHz = 440 * 2 ** ((rootKeys[index]! - 69) / 12)
    const period = Math.min(limit, source.rate / nativeHz)
    const base = (2 ** (bank ? p.octB! : p.octA!) * source.rate) / (nativeHz * f.rate)
    return Array.from({ length: 4 }, (_, strand) => {
      const i = 4 * bank + strand
      return {
        i,
        bank,
        levels,
        limit,
        travel,
        period,
        duration: f.rate * (0.88 + 0.08 * strand),
        ratio: base * strandRatio(i),
        a: p['a' + i]!,
        b: p['b' + i]!,
        old: levels[0]!,
        next: levels[0]!,
        oldScale: 1,
        nextScale: 1,
        oldPos: 0,
        nextPos: 0,
        fade: 1,
        advance: 0,
        reserve: limit,
        speed: 0,
        target: 0,
        left: 0,
        right: 0,
        gainL: 0,
        gainR: 0,
      }
    })
  })
  return (v: Float64Array, hz: number, refresh: boolean, mix: Float64Array) => {
    let left = 0,
      right = 0,
      bankLeft = 0,
      bankRight = 0
    for (let j = 0; j < voices.length; j++) {
      const s = voices[j]!
      const { i, bank } = s
      if (refresh) {
        const bend = s.a * (2 * v[8]! - 1) + s.b * (2 * v[9]! - 1)
        s.target = Math.min(s.limit / 8, hz * s.ratio * 2 ** bend)
        const pan = v[12 + bank]! * strandSpread[i]!
        const gain = 0.38 * v[i]!
        s.gainL = gain * Math.sqrt(1 - pan)
        s.gainR = gain * Math.sqrt(1 + pan)
      }
      s.speed += (s.target - s.speed) * glide
      s.left += (s.gainL - s.left) * glide
      s.right += (s.gainR - s.right) * glide
      if (s.fade >= 1) {
        const first = s.advance === 0
        if (first) s.speed = s.target
        s.fade -= 1
        const shape = v[14 + bank]!
        // Stagger the four envelopes. At high playback speeds, vary the
        // source span as well so Shape still controls the grain length.
        s.advance = 1 / (s.duration * (0.014 + 0.104 * shape * shape))
        s.reserve = s.limit * (0.5 + 0.5 * shape)
        s.old = s.next
        s.oldScale = s.nextScale
        s.oldPos = s.nextPos
        const level = clamp(Math.round(Math.log2(s.speed)), 0, s.levels.length - 1)
        s.next = s.levels[level]!
        s.nextScale = 2 ** -level
        // Move by whole source periods to keep the fundamental in phase
        // during the crossfade. Scan changes only move a head at zero gain.
        const center = s.period * 0.5 + s.travel * v[10 + bank]!
        s.nextPos = Math.max(0, s.oldPos + Math.round((center - s.oldPos) / s.period) * s.period)
        if (first) {
          s.old = s.next
          s.oldScale = s.nextScale
          s.oldPos = s.nextPos
        }
      }
      const t = s.fade
      const w = t * t * (3 - 2 * t)
      const a = strandRead(s.old, s.oldPos * s.oldScale)
      const b = strandRead(s.next, s.nextPos * s.nextScale)
      const sample = a + w * (b - a)
      if (bank) {
        bankLeft += s.left * sample
        bankRight += s.right * sample
      } else {
        left += s.left * sample
        right += s.right * sample
      }
      s.oldPos += s.speed
      s.nextPos += s.speed
      // Finish each half-window before the head travels beyond its reserve.
      s.fade += Math.max(s.advance, s.speed / s.reserve)
    }
    const ring = p.blend! / 4
    mix[0] = mix[0]! + (1 - ring) * (left + bankLeft) + ring * 10 * left * bankLeft
    mix[1] = mix[1]! + (1 - ring) * (right + bankRight) + ring * 10 * right * bankRight
  }
}

// Cubic interpolation with the outer taps confined to the selected audio.
function tapeRead(data: Float32Array, x: number, lo: number, hi: number) {
  const i = Math.floor(x)
  const t = x - i
  const a = data[Math.max(lo, i - 1)]!
  const b = data[i]!
  const c = data[Math.min(hi, i + 1)]!
  const d = data[Math.min(hi, i + 2)]!
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

// When a frame skips several samples, integrate over its source footprint.
// A prefix sum keeps even large upward shifts at constant cost per frame.
function tapeChannel(data: Float32Array) {
  const sum = new Float64Array(data.length + 1)
  for (let i = 0; i < data.length; i++) sum[i + 1] = sum[i]! + data[i]!
  function area(x: number) {
    const i = Math.floor(x)
    return sum[i]! + (x - i) * (data[i] ?? 0)
  }
  return (x: number, lo: number, hi: number, speed: number) => {
    if (speed <= 1) return tapeRead(data, x, lo, hi)
    const a = Math.max(lo, x + 0.5 - speed / 2)
    const b = Math.min(hi + 1, x + 0.5 + speed / 2)
    const average = (area(b) - area(a)) / (b - a)
    if (speed >= 2) return average
    return average + (2 - speed) * (tapeRead(data, x, lo, hi) - average)
  }
}

function tapeFade(t: number) {
  return t * t * (3 - 2 * t)
}

function createTape(p: Patch, f: AudioFrame) {
  const source = take(f, p.tape!)
  if (!source || !(source.rate > 0)) return () => undefined
  const { left, right, rate } = source
  const last = Math.min(left.length, right.length) - 1
  if (last < 1) return () => undefined

  const readL = tapeChannel(left)
  const readR = right === left ? readL : tapeChannel(right)
  const cycle = rate / (440 * 2 ** ((rootKeys[p.tape!]! - 69) / 12))
  const direction = p.rev ? -1 : 1
  const shortest = Math.min(last, Math.max(1, Math.round(rate * 0.06)))
  const fadeStep = 1 / (f.rate * 0.016)
  const slew = 1 - Math.exp(-1000 / f.rate)
  let head = { lo: 0, hi: 0, origin: 0, span: 0, travel: 0, phase: 0 }
  let next = { ...head }
  let blend = 1
  let speed = 0
  let target = 0
  let level = -1

  // Keep each head at tape speed. Moving a boundary seeks a second head,
  // aligning to the nearest cycle of the recording before fading across.
  function trim(v: Float64Array) {
    const lo = Math.round((last - shortest) * v[18]!)
    const span = shortest + Math.round((last - lo - shortest) * v[19]!)
    if (head.lo === lo && head.span === span) return
    const h = head.span ? next : head
    h.lo = lo
    h.hi = lo + span
    h.origin = direction > 0 ? lo : h.hi
    h.span = span
    // A whole number of periods keeps the fundamental in phase at the seam.
    const travel = span - Math.min(span * 0.25, rate * 0.022)
    const aligned = Math.round(travel / cycle) * cycle
    h.travel = aligned >= span * 0.5 && aligned <= span * 0.95 ? aligned : travel
    if (h === head) return
    const phase = (head.phase / head.span) * span
    const match = head.phase + direction * (head.origin - h.origin)
    const offset = mod(match - phase + cycle / 2, cycle) - cycle / 2
    h.phase = span >= cycle ? phase + offset : phase
    if (h.phase < 0) h.phase += cycle
    if (h.phase > span) h.phase -= cycle
    blend = 0
  }

  function play(h: typeof head, gain: number, mix: Float64Array) {
    const pos = h.origin + direction * h.phase
    let l = readL(pos, h.lo, h.hi, speed)
    let r = readR === readL ? l : readR(pos, h.lo, h.hi, speed)
    const overlap = h.span - h.travel
    if (h.phase > h.travel) {
      const k = tapeFade((h.phase - h.travel) / overlap)
      const entry = h.origin + direction * (h.phase - h.travel)
      l += k * (readL(entry, h.lo, h.hi, speed) - l)
      r = readR === readL ? l : r + k * (readR(entry, h.lo, h.hi, speed) - r)
    }
    mix[0] = mix[0]! + l * gain
    mix[1] = mix[1]! + r * gain
    h.phase += speed
    if (h.phase >= h.span) h.phase = overlap + mod(h.phase - overlap, h.travel)
  }

  return (v: Float64Array, hz: number, refresh: boolean, mix: Float64Array) => {
    if (refresh) {
      target = ((hz * cycle) / f.rate) * 2 ** (4 * v[17]! - 2)
      if (!speed) speed = target
      if (blend >= 1) trim(v)
    }
    speed += (target - speed) * slew
    if (level < 0) level = v[16]!
    level += (v[16]! - level) * slew
    const gain = 0.42 * level
    if (blend >= 1) {
      play(head, gain, mix)
      return
    }
    const k = tapeFade(blend)
    play(head, gain * (1 - k), mix)
    play(next, gain * k, mix)
    blend += fadeStep
    if (blend >= 1) {
      const previous = head
      head = next
      next = previous
    }
  }
}

// With a nonzero scatter this delay is an all-pass diffuser.
function spaceDelay(rate: number, ms: number, scatter = 0) {
  const line = new Float32Array(Math.round((rate * ms) / 1000) | 1)
  let index = 0
  return (input: number) => {
    const output = line[index]! - scatter * input
    line[index] = input + scatter * output
    if (++index === line.length) index = 0
    return output
  }
}

const spaceIntervals = [
  [0, 7, 12, 19],
  [0, 3, 7, 12],
  [0, 4, 7, 12],
  [0, 5, 7, 12],
  [0, 1, 2, 7],
]

function createSpace(p: Patch, rate: number, stepSeconds: number) {
  const radians = (2 * Math.PI) / rate
  // Spin spans 256 to 2 sixteenths per revolution when following transport.
  const speed = radians / (256 * stepSeconds)
  let phase = 0,
    advance = 0

  function pole(frequency: number) {
    const t = Math.tan((Math.PI * frequency) / rate)
    return t / (1 + t)
  }
  const low = pole(210)
  const high = pole(Math.min(3100, rate * 0.3))
  const glide = 1 - Math.exp(-600 / rate)
  const range = Math.min(18000, rate * 0.43) / 55
  let target = 0,
    g = 0,
    norm = 0,
    open = 0
  let bass = 0,
    air = 0

  // Smooth reciprocal shelves. Full cut and boost are 1/3 and 3 times unity.
  function shelf(value: number) {
    return (2 * value - 1) / (1.5 - value)
  }

  // State variable low-pass, two shelves and a symmetric soft knee.
  function channel() {
    let bandState = 0,
      lowState = 0,
      bassState = 0,
      airState = 0
    return (input: number, drive: number) => {
      const band = (bandState + g * (input - lowState)) * norm
      const filtered = lowState + g * band
      bandState = 2 * band - bandState
      lowState = 2 * filtered - lowState
      const x = input + (filtered - input) * (1 - open)
      const bottom = bassState + low * (x - bassState)
      const body = airState + high * (x - airState)
      bassState = 2 * bottom - bassState
      airState = 2 * body - airState
      const y = x + bottom * bass + (x - body) * air
      return (y * (1 + 3 * drive)) / (1 + 5 * drive * Math.abs(y))
    }
  }
  const left = channel(),
    right = channel()

  // Four damped complex rotations. Retuning preserves the energy in each mode.
  const intervals = spaceIntervals[p.chord ?? 0] ?? spaceIntervals[0]!
  const modes = intervals.map((semitones, i) => ({
    ratio: 2 ** (semitones / 12),
    pan: [0.5, 0.13, 0.87, 0.35][i]!,
    x: 0,
    y: 0,
    cos: 1,
    sin: 0,
  }))
  let pitch = 0,
    radius = 0,
    strike = 0

  const scatterL = spaceDelay(rate, 4.37, 0.65)
  const scatterR = spaceDelay(rate, 6.11, -0.61)
  const lineA = spaceDelay(rate, 19.73),
    lineB = spaceDelay(rate, 26.81)
  const lineC = spaceDelay(rate, 35.57),
    lineD = spaceDelay(rate, 42.89)
  const damping = 1 - Math.exp(-radians * 4300)
  let a = 0,
    b = 0,
    c = 0,
    d = 0
  let feedback = 0,
    returnGain = 0,
    gainTarget = 0

  return (v: Float64Array, hz: number, refresh: boolean, mix: Float64Array) => {
    if (refresh) {
      target = Math.tan((Math.PI * 55 * range ** v[20]!) / rate)
      if (!g) g = target
      advance = speed * 2 ** (7 * v[24]!)
      if (pitch !== hz && hz > 0 && Number.isFinite(hz)) {
        pitch = hz
        for (let i = 0; i < modes.length; i++) {
          const mode = modes[i]!
          let freq = Math.min(pitch, rate * 4) * mode.ratio
          while (freq > rate * 0.46) freq *= 0.5
          mode.cos = Math.cos(radians * freq)
          mode.sin = Math.sin(radians * freq)
        }
      }
      // Time to fall 60 dB, per sample for modes and per mean room round trip.
      const ringSeconds = 0.13 + 4.8 * v[27]! ** 2
      radius = Math.exp(-6.908 / (rate * ringSeconds))
      // Keep excitation per second independent of sample rate. Feed less
      // into longer rings so sustained notes can still bloom without swamping.
      strike = pitch > 0 ? 90 / (rate * Math.sqrt(ringSeconds)) : 0
      feedback = Math.exp((-6.908 * 0.03125) / (0.33 + 6.4 * v[29]! ** 2))
      gainTarget = 1.35 * Math.sqrt(1 - feedback * feedback)
    }
    g += glide * (target - g)
    bass = shelf(v[22]!)
    air = shelf(v[23]!)
    const k = 1.45 - 1.12 * v[21]!
    norm = 1 / (1 + g * (g + k))
    open = clamp(1 - 10 * (1 - v[20]!)) * (1 - v[21]!)
    let l = left(mix[0]!, v[30]!),
      r = right(mix[1]!, v[30]!)
    let chordL = 0,
      chordR = 0
    for (let i = 0; i < modes.length; i++) {
      const mode = modes[i]!
      const input = l + (r - l) * mode.pan
      const x = radius * (mode.x * mode.cos - mode.y * mode.sin) + strike * input
      mode.y = radius * (mode.y * mode.cos + mode.x * mode.sin)
      mode.x = x
      chordL += x * (1 - mode.pan)
      chordR += x * mode.pan
    }
    l += v[26]! * (chordL / (1 + 2 * Math.abs(chordL)) - 0.35 * l)
    r += v[26]! * (chordR / (1 + 2 * Math.abs(chordR)) - 0.35 * r)

    const spin = 0.97 * v[25]! * Math.sin(phase)
    phase += advance
    if (phase > 2 * Math.PI) phase -= 2 * Math.PI
    l *= Math.sqrt(1 - spin)
    r *= Math.sqrt(1 + spin)

    // Reflect the four delayed signals across their common axis. The reflection
    // preserves energy, so the feedback sets decay independently of diffusion.
    const x = scatterL(l),
      y = scatterR(r)
    const sum = (a + b + c + d) * 0.5
    a += damping * (lineA(x + feedback * (sum - a)) - a)
    b += damping * (lineB(y + feedback * (sum - b)) - b)
    c += damping * (lineC(-x + feedback * (sum - c)) - c)
    d += damping * (lineD(-y + feedback * (sum - d)) - d)
    returnGain += glide * (gainTarget - returnGain)
    const wet = returnGain * v[28]! * 0.5,
      dry = 1 - 0.62 * v[28]!
    mix[0] = dry * l + wet * (a - b + c + d)
    mix[1] = dry * r + wet * (a + b - c + d)
  }
}

// The last held key wins. Releasing it uncovers a still-held key. Build
// the list once so the sample loop never searches a score or allocates.
function keyChanges(notes: readonly Hit[], step: number) {
  const order = notes
    .filter((h) => h.length > 0 && h.velocity > 0 && h.at >= 0 && Number.isFinite(h.note))
    .slice()
    .sort((a, b) => a.at - b.at)
  const frames = new Set<number>()
  for (const h of order) {
    frames.add(Math.round(h.at * step))
    frames.add(Math.round((h.at + h.length) * step))
  }
  return [...frames]
    .sort((a, b) => a - b)
    .map((at) => {
      const hit = order.findLast(
        (h) => Math.round(h.at * step) <= at && Math.round((h.at + h.length) * step) > at,
      )
      return { at, hit }
    })
}

function keyPitch(h: Hit, tick: number) {
  const bend = h.curves?.bend
  if (!bend?.length) return h.note + (h.bend ?? 0)
  const phase = clamp((tick - h.at) / h.length) * (bend.length - 1)
  const start = Math.floor(phase)
  const a = bend[start]!
  return h.note + a + (phase - start) * (bend[Math.ceil(phase)]! - a)
}

function renderAbyssal(p: Patch, f: AudioFrame) {
  const { rate, left, right } = f
  left.fill(0)
  right.fill(0)
  const size = Math.min(left.length, right.length)
  const stepSeconds = 15 / f.tempo
  const step = stepSeconds * rate
  const changes = p.mode ? keyChanges(f.notes, step) : []
  if (!size || (p.mode && !changes.length) || !f.sources.length) return
  const echo = createEcho(p, step)
  const banks = createBanks(p, f)
  const tape = createTape(p, f)
  const space = createSpace(p, rate, stepSeconds)
  const sampleMotion = compileMotion(p)
  const v = new Float64Array(32)
  const mix = new Float64Array(2)
  const attack = 1 - Math.exp(-420 / rate)
  const release = 1 - Math.exp(-54 / rate)
  const fade = Math.max(1, Math.min(Math.round(0.006 * rate), size / 3))
  let index = 0,
    level = 0,
    hz = 0,
    tapeHz = 0,
    chordHz = 0
  let held: Hit | undefined
  let target = p.mode ? 0 : 1
  for (let i = 0; i < size; i++) {
    const edge = changes[index]
    const refresh = (i & 31) === 0 || edge?.at === i
    if (refresh) {
      if (edge?.at === i) {
        held = edge.hit
        index++
        target = held ? held.velocity / 127 : 0
      }
      const tick = i / step
      sampleMotion(tick, v)
      if (held || !hz || !p.mode) {
        const note = held ? keyPitch(held, tick) : p.key!
        hz = f.root * 2 ** ((clamp(note, 0, 127) - 69) / 12)
      }
      tapeHz = hz * 2 ** routePitch(p.tapeRoute!, v)
      chordHz = hz * 2 ** routePitch(p.chordRoute!, v)
    }
    mix[0] = mix[1] = 0
    banks(v, hz, refresh, mix)
    tape(v, tapeHz, refresh, mix)
    level += (target - level) * (target > level ? attack : release)
    mix[0] = mix[0]! * level
    mix[1] = mix[1]! * level
    echo?.(mix)
    space(v, chordHz, refresh, mix)
    const gain = 2.6 * v[31]!
    const limit = Math.max(Math.abs(mix[0]!), Math.abs(mix[1]!)) * gain
    const trim = (gain * Math.min(1, i / fade, (size - 1 - i) / fade)) / Math.sqrt(1 + limit * limit)
    left[i] = mix[0]! * trim
    right[i] = mix[1]! * trim
  }
}

// Each row follows one bank of eight strips. The two routing rows use strand order.
// Motion rows begin with their period in sixteenths, followed by sixteen points.
type AbyssalRow = [number, number, number, number, number, number, number, number]
function abyssalProgram(
  name: string,
  controls: {
    bankA: number
    bankB: number
    tape: number
    octA: number
    octB: number
    rev: number
    chord: number
    key: number
    mode: number
    blend?: number
    echo?: number
    returnGain?: number
    tapeRoute?: number
    chordRoute?: number
    lane: number
  },
  a: AbyssalRow,
  b: AbyssalRow,
  rows: [AbyssalRow, AbyssalRow, AbyssalRow, AbyssalRow],
  motion: Record<number, [number, ...AbyssalRow, ...AbyssalRow]>,
) {
  const patch: Patch = {
    blend: 0,
    tapeRoute: 0,
    chordRoute: 0,
    speed: 1,
    echo: 0,
    returnGain: 32,
    ...controls,
  }
  for (let i = 0; i < 8; i++) {
    patch['a' + i] = a[i]!
    patch['b' + i] = b[i]!
  }
  // Preserve a useful manual mix when motion is stopped. A static strip starts
  // with all sixteen points at its current level when the player enables a loop.
  rows.flat().forEach((value, i) => {
    const curve = motion[i]
    patch['v' + i] = value
    patch['len' + i] = curve?.[0] ?? 0
    for (let j = 0; j < 16; j++) patch['g' + i + '_' + j] = curve?.[j + 1] ?? value
  })
  return { name, patch }
}

const abyssalPrograms: Device['presets'] = [
  // A steady foundation under a slowly lifting fifth. The glass swells across
  // the choir while a reversed pluck comes through between crests.
  abyssalProgram(
    'Blue Descent',
    { bankA: 2, bankB: 7, tape: 0, octA: 0, octB: 0, rev: 1, chord: 3, key: 53, mode: 0, lane: 8 },
    [0, 0, 1, 0, 0, 0, 1, 1],
    [0, 0, 0, 1, 0, 1, 0, 1],
    [
      [64, 38, 36, 14, 37, 29, 22, 15],
      [50, 50, 34, 62, 63, 89, 76, 83],
      [22, 50, 3, 38, 63, 19, 52, 56],
      [17, 32, 35, 64, 45, 77, 10, 84],
    ],
    {
      2: [32, 43, 48, 49, 42, 35, 26, 21, 21, 25, 32, 34, 33, 30, 29, 32, 37],
      4: [48, 23, 17, 13, 16, 23, 35, 46, 53, 54, 49, 40, 35, 34, 39, 37, 31],
      8: [64, 50, 50, 50, 51, 54, 58, 58, 58, 57, 55, 51, 50, 50, 49, 49, 50],
      9: [40, 50, 49, 49, 50, 50, 50, 50, 51, 51, 51, 50, 50, 50, 50, 50, 50],
      10: [56, 23, 27, 33, 42, 57, 66, 73, 72, 68, 57, 43, 31, 27, 20, 17, 19],
      11: [36, 68, 63, 56, 47, 40, 38, 41, 45, 52, 59, 66, 70, 75, 77, 75, 72],
      16: [24, 8, 12, 25, 38, 40, 32, 16, 9, 6, 8, 13, 17, 16, 11, 7, 6],
      20: [48, 58, 64, 71, 74, 72, 65, 61, 59, 60, 62, 64, 63, 59, 54, 51, 53],
    },
  ),
  // Submerged bass. The upper register surfaces as the filter opens.
  abyssalProgram(
    'Brine Pool',
    { bankA: 5, bankB: 4, tape: 2, octA: 0, octB: 0, rev: 0, chord: 0, key: 49, mode: 0, lane: 20 },
    [0, 0, 0, 1, 0, 0, 1, 0],
    [0, 0, 1, 1, 0, 1, 0, 0],
    [
      [77, 52, 27, 14, 23, 24, 10, 0],
      [50, 50, 16, 47, 28, 78, 90, 72],
      [27, 25, 19, 66, 45, 31, 58, 43],
      [12, 22, 21, 74, 36, 85, 26, 69],
    ],
    {
      5: [40, 21, 30, 37, 39, 35, 25, 15, 9, 8, 12, 16, 17, 17, 16, 16, 18],
      8: [64, 50, 50, 50, 50, 49, 46, 39, 32, 29, 29, 31, 37, 44, 49, 50, 50],
      10: [32, 7, 8, 10, 13, 17, 22, 31, 39, 40, 37, 31, 25, 21, 17, 12, 8],
      14: [48, 88, 91, 94, 94, 92, 86, 75, 62, 53, 48, 50, 54, 63, 72, 79, 84],
      20: [64, 41, 39, 39, 41, 46, 52, 60, 63, 58, 50, 44, 41, 40, 42, 44, 43],
      25: [56, 11, 15, 18, 26, 38, 44, 47, 42, 34, 23, 19, 18, 18, 16, 14, 12],
    },
  ),
  // Short, bright answers drift out of phase with the long tape loop.
  abyssalProgram(
    'Lantern Shoal',
    { bankA: 0, bankB: 6, tape: 7, octA: 0, octB: 0, rev: 0, chord: 2, key: 62, mode: 0, lane: 4 },
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 0],
    [
      [53, 38, 41, 21, 31, 15, 17, 24],
      [50, 50, 16, 29, 78, 94, 54, 36],
      [24, 25, 33, 81, 78, 18, 49, 59],
      [41, 57, 42, 61, 38, 65, 9, 58],
    ],
    {
      0: [12, 74, 59, 38, 26, 24, 27, 35, 51, 57, 50, 42, 31, 27, 29, 38, 55],
      4: [20, 11, 16, 37, 69, 48, 18, 8, 6, 9, 30, 53, 41, 20, 11, 8, 7],
      7: [28, 8, 12, 16, 17, 15, 14, 17, 25, 39, 41, 27, 15, 10, 13, 19, 14],
      8: [40, 50, 50, 50, 50, 52, 66, 67, 67, 67, 66, 52, 50, 50, 50, 50, 50],
      10: [24, 5, 9, 15, 23, 31, 36, 32, 25, 22, 21, 24, 27, 20, 13, 9, 6],
      11: [15, 37, 35, 28, 18, 14, 16, 26, 40, 47, 49, 47, 43, 38, 33, 31, 34],
      26: [32, 32, 37, 49, 57, 58, 53, 45, 39, 36, 31, 27, 25, 24, 24, 25, 28],
    },
  ),
  // High, slow, opposing slides over two fixed roots.
  abyssalProgram(
    'Siren Ice',
    { bankA: 7, bankB: 2, tape: 4, octA: 0, octB: 1, rev: 1, chord: 1, key: 57, mode: 0, lane: 9 },
    [0, 0, 1, 1, 0, 0, 0, 1],
    [0, 0, 0, 0, 0, 1, 1, 1],
    [
      [50, 13, 24, 26, 40, 21, 20, 12],
      [50, 50, 66, 52, 97, 84, 93, 66],
      [27, 50, 24, 52, 71, 26, 41, 58],
      [22, 54, 31, 73, 56, 88, 6, 82],
    ],
    {
      3: [36, 15, 17, 25, 37, 44, 43, 34, 23, 17, 13, 11, 11, 12, 14, 15, 15],
      8: [56, 50, 51, 52, 55, 58, 61, 62, 62, 62, 59, 55, 52, 51, 50, 50, 50],
      9: [56, 50, 50, 49, 48, 45, 44, 42, 42, 42, 43, 46, 49, 50, 50, 50, 50],
      11: [42, 15, 24, 41, 65, 80, 84, 81, 74, 65, 56, 50, 42, 34, 26, 18, 14],
      16: [64, 35, 39, 42, 40, 34, 28, 21, 16, 14, 15, 19, 22, 22, 24, 26, 30],
      28: [48, 42, 43, 47, 54, 58, 61, 65, 69, 72, 73, 70, 64, 56, 49, 45, 43],
    },
  ),
  // The gong's attack stretches into a groan as the bass closes in.
  abyssalProgram(
    'Bent Hull',
    {
      blend: 2,
      chordRoute: 2,
      bankA: 3,
      bankB: 1,
      tape: 6,
      octA: -1,
      octB: -1,
      rev: 1,
      chord: 4,
      key: 50,
      mode: 0,
      lane: 10,
    },
    [1, 0, 1, 1, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 0, 1, 1],
    [
      [70, 29, 35, 38, 51, 22, 20, 9],
      [46, 50, 7, 27, 90, 32, 59, 72],
      [26, 30, 7, 17, 53, 39, 55, 51],
      [29, 40, 24, 46, 27, 67, 35, 52],
    ],
    {
      6: [32, 11, 13, 16, 31, 46, 33, 16, 9, 7, 8, 12, 14, 20, 26, 22, 15],
      8: [48, 51, 50, 49, 48, 43, 28, 27, 33, 42, 49, 53, 53, 49, 48, 50, 51],
      9: [28, 50, 50, 51, 52, 53, 55, 56, 56, 55, 54, 52, 51, 49, 48, 49, 50],
      10: [24, 2, 3, 6, 14, 22, 26, 19, 9, 5, 5, 7, 13, 15, 10, 4, 1],
      12: [44, 91, 85, 63, 45, 32, 28, 35, 58, 72, 80, 86, 90, 94, 96, 96, 95],
      20: [32, 65, 57, 45, 37, 30, 32, 38, 49, 57, 58, 48, 45, 55, 71, 74, 72],
      30: [20, 23, 33, 42, 50, 53, 48, 43, 40, 42, 53, 64, 68, 56, 41, 27, 21],
    },
  ),
  // Pinched vocal grains, a twitching string and a nearly frozen bass vowel.
  abyssalProgram(
    'False Echo',
    {
      echo: 3,
      returnGain: 42,
      bankA: 4,
      bankB: 0,
      tape: 5,
      octA: 0,
      octB: 1,
      rev: 0,
      chord: 1,
      key: 55,
      mode: 0,
      lane: 17,
    },
    [1, 0, 0, 0, 1, 1, 0, 1],
    [0, 0, 1, 0, 0, 0, 0, 1],
    [
      [43, 17, 26, 8, 42, 32, 19, 29],
      [50, 50, 46, 15, 73, 89, 16, 23],
      [35, 25, 11, 4, 67, 41, 48, 58],
      [54, 55, 26, 38, 26, 45, 22, 77],
    ],
    {
      4: [10, 15, 10, 28, 56, 20, 8, 13, 16, 44, 66, 22, 9, 11, 38, 42, 26],
      8: [16, 50, 50, 50, 45, 45, 50, 50, 62, 62, 50, 50, 50, 53, 54, 50, 50],
      10: [7, 26, 29, 31, 49, 54, 54, 52, 33, 29, 28, 58, 62, 61, 56, 35, 29],
      15: [12, 7, 15, 21, 20, 10, 6, 6, 11, 22, 44, 53, 33, 19, 10, 8, 7],
      17: [32, 25, 25, 25, 25, 25, 25, 40, 40, 25, 25, 25, 25, 25, 17, 15, 25],
      18: [19, 2, 8, 7, 4, 5, 7, 11, 15, 24, 29, 28, 14, 14, 16, 13, 8],
      21: [12, 18, 26, 44, 60, 46, 22, 19, 21, 21, 29, 47, 53, 59, 49, 31, 19],
    },
  ),
  // Two shivering grain streams against a dry centre. The stereo field
  // briefly collapses every five sixteenths.
  abyssalProgram(
    'Cable Static',
    {
      tapeRoute: 1,
      blend: 1,
      bankA: 6,
      bankB: 3,
      tape: 1,
      octA: 0,
      octB: 1,
      rev: 1,
      chord: 4,
      key: 59,
      mode: 0,
      lane: 13,
    },
    [1, 0, 0, 1, 0, 1, 0, 0],
    [0, 0, 1, 0, 1, 0, 1, 0],
    [
      [62, 36, 22, 31, 33, 45, 17, 18],
      [50, 47, 22, 6, 91, 91, 8, 13],
      [25, 24, 7, 17, 78, 27, 43, 65],
      [76, 46, 16, 25, 18, 41, 35, 67],
    ],
    {
      8: [11, 50, 50, 51, 50, 45, 36, 47, 50, 50, 49, 55, 70, 53, 50, 50, 49],
      9: [7, 42, 41, 41, 45, 50, 50, 53, 71, 62, 55, 40, 23, 27, 54, 58, 45],
      10: [13, 9, 11, 21, 37, 34, 17, 6, 9, 27, 34, 33, 18, 25, 22, 18, 10],
      12: [5, 8, 61, 86, 96, 98, 98, 82, 61, 69, 93, 98, 97, 87, 54, 28, 8],
      13: [5, 9, 26, 75, 95, 98, 97, 90, 82, 76, 62, 63, 90, 100, 95, 62, 17],
      19: [9, 26, 28, 19, 8, 2, 1, 7, 14, 21, 18, 12, 5, 4, 9, 15, 22],
      23: [12, 49, 56, 73, 77, 59, 46, 46, 50, 55, 68, 77, 75, 69, 63, 54, 49],
      24: [16, 52, 53, 56, 66, 73, 83, 92, 94, 90, 75, 53, 41, 37, 41, 49, 52],
    },
  ),
  // A backwards strike over a low choir. The room outlasts the cluster.
  abyssalProgram(
    'Silt Bloom',
    { bankA: 2, bankB: 5, tape: 3, octA: -1, octB: 0, rev: 1, chord: 4, key: 52, mode: 0, lane: 27 },
    [0, 0, 1, 0, 0, 0, 1, 1],
    [0, 0, 0, 1, 0, 1, 1, 0],
    [
      [51, 19, 24, 33, 44, 25, 21, 13],
      [51, 49, 52, 27, 85, 52, 58, 48],
      [38, 46, 0, 12, 54, 30, 53, 50],
      [31, 38, 47, 63, 45, 76, 27, 87],
    ],
    {
      8: [36, 50, 51, 52, 53, 54, 54, 52, 50, 49, 48, 48, 48, 49, 49, 50, 50],
      9: [32, 50, 49, 47, 46, 46, 46, 47, 48, 49, 50, 50, 51, 52, 52, 51, 50],
      11: [40, 39, 32, 25, 13, 5, 9, 17, 25, 27, 34, 42, 51, 56, 55, 51, 46],
      16: [24, 36, 28, 17, 8, 1, 0, 0, 4, 13, 16, 22, 26, 39, 60, 64, 56],
      22: [48, 57, 62, 64, 61, 58, 53, 47, 44, 42, 43, 44, 47, 50, 50, 51, 53],
      27: [32, 32, 35, 40, 57, 78, 85, 88, 85, 81, 67, 48, 43, 48, 53, 43, 35],
      29: [48, 69, 73, 77, 80, 82, 85, 89, 92, 94, 94, 92, 85, 72, 64, 61, 64],
    },
  ),
  // A short falling FM thump, with an offbeat metallic reply.
  abyssalProgram(
    'Hatch Pulse',
    { bankA: 1, bankB: 3, tape: 0, octA: 0, octB: 1, rev: 0, chord: 0, key: 41, mode: 0, lane: 0 },
    [1, 0, 1, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 0, 1, 0],
    [
      [69, 32, 18, 0, 44, 24, 23, 0],
      [50, 50, 9, 2, 16, 83, 25, 17],
      [24, 75, 1, 12, 58, 36, 60, 50],
      [37, 24, 15, 23, 16, 29, 38, 69],
    ],
    {
      0: [4, 98, 94, 81, 73, 58, 39, 18, 7, 0, 0, 0, 0, 12, 8, 0, 0],
      1: [8, 41, 56, 44, 26, 11, 0, 0, 0, 29, 39, 24, 7, 0, 0, 32, 6],
      4: [8, 0, 0, 0, 9, 75, 34, 9, 0, 0, 0, 0, 0, 53, 21, 0, 27],
      6: [12, 0, 0, 0, 0, 32, 6, 0, 0, 17, 0, 0, 0, 41, 0, 21, 7],
      8: [4, 91, 58, 51, 50, 50, 49, 48, 46, 44, 39, 39, 42, 50, 50, 53, 57],
      16: [16, 0, 0, 0, 34, 0, 0, 23, 0, 0, 0, 0, 41, 0, 21, 0, 10],
      20: [4, 77, 58, 43, 36, 29, 32, 38, 57, 73, 62, 55, 41, 39, 42, 52, 67],
    },
  ),
  // Interlocked plucks. A five-step figure climbs through the gaps.
  abyssalProgram(
    'Porcelain Teeth',
    { bankA: 0, bankB: 6, tape: 2, octA: 1, octB: 0, rev: 1, chord: 3, key: 56, mode: 0, lane: 7 },
    [0, 1, 0, 0, 0, 0, 1, 0],
    [0, 0, 1, 1, 0, 0, 0, 1],
    [
      [39, 33, 32, 14, 51, 26, 24, 29],
      [50, 50, 6, 11, 85, 70, 21, 14],
      [15, 25, 37, 12, 82, 24, 47, 62],
      [60, 42, 29, 34, 23, 39, 17, 74],
    ],
    {
      0: [8, 88, 5, 0, 0, 0, 0, 60, 18, 0, 0, 48, 2, 0, 0, 62, 7],
      2: [8, 0, 0, 51, 20, 0, 0, 0, 0, 73, 0, 0, 21, 0, 0, 0, 0],
      4: [12, 24, 0, 0, 78, 21, 0, 49, 0, 0, 67, 23, 0, 0, 50, 4, 0],
      7: [5, 0, 0, 13, 53, 6, 0, 0, 0, 31, 0, 0, 0, 7, 47, 9, 0],
      9: [20, 50, 50, 50, 50, 58, 58, 58, 58, 71, 71, 71, 71, 79, 79, 79, 79],
      11: [16, 3, 9, 30, 25, 12, 7, 11, 36, 19, 5, 4, 25, 22, 8, 14, 12],
      16: [8, 18, 11, 7, 3, 3, 17, 24, 27, 22, 8, 3, 2, 8, 21, 32, 31],
      25: [10, 15, 20, 41, 66, 69, 57, 50, 44, 39, 36, 40, 55, 63, 51, 29, 17],
    },
  ),
  // A broken low line and resonant filter jab. The reverse tape keeps
  // slipping a sixteenth ahead of the main pattern.
  abyssalProgram(
    'Fault Relay',
    { bankA: 5, bankB: 1, tape: 3, octA: 0, octB: 0, rev: 1, chord: 1, key: 43, mode: 0, lane: 20 },
    [1, 0, 1, 0, 0, 0, 0, 0],
    [0, 0, 1, 0, 0, 1, 1, 0],
    [
      [64, 18, 26, 14, 41, 18, 23, 8],
      [50, 50, 8, 27, 37, 66, 26, 32],
      [38, 73, 0, 4, 48, 54, 56, 55],
      [49, 26, 19, 26, 12, 33, 50, 62],
    ],
    {
      0: [16, 87, 47, 0, 67, 0, 0, 83, 46, 0, 79, 13, 0, 0, 64, 22, 0],
      4: [8, 19, 4, 0, 0, 72, 31, 0, 0, 21, 0, 0, 0, 64, 40, 7, 16],
      6: [4, 0, 0, 0, 0, 0, 0, 19, 0, 0, 0, 0, 0, 43, 14, 0, 0],
      8: [16, 50, 50, 53, 62, 62, 79, 79, 79, 58, 50, 50, 50, 42, 42, 42, 50],
      9: [8, 50, 50, 50, 50, 50, 50, 25, 25, 25, 25, 25, 25, 50, 50, 50, 50],
      16: [15, 0, 3, 15, 67, 21, 0, 0, 0, 18, 59, 22, 7, 0, 20, 48, 11],
      20: [8, 61, 45, 32, 29, 68, 47, 58, 43, 34, 22, 26, 30, 71, 64, 31, 25],
      21: [12, 31, 57, 60, 47, 29, 46, 57, 71, 67, 40, 43, 56, 70, 58, 41, 33],
    },
  ),
  // A rolling gate shapes the whole return, leaving a trace between swells.
  abyssalProgram(
    'Surface Code',
    {
      echo: 5,
      chordRoute: 1,
      bankA: 7,
      bankB: 4,
      tape: 0,
      octA: 0,
      octB: 0,
      rev: 0,
      chord: 2,
      key: 60,
      mode: 0,
      lane: 31,
    },
    [0, 0, 1, 0, 0, 1, 1, 0],
    [0, 0, 0, 1, 0, 0, 1, 1],
    [
      [53, 33, 35, 21, 36, 25, 16, 14],
      [50, 50, 81, 54, 64, 95, 57, 77],
      [31, 50, 0, 23, 73, 21, 50, 57],
      [39, 53, 40, 47, 36, 55, 33, 91],
    ],
    {
      2: [24, 54, 43, 28, 23, 33, 40, 35, 21, 8, 5, 18, 21, 36, 53, 58, 57],
      7: [16, 0, 0, 0, 34, 19, 7, 0, 0, 22, 0, 0, 31, 5, 0, 18, 0],
      8: [32, 50, 50, 50, 50, 58, 58, 58, 58, 58, 58, 50, 50, 50, 50, 50, 50],
      11: [20, 35, 45, 52, 64, 79, 81, 77, 63, 38, 30, 35, 43, 53, 54, 44, 37],
      16: [12, 58, 39, 18, 6, 48, 25, 9, 0, 37, 28, 5, 0, 29, 21, 0, 0],
      20: [16, 81, 64, 49, 74, 52, 46, 68, 48, 65, 74, 56, 68, 54, 47, 72, 54],
      31: [8, 98, 91, 47, 13, 7, 52, 96, 74, 10, 15, 87, 21, 94, 84, 73, 39],
    },
  ),
]

// Sparse source profiles in take order. Each triplet gives Hz and two weights
// from 4096-sample Hann windows near the start and end of the grain scan.
// The display projects the current patch through time, before gates and effects.
const scopeProfiles = [
  [
    [264, 71, 28],
    [524, 47, 4],
    [788, 31, 1],
    [1048, 21, 0],
    [1312, 13, 0],
    [1572, 7, 0],
  ],
  [
    [132, 74, 31],
    [64, 62, 15],
    [196, 42, 16],
    [260, 30, 9],
    [328, 12, 3],
    [524, 12, 1],
    [784, 12, 1],
    [392, 11, 1],
  ],
  [
    [656, 40, 28],
    [1304, 30, 34],
    [868, 28, 34],
    [216, 30, 34],
    [696, 12, 32],
    [1164, 30, 20],
    [1744, 24, 11],
    [520, 19, 15],
  ],
  [
    [1252, 73, 7],
    [1516, 46, 6],
    [1384, 34, 4],
    [992, 19, 2],
    [820, 17, 3],
    [560, 14, 14],
    [692, 10, 3],
    [728, 10, 2],
  ],
  [
    [256, 14, 97],
    [520, 1, 27],
    [772, 0, 6],
    [756, 0, 3],
    [800, 1, 3],
    [544, 1, 3],
    [1340, 0, 1],
  ],
  [
    [64, 127, 32],
    [128, 23, 7],
    [196, 16, 3],
    [260, 13, 4],
    [388, 8, 1],
    [316, 5, 1],
    [332, 5, 1],
    [460, 4, 2],
  ],
  [
    [520, 133, 65],
    [1048, 38, 15],
    [1572, 30, 12],
    [1544, 12, 3],
  ],
  [
    [156, 7, 173],
    [468, 10, 79],
    [940, 2, 25],
    [176, 0, 5],
    [1408, 1, 4],
    [1388, 0, 4],
    [316, 3, 1],
    [136, 0, 3],
  ],
].map((row) => row.map(([hz, early, late]) => ({ pitch: Math.log2(hz! / 440), early: early!, late: late! })))

function waterfall(s: Face): ReturnType<Face['html']> {
  const { html, svg, patch: p } = s
  const tick = Math.max(0, s.tick)
  const bins = new Float32Array(129)
  // Sixteen columns per octave. Shorter windows spread each partial further.
  function project(index: number, octaves: number, level: number, scan: number, radius: number) {
    if (!level) return
    const origin = 3 + octaves + (69 - rootKeys[index]!) / 12
    for (const part of scopeProfiles[index]!) {
      const center = 16 * (origin + part.pitch)
      const weight = level * (part.early + scan * (part.late - part.early))
      const end = Math.min(128, center + radius)
      for (let x = Math.max(0, Math.ceil(center - radius)); x <= end; x++) {
        const d = (x - center) / radius
        bins[x] = bins[x]! + weight * (1 - d * d) ** 3
      }
    }
  }

  const height = (z: number) => Math.round(69 * Math.sqrt(z / (z + 15)))
  let peak = 0
  const rows = []
  for (let j = 20; j >= 0; j--) {
    bins.fill(0)
    const at = tick - j * 0.4
    const time = at < 0 && s.length > 0 ? mod(at, s.length) : at
    const value = (i: number) => laneAt(p, i, time) / 100
    const a = 2 * value(8) - 1,
      b = 2 * value(9) - 1
    for (let bank = 0; bank < 2; bank++) {
      const source = bank ? p.bankB! : p.bankA!
      const octave = bank ? p.octB! : p.octA!
      const scan = value(10 + bank)
      const radius = 5.5 - 3.2 * value(14 + bank)
      for (let i = bank * 4; i < bank * 4 + 4; i++) {
        const bend = p['a' + i]! * a + p['b' + i]! * b
        project(source, octave + bend + Math.log2(strandRatio(i)), 0.38 * value(i), scan, radius)
      }
    }
    const start = value(18)
    project(
      p.tape!,
      4 * value(17) - 2 + (p.tapeRoute! & 1 ? a : 0) + (p.tapeRoute! & 2 ? b : 0),
      0.42 * value(16),
      start + ((1 - start) * value(19)) / 2,
      3,
    )

    // Compress vertically and draw far to near so the front contours occlude the rear.
    const depth = j / (14 + j * 0.3)
    const scale = 1 - depth * 0.32
    const transform = `translate(${31 * depth} ${100 - depth * 51}) scale(${scale})`
    let d = 'M0 0 '
    for (let x = 0; x < bins.length; x++) {
      const z = bins[x]!
      if (!j && z > bins[peak]!) peak = x
      d += x + ' ' + -height(z) + ' '
    }
    d += '128 0'
    const stroke = `hsl(${169 + 38 * depth} 90% ${73 - 27 * depth}%)`
    // Leave the contour open. SVG fills down to the baseline without stroking it.
    if (!j) rows.push(svg`<path d=${d} stroke="#08ffda" stroke-opacity=".36" stroke-width="5" />`)
    rows.push(svg`<path transform=${transform} d=${d}
      fill=${j ? '#04212c' : '#093747'} fill-opacity=".78"
      stroke=${j ? stroke : '#d8fff7'} stroke-opacity=${1 - 0.52 * depth}
      stroke-width=${j ? 1.06 : 1.7} />`)
  }
  const active = bins[peak]! > 0
  const ratio = active ? '×' + (2 ** (peak / 16 - 3)).toFixed(2) : '—'
  return html`<div
    class="ab-scope-screen"
    role="img"
    aria-label=${'Source spectral model over eight steps. Peak relative to root ' + ratio}
  >
    <style>
      .ab-scope-screen {
        width: 100%;
        min-width: 0;
        min-height: clamp(164px, 24cqi, 202px);
        box-sizing: border-box;
        position: relative;
        display: grid;
        grid-template-rows: auto 1fr auto;
        container-type: inline-size;
        padding: 8px 13px 6px;
        overflow: hidden;
        border-radius: 6px;
        border: 2px solid #02080d;
        background:
          radial-gradient(ellipse at 54% 80%, #0e404a, transparent 73%),
          linear-gradient(#0b1e26, #020e15 42%, #061826);
        box-shadow:
          inset 0 2px 9px #010607,
          0 1px 0 #ffffff42,
          0 -1px 0 #000;
        font:
          600 10px/1.2 ui-monospace,
          monospace;
        color: var(--ab-ice);
      }
      .ab-scope-screen::after {
        content: '';
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          repeating-linear-gradient(transparent 0 2px, #0001 2px 3px),
          linear-gradient(166deg, #ceffff0d 12%, transparent 35%);
      }
      .ab-scope-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        letter-spacing: 0.1em;
        white-space: nowrap;
        text-shadow: 0 0 7px #60ecd670;
      }
      .ab-scope-title span {
        color: var(--ab-dim);
        font-size: 10px;
      }
      .ab-scope-title b {
        color: var(--ab-gold);
        letter-spacing: 0.04em;
        text-shadow: 0 0 6px #ffc56159;
      }
      .ab-scope-plot {
        position: relative;
        margin: 5px 0 0;
        min-height: 112px;
      }
      .ab-scope-plot svg {
        display: block;
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .ab-scope-plot path {
        vector-effect: non-scaling-stroke;
        stroke-linejoin: round;
      }
      .ab-scope-axis {
        position: relative;
        height: 16px;
        color: #b1d3db;
        background: repeating-linear-gradient(90deg, #86efe67a 0 1px, transparent 1px 3.125%) 0 0/100% 3px
          no-repeat;
      }
      .ab-scope-axis span {
        position: absolute;
        bottom: 0;
        transform: translateX(-50%);
      }
      .ab-scope-axis span:nth-child(4) {
        color: var(--ab-white);
      }
      .ab-scope-mark {
        position: absolute;
        top: 0;
        width: 1px;
        background: repeating-linear-gradient(#ffc56199 0 3px, transparent 3px 6px);
      }
      .ab-scope-mark::before {
        content: '';
        position: absolute;
        left: -3px;
        border-top: 6px solid var(--ab-gold);
        border-inline: 3.5px solid transparent;
      }
      .ab-scope-mark::after {
        content: '';
        position: absolute;
        left: -2px;
        bottom: -2px;
        width: 5px;
        height: 5px;
        transform: rotate(45deg);
        background: var(--ab-gold);
        box-shadow: 0 0 5px #ffb432;
      }
      @container (width < 330px) {
        .ab-scope-title span {
          display: none;
        }
      }
      @container (width >= 380px) {
        .ab-scope-title {
          font-size: 11px;
        }
      }
    </style>
    <div class="ab-scope-title">SPECTRAL MODEL <span>8 STEPS</span><b>PEAK ${ratio}</b></div>
    <div class="ab-scope-plot">
      <svg aria-hidden="true" viewBox="0 0 128 100" preserveAspectRatio="none" fill="none">
        <path
          d="M0 0H128V100H0Z M0 25H128 M0 50H128 M0 75H128 M16 0V100 M32 0V100 M48 0V100 M64 0V100 M80 0V100 M96 0V100 M112 0V100"
          stroke="#68bad3"
          stroke-width=".7"
          stroke-opacity=".2"
        />
        ${rows}
      </svg>
      ${
        active
          ? html`<div
              class="ab-scope-mark"
              style=${`left:${(peak / 128) * 100}%;bottom:${height(bins[peak]!)}%`}
            ></div>`
          : null
      }
    </div>
    <div class="ab-scope-axis">
      ${['⅛', '¼', '½', '1', '2', '4', '8', '16', '32'].map(
        (v, i) => html`<span style=${'left:' + i * 12.5 + '%'}>${v}×</span>`,
      )}
    </div>
  </div>`
}

// Bind a native drag to the chain and patch that started it. The host can
// reuse the same eight DOM nodes across a channel, program or bank change.
const stripDrags = new WeakMap<HTMLInputElement, { channel: number; lane: number; expected: Patch }>()

function strips(s: Face): ReturnType<Face['html']> {
  const { html, svg, patch: p } = s
  const selected = clamp(Math.round(p.lane ?? 8), 0, 31)
  const page = Math.floor(selected / 8)
  const tick = Math.max(0, s.now?.() ?? s.tick)
  const select = (lane: number) => {
    if (selected !== lane) s.change({ lane }, p)
  }
  const release = (event: Event) => {
    stripDrags.delete(event.currentTarget as HTMLInputElement)
  }
  const fader = (i: number) => {
    const name = labels[i]!
    const value = Math.round(laneAt(p, i, tick))
    const length = p['len' + i] ?? 0
    const motion = length ? 'Loop · ' + length : 'Hold'
    const status = length ? 'loop of ' + length + ' sixteenths' : 'manual'
    const begin = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) return
      const input = event.currentTarget as HTMLInputElement
      stripDrags.set(input, { channel: s.channel, lane: i, expected: { ...p, lane: i } })
      select(i)
    }
    const move = (event: Event) => {
      const input = event.currentTarget as HTMLInputElement
      const drag = stripDrags.get(input)
      if (drag && (drag.channel !== s.channel || drag.lane !== i)) return
      const delta = { lane: i, ['v' + i]: input.valueAsNumber, ['len' + i]: 0 }
      s.change(delta, drag?.expected ?? p)
      if (drag) drag.expected = { ...drag.expected, ...delta }
    }
    const head = length ? 4 * mod(tick * motionRate(p, i), 16) : 0
    const trace = length
      ? Array.from({ length: 17 }, (_, j) => j * 4 + ',' + (100 - (p['g' + i + '_' + (j % 16)] ?? 0))).join(
          ' ',
        )
      : '0,' + (100 - value) + ' 64,' + (100 - value)
    const bipolar = i === 8 || i === 9 || i === 17 || i === 22 || i === 23
    return html`<div
      class="ab-strip-lane"
      data-lane=${i}
      ?data-picked=${selected === i}
      ?data-loop=${length > 0}
      ?data-center=${bipolar}
      style=${'--ab-strip-position:' + value + '%'}
    >
      <button
        type="button"
        class="ab-strip-key"
        aria-pressed=${selected === i}
        aria-label=${'Select ' + name + ' motion'}
        title=${name + ' · ' + status}
        @click=${() => select(i)}
      >
        <span>${name}</span>
        <svg viewBox="0 -8 64 116" preserveAspectRatio="none" aria-hidden="true">
          ${svg`<polyline points=${trace} fill="none" stroke="currentColor" stroke-width="1.5"
            stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`}
          ${
            length
              ? svg`<path d=${'M' + head + ' -8v116'} stroke="var(--ab-gold)"
            vector-effect="non-scaling-stroke"/>`
              : null
          }
        </svg>
      </button>
      <div class="ab-strip-track">
        <span class="ab-strip-slot" aria-hidden="true"><i></i></span>
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          data-key=${'v' + i}
          .value=${String(value)}
          aria-label=${name}
          aria-orientation="vertical"
          aria-valuetext=${value + ' percent, ' + status}
          title=${name + ' · ' + value + '%' + (length ? ' · Manual changes pause this loop' : '')}
          @pointerdown=${begin}
          @input=${move}
          @pointerup=${release}
          @pointercancel=${release}
          @lostpointercapture=${release}
          @blur=${release}
          @keydown=${release}
        />
      </div>
      <div class="ab-strip-display" aria-hidden="true"><b>${value}</b><span>${motion}</span></div>
    </div>`
  }
  return html`<section class="ab-strip-bank" aria-label="Motion faders">
    <style>
      .ab-strip-bank {
        display: grid;
        grid-template-rows: auto 1fr;
        grid-template-columns: minmax(0, 1fr);
        min-width: 0;
        width: 100%;
        container-type: inline-size;
        user-select: none;
        border: 1px solid #03090d;
        border-radius: 5px;
        padding: 4px;
        background: #0b161d;
        box-shadow:
          inset 0 1px 4px #000b,
          0 1px #ffffff30;
      }
      .ab-strip-bank button {
        min-width: 0;
        min-height: 34px;
        padding: 3px 1px;
        cursor: pointer;
        font:
          700 12px/1.1 Arial,
          sans-serif;
        border: 1px solid #050b0f;
        border-radius: 3px;
        color: var(--ab-white);
        text-shadow: 0 1px #030608;
        background: linear-gradient(#415565, #25343f 49%, #1d2d38 50%, #223641);
        box-shadow:
          inset 0 1px #fff3,
          0 1px 2px #000a;
        touch-action: manipulation;
      }
      .ab-strip-bank button[aria-pressed='true'] {
        color: var(--ab-gold);
        background: #151e24;
        box-shadow:
          inset 0 2px 4px #000b,
          inset 0 -2px var(--ab-gold);
      }
      .ab-strip-bank button:hover {
        border-color: var(--ab-ice);
      }
      .ab-strip-pages,
      .ab-strip-row {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 3px;
      }
      .ab-strip-pages {
        margin-bottom: 5px;
      }
      .ab-strip-pages button {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
      }
      .ab-strip-pages span {
        font: 11px/1 monospace;
        color: var(--ab-dim);
      }
      .ab-strip-row {
        grid-template-columns: repeat(8, minmax(0, 1fr));
        gap: 1px;
      }
      .ab-strip-lane {
        --ab-strip-mark: var(--ab-ice);
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto 1fr auto;
        min-width: 0;
        gap: 5px;
        padding: 4px;
        box-shadow:
          inset 1px 1px #ffffff1f,
          inset -1px -1px #0004;
        background:
          linear-gradient(90deg, #0002, transparent 30% 70%, #0002),
          repeating-linear-gradient(#fff0 0 2px, #ffffff05 2px 3px),
          linear-gradient(#354957, #192833 75%, #304653);
      }
      .ab-strip-lane[data-picked] {
        --ab-strip-mark: var(--ab-gold);
        box-shadow:
          inset 0 0 0 1px #ffc561b3,
          inset 0 0 22px #ffc5611c;
      }
      .ab-strip-bank .ab-strip-key {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        width: 100%;
        gap: 3px;
        justify-items: center;
        align-content: center;
        padding: 4px 0 6px;
      }
      .ab-strip-key svg {
        display: block;
        width: 88%;
        height: 16px;
        background: #061319;
        color: #89a5b4;
        box-shadow:
          0 1px #ffffff29,
          inset 0 1px 3px #000a;
        border: 1px solid #081015;
        border-radius: 2px;
      }
      .ab-strip-lane[data-loop] .ab-strip-key svg {
        color: var(--ab-ice);
        background: #08242b;
      }
      .ab-strip-track {
        position: relative;
        min-height: clamp(124px, 17cqi, 160px);
        border-radius: 3px;
      }
      .ab-strip-track::before,
      .ab-strip-track::after {
        content: '';
        position: absolute;
        top: 12px;
        bottom: 12px;
        width: min(52px, 90%);
        left: 50%;
        transform: translateX(-50%);
        background: repeating-linear-gradient(#80949f 0 1px, transparent 1px 10%);
        border-bottom: 1px solid #80949f;
      }
      .ab-strip-track::after {
        width: min(36px, 60%);
        background: repeating-linear-gradient(#6f838e 0 1px, transparent 1px 5%);
      }
      .ab-strip-lane[data-center] .ab-strip-track::before {
        background:
          linear-gradient(var(--ab-gold), var(--ab-gold)) center/100% 2px no-repeat,
          repeating-linear-gradient(#80949f 0 1px, transparent 1px 10%);
      }
      .ab-strip-slot {
        position: absolute;
        z-index: 1;
        inset: 12px auto 12px 50%;
        width: 6px;
        margin-left: -3px;
        border-radius: 4px;
        background: linear-gradient(
          to top,
          var(--ab-strip-mark) var(--ab-strip-position),
          #04090d var(--ab-strip-position)
        );
        box-shadow:
          inset 0 0 2px 1px #000b,
          0 0 0 3px #0b141c,
          0 1px 0 3px #738592;
      }
      .ab-strip-slot i {
        position: absolute;
        left: 50%;
        bottom: var(--ab-strip-position);
        transform: translate(-50%, 50%);
        width: 32px;
        height: 24px;
        border-radius: 4px;
        border: 1px solid #060b0e;
        background:
          linear-gradient(90deg, #bccbd630, transparent 10% 90%, #10171d73),
          linear-gradient(
            #dae4e9,
            #748594 18%,
            #4d5d68 21%,
            #adbec8 29%,
            #3d4d59 39%,
            #131e25 40% 60%,
            #adbec8 61%,
            #5c7080 72%,
            #46545f 78%,
            #94a3af 84%,
            #425364
          );
        box-shadow:
          inset 1px 1px #ffffff8c,
          inset -1px -1px #0006,
          0 2px 1px #050a0e,
          0 4px 6px #0009;
      }
      .ab-strip-slot i::after {
        content: '';
        position: absolute;
        inset: calc(50% - 1px) 2px auto;
        height: 2px;
        background: var(--ab-strip-mark);
        box-shadow: 0 0 5px var(--ab-strip-mark);
      }
      .ab-strip-track input[type='range'] {
        position: absolute;
        inset: 0;
        z-index: 2;
        width: 100%;
        height: 100%;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
        appearance: none;
        opacity: 0;
        writing-mode: vertical-lr;
        direction: rtl;
        touch-action: none;
        cursor: ns-resize;
      }
      .ab-strip-track input::-webkit-slider-thumb {
        appearance: none;
        width: 32px;
        height: 24px;
      }
      .ab-strip-track input::-moz-range-thumb {
        width: 32px;
        height: 24px;
        border: none;
      }
      .ab-strip-track:hover i {
        border-color: var(--ab-strip-mark);
      }
      .ab-strip-bank button:focus-visible,
      .ab-strip-track:focus-within {
        outline: 2px solid var(--ab-white);
        outline-offset: 1px;
      }
      .ab-strip-display {
        display: grid;
        justify-items: center;
        gap: 2px;
        padding: 3px 0 4px;
        border-radius: 3px;
        font:
          700 11px/1.05 Arial,
          sans-serif;
        color: var(--ab-dim);
        background: #08181d;
        box-shadow:
          inset 0 2px 4px #000b,
          0 1px #ffffff35;
      }
      .ab-strip-display b {
        font: 700 14px/1 monospace;
        color: var(--ab-strip-mark);
      }
      .ab-strip-lane[data-loop] .ab-strip-display span {
        color: var(--ab-ice);
      }
      @container (width < 520px) {
        .ab-strip-pages span {
          display: none;
        }
        .ab-strip-bank button,
        .ab-strip-display {
          font-size: 11px;
        }
      }
      @container (width < 460px) {
        .ab-strip-row {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          row-gap: 4px;
        }
        .ab-strip-track {
          min-height: 112px;
        }
        .ab-strip-lane {
          padding: 3px;
        }
      }
      @media (forced-colors: active) {
        .ab-strip-track input[type='range'] {
          opacity: 1;
          appearance: auto;
        }
        .ab-strip-slot,
        .ab-strip-track::before,
        .ab-strip-track::after {
          display: none;
        }
        .ab-strip-bank button[aria-pressed='true'] {
          outline: 2px solid Highlight;
        }
      }
    </style>
    <div class="ab-strip-pages" role="group" aria-label="Fader bank">
      ${['Voices', 'Texture', 'Tape + EQ', 'Space'].map(
        (title, bank) => html`
          <button
            type="button"
            aria-pressed=${page === bank}
            @click=${() => select(bank * 8 + (selected % 8))}
          >
            ${title}<span aria-hidden="true"
              >${String(bank * 8 + 1).padStart(2, '0')}–${String(bank * 8 + 8).padStart(2, '0')}</span
            >
          </button>
        `,
      )}
    </div>
    <div class="ab-strip-row">${Array.from({ length: 8 }, (_, k) => fader(page * 8 + k))}</div>
  </section>`
}

// Knots sit at the centres of the touch columns. Both edges show the same
// wrap segment, with Bézier handles taken directly from the playback slopes.
function editorPath(p: Patch, i: number) {
  const knots = Array.from({ length: 16 }, (_, j) => motionSegment(p, i, j))
  let path = 'M-15 ' + (110 - knots[15]!.value)
  for (let j = -1; j < 16; j++) {
    const a = knots[j & 15]!
    const b = knots[(j + 1) & 15]!
    const x = j * 30 + 15
    path += `C${x + 10} ${110 - a.value - a.slope / 3} ${x + 20} ${110 - b.value + b.slope / 3} ${x + 30} ${110 - b.value}`
  }
  return path
}

function editorKey(e: KeyboardEvent, value: number) {
  const step = e.shiftKey ? 10 : 1
  const edits: Record<string, number> = {
    ArrowUp: step,
    ArrowDown: -step,
    ArrowRight: step,
    ArrowLeft: -step,
    Home: -value,
    End: 100 - value,
    PageUp: 10,
    PageDown: -10,
  }
  if (!Object.hasOwn(edits, e.key)) return
  e.preventDefault()
  e.stopPropagation()
  return clamp(value + edits[e.key]!, 0, 100)
}

type EditorPoint = { at: number; value: number }

// Pointer timestamps stay monotonic across transport wrap and while stopped.
// The final held value lasts until release, including a motionless tail.
function editorTake(path: EditorPoint[], tempo: number, i: number): Patch {
  const end = path[path.length - 1]!
  const delta: Patch = { ['len' + i]: clamp(Math.round((end.at * tempo) / 15000), 1, 64) }
  let right = 1
  for (let j = 0; j < 16; j++) {
    const t = (end.at * j) / 16
    while (right < path.length - 1 && path[right]!.at < t) right++
    const a = path[right - 1]!
    const b = path[right] ?? a
    const f = b.at > a.at ? (t - a.at) / (b.at - a.at) : 1
    delta['g' + i + '_' + j] = Math.round(a.value + (b.value - a.value) * f)
  }
  return delta
}

function editorStroke(s: Face, start: PointerEvent | MouseEvent, record: boolean) {
  const pointer = 'pointerId' in start && start.type === 'pointerdown' ? start.pointerId : null
  if (pointer !== null && (start.button !== 0 || !(start as PointerEvent).isPrimary)) return
  if (pointer === null && start.detail) return
  const target = start.currentTarget as HTMLElement
  const pane = target.closest<HTMLElement>('.ab-motion-unit')!
  const box = target.getBoundingClientRect()
  if (pane.dataset.paint || !box.width || !box.height) return
  const p = s.patch
  const i = p.lane!
  const key = 'g' + i + '_'
  const len = 'len' + i
  const preview = pane.querySelector<SVGPathElement>('.ab-motion-preview')!
  const previewPatch: Patch = {}
  for (let j = 0; j < 16; j++) previewPatch[key + j] = p[key + j]!
  const path: EditorPoint[] = []
  let edits: Patch = { [len]: p[len] || 16 }
  let last = -1
  let value = Math.round(laneAt(p, i, Math.max(0, s.now?.() ?? s.tick)))
  const draw = (time: number, next: number, column: number) => {
    if (record) {
      const at = Math.max(0, time - start.timeStamp)
      if (path.length >= 2048) path.splice(0, path.length, ...path.filter((_, j) => !(j & 1)))
      path.push({ at, value: next })
      edits = editorTake(path, s.tempo * 2 ** (p.speed! - 1), i)
    } else {
      if (last < 0) last = column
      const steps = Math.max(1, Math.abs(column - last))
      for (let k = 1; k <= steps; k++) {
        edits[key + (last + k * Math.sign(column - last))] = Math.round(value + ((next - value) * k) / steps)
      }
      last = column
    }
    value = next
    preview.setAttribute('d', editorPath(Object.assign(previewPatch, edits), i))
    pane.dataset.reading = record ? `${edits[len]}/16 · ${value}` : `${column + 1} · ${value}`
    target.style.setProperty('--ab-motion-level', (110 - value) / 1.2 + '%')
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return
    const next = Math.round(clamp(110 - (120 * (e.clientY - box.top)) / box.height, 0, 100))
    const column = clamp(Math.floor((16 * (e.clientX - box.left)) / box.width), 0, 15)
    draw(e.timeStamp, next, column)
  }
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const finish = (commit: boolean) => {
    controller.abort()
    delete pane.dataset.paint
    delete pane.dataset.reading
    target.style.removeProperty('--ab-motion-level')
    if (record) target.setAttribute('aria-pressed', 'false')
    if (pointer !== null && target.hasPointerCapture(pointer)) target.releasePointerCapture(pointer)
    if (
      commit &&
      pane.isConnected &&
      pane.dataset.lane === String(i) &&
      pane.dataset.channel === String(s.channel)
    ) {
      s.change(edits, p)
    }
  }
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return
    if (e.type === 'pointerup') move(e)
    finish(e.type === 'pointerup')
  }
  pane.dataset.paint = record ? 'rec' : 'draw'
  if (record) target.setAttribute('aria-pressed', 'true')
  target.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        finish(false)
      } else if (pointer === null) {
        const next = editorKey(e, value)
        if (next !== undefined) draw(e.timeStamp, next, 0)
      }
    },
    options,
  )
  if (pointer !== null) {
    start.preventDefault()
    target.setPointerCapture(pointer)
    target.addEventListener('pointermove', move, options)
    target.addEventListener('pointerup', end, options)
    target.addEventListener('pointercancel', end, options)
    target.addEventListener('lostpointercapture', end, options)
    move(start as PointerEvent)
    const focus = record ? target : target.querySelectorAll<HTMLElement>('.ab-motion-node')[last]
    focus?.focus({ preventScroll: true })
  } else {
    draw(start.timeStamp, value, 0)
    target.addEventListener(
      'click',
      (e) => {
        draw(e.timeStamp, value, 0)
        finish(true)
      },
      options,
    )
    target.addEventListener('blur', () => finish(false), options)
  }
}

function motionEditor(s: Face): ReturnType<Face['html']> {
  const { html, svg, patch: p } = s
  const i = p.lane!
  const name = labels[i]!
  const len = 'len' + i
  const length = p[len]!
  const key = 'g' + i + '_'
  const points = Array.from({ length: 16 }, (_, j) => p[key + j]!)
  const tick = s.now?.() ?? s.tick
  const head = length && tick >= 0 ? mod(tick * motionRate(p, i) + 0.5, 16) * 6.25 : -1
  const path = editorPath(p, i)
  const replace = (clear: boolean) => {
    const delta: Patch = { [len]: clear ? 0 : length || 16 }
    points.forEach((value, j) => {
      delta[key + (15 - j)] = clear ? p['v' + i]! : value
    })
    s.change(delta, p)
  }
  const nudge = (e: KeyboardEvent, j: number) => {
    if ((e.currentTarget as HTMLElement).closest('[data-paint]')) return
    const value = editorKey(e, points[j]!)
    if (value !== undefined) s.change({ [key + j]: value, [len]: length || 16 }, p)
  }
  return html`<section
    class="ab-motion-unit"
    aria-label=${name + ' motion editor'}
    data-lane=${i}
    data-channel=${s.channel}
  >
    <style>
      .ab-motion-unit {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 1fr) 44px;
        grid-template-rows: auto 1fr;
        padding: 6px;
        border: 1px solid #03090d;
        border-radius: 5px;
        background: linear-gradient(155deg, #273946, #0d1921 55%);
        box-shadow:
          inset 0 1px #ffffff3d,
          0 1px #ffffff30;
        gap: 6px;
        min-width: 0;
        color: var(--ab-white);
        user-select: none;
        --ab-rec: #ff8c74;
      }
      .ab-motion-bar {
        grid-column: 1/-1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 5px 10px;
        flex-wrap: wrap;
      }
      .ab-motion-title {
        display: flex;
        align-items: baseline;
        gap: 8px;
        font: 700 11px/1.2 monospace;
        color: var(--ab-dim);
        letter-spacing: 0.09em;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .ab-motion-title b {
        color: var(--ab-gold);
        letter-spacing: 0.04em;
        font-size: 12px;
      }
      .ab-motion-tools {
        display: grid;
        grid-template-columns: 1fr 1.45fr 1.25fr 1fr;
        gap: 4px;
        flex: 1 1 234px;
        max-width: 300px;
      }
      .ab-motion-unit .ab-motion-tools :is(button, select),
      .ab-motion-unit .ab-motion-rec {
        margin: 0;
        border: 1px solid #060c11;
        min-width: 0;
        min-height: 31px;
        padding: 0 3px;
        border-radius: 4px;
        color: var(--ab-white);
        font:
          700 11px/1.2 Arial,
          sans-serif;
        white-space: nowrap;
        cursor: pointer;
        background: linear-gradient(#52626c, #364651 46%, #283844 53%, #24313d);
        text-shadow: 0 1px 1px #05090d;
        box-shadow:
          inset 0 1px #ffffff4d,
          0 1px 2px #0009,
          0 2px #ffffff24;
      }
      .ab-motion-unit .ab-motion-tools :is(select, [aria-pressed='true']) {
        font: bold 11px/1 monospace;
        color: var(--ab-ice);
        background: var(--ab-ink);
        box-shadow:
          inset 0 2px 3px #000,
          0 1px #ffffff40;
      }
      .ab-motion-unit .ab-motion-tools [aria-pressed='true'] {
        text-shadow: 0 0 6px #66e8ebac;
      }
      .ab-motion-unit .ab-motion-tools :is(button, select):hover,
      .ab-motion-unit .ab-motion-rec:hover {
        border-color: var(--ab-dim);
      }
      .ab-motion-unit .ab-motion-tools button:active {
        transform: translateY(1px);
      }
      .ab-motion-unit :is(button, select):focus-visible {
        outline: 2px solid var(--ab-gold);
        outline-offset: 1px;
      }
      .ab-motion-grid {
        position: relative;
        display: grid;
        grid-template-columns: repeat(16, minmax(0, 1fr));
        min-height: clamp(112px, 20cqi, 142px);
        overflow: hidden;
        color: var(--ab-ice);
        background:
          linear-gradient(transparent calc(50% - 0.5px), #65979888 50%, transparent calc(50% + 1px)),
          linear-gradient(90deg, #84d1cf33 1px, transparent 1px) 0 0/25% 100%,
          linear-gradient(#84d1cf1f 1px, transparent 1px) 0 50%/100% 20.833%,
          repeating-linear-gradient(#01070b26 0 1px, transparent 1px 3px),
          linear-gradient(#07141a, #112a32);
        border-radius: 4px;
        box-shadow:
          inset 0 0 0 1px #050c11,
          inset 0 3px 8px #000b,
          0 1px #ffffff45;
        touch-action: none;
        cursor: crosshair;
      }
      .ab-motion-grid[data-hold] {
        color: var(--ab-dim);
      }
      .ab-motion-grid svg {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      .ab-motion-grid path {
        pointer-events: none;
      }
      .ab-motion-trace,
      .ab-motion-preview {
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        vector-effect: non-scaling-stroke;
        filter: drop-shadow(0 0 3px #67fff77a);
      }
      .ab-motion-preview {
        display: none;
        stroke: var(--ab-gold);
      }
      .ab-motion-node {
        position: relative;
        border-left: 1px solid #89d7ec18;
        outline-offset: -2px;
      }
      .ab-motion-node::before {
        content: '';
        position: absolute;
        top: var(--ab-y);
        left: 50%;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        background: var(--ab-ink);
        box-shadow: 0 0 0 1.5px currentColor;
      }
      .ab-motion-node:is(:focus-visible, :hover) {
        background: #caecee14;
        color: var(--ab-gold);
      }
      .ab-motion-node:focus-visible {
        outline: 2px solid var(--ab-gold);
      }
      .ab-motion-node:is(:focus-visible, :hover)::after,
      .ab-motion-unit[data-reading]::after {
        content: attr(aria-valuenow);
        position: absolute;
        bottom: 3px;
        left: 50%;
        transform: translateX(-50%);
        pointer-events: none;
        z-index: 2;
        padding: 2px 4px;
        border-radius: 2px;
        color: var(--ab-gold);
        font: bold 11px/1.2 monospace;
        background: var(--ab-ink);
      }
      .ab-motion-node:first-of-type::after {
        left: 0;
        transform: none;
      }
      .ab-motion-node:last-of-type::after {
        left: auto;
        right: 0;
        transform: none;
      }
      .ab-motion-head {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 1px;
        background: var(--ab-gold);
        box-shadow: 0 0 5px var(--ab-gold);
        pointer-events: none;
      }
      .ab-motion-unit .ab-motion-rec {
        position: relative;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        touch-action: none;
        cursor: ns-resize;
        color: var(--ab-rec);
        font: bold 11px/1 monospace;
        padding-top: 7px;
        letter-spacing: 0.05em;
        overflow: hidden;
        background: linear-gradient(#392d31, #16222b);
      }
      .ab-motion-rec::before {
        content: '';
        position: absolute;
        inset: 25px 9px 8px;
        background:
          repeating-linear-gradient(#e4837255 0 1px, transparent 1px 8px),
          linear-gradient(90deg, transparent 42%, #050e14 43% 57%, transparent 58%);
      }
      .ab-motion-rec::after {
        content: '';
        position: absolute;
        left: 5px;
        right: 5px;
        top: var(--ab-motion-level, 50%);
        height: 3px;
        transform: translateY(-50%);
        background: currentColor;
        box-shadow: 0 0 5px currentColor;
      }
      .ab-motion-unit .ab-motion-rec[aria-pressed='true'] {
        color: #fff;
        background: #ad3e34;
        box-shadow: inset 0 2px 5px #230502;
      }
      .ab-motion-unit[data-paint] .ab-motion-preview {
        display: block;
      }
      .ab-motion-unit[data-paint] :is(.ab-motion-node, .ab-motion-head) {
        opacity: 0;
      }
      .ab-motion-unit[data-paint] .ab-motion-trace {
        opacity: 0.18;
      }
      .ab-motion-unit[data-reading]::after {
        content: attr(data-reading);
        left: 10px;
        bottom: 9px;
        transform: none;
      }
      @media (forced-colors: active) {
        .ab-motion-node::before {
          border: 1px solid CanvasText;
        }
        .ab-motion-unit [aria-pressed='true'] {
          outline: 2px solid Highlight;
        }
        .ab-motion-head,
        .ab-motion-rec::after {
          border: 1px solid Highlight;
        }
      }
    </style>
    <div class="ab-motion-bar">
      <div class="ab-motion-title">Motion <b>${String(i + 1).padStart(2, '0')} · ${name}</b></div>
      <div class="ab-motion-tools">
        <button
          type="button"
          aria-pressed=${String(!!length)}
          aria-label=${'Loop ' + name}
          title=${length ? 'Return to manual level' : 'Play saved curve'}
          @click=${() => s.change({ [len]: length ? 0 : 16 }, p)}
        >
          Loop
        </button>
        <select
          data-key=${len}
          aria-label=${name + ' loop length in sixteenths'}
          title="Loop length in sixteenths"
          @change=${(e: Event) => s.change({ [len]: Number((e.currentTarget as HTMLSelectElement).value) }, p)}
        >
          ${Array.from(
            { length: 65 },
            (_, n) => html`<option value=${n} .selected=${n === length}>${n ? n + '/16' : 'Hold'}</option>`,
          )}
        </select>
        <button type="button" aria-label=${'Reverse ' + name + ' motion'} @click=${() => replace(false)}>
          Reverse
        </button>
        <button type="button" aria-label=${'Clear ' + name + ' motion'} @click=${() => replace(true)}>
          Clear
        </button>
      </div>
    </div>
    <div
      class="ab-motion-grid"
      ?data-hold=${!length}
      @pointerdown=${(e: PointerEvent) => editorStroke(s, e, false)}
    >
      <svg viewBox="0 0 480 120" preserveAspectRatio="none" aria-hidden="true">
        ${svg`<path d=${path + 'V120 H-15 Z'} fill="currentColor" opacity=".09"/>
          <path d=${path} class="ab-motion-trace"/>
          <path class="ab-motion-preview"/>`}
      </svg>
      ${points.map(
        (value, j) =>
          html`<div
            class="ab-motion-node"
            role="slider"
            tabindex="0"
            data-key=${key + j}
            aria-label=${name + ' point ' + (j + 1)}
            aria-orientation="vertical"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow=${value}
            style=${'--ab-y:' + (110 - value) / 1.2 + '%'}
            @keydown=${(e: KeyboardEvent) => nudge(e, j)}
          ></div>`,
      )}
      ${head >= 0 ? html`<span class="ab-motion-head" style=${'left:' + head + '%'}></span>` : null}
    </div>
    <button
      type="button"
      class="ab-motion-rec"
      aria-pressed="false"
      aria-label=${'Record ' + name + ' motion'}
      title=${'Record ' + name + ' motion'}
      aria-keyshortcuts="Enter Space ArrowUp ArrowDown Escape"
      @pointerdown=${(e: PointerEvent) => editorStroke(s, e, true)}
      @click=${(e: MouseEvent) => editorStroke(s, e, true)}
    >
      REC
    </button>
  </section>`
}

const abyssalRoots = Array.from(
  { length: 61 },
  (_, i) =>
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][i % 12]! + (1 + Math.floor(i / 12)),
)

function abyssalFace(s: Face): ReturnType<Face['html']> {
  const { html, patch: p, change } = s
  function select(key: string, name: string, choices: readonly string[], base = 0) {
    return html`<div class="ab-shell-select">
      <select
        aria-label=${name}
        title=${name}
        data-key=${key}
        @change=${(e: Event) => {
          const field = e.currentTarget as HTMLSelectElement
          if (field.selectedIndex >= 0) change({ [key]: Number(field.value) }, p)
        }}
      >
        ${choices.map((choice, i) => html`<option value=${base + i} .selected=${p[key] === base + i}>${choice}</option>`)}
      </select>
    </div>`
  }

  function latch(key: string, name: string, text = '') {
    return html`<button
      type="button"
      class="ab-shell-latch"
      aria-label=${name}
      title=${name}
      data-key=${key}
      aria-pressed=${!!p[key]}
      @click=${() => change({ [key]: p[key] ? 0 : 1 }, p)}
    >
      ${text}
    </button>`
  }

  function source(bank: 'A' | 'B' | 'Tape') {
    const tape = bank === 'Tape'
    const name = tape ? bank : 'Bank ' + bank
    return html`<div class="ab-shell-source" role="group" aria-label=${name}>
      <b>${bank}</b>
      ${select(tape ? 'tape' : 'bank' + bank, name + ' source', takeNames)}
      ${
        tape
          ? latch('rev', 'Reverse tape', 'REV')
          : select('oct' + bank, name + ' octave', ['−2 oct', '−1 oct', '0 oct', '+1 oct', '+2 oct'], -2)
      }
    </div>`
  }

  function matrix(start: number) {
    return html`<div class="ab-shell-bank">
      <div class="ab-shell-axis" aria-hidden="true"><b>Pitch</b><span>Drift A</span><span>Drift B</span></div>
      ${labels.slice(start, start + 4).map(
        (voice, i) =>
          html`<div class="ab-shell-column">
            <b>${voice}</b>
            ${latch('a' + (start + i), 'Drift A to ' + voice)}
            ${latch('b' + (start + i), 'Drift B to ' + voice)}
          </div>`,
      )}
    </div>`
  }

  return html`<div class="ab-panel">
    <style>
      .ab-panel {
        --ab-ice: #75f3e2;
        --ab-gold: #ffc561;
        --ab-ink: #09141b;
        --ab-white: #eff8f9;
        --ab-dim: #9eb4c1;
        --ab-line: #38515f;
        container: ab-panel / inline-size;
        color-scheme: dark;
        color: var(--ab-white);
        font:
          600 12px/1.2 Arial,
          sans-serif;
        overflow-wrap: normal;
        width: 100%;
        min-width: 0;
      }
      .ab-panel * {
        box-sizing: border-box;
      }
      .ab-shell-board,
      .ab-shell-bridge,
      .ab-shell-console {
        display: grid;
        gap: clamp(6px, 0.8cqi, 11px);
        grid-template-columns: minmax(0, 1fr);
      }
      .ab-shell-screen,
      .ab-shell-module {
        display: grid;
        container-type: inline-size;
        grid-template-columns: minmax(0, 1fr);
        min-width: 0;
      }
      .ab-shell-inputs,
      .ab-shell-pitch {
        display: grid;
        gap: 6px;
        min-width: 0;
        padding: 9px;
        border: 1px solid #050b10;
        border-radius: 5px;
        background:
          repeating-linear-gradient(0deg, #fff0 0 2px, #ffffff05 2px 3px, #0001 3px 4px),
          linear-gradient(108deg, #fff1, transparent 22% 74%, #0002),
          linear-gradient(#3c515e, #223542 45%, #182830);
        box-shadow:
          inset 0 1px #ffffff57,
          inset 0 -1px #070c10,
          0 1px #ffffff28;
        text-shadow: 0 1px 1px #050a0d;
      }
      .ab-shell-inputs {
        container: ab-inputs / inline-size;
      }
      .ab-shell-inputs > strong,
      .ab-shell-axis b,
      .ab-shell-voicing span {
        font:
          bold 10px/1.2 Arial,
          sans-serif;
        text-transform: uppercase;
        letter-spacing: 0.11em;
        color: #c2d4dd;
      }
      .ab-shell-inputs > strong {
        display: flex;
        gap: 10px;
        align-items: center;
        letter-spacing: 0.17em;
      }
      .ab-shell-inputs > strong::after {
        content: '';
        flex: 1;
        height: 5px;
        background: repeating-linear-gradient(
          112deg,
          #08151c99 0 2px,
          #ffffff40 2px 3px,
          transparent 3px 5px
        );
      }
      .ab-shell-source {
        display: grid;
        align-items: center;
        grid-template-columns: 48px minmax(0, 1fr) 72px;
        gap: 6px;
        --lamp: var(--ab-ice);
      }
      .ab-shell-source:nth-of-type(2) {
        --lamp: var(--ab-gold);
      }
      .ab-shell-source:last-child {
        --lamp: var(--ab-white);
      }
      .ab-shell-source > b {
        font:
          bold 13px Arial,
          sans-serif;
        color: var(--lamp);
        padding-left: 8px;
        border-left: 3px double;
      }
      .ab-shell-select {
        position: relative;
        min-width: 0;
      }
      .ab-shell-select::after {
        content: '';
        position: absolute;
        right: 8px;
        top: calc(50% - 2px);
        border: 4px solid transparent;
        border-top: 5px solid currentColor;
        pointer-events: none;
        color: var(--lamp, var(--ab-dim));
      }
      .ab-shell-select select {
        appearance: none;
        display: block;
        width: 100%;
        min-width: 0;
        height: 34px;
        padding: 0 19px 0 8px;
        color: var(--lamp, var(--ab-white));
        font:
          bold 12px Arial,
          sans-serif;
        font-variant-numeric: tabular-nums;
        border: 1px solid #040a0d;
        border-radius: 3px;
        cursor: pointer;
        touch-action: manipulation;
        background:
          repeating-linear-gradient(0deg, #0001 0 1px, transparent 1px 3px),
          linear-gradient(#112125 50%, #0b1a1d 51%, #11272a);
        box-shadow:
          inset 0 2px 5px #0009,
          0 1px 0 #ffffff3d;
        text-shadow: 0 0 7px color-mix(in srgb, currentColor 33%, transparent);
      }
      .ab-shell-select option {
        background: var(--ab-ink);
        color: var(--ab-white);
      }
      .ab-shell-pitch {
        container: ab-pitch / inline-size;
        gap: 10px;
      }
      .ab-shell-matrix {
        display: grid;
        gap: 7px;
        grid-template-columns: minmax(0, 1fr);
      }
      .ab-shell-bank {
        display: grid;
        grid-template-columns: 51px repeat(4, minmax(0, 1fr));
        gap: 4px;
      }
      .ab-shell-axis,
      .ab-shell-column {
        display: grid;
        gap: 4px;
        grid-template-rows: 15px repeat(2, minmax(30px, 1fr));
        text-align: center;
        align-items: center;
      }
      .ab-shell-column b {
        font: bold 12px/1 monospace;
      }
      .ab-shell-axis {
        text-align: left;
        white-space: nowrap;
      }
      .ab-shell-axis span:first-of-type {
        color: var(--ab-ice);
      }
      .ab-shell-axis span:last-of-type {
        color: var(--ab-gold);
      }
      .ab-shell-column button:first-of-type {
        --lamp: var(--ab-ice);
      }
      .ab-shell-column button:last-of-type,
      .ab-shell-source button {
        --lamp: var(--ab-gold);
      }
      .ab-panel .ab-shell-latch {
        display: flex;
        align-items: center;
        justify-content: center;
        align-self: stretch;
        gap: 5px;
        min-height: 30px;
        min-width: 0;
        padding: 0;
        cursor: pointer;
        touch-action: manipulation;
        font:
          bold 11px Arial,
          sans-serif;
        border: 1px solid #03090e;
        border-radius: 4px;
        background: linear-gradient(#526873, #354651 49%, #283744 51%, #344650);
        box-shadow:
          inset 0 1px #ffffff56,
          inset 0 -2px #0005,
          0 1px 1px #0006;
        color: #dfecf0;
        text-shadow: 0 1px 1px #000;
      }
      .ab-shell-source .ab-shell-latch {
        height: 34px;
        align-self: center;
      }
      .ab-shell-latch::before {
        content: '';
        width: 13px;
        height: 5px;
        border: 1px solid #071116;
        border-radius: 2px;
        background: #162228;
        box-shadow:
          0 1px #ffffff50,
          inset 0 2px 2px #0008;
      }
      .ab-panel .ab-shell-latch[aria-pressed='true'],
      .ab-panel .ab-shell-latch:active {
        color: var(--lamp);
        background: linear-gradient(#101b23, #293940);
        box-shadow:
          inset 0 3px 4px #0009,
          0 1px #ffffff47;
      }
      .ab-shell-latch[aria-pressed='true']::before {
        height: 8px;
        background: linear-gradient(#fff9, transparent 64%), var(--lamp);
        box-shadow: 0 0 8px color-mix(in srgb, var(--lamp) 55%, transparent);
      }
      .ab-panel .ab-shell-latch:hover,
      .ab-shell-select select:hover {
        border-color: var(--lamp, var(--ab-ice));
      }
      .ab-panel .ab-shell-latch:focus-visible,
      .ab-shell-select select:focus-visible {
        outline: 2px solid var(--ab-white);
        outline-offset: 1px;
      }
      .ab-shell-voicing {
        display: grid;
        grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.62fr) minmax(0, 1fr);
        align-items: end;
        gap: 6px;
      }
      .ab-shell-voicing span {
        display: block;
        margin-bottom: 4px;
      }
      .ab-shell-voicing > div {
        min-width: 0;
      }
      @container ab-pitch (width >= 330px) {
        .ab-shell-matrix {
          grid-template-columns: calc(50% + 24px) minmax(0, 1fr);
        }
        .ab-shell-bank:last-child {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
        .ab-shell-bank:last-child .ab-shell-axis {
          display: none;
        }
      }
      @container ab-pitch (width < 285px) {
        .ab-shell-voicing {
          gap: 4px;
        }
        .ab-shell-voicing select {
          padding: 0 13px 0 4px;
          font-size: 11px;
        }
        .ab-shell-voicing .ab-shell-select::after {
          right: 4px;
        }
      }
      @container ab-inputs (width < 244px) {
        .ab-shell-source {
          grid-template-columns: 37px minmax(0, 1fr) 62px;
          gap: 4px;
        }
        .ab-shell-source > b {
          padding-left: 3px;
          font-size: 12px;
        }
        .ab-shell-source select {
          padding-left: 4px;
          font-size: 11px;
        }
      }
      @media (forced-colors: active) {
        .ab-shell-select select {
          appearance: auto;
          padding-inline: 0;
        }
        .ab-shell-select::after {
          display: none;
        }
        .ab-shell-latch[aria-pressed='true']::before {
          border: 4px solid ButtonText;
        }
      }
      @container ab-panel (width >= 613px) {
        .ab-shell-bridge {
          grid-template-columns: minmax(255px, 4fr) minmax(350px, 5fr);
        }
        .ab-shell-screen {
          grid-column: 1/-1;
          grid-row: 1;
        }
      }
      @container ab-panel (width >= 930px) {
        .ab-shell-bridge {
          grid-template-columns: minmax(260px, 24fr) minmax(285px, 44fr) minmax(350px, 32fr);
        }
        .ab-shell-screen {
          grid-column: 2;
        }
        .ab-shell-console {
          grid-template-columns: minmax(532px, 1.12fr) minmax(0, 1fr);
        }
      }
      .ab-shell-extra {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(114px, 1fr));
        gap: 6px;
        padding: 8px;
        border: 1px solid #030a10;
        border-radius: 5px;
        background: linear-gradient(#243642, #13212a);
        box-shadow: inset 0 1px #ffffff30;
      }
      .ab-shell-extra > div {
        display: flex;
        flex-direction: column;
        min-width: 0;
        gap: 4px;
      }
      .ab-shell-extra span {
        display: flex;
        justify-content: space-between;
        text-transform: uppercase;
        color: #b4cbd6;
        letter-spacing: 0.055em;
        font:
          700 10px/14px Arial,
          sans-serif;
      }
      .ab-shell-extra output {
        color: var(--ab-gold);
      }
      .ab-shell-extra input[type='range'] {
        min-width: 0;
        margin: 0;
        width: 100%;
        height: 32px;
        accent-color: var(--ab-ice);
        touch-action: pan-y;
      }
      .ab-shell-extra select {
        height: 32px;
      }
      @container ab-panel (width < 766px) {
        .ab-shell-extra {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
      }
      @container ab-panel (width < 393px) {
        .ab-shell-extra {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    </style>
    <div class="ab-shell-board">
      <div class="ab-shell-bridge">
        <div class="ab-shell-screen">${waterfall(s)}</div>
        <div class="ab-shell-inputs">
          <strong>Sources</strong>
          ${source('A')}${source('B')}${source('Tape')}
        </div>
        <div class="ab-shell-pitch">
          <div class="ab-shell-matrix" role="group" aria-label="Pitch matrix">${matrix(0)}${matrix(4)}</div>
          <div class="ab-shell-voicing">
            <div><span>Play</span>${select('mode', 'Play mode', ['Continuous', 'Keys'])}</div>
            <div><span>Root</span>${select('key', 'Root note in Continuous mode', abyssalRoots, 24)}</div>
            <div><span>Chord</span>${select('chord', 'Resonator chord', chordNames)}</div>
          </div>
        </div>
      </div>
      <div class="ab-shell-console">
        <div class="ab-shell-module">${strips(s)}</div>
        <div class="ab-shell-module">${motionEditor(s)}</div>
      </div>
      <div class="ab-shell-extra" role="group" aria-label="Signal path">
        <div><span>Bank blend</span>${select('blend', 'Bank blend', blends)}</div>
        <div><span>Tape pitch</span>${select('tapeRoute', 'Pitch to tape', driftOptions)}</div>
        <div><span>Chord pitch</span>${select('chordRoute', 'Pitch to chord', driftOptions)}</div>
        <div><span>Motion rate</span>${select('speed', 'Motion speed', motionSpeeds)}</div>
        <div><span>Echo</span>${select('echo', 'Echo length', echoTimes)}</div>
        <div>
          <span>Feedback <output>${p.returnGain}%</output></span
          ><input
            type="range"
            min="0"
            max="88"
            step="1"
            aria-label="Echo feedback"
            data-key="returnGain"
            .value=${String(p.returnGain)}
            @input=${(e: Event) => change({ returnGain: (e.currentTarget as HTMLInputElement).valueAsNumber }, p)}
          />
        </div>
      </div>
    </div>
  </div>`
}

function parameters() {
  const initial = abyssalPrograms[0]!.patch
  const dials: Dial[] = []
  const add = (key: string, label: string, min: number, max: number, choices?: string[]) => {
    dials.push({ key, label, min, max, step: 1, value: initial[key]!, ...(choices ? { choices } : {}) })
  }
  add('bankA', 'Source A', 0, 7, takeNames)
  add('bankB', 'Source B', 0, 7, takeNames)
  add('tape', 'Tape source', 0, 7, takeNames)
  add('octA', 'Octave A', -2, 2)
  add('octB', 'Octave B', -2, 2)
  add('rev', 'Tape direction', 0, 1, ['Forward', 'Reverse'])
  add('chord', 'Resonator chord', 0, 4, chordNames)
  add('mode', 'Trigger', 0, 1, ['Continuous', 'Keys'])
  add('key', 'Base note', 24, 84)
  add('blend', 'Bank blend', 0, 4, blends)
  add('speed', 'Motion speed', 0, 3, motionSpeeds)
  add('tapeRoute', 'Pitch to tape', 0, 3, driftOptions)
  add('chordRoute', 'Pitch to chord', 0, 3, driftOptions)
  add('echo', 'Echo length', 0, 8, echoTimes)
  add('returnGain', 'Echo feedback', 0, 88)
  add('lane', 'Selected fader', 0, 31, labels)
  for (let i = 0; i < 8; i++) {
    add('a' + i, 'Drift A on ' + labels[i], 0, 1)
    add('b' + i, 'Drift B on ' + labels[i], 0, 1)
  }
  labels.forEach((name, i) => {
    add('v' + i, name, 0, 100)
    add('len' + i, name + ' loop', 0, 64)
    for (let j = 0; j < 16; j++) add('g' + i + '_' + j, name + ' point ' + (j + 1), 0, 100)
  })
  return dials
}

export const device: Device = {
  id: 'abyssal',
  title: 'Abyssal Engine',
  kind: 'instrument',
  continuous: (p) => !p.mode,
  accent: '#77f2d9',
  surface: '#14252f',
  help: 'Start playback for a continuous texture, or choose Keys to follow the channel. Select a fader to draw or record its motion.',
  dials: parameters(),
  presets: abyssalPrograms,
  panelOnly: true,
  viewKey: 'lane',
  render: renderAbyssal,
  face: abyssalFace,
}
