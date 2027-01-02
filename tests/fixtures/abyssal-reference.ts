// The reference for the kernel of Abyssal Engine, for tests only. It is the engine as
// it was written in TypeScript before tools/abyssal-wasm/kernel.txt took its chain over,
// one sample at a time and easy to read. The kernel has to sound the same, see
// tests/sdk-music-abyssal-kernel.test.mjs. Change the two together.
//
// Everything that the device still works out in TypeScript comes from the device
// itself: drift, motions, pitches and the tables of chords and rooms. It does not export
// them, so the test that bundles this file adds the exports.
import {
  blockSize, clamp, combCents, combChords, combGain, combTones, combWobble, createDrift, device, driftRoutes,
  between, headPull, jumpFade, keyChanges, keyPitch, laneCount, laneMost, longestComb, lowestComb, mod, motionPoints,
  motionRate, motionReturn, motionSegment, motionValue, noteHz, oscillatorLevel, protectRepeat, rememberPass,
  resonanceRoom, resonanceSteps, ringIntervals, ringNames, rooms, rootKeys, seam, strandRatio, strandSpread, take,
} from '@waterfallmusic/sdk/devices/abyssal'
import { finishRepeat } from '@waterfallmusic/sdk/devices/phasewell'
import type { AudioFrame, Device, Patch, Source } from '@waterfallmusic/sdk/devices/types'
import { soundBars, soundRun } from '@waterfallmusic/sdk/devices/types'

type Drift = ReturnType<typeof createDrift>

interface Bus {
  left: Float64Array
  right: Float64Array
}

const createBus = (): Bus => ({ left: new Float64Array(blockSize), right: new Float64Array(blockSize) })

/** A setting on its way through a block. Put in at once, the values of a moving
 * fader would be a staircase with 1500 steps a second, which crackles. So a stage
 * walks in a straight line towards the new one: it starts the block at `from`, adds
 * `step` before each sample and ends on `to`. A setting that rests has a step of
 * zero. */
interface Slide {
  from: number
  to: number
  step: number
}

/** The first value a slide gets is where it starts. */
const createSlide = (): Slide => ({ from: NaN, to: NaN, step: 0 })

/** Lead a slide through the next `n` samples towards `goal`, at the pace that gets
 * there in a whole block. A new key cuts the block before it short, down to one
 * sample. Rushed through that, a fast fader would be a step again. */
function slide(s: Slide, goal: number, n: number) {
  s.from = Number.isNaN(s.to) ? goal : s.to
  s.step = (goal - s.from) / blockSize
  s.to = n === blockSize ? goal : s.from + n * s.step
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
  return ({ left, right }: Bus, n: number) => {
    for (let j = 0; j < n; j++) {
      const a = l[index]!,
        b = r[index]!
      l[index] = left[j]! + b * feedback
      r[index] = right[j]! + a * feedback
      left[j] = left[j]! + 0.4 * b
      right[j] = right[j]! + 0.4 * a
      if (++index === samples) index = 0
    }
  }
}

function compileMotion(p: Patch, pass: number): (tick: number, v: Float64Array) => void {
  const base = new Float64Array(laneCount)
  const moving: {
    index: number
    rate: number
    mask: number
    turns: number
    segments: ReturnType<typeof motionSegment>[]
  }[] = []
  for (let i = 0; i < laneCount; i++) {
    const rate = motionRate(p, i)
    if (!rate) {
      base[i] = clamp(p['v' + i] || 0, 0, 100) / 100
      continue
    }
    const points = motionPoints(p, i)
    const segments = Array.from({ length: points }, (_, k) => motionSegment(p, i, k, points))
    moving.push({ index: i, rate, mask: points - 1, turns: (pass * rate) / points, segments })
  }
  const from = p.from!
  return (tick, v) => {
    v.set(base)
    for (let j = 0; j < moving.length; j++) {
      const { index, rate, mask, turns, segments } = moving[j]!
      const phase = (tick - from) * rate
      const k = Math.floor(phase)
      const value = motionValue(segments[k & mask]!, phase - k)
      const back = motionReturn(tick, pass, turns, index)
      if (!back) {
        v[index] = value / 100
        continue
      }
      const earlier = (tick - pass - from) * rate
      const e = Math.floor(earlier)
      v[index] = (value + back * (motionValue(segments[e & mask]!, earlier - e) - value)) / 100
    }
  }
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

/** A bank adds one block of its four strands to a bus. */
type Bank = (v: Float64Array, hz: number, n: number, out: Bus) => void

function createTakes(p: Patch, f: AudioFrame, drift: Drift, bank: number): Bank | undefined {
  const index = bank ? p.bankB! : p.bankA!
  const source = take(f, index)
  if (!source || source.left.length < 2 || !(source.rate > 0)) return
  const glide = 1 - Math.exp(-1 / (0.002 * f.rate))
  const { levels, limit, travel } = strandMaterial(source)
  const nativeHz = noteHz(rootKeys[index]!)
  const period = Math.min(limit, source.rate / nativeHz)
  const base = (2 ** (bank ? p.octB! : p.octA!) * source.rate) / (nativeHz * f.rate)
  const voices = Array.from({ length: 4 }, (_, strand) => {
    const i = 4 * bank + strand
    const [a, b] = drift.route(p['a' + i]!, p['b' + i]!)
    return {
      i,
      a,
      b,
      // The pitch is worked out again only when one of these has moved.
      hz: 0,
      bend: 0,
      target: 0,
      duration: f.rate * (0.88 + 0.08 * strand),
      ratio: base * strandRatio(p, i),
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
      left: 0,
      right: 0,
    }
  })
  const { octaves } = drift
  return (v, hz, n, out) => {
    const outL = out.left,
      outR = out.right
    for (const s of voices) {
      const bend = s.a * octaves[0]! + s.b * octaves[1]!
      if (s.hz !== hz || s.bend !== bend) {
        s.hz = hz
        s.bend = bend
        s.target = Math.min(limit / 8, hz * s.ratio * 2 ** bend)
      }
      const { target } = s
      const pan = v[12 + bank]! * strandSpread[s.i]!
      const gain = 0.38 * v[s.i]! * v[32 + bank]!
      const gainL = gain * Math.sqrt(1 - pan)
      const gainR = gain * Math.sqrt(1 + pan)
      let { speed, left, right, fade, old, next, oldScale, nextScale, oldPos, nextPos, advance, reserve } = s
      // A closed strand keeps its place without reading the recording.
      const sounds = left !== 0 || right !== 0 || gainL !== 0 || gainR !== 0
      const shape = v[14 + bank]!
      const fastest = Math.max(speed, target)
      // A glide that no longer moves a digit is over for the rest of the block.
      const still =
        speed + (target - speed) * glide === speed &&
        left + (gainL - left) * glide === left &&
        right + (gainR - right) * glide === right
      for (let j = 0; j < n; j++) {
        if (!still) {
          speed += (target - speed) * glide
          left += (gainL - left) * glide
          right += (gainR - right) * glide
        }
        if (fade >= 1) {
          const first = advance === 0
          if (first) speed = target
          fade -= 1
          // Stagger the four envelopes. At high playback speeds, vary the
          // source span as well so Shape still controls the grain length.
          advance = 1 / (s.duration * (0.014 + 0.104 * shape * shape))
          reserve = limit * (0.5 + 0.5 * shape)
          old = next
          oldScale = nextScale
          oldPos = nextPos
          const level = clamp(Math.round(Math.log2(speed)), 0, levels.length - 1)
          next = levels[level]!
          nextScale = 2 ** -level
          // Move by whole source periods to keep the fundamental in phase
          // during the crossfade. Scan changes only move a head at zero gain.
          const center = period * 0.5 + travel * v[10 + bank]!
          nextPos = Math.max(0, oldPos + Math.round((center - oldPos) / period) * period)
          if (first) {
            old = next
            oldScale = nextScale
            oldPos = nextPos
          }
        }
        if (sounds) {
          const w = fade * fade * (3 - 2 * fade)
          const x = oldPos * oldScale,
            y = nextPos * nextScale
          const i = x | 0,
            k = y | 0
          const oldA = old[i]!,
            nextA = next[k]!
          const from = oldA + (old[i + 1]! - oldA) * (x - i)
          const to = nextA + (next[k + 1]! - nextA) * (y - k)
          const sample = from + w * (to - from)
          outL[j] = outL[j]! + left * sample
          outR[j] = outR[j]! + right * sample
        }
        oldPos += speed
        nextPos += speed
        // Finish each half-window before the head travels beyond its reserve.
        // A block that cannot reach that speed needs no division.
        fade += fastest < 0.99 * advance * reserve ? advance : Math.max(advance, speed / reserve)
      }
      s.speed = speed
      s.left = left
      s.right = right
      s.fade = fade
      s.advance = advance
      s.reserve = reserve
      s.old = old
      s.next = next
      s.oldScale = oldScale
      s.nextScale = nextScale
      s.oldPos = oldPos
      s.nextPos = nextPos
    }
  }
}

// One turn in 2048 straight lines is a sine to within -118 dB.
const sineTable = Float32Array.from({ length: 2049 }, (_, i) => Math.sin((Math.PI * i) / 1024))

/** Rounds a jump of 2 at phase 0 over one sample either side, so its overtones
 * stop at half the sample rate instead of folding back. */
function edge(phase: number, step: number) {
  if (phase < step) {
    const t = phase / step - 1
    return -t * t
  }
  if (phase > 1 - step) {
    const t = (phase - 1) / step + 1
    return t * t
  }
  return 0
}

/** The same for a corner. Multiply it by the change of slope per sample. */
function corner(phase: number, step: number) {
  const t = phase < step ? 1 - phase / step : phase > 1 - step ? 1 - (1 - phase) / step : 0
  return (t * t * t) / 6
}

const wrap = (phase: number) => (phase < 0 ? phase + 1 : phase)

/** Shape turns a triangle into a saw and narrows both pulses. Returns the part
 * of a turn that the wave rises or stays high. Both parts last two samples or
 * more, which the rounding of edges and corners needs. */
function waveWidth(kind: number, step: number, shape: number) {
  if (kind === 1) return Math.min(0.5 + 0.5 * shape, Math.max(0.5, 1 - 2 * step))
  return Math.max(0.5 - 0.47 * shape, Math.min(0.5, 2 * step))
}

/** One sample of a wave. `across` is how far the phase gets past the width in a
 * sample. That is `step` while Shape rests. A width on the move comes towards the
 * phase or runs along with it, and an edge rounded for the wrong speed is a tick. */
function wave(kind: number, phase: number, step: number, width: number, across: number) {
  if (kind === 1) {
    const rise = width
    const up = 2 / rise,
      down = 2 / (1 - rise)
    const line = phase < rise ? phase * up - 1 : 1 - (phase - rise) * down
    return line + (up + down) * step * (corner(phase, step) - corner(wrap(phase - rise), step))
  }
  if (kind === 2) {
    const level = phase < width ? 1 : -1
    // The mean of a narrow pulse is far from zero. Take it out.
    return level + edge(phase, step) - edge(wrap(phase - width), across) + 1 - 2 * width
  }
  const half = wrap(phase - 0.5)
  const level = phase < width ? 1 : half < width ? -1 : 0
  return (
    level +
    0.5 *
      (edge(phase, step) -
        edge(wrap(phase - width), across) -
        edge(half, step) +
        edge(wrap(half - width), across))
  )
}

/** Four free oscillators and a noise source, as the original has in each bank. */
function createOscillators(p: Patch, f: AudioFrame, drift: Drift, bank: number): Bank {
  const glide = 1 - Math.exp(-1 / (0.002 * f.rate))
  // What is left of a glide in pitch after a block.
  const rest = (1 - glide) ** blockSize
  const base = 2 ** (bank ? p.octB! : p.octA!) / f.rate
  const voices = Array.from({ length: 4 }, (_, strand) => {
    const i = 4 * bank + strand
    const [a, b] = drift.route(p['a' + i]!, p['b' + i]!)
    return {
      i,
      a,
      b,
      // The pitch is worked out again only when one of these has moved.
      hz: 0,
      bend: 0,
      target: 0,
      kind: p['w' + i]!,
      ratio: base * strandRatio(p, i),
      // Start apart, so eight strands do not begin as one click.
      phase: (0.13 + 0.31 * i) % 1,
      step: 0,
      width: createSlide(),
      left: 0,
      right: 0,
    }
  })
  const source = bank ? p.hissB! : p.hissA!
  const colour = (bank ? p.toneB! : p.toneA!) / 100
  // The original's ranges: noise under a gentle low-pass at note 30 to 140,
  // clicks at note -100 to 100, which is one in 40 seconds up to 2637 a second.
  const soft = 1 - Math.exp((-2 * Math.PI * Math.min(noteHz(30 + 110 * colour), 0.4 * f.rate)) / f.rate)
  const density = noteHz(200 * colour - 100) / f.rate
  // A click falls by 1/e in 0.2 ms, or it would hardly have a body.
  const decay = Math.exp(-1 / (0.0002 * f.rate))
  let seed = 0x5eed + 977 * bank
  let wait = 0
  let hiss = 0,
    volume = 0
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return seed / 2147483648
  }
  const { octaves } = drift
  return (v, hz, n, out) => {
    const outL = out.left,
      outR = out.right
    const shape = v[14 + bank]!
    const full = 0.38 * oscillatorLevel * v[32 + bank]!
    for (const s of voices) {
      const bend = s.a * octaves[0]! + s.b * octaves[1]!
      if (s.hz !== hz || s.bend !== bend) {
        s.hz = hz
        s.bend = bend
        s.target = Math.min(0.45, hz * s.ratio * 2 ** bend)
      }
      const { target } = s
      const pan = v[12 + bank]! * strandSpread[s.i]!
      const gainL = full * v[s.i]! * Math.sqrt(1 - pan)
      const gainR = full * v[s.i]! * Math.sqrt(1 + pan)
      let { phase, step, left, right } = s
      if (!step) step = target
      if (!left && !right && !gainL && !gainR) {
        s.phase = mod(phase + n * target, 1)
        s.step = target
        continue
      }
      const { kind } = s
      // The narrowest width follows the gliding pitch. Led by a new high note at
      // once, it would overtake the phase, which is one more edge: a tick.
      const coming = target + (step - target) * rest
      slide(s.width, waveWidth(kind, Math.max(step, coming), shape), n)
      const { step: widen } = s.width
      let width = s.width.from
      for (let j = 0; j < n; j++) {
        width += widen
        step += (target - step) * glide
        left += (gainL - left) * glide
        right += (gainR - right) * glide
        let sample: number
        if (kind) sample = wave(kind, phase, step, width, Math.abs(step - widen))
        else {
          const x = phase * 2048
          const i = Math.floor(x)
          sample = sineTable[i]! + (sineTable[i + 1]! - sineTable[i]!) * (x - i)
        }
        outL[j] = outL[j]! + left * sample
        outR[j] = outR[j]! + right * sample
        phase += step
        if (phase >= 1) phase -= 1
      }
      s.phase = phase
      s.step = step
      s.left = left
      s.right = right
    }
    // The noise fader is squared, the oscillators' faders are straight.
    const level = full * v[10 + bank]! ** 2
    if (!level && !volume) return
    for (let j = 0; j < n; j++) {
      volume += (level - volume) * glide
      if (!source) hiss += soft * (random() - hiss)
      else {
        hiss *= decay
        wait -= density
        if (wait <= 0) {
          hiss += random() < 0 ? -1 : 1
          // A Geiger counter's gaps are exponential.
          wait += source === 1 ? -Math.log(1 - Math.abs(random())) : 1
          if (wait < 0) wait = 0
        }
      }
      outL[j] = outL[j]! + volume * hiss
      outR[j] = outR[j]! + volume * hiss
    }
  }
}

/** A 12 dB low-pass without a peak, for a whole bank. */
function createBankFilter(rate: number) {
  let g = 0,
    set = 0,
    target = 0
  let bandL = 0,
    lowL = 0,
    bandR = 0,
    lowR = 0
  return (hz: number, { left, right }: Bus, n: number) => {
    if (set !== hz) {
      set = hz
      target = Math.tan(Math.PI * Math.min(0.45, hz / rate))
    }
    const move = g ? (target - g) / n : 0
    if (!g) g = target
    for (let j = 0; j < n; j++) {
      g += move
      const norm = 1 / (1 + g * (g + Math.SQRT2))
      const bl = (bandL + g * (left[j]! - lowL)) * norm
      const br = (bandR + g * (right[j]! - lowR)) * norm
      const ll = lowL + g * bl
      const lr = lowR + g * br
      bandL = 2 * bl - bandL
      bandR = 2 * br - bandR
      lowL = 2 * ll - lowL
      lowR = 2 * lr - lowR
      left[j] = ll
      right[j] = lr
    }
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
  if (!source || !(source.rate > 0)) return
  const { left, right, rate } = source
  const last = Math.min(left.length, right.length) - 1
  if (last < 1) return

  const readL = tapeChannel(left)
  const readR = right === left ? readL : tapeChannel(right)
  const cycle = rate / noteHz(rootKeys[p.tape!]!)
  // With the Speed fader at rest the tape runs in the chosen direction. Once
  // it moves, the heads run forward and take their sign from the fader.
  const free = motionRate(p, 39) > 0 || p.v39 !== 100
  const reverse = p.rev ? -1 : 1
  const direction = free ? 1 : reverse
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
    if (h === head) {
      // A tape that can turn round starts past the part it plays only once.
      if (free) h.phase = span - h.travel
      return
    }
    const phase = (head.phase / head.span) * span
    const match = head.phase + direction * (head.origin - h.origin)
    const offset = mod(match - phase + cycle / 2, cycle) - cycle / 2
    h.phase = span >= cycle ? phase + offset : phase
    if (h.phase < 0) h.phase += cycle
    if (h.phase > span) h.phase -= cycle
    if (free) h.phase = clamp(h.phase, span - h.travel, span)
    blend = 0
  }

  function move(h: typeof head) {
    h.phase += speed
    const overlap = h.span - h.travel
    // Backwards, the head crosses the same seam from the other side.
    if (h.phase >= h.span || (free && h.phase < overlap)) h.phase = overlap + mod(h.phase - overlap, h.travel)
  }

  function play(h: typeof head, gain: number, outL: Float64Array, outR: Float64Array, j: number) {
    const pace = free ? Math.abs(speed) : speed
    const pos = h.origin + direction * h.phase
    let l = readL(pos, h.lo, h.hi, pace)
    let r = readR === readL ? l : readR(pos, h.lo, h.hi, pace)
    const overlap = h.span - h.travel
    if (h.phase > h.travel) {
      const k = tapeFade((h.phase - h.travel) / overlap)
      const entry = h.origin + direction * (h.phase - h.travel)
      l += k * (readL(entry, h.lo, h.hi, pace) - l)
      r = readR === readL ? l : r + k * (readR(entry, h.lo, h.hi, pace) - r)
    }
    outL[j] = outL[j]! + l * gain
    outR[j] = outR[j]! + r * gain
    move(h)
  }

  return (v: Float64Array, hz: number, n: number, out: Bus) => {
    const { left: outL, right: outR } = out
    // The fader runs from full speed backwards, through a stop at half way.
    const pull = free ? reverse * (2 * v[39]! - 1) : 1
    target = ((hz * cycle) / f.rate) * 2 ** (4 * v[17]! - 2)
    if (free) target *= pull
    if (!speed) speed = target
    if (blend >= 1) trim(v)
    // A resting tape would hold one sample as a steady push on the speaker.
    // Below 5% of full speed it fades out, like a head that sees no change.
    const loud = free ? v[16]! * Math.min(1, Math.abs(pull) * 20) : v[16]!
    if (level < 0) level = loud
    const silent = level === 0 && loud === 0
    for (let j = 0; j < n; j++) {
      speed += (target - speed) * slew
      level += (loud - level) * slew
      const gain = 0.42 * level
      if (blend >= 1) {
        if (silent) move(head)
        else play(head, gain, outL, outR, j)
        continue
      }
      const k = tapeFade(blend)
      play(head, gain * (1 - k), outL, outR, j)
      play(next, gain * k, outL, outR, j)
      blend += fadeStep
      if (blend >= 1) {
        const previous = head
        head = next
        next = previous
      }
    }
  }
}

/** The soft tone path: a low-pass, two shelves and a soft drive. */
function createSoftTone(rate: number) {
  function pole(frequency: number) {
    const t = Math.tan((Math.PI * frequency) / rate)
    return t / (1 + t)
  }
  const low = pole(210)
  const high = pole(Math.min(3100, rate * 0.3))
  const glide = 1 - Math.exp(-600 / rate)
  const range = Math.min(18000, rate * 0.43) / 55
  let g = 0

  // Smooth reciprocal shelves. Full cut and boost are 1/3 and 3 times unity.
  function shelf(value: number) {
    return (2 * value - 1) / (1.5 - value)
  }

  const damping = createSlide(),
    opening = createSlide(),
    bassGain = createSlide(),
    airGain = createSlide(),
    driving = createSlide(),
    mixing = createSlide()

  // State variable low-pass, two shelves and a symmetric soft knee.
  const channel = () => ({ band: 0, low: 0, bass: 0, air: 0 })
  const states = [channel(), channel()] as const
  // The cutoff glides by the sample. Both sides read the same glide.
  const gs = new Float64Array(blockSize),
    norms = new Float64Array(blockSize)
  return (v: Float64Array, bus: Bus, n: number) => {
    const target = Math.tan((Math.PI * 55 * range ** v[20]!) / rate)
    if (!g) g = target
    slide(bassGain, shelf(v[22]!), n)
    slide(airGain, shelf(v[23]!), n)
    slide(damping, 1.45 - 1.12 * v[21]!, n)
    slide(opening, clamp(1 - 10 * (1 - v[20]!)) * (1 - v[21]!), n)
    slide(driving, v[30]!, n)
    slide(mixing, v[35]!, n)
    const clean = !driving.from && !driving.to
    const whole = mixing.from === 1 && mixing.to === 1
    let k = damping.from
    for (let j = 0; j < n; j++) {
      k += damping.step
      g += glide * (target - g)
      gs[j] = g
      norms[j] = 1 / (1 + g * (g + k))
    }
    for (const side of ['left', 'right'] as const) {
      const data = bus[side]
      const s = side === 'left' ? states[0] : states[1]
      let { band: bandState, low: lowState, bass: bassState, air: airState } = s
      let open = opening.from,
        bass = bassGain.from,
        air = airGain.from,
        drive = driving.from,
        mixed = mixing.from
      for (let j = 0; j < n; j++) {
        open += opening.step
        bass += bassGain.step
        air += airGain.step
        const g = gs[j]!
        const input = data[j]!
        const band = (bandState + g * (input - lowState)) * norms[j]!
        const filtered = lowState + g * band
        bandState = 2 * band - bandState
        lowState = 2 * filtered - lowState
        const x = input + (filtered - input) * (1 - open)
        const bottom = bassState + low * (x - bassState)
        const body = airState + high * (x - airState)
        bassState = 2 * bottom - bassState
        airState = 2 * body - airState
        const y = x + bottom * bass + (x - body) * air
        if (clean) {
          data[j] = y
          continue
        }
        drive += driving.step
        mixed += mixing.step
        const driven = (y * (1 + 3 * drive)) / (1 + 5 * drive * Math.abs(y))
        data[j] = whole ? driven : y + mixed * (driven - y)
      }
      s.band = bandState
      s.low = lowState
      s.bass = bassState
      s.air = airState
    }
  }
}

// The hard drive's top (2) and its slope at rest are in the reference. That it
// bends as a parabola in between, and so holds from 4 on, is inferred.
const driveHold = 4

/** The original's tone path: a filter that turns from low-pass to high-pass
 * and mixes with the dry sound, a drive with a ceiling, then two shelves. */
function createHardTone(p: Patch, rate: number) {
  const glide = 1 - Math.exp(-600 / rate)
  const type = p.ftype! / 100,
    wet = p.fmix! / 100
  const channel = () => ({ band: 0, low: 0, bass: 0, air: 0 })
  const states = [channel(), channel()] as const
  // The cutoff glides by the sample. Both sides read the same glide.
  const gs = new Float64Array(blockSize),
    norms = new Float64Array(blockSize)
  // Both shelves turn at note 79. Moving the pole by the root of the gain puts
  // half of the decibels there, for a cut as well as a boost.
  const pole = (gain: number) => {
    const t = Math.tan(Math.PI * Math.min((noteHz(79) * gain) / rate, 0.45))
    return t / (1 + t)
  }
  const damping = createSlide(),
    roomFor = createSlide(),
    bassGain = createSlide(),
    airGain = createSlide(),
    bassPole = createSlide(),
    airPole = createSlide(),
    pushing = createSlide(),
    making = createSlide(),
    mixing = createSlide()
  let g = 0
  return (v: Float64Array, bus: Bus, n: number) => {
    const target = Math.tan(Math.PI * Math.min(noteHz(30 + 110 * v[20]!) / rate, 0.45))
    if (!g) g = target
    // Q = 1 / (2 - 2 * resonance), 0.5 up to 250. This is 1 / Q.
    slide(damping, 2 - 2 * between(resonanceSteps, v[21]!), n)
    slide(roomFor, between(resonanceRoom, v[21]!), n)
    slide(bassGain, 10 ** ((36 * v[22]! - 18) / 20), n)
    slide(airGain, 10 ** ((24 * v[23]! - 12) / 20), n)
    slide(bassPole, pole(1 / Math.sqrt(bassGain.to)), n)
    slide(airPole, pole(Math.sqrt(airGain.to)), n)
    slide(pushing, (1 + 8 * v[30]!) ** 2, n)
    slide(making, 0.5 * Math.max(0.33, 1 / pushing.to), n)
    slide(mixing, v[35]!, n)
    let k = damping.from
    for (let j = 0; j < n; j++) {
      k += damping.step
      g += glide * (target - g)
      gs[j] = g
      norms[j] = 1 / (1 + g * (g + k))
    }
    for (const side of ['left', 'right'] as const) {
      const data = bus[side]
      const s = side === 'left' ? states[0] : states[1]
      let { band: bandState, low: lowState, bass: bassState, air: airState } = s
      let k = damping.from,
        room = roomFor.from,
        bass = bassGain.from,
        air = airGain.from,
        low = bassPole.from,
        high = airPole.from,
        push = pushing.from,
        after = making.from,
        mixed = mixing.from
      for (let j = 0; j < n; j++) {
        k += damping.step
        room += roomFor.step
        bass += bassGain.step
        air += airGain.step
        low += bassPole.step
        high += airPole.step
        push += pushing.step
        after += making.step
        mixed += mixing.step
        const g = gs[j]!
        const input = data[j]!
        const band = (bandState + g * (room * input - lowState)) * norms[j]!
        const filtered = lowState + g * band
        bandState = 2 * band - bandState
        lowState = 2 * filtered - lowState
        const rest = room * input - k * band - filtered
        const x = input + wet * (filtered + type * (rest - filtered) - input)
        const u = clamp(push * x, -driveHold, driveHold)
        const driven = after * u * (1 - Math.abs(u) / (2 * driveHold))
        const y = x + mixed * (driven - x)
        const bottom = bassState + low * (y - bassState)
        const lifted = y + (bass - 1) * bottom
        const body = airState + high * (lifted - airState)
        bassState = 2 * bottom - bassState
        airState = 2 * body - airState
        data[j] = lifted + (air - 1) * (lifted - body)
      }
      s.band = bandState
      s.low = lowState
      s.bass = bassState
      s.air = airState
    }
  }
}

/** The slow turn between left and right. */
function createPan(rate: number, stepSeconds: number) {
  // Spin spans 256 to 2 sixteenths per revolution when following transport.
  const speed = (2 * Math.PI) / rate / (256 * stepSeconds)
  // A turn lasts 0.15 seconds or more, so a straight line over each block keeps to
  // the sine within 0.02 dB at 48 kHz. That saves a sine for every sample.
  const turning = createSlide()
  let phase = 0
  return (v: Float64Array, { left, right }: Bus, n: number) => {
    const advance = speed * 2 ** (7 * v[24]!)
    slide(turning, 0.97 * v[25]! * Math.sin(phase + blockSize * advance), n)
    phase = (phase + n * advance) % (2 * Math.PI)
    if (!turning.from && !turning.step) return
    const { step } = turning
    let spin = turning.from
    for (let j = 0; j < n; j++) {
      spin += step
      left[j] = left[j]! * Math.sqrt(1 - spin)
      right[j] = right[j]! * Math.sqrt(1 + spin)
    }
  }
}

/** A line of a power of two samples, read between them with a cubic. */
function createLine(samples: number) {
  const data = new Float32Array(2 ** Math.ceil(Math.log2(samples + 4)))
  return { data, mask: data.length - 1 }
}

function lineRead(data: Float32Array, mask: number, at: number) {
  const i = Math.floor(at)
  const t = at - i
  const a = data[(i - 1) & mask]!
  const b = data[i & mask]!
  const c = data[(i + 1) & mask]!
  const d = data[(i + 2) & mask]!
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

/** The place of a read head behind the write head, in samples. */
interface Head {
  /** Where the block starts, and how far each of its samples moves on. */
  time: number
  move: number
  /** The place that a jump left, which moves on as it did, and how much of the
   * new place is heard, 0 to 1. */
  left: number
  leaving: number
  heard: number
}

const createHead = (): Head => ({ time: 0, move: 0, left: 0, leaving: 0, heard: 1 })

/** Lead a head towards `goal` for one block of `n` samples, by the `share` of the
 * way that its pull gives for a block. That bends the pitch. A goal too far away
 * would take it past more than two samples at a time, up to 75 for a whole second:
 * a chirp, and above that a screech that folds back. Such a head jumps instead and
 * fades over from its old place, as the tape does for a new Start, see fadeRead.
 * While it fades it stays where it is, and the next goal is taken after that. A
 * goal that runs away is so followed from place to place, each at the true pitch.
 * A head that ran after it, as fast as the sound comes in, would hear it stand still.
 * The caller moves `time` on. `longest` is the most that the line holds. */
function steer(h: Head, goal: number, longest: number, pull: number, share: number, rate: number, n: number) {
  const reached = clamp(goal, 3, longest)
  if (!h.time) h.time = reached
  if (h.heard >= 1 && Math.abs(reached - h.time) > pull) {
    const fade = jumpFade * rate + n
    h.left = h.time
    h.leaving = clamp(h.move, (3 - h.left) / fade, (longest - h.left) / fade)
    h.time = reached
    h.heard = 0
  }
  // At 0.75 a head hears the sound two octaves down. It never gets nearer to a stop.
  h.move = h.heard < 1 ? 0 : clamp(((reached - h.time) * share) / n, -0.75, 0.75)
}

/** One sample of a head that fades over from its old place. `at` is its new one. */
function fadeRead(h: Head, data: Float32Array, mask: number, write: number, at: number, rate: number) {
  const old = lineRead(data, mask, write - h.left)
  const x = old + tapeFade(Math.min(1, h.heard)) * (lineRead(data, mask, at) - old)
  h.left += h.leaving
  h.heard += 1 / (jumpFade * rate)
  return x
}

/** Keeps a silent feedback path out of the range where a processor slows down. */
const whisper = 1e-18

/** Spin as the original has it: two delays without any dry sound. The left one
 * also feeds both inputs. */
function createDelays(p: Patch, rate: number) {
  // One second and 5 ms at most, plus room for the interpolation. Memory that
  // fits a processor's cache is a good part of the speed.
  const longest = (i: number) => Math.ceil((0.01 * laneMost(p, i) + 0.01) * rate)
  const longestL = longest(24),
    longestR = longest(25)
  const l = createLine(longestL),
    r = createLine(longestR)
  const headL = createHead(),
    headR = createHead()
  const pull = headPull(0.04, rate)
  const returning = createSlide()
  let write = 0
  return (v: Float64Array, { left, right }: Bus, n: number) => {
    // A new time is reached within 40 ms, so a moving fader bends the pitch.
    const share = 1 - Math.exp(-n / pull)
    steer(headL, (v[24]! + 0.005 * v[36]!) * rate, longestL, pull, share, rate, n)
    steer(headR, v[25]! * rate, longestR, pull, share, rate, n)
    slide(returning, 1.6 * v[37]! - 0.8, n)
    const jumpedL = headL.heard < 1,
      jumpedR = headR.heard < 1
    let timeL = headL.time,
      timeR = headR.time,
      back = returning.from
    for (let j = 0; j < n; j++) {
      back += returning.step
      const a = jumpedL
        ? fadeRead(headL, l.data, l.mask, write, write - timeL, rate)
        : lineRead(l.data, l.mask, write - timeL)
      const b = jumpedR
        ? fadeRead(headR, r.data, r.mask, write, write - timeR, rate)
        : lineRead(r.data, r.mask, write - timeR)
      timeL += headL.move
      timeR += headR.move
      l.data[write & l.mask] = left[j]! - back * a + whisper
      r.data[write & r.mask] = right[j]! - back * a + whisper
      write++
      left[j] = a
      right[j] = b
    }
    headL.time = timeL
    headR.time = timeR
  }
}

function createRings(p: Patch, rate: number) {
  const radians = (2 * Math.PI) / rate
  const intervals = ringIntervals[p.chord ?? 0] ?? ringIntervals[0]!
  const modes = intervals.map((semitones, i) => ({
    ratio: 2 ** (semitones / 12),
    pan: [0.5, 0.13, 0.87, 0.35][i]!,
    hz: 0,
    x: 0,
    y: 0,
    // What the mode is turned and shortened by in a sample: an angle, and the
    // same as a pair of numbers.
    goal: 0,
    angle: createSlide(),
    cos: 0,
    sin: 0,
  }))
  const fedL = new Float64Array(blockSize),
    fedR = new Float64Array(blockSize),
    chordL = new Float64Array(blockSize),
    chordR = new Float64Array(blockSize)
  const fading = createSlide(),
    striking = createSlide(),
    mixing = createSlide()
  let pitch = 0
  // With the fader down for good, nothing of the ring can be heard.
  const unused = !motionRate(p, 26) && !p.v26
  return (v: Float64Array, hz: number, { left, right }: Bus, n: number) => {
    if (unused) return
    if (pitch !== hz && hz > 0 && Number.isFinite(hz)) {
      // A new key bends the modes within 2 ms, like the strands. Turned at once,
      // a loud ring has a corner there that ticks.
      const near = pitch + (hz - pitch) * (1 - Math.exp(-n / (0.002 * rate)))
      pitch = pitch && Math.abs(near - hz) > 1e-4 * hz ? near : hz
    }
    if (!pitch) return
    // Time to fall 60 dB, per sample.
    const ringSeconds = 0.13 + 4.8 * v[27]! ** 2
    slide(fading, -6.908 / (rate * ringSeconds), n)
    const shorter = fading.step ? Math.exp(fading.step) : 1
    for (const mode of modes) {
      if (mode.hz === pitch) continue
      const first = !mode.hz
      mode.hz = pitch
      let freq = Math.min(pitch, rate * 4) * mode.ratio
      while (freq > rate * 0.46) freq *= 0.5
      mode.goal = radians * freq
      if (!first) continue
      mode.cos = Math.exp(fading.from) * Math.cos(mode.goal)
      mode.sin = Math.exp(fading.from) * Math.sin(mode.goal)
    }
    // Keep excitation per second independent of sample rate. Feed less
    // into longer rings so sustained notes can still bloom without swamping.
    slide(striking, 90 / (rate * Math.sqrt(ringSeconds)), n)
    let strike = striking.from
    for (let j = 0; j < n; j++) {
      strike += striking.step
      fedL[j] = strike * left[j]!
      fedR[j] = strike * right[j]!
    }
    chordL.fill(0)
    chordR.fill(0)
    for (const mode of modes) {
      const { pan } = mode
      let { x, y, cos, sin } = mode
      // On its way to a new key a mode turns a little more with each sample. A
      // straight line between the two pairs would cut across the circle, and a
      // long way across it the ring would lose up to 8 dB.
      slide(mode.angle, mode.goal, n)
      const moving = mode.angle.step !== 0 || fading.step !== 0
      const moreCos = moving ? shorter * Math.cos(mode.angle.step) : 1,
        moreSin = moving ? shorter * Math.sin(mode.angle.step) : 0
      for (let j = 0; j < n; j++) {
        if (moving) {
          const c = cos * moreCos - sin * moreSin
          sin = sin * moreCos + cos * moreSin
          cos = c
        }
        const l = fedL[j]!
        const turned = x * cos - y * sin + (l + (fedR[j]! - l) * pan)
        y = y * cos + x * sin
        x = turned
        chordL[j] = chordL[j]! + x * (1 - pan)
        chordR[j] = chordR[j]! + x * pan
      }
      mode.x = x
      mode.y = y
      mode.cos = cos
      mode.sin = sin
    }
    slide(mixing, v[26]!, n)
    let wet = mixing.from
    for (let j = 0; j < n; j++) {
      wet += mixing.step
      const l = left[j]!,
        r = right[j]!,
        a = chordL[j]!,
        b = chordR[j]!
      left[j] = l + wet * (a / (1 + 2 * Math.abs(a)) - 0.35 * l)
      right[j] = r + wet * (b / (1 + 2 * Math.abs(b)) - 0.35 * r)
    }
  }
}

function createCombs(p: Patch, rate: number) {
  const chord = combChords[p.chord! - ringNames.length]!
  // The lowest comb of the deepest chord needs half a second under a low root,
  // most need a few ms. Twice the time leaves room for the song's own pitch.
  const longest = Math.ceil(Math.min(longestComb, 2 / lowestComb(p)) * rate) + 8
  const shelf = 1 - Math.exp((-2 * Math.PI * noteHz(54)) / rate)
  const shelfCut = 1 - 10 ** (-0.2 / 20)
  const combs = chord.notes.map((note, i) => ({
    ...createLine(longest),
    ratio: 2 ** (note / 12 + (chord.cents ?? combCents)[i]! / 1200),
    sign: chord.hollow?.[i] ? -1 : 1,
    tone: combTones[i]!,
    goal: 0,
    g: 0,
    opening: createSlide(),
    head: createHead(),
    band: 0,
    low: 0,
    bass: 0,
  }))
  /** Set where the low-pass and the delay of every comb go. */
  function tune(hz: number, tone: number) {
    for (const s of combs) {
      let freq = hz * s.ratio
      while (freq > rate * 0.2) freq *= 0.5
      s.g = Math.tan(Math.PI * Math.min(noteHz(s.tone * tone) / rate, 0.45))
      // The low-pass delays the loop too. Take that off, or a dark comb is flat.
      const x = Math.tan((Math.PI * freq) / rate) / s.g
      const late = (Math.atan2(Math.SQRT2 * x, 1 - x * x) * rate) / (2 * Math.PI * freq)
      s.goal = rate / freq - late
    }
  }
  let tuned = 0,
    toned = -1
  const fedL = new Float64Array(blockSize),
    fedR = new Float64Array(blockSize),
    wetL = new Float64Array(blockSize),
    wetR = new Float64Array(blockSize)
  const unused = !motionRate(p, 26) && !p.v26
  const pull = headPull(0.01, rate)
  const holding = createSlide(),
    feeding = createSlide(),
    mixing = createSlide()
  let write = 0,
    turn = 0
  return (v: Float64Array, hz: number, { left, right }: Bus, n: number) => {
    if (unused) return
    wetL.fill(0)
    wetR.fill(0)
    slide(holding, combGain(v[27]!), n)
    // Equal loudness from a short to a long ring, for sound without a pitch.
    slide(feeding, 0.5 * Math.sqrt(1 - holding.to * holding.to), n)
    // Three combs hear the left side and three the right.
    let feed = feeding.from
    for (let j = 0; j < n; j++) {
      feed += feeding.step
      fedL[j] = feed * left[j]!
      fedR[j] = feed * right[j]!
    }
    turn = (turn + (combWobble.hz * n) / rate) % 1
    const wobble = combWobble.seconds * rate * Math.sin(2 * Math.PI * turn)
    if (tuned !== hz || toned !== v[38]!) {
      tuned = hz
      toned = v[38]!
      tune(tuned, toned)
    }
    const share = 1 - Math.exp(-n / pull)
    for (let c = 0; c < combs.length; c++) {
      const s = combs[c]!
      const fed = c & 1 ? fedR : fedL
      const wet = c & 1 ? wetR : wetL
      slide(s.opening, s.g, n)
      const { step: open } = s.opening
      let g = s.opening.from
      let norm = 1 / (1 + g * (g + Math.SQRT2))
      // A new pitch is reached within 10 ms.
      const { head } = s
      steer(head, s.goal + wobble, longest, pull, share, rate, n)
      const { data, mask } = s
      const backStep = s.sign * holding.step
      let back = s.sign * holding.from
      let { band: bandState, low: lowState, bass } = s
      let at = write - head.time
      const speed = 1 - head.move
      const jumped = head.heard < 1
      head.time += n * head.move
      for (let j = 0; j < n; j++) {
        back += backStep
        const x = jumped ? fadeRead(head, data, mask, write + j, at, rate) : lineRead(data, mask, at)
        if (open) {
          g += open
          norm = 1 / (1 + g * (g + Math.SQRT2))
        }
        const band = (bandState + g * (x - lowState)) * norm
        const y = lowState + g * band
        bandState = 2 * band - bandState
        lowState = 2 * y - lowState
        bass += shelf * (y - bass)
        const echo = y - shelfCut * bass
        data[(write + j) & mask] = fed[j]! + back * echo + whisper
        wet[j] = wet[j]! + echo
        at += speed
      }
      s.band = bandState
      s.low = lowState
      s.bass = bass
    }
    write += n
    slide(mixing, v[26]!, n)
    let mixed = mixing.from
    for (let j = 0; j < n; j++) {
      mixed += mixing.step
      const l = left[j]!,
        r = right[j]!,
        a = wetL[j]!,
        b = wetR[j]!
      left[j] = l + mixed * (a / (1 + 2 * Math.abs(a)) - l)
      right[j] = r + mixed * (b / (1 + 2 * Math.abs(b)) - r)
    }
  }
}

// With a nonzero scatter this delay is an all-pass diffuser.
function createPlate(rate: number) {
  const line = (ms: number) => new Float32Array(Math.round((rate * ms) / 1000) | 1)
  const scatterL = line(4.37),
    scatterR = line(6.11)
  const lineA = line(19.73),
    lineB = line(26.81),
    lineC = line(35.57),
    lineD = line(42.89)
  const damping = 1 - Math.exp(((-2 * Math.PI) / rate) * 4300)
  const glide = 1 - Math.exp(-600 / rate)
  let iL = 0,
    iR = 0,
    iA = 0,
    iB = 0,
    iC = 0,
    iD = 0
  let a = 0,
    b = 0,
    c = 0,
    d = 0
  let returnGain = 0
  const holding = createSlide(),
    mixing = createSlide()
  return (v: Float64Array, { left, right }: Bus, n: number) => {
    // Time to fall 60 dB, per mean room round trip.
    slide(holding, Math.exp((-6.908 * 0.03125) / (0.33 + 6.4 * v[29]! ** 2)), n)
    const gainTarget = 1.35 * Math.sqrt(1 - holding.to * holding.to)
    slide(mixing, v[28]!, n)
    let feedback = holding.from,
      mixed = mixing.from
    for (let j = 0; j < n; j++) {
      feedback += holding.step
      mixed += mixing.step
      const l = left[j]!,
        r = right[j]!
      // Reflect the four delayed signals across their common axis. The reflection
      // preserves energy, so the feedback sets decay independently of diffusion.
      const x = scatterL[iL]! - 0.65 * l
      scatterL[iL] = l + 0.65 * x
      const y = scatterR[iR]! + 0.61 * r
      scatterR[iR] = r - 0.61 * y
      const sum = (a + b + c + d) * 0.5
      const nextA = lineA[iA]!,
        nextB = lineB[iB]!,
        nextC = lineC[iC]!,
        nextD = lineD[iD]!
      lineA[iA] = x + feedback * (sum - a)
      lineB[iB] = y + feedback * (sum - b)
      lineC[iC] = -x + feedback * (sum - c)
      lineD[iD] = -y + feedback * (sum - d)
      a += damping * (nextA - a)
      b += damping * (nextB - b)
      c += damping * (nextC - c)
      d += damping * (nextD - d)
      if (++iL === scatterL.length) iL = 0
      if (++iR === scatterR.length) iR = 0
      if (++iA === lineA.length) iA = 0
      if (++iB === lineB.length) iB = 0
      if (++iC === lineC.length) iC = 0
      if (++iD === lineD.length) iD = 0
      returnGain += glide * (gainTarget - returnGain)
      const wet = returnGain * mixed * 0.5,
        dry = 1 - 0.62 * mixed
      left[j] = dry * l + wet * (a - b + c + d)
      right[j] = dry * r + wet * (a + b - c + d)
    }
  }
}

function createRoom(p: Patch, rate: number) {
  const { l: timesL, r: timesR, rt, g: scatter, cut, sway } = rooms[p.room! - 1]!
  const samples = (ms: number) => Math.round((rate * ms) / 1000)
  // Each shelf turns where half of its decibels are gone.
  const pole = (hz: number) => 1 - Math.exp((-2 * Math.PI * Math.min(hz, 0.4 * rate)) / rate)
  const high = 10 ** (cut[0] / 20),
    low = 10 ** (cut[1] / 20)
  const depth = (sway[1] * rate) / 1000
  const lowPole = pole(noteHz(60) / Math.sqrt(low))
  const side = (times: readonly number[], corner: number) => ({
    one: new Float32Array(samples(times[0]!)),
    two: new Float32Array(samples(times[1]!)),
    three: new Float32Array(samples(times[2]!)),
    i: 0,
    j: 0,
    k: 0,
    ...createLine(samples(times[3]!) + 2 * depth + 4),
    time: samples(times[3]!),
    ms: times[3]!,
    highPole: pole(noteHz(corner) * Math.sqrt(high)),
    bass: 0,
    body: 0,
  })
  const l = side(timesL, 112),
    r = side(timesR, 96)
  let write = 0,
    turn = 0,
    lastSway = 0
  let decay = -1,
    holdL = 0,
    holdR = 0,
    even = 0
  const holdingL = createSlide(),
    holdingR = createSlide(),
    wetting = createSlide(),
    drying = createSlide()
  /** Three diffusers, one after the other. */
  const spread = (s: typeof l, input: number) => {
    const a = s.one[s.i]! - scatter * input
    s.one[s.i] = input + scatter * a
    if (++s.i === s.one.length) s.i = 0
    const b = s.two[s.j]! - scatter * a
    s.two[s.j] = a + scatter * b
    if (++s.j === s.two.length) s.j = 0
    const c = s.three[s.k]! - scatter * b
    s.three[s.k] = b + scatter * c
    if (++s.k === s.three.length) s.k = 0
    return c
  }
  const dull = (s: typeof l, input: number) => {
    s.bass += lowPole * (input - s.bass)
    const x = input + (low - 1) * s.bass
    s.body += s.highPole * (x - s.body)
    return s.body + high * (x - s.body)
  }
  return (v: Float64Array, { left, right }: Bus, n: number) => {
    // Decay half way up is the room as the table has it, a quarter to four times.
    if (decay !== v[29]!) {
      decay = v[29]!
      const seconds = rt * 16 ** (decay - 0.5)
      holdL = 10 ** ((-3 * l.ms) / 1000 / seconds)
      holdR = 10 ** ((-3 * r.ms) / 1000 / seconds)
      // The shelves take part of what comes round, so a long room needs only half
      // of the correction for its feedback to sound as loud as the plate.
      even = 0.85 * (1 - holdL * holdR) ** 0.25
    }
    turn = (turn + (sway[0] * n) / rate) % 1
    const swayTo = depth * Math.sin(2 * Math.PI * turn)
    const move = (swayTo - lastSway) / n
    slide(holdingL, holdL, n)
    slide(holdingR, holdR, n)
    slide(wetting, even * v[28]!, n)
    slide(drying, 1 - 0.62 * v[28]!, n)
    let backL = holdingL.from,
      backR = holdingR.from,
      wet = wetting.from,
      dry = drying.from
    for (let j = 0; j < n; j++) {
      lastSway += move
      backL += holdingL.step
      backR += holdingR.step
      wet += wetting.step
      dry += drying.step
      const a = left[j]!,
        b = right[j]!
      const fromL = lineRead(l.data, l.mask, write - l.time - depth - lastSway)
      const fromR = lineRead(r.data, r.mask, write - r.time - depth + lastSway)
      const x = spread(l, a + backR * fromR + whisper),
        y = spread(r, b + backL * fromL + whisper)
      l.data[write & l.mask] = dull(l, x)
      r.data[write & r.mask] = dull(r, y)
      write++
      left[j] = dry * a + wet * x
      right[j] = dry * b + wet * y
    }
  }
}

/** Add the banks, or multiply them. The Blend fader moves between the two. */
function createBlend(p: Patch, rate: number) {
  const glide = 1 - Math.exp(-1 / (0.002 * rate))
  const byFader = p.blend === 5
  // In the original's units the fixed steps ring at 1.44. A strand plays at
  // 0.38 of full scale, and the product has that twice.
  const under = byFader ? p.under! / 100 : 1
  const product = byFader ? p.ringGain! / 100 / (0.38 * 0.38) : 10
  let ring = byFader ? -1 : p.blend! / 4
  return (v: Float64Array, a: Bus, b: Bus, out: Bus, n: number) => {
    const goal = byFader ? v[34]! : ring
    if (ring < 0) ring = goal
    const start = ring
    for (const side of ['left', 'right'] as const) {
      const x = a[side],
        y = b[side],
        mix = out[side]
      ring = start
      for (let j = 0; j < n; j++) {
        ring += (goal - ring) * glide
        // Written out so that a sum of zeros stays a positive zero.
        mix[j] = 0 + (1 - ring) * (x[j]! + under * y[j]!) + ring * product * x[j]! * y[j]!
      }
    }
  }
}

/** Takes out what stands still. Two banks at one pitch multiply to a constant,
 * and a drive bends a narrow pulse to one side. The guard at the end would turn
 * that into a steady push on the speaker. A 12 dB high-pass at 8 Hz costs 0.1 dB
 * at 20 Hz. */
function createBlock(rate: number) {
  const g = Math.tan((Math.PI * 8) / rate)
  const norm = 1 / (1 + g * (g + Math.SQRT2))
  const side = () => ({ band: 0, low: 0 })
  const l = side(),
    r = side()
  return (bus: Bus, n: number) => {
    for (const s of [l, r]) {
      const data = s === l ? bus.left : bus.right
      let { band: bandState, low: lowState } = s
      for (let j = 0; j < n; j++) {
        const x = data[j]!
        const high = (x - lowState - (g + Math.SQRT2) * bandState) * norm
        const band = bandState + g * high
        const low = lowState + g * band
        bandState = band + g * high
        lowState = low + g * band
        data[j] = high
      }
      s.band = bandState
      s.low = lowState
    }
  }
}

function renderAbyssal(p: Patch, f: AudioFrame) {
  const { rate, left, right } = f
  left.fill(0)
  right.fill(0)
  const size = Math.min(left.length, right.length)
  if (!size) return
  const stepSeconds = 15 / f.tempo
  const step = stepSeconds * rate
  const changes = p.mode ? keyChanges(f.notes, step) : []
  // A run that the host joins to itself holds several passes, and the last one
  // repeats. Each reads the faders from its own start, so all of them move like
  // the panel does.
  const starts = (f.open && f.starts) || [0]
  const pass = starts[1] ?? size
  rememberPass(p, f, starts.length)
  if ((p.mode && !changes.length) || !f.sources.length) return
  const drift = createDrift(p)
  const { octaves } = drift
  const banks = [0, 1].map(bank =>
    p[bank ? 'oscB' : 'oscA'] ? createOscillators(p, f, drift, bank) : createTakes(p, f, drift, bank),
  )
  const filters = [p.filtA!, p.filtB!].map(on => (on ? createBankFilter(rate) : undefined))
  // Below zero: with the Cutoff fader.
  const cutoffs = [p.filtA === 1 ? -1 : p.cutA! / 100, p.filtB === 1 ? -1 : p.cutB! / 100]
  const tape = createTape(p, f)
  const blend = createBlend(p, rate)
  const echo = createEcho(p, step)
  const tone = p.stage ? createHardTone(p, rate) : createSoftTone(rate)
  const delays = p.spin ? createDelays(p, rate) : undefined
  const pan = p.spin ? undefined : createPan(rate, stepSeconds)
  const chord = p.chord! >= ringNames.length ? createCombs(p, rate) : createRings(p, rate)
  const room = p.room ? createRoom(p, rate) : createPlate(rate)
  const tapeRoute = drift.route(...driftRoutes[p.tapeRoute!]!)
  const chordRoute = drift.route(...driftRoutes[p.chordRoute!]!)
  const transpose = 2 ** (p.lift! / 12)
  const side = p.wide! / 100
  const sampleMotion = compileMotion(p, p[soundRun.key] ? pass / step : 0)
  const block = createBlock(rate)
  const v = new Float64Array(laneCount)
  const a = createBus(),
    b = createBus(),
    mix = createBus()
  const attack = 1 - Math.exp(-420 / rate)
  const release = 1 - Math.exp(-54 / rate)
  const fade = Math.max(1, Math.min(Math.round(0.006 * rate), size / 3))
  const again = f.open ? !!f.starts : !!f.loop
  const fadeAt = (i: number) => (f.open ? 1 : Math.min(1, i / fade, (size - 1 - i) / fade))
  // Output moves within 2 ms like the other faders.
  const smooth = 1 - Math.exp(-1 / (0.002 * rate))
  let index = 0,
    level = 0,
    hz = 0,
    gain = -1,
    turn = 0
  let held: Hit | undefined
  // Until the first key the oscillators wait at its pitch.
  const early = changes.find(change => change.hit)?.hit
  let target = p.mode ? 0 : 1
  for (let i = 0; i < size; ) {
    if (changes[index]?.at === i) {
      held = changes[index]!.hit
      index++
      target = held ? held.velocity / 127 : 0
    }
    if (i === starts[turn + 1]) turn++
    // A key and a pass start a new block, so all is in place at once.
    const n = Math.min(
      blockSize - (i & (blockSize - 1)),
      size - i,
      (changes[index]?.at ?? size) - i,
      (starts[turn + 1] ?? size) - i,
    )
    const tick = i / step
    sampleMotion((i - starts[turn]!) / step, v)
    if (held || !hz || !p.mode) {
      const note = held ? keyPitch(held, tick) : early ? keyPitch(early, early.at) : p.key!
      hz = f.root * 2 ** ((clamp(note, 0, 127) - 69) / 12)
    }
    drift.follow(v, n / rate)
    const tapeHz = hz * 2 ** (tapeRoute[0] * octaves[0]! + tapeRoute[1] * octaves[1]!)
    const chordHz = hz * transpose * 2 ** (chordRoute[0] * octaves[0]! + chordRoute[1] * octaves[1]!)

    for (let bank = 0; bank < 2; bank++) {
      const bus = bank ? b : a
      bus.left.fill(0)
      bus.right.fill(0)
      banks[bank]?.(v, hz, n, bus)
      const cutoff = cutoffs[bank]! < 0 ? v[20]! : cutoffs[bank]!
      filters[bank]?.(noteHz(30 + 110 * cutoff), bus, n)
    }
    if (p.tapeIn) tape?.(v, tapeHz, n, a)
    blend(v, a, b, mix, n)
    if (!p.tapeIn) tape?.(v, tapeHz, n, mix)

    const mixL = mix.left,
      mixR = mix.right
    for (let j = 0; j < n; j++) {
      level += (target - level) * (target > level ? attack : release)
      mixL[j] = mixL[j]! * level
      mixR[j] = mixR[j]! * level
    }
    echo?.(mix, n)
    tone(v, mix, n)
    delays?.(v, mix, n)
    // The original has this switch too. Which of its two stored values means
    // which order is not known, and nothing here depends on it.
    if (!p.order) chord(v, chordHz, mix, n)
    pan?.(v, mix, n)
    room(v, mix, n)
    if (p.order) chord(v, chordHz, mix, n)
    block(mix, n)

    const loud = 2.6 * v[31]!
    if (gain < 0) gain = loud
    for (let j = 0; j < n; j++) {
      gain += (loud - gain) * smooth
      let l = mixL[j]!,
        r = mixR[j]!
      if (side !== 1) {
        const middle = 0.5 * (l + r)
        l = middle + side * (l - middle)
        r = middle + side * (r - middle)
      }
      const limit = Math.max(Math.abs(l), Math.abs(r)) * gain
      const at = i + j
      const ends = again ? 1 : fadeAt(at)
      const trim = (gain * ends) / Math.sqrt(1 + limit * limit)
      left[at] = l * trim
      right[at] = r * trim
    }
    i += n
  }
  if (again) for (const samples of [left, right]) finishRepeat(f, samples, seam, protectRepeat, fadeAt)
}

/** The device with its chain in TypeScript. */
export const reference: Device = { ...device, render: renderAbyssal }
