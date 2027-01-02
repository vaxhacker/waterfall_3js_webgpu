import { choiceMenu, keyButton, rowMenu } from '@waterfallmusic/sdk/choice'
import { finishRepeat } from '@waterfallmusic/sdk/devices/phasewell'
import { withAbyssal, type AbyssalKernel } from '@waterfallmusic/sdk/devices/abyssal-kernel'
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
import { playerNotes, slotKey, soundBars, soundRun } from '@waterfallmusic/sdk/devices/types'

const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(x, high))
const mod = (x: number, n: number) => ((x % n) + n) % n
/** Frequency of a MIDI note at A440. The ranges in the original's tables are notes. */
const noteHz = (note: number) => 440 * 2 ** ((note - 69) / 12)

// Choices use the rack's immutable takes. The measured roots describe the
// recordings at A440, independently of the song's playback reference.
const takes = [1, 2, 3, 9, 10, 11, 12, 16]
const takeNames = ['Koto', 'FM bass', 'Choir', 'Gong', 'Vocal pad', 'Liquid bass', 'Marble', 'Glass pad']
const rootKeys = [59.97, 36.03, 60, 73.24, 60.08, 36.07, 72.01, 51.16]
const ringNames = ['Fifth', 'Minor', 'Major', 'Suspended', 'Cluster']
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
  // The fifth page, Mix.
  'Level A',
  'Level B',
  'Blend',
  'Drv mix',
  'Fine',
  'Regen',
  'Tone',
  'Speed',
]
/** Where the fifth page rests: full level, no ring, all driven, equal delays
 * without feedback, open combs and a tape at full speed. */
const extraHome = [100, 100, 0, 100, 0, 50, 100, 100]
const laneCount = labels.length

/** What a fader does in the chosen mode. Oscillators have no recording to scan,
 * so that fader brings up their noise. The two delays take over the pan. */
function laneName(p: Patch, i: number) {
  if (i === 10 && p.oscA) return 'Noise A'
  if (i === 11 && p.oscB) return 'Noise B'
  if (i === 24 && p.spin) return 'Time L'
  if (i === 25 && p.spin) return 'Time R'
  return labels[i]!
}
/** True for a fader that nothing reads in the chosen mode. */
function laneIdle(p: Patch, i: number) {
  // Shape bends every wave but the sine, and the grains of a recording.
  if (i === 14) return !!p.oscA && !(p.w0! || p.w1! || p.w2! || p.w3!)
  if (i === 15) return !!p.oscB && !(p.w4! || p.w5! || p.w6! || p.w7!)
  // The hard tone path can mix its filter out. A bank may still follow Cutoff.
  if (i === 20) return filterOut(p) && p.filtA !== 1 && p.filtB !== 1
  if (i === 21) return filterOut(p)
  if (i === 34) return p.blend !== 5
  if (i === 36 || i === 37) return !p.spin
  return i === 38 && p.chord! < ringNames.length
}
/** The hard tone path, with none of its filter in the mix. */
const filterOut = (p: Patch) => !!p.stage && !p.fmix

function take(f: AudioFrame, index: number) {
  const id = 'pad-' + takes[index]
  return f.sources.find(s => s.id === id)
}

const blends = ['Sum', '25% ring', '50% ring', '75% ring', 'Ring', 'Fader']
const filterNames = ['Open', 'With Cutoff', 'Own cutoff']
const rangeNames = ['1 octave', '4 octaves, steps']
const stageNames = ['Soft', 'Hard']
const spinNames = ['Pan', 'Two delays']
const tapeNames = ['After', 'Inside']
const orderNames = ['Chord first', 'Room first']
const motionSpeeds = ['½×', '1×', '2×', '4×']
const echoTimes = ['Off', '1/16', '2/16', '3/16', '4/16', '5/16', '6/16', '7/16', '8/16']

/** Faders are read every 32 samples, 0.67 ms at 48 kHz. Every stage works
 * through one such block at a time. The sound itself is made in WebAssembly, see
 * abyssal-kernel.ts. A stage here works out what the faders mean, once a block,
 * and hands the block over. A bus is an address in the kernel's memory. It holds
 * the block as left, right, left, right. */
const blockSize = 32
type Stage = (v: Float64Array, bus: number, n: number) => void
const createBus = (k: AbyssalKernel, blocks = 1) =>
  k.reserve(blocks * blockSize * 2 * Float64Array.BYTES_PER_ELEMENT)
/** A delay line in the kernel's memory. */
const createLine = (k: AbyssalKernel, samples: number) => k.reserve(samples * Float32Array.BYTES_PER_ELEMENT)
/** A line of a power of two samples, read between them with a cubic. That takes
 * four in a row, so the first three are there once more after the end. */
function createRing(k: AbyssalKernel, samples: number) {
  const size = 2 ** Math.ceil(Math.log2(samples + 4))
  return { data: createLine(k, size + 3), mask: size - 1 }
}

/** Keep the result of `f` until what goes in has moved. Most faders rest, and a power
 * or a tangent in every block adds up. */
function resting(f: (x: number) => number) {
  let last = NaN,
    value = 0
  return (x: number) => {
    if (x !== last) {
      last = x
      value = f(x)
    }
    return value
  }
}

/** A ramp of the kernel, for what the host has to know itself: the step of one frame,
 * or where the block ends. It walks through the next `n` frames at the pace that gets
 * to `goal` in a whole block. */
interface Slide {
  from: number
  to: number
  /** What one frame adds. Zero at rest. */
  step: number
}
/** The first goal is where it starts. */
const createSlide = (): Slide => ({ from: NaN, to: NaN, step: 0 })
function slide(s: Slide, goal: number, n: number) {
  s.from = Number.isNaN(s.to) ? goal : s.to
  s.step = (goal - s.from) / blockSize
  s.to = n === blockSize ? goal : s.from + n * s.step
}

// How far each drift reaches a voice: not at all, in full, or the fine mode.
const driftOptions = [
  'Fixed',
  'Drift A',
  'Drift B',
  'A + B',
  'Fine A',
  'Fine B',
  'A + fine B',
  'Fine A + B',
  'Fine A + fine B',
]
const driftRoutes: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [2, 0],
  [0, 2],
  [1, 2],
  [2, 1],
  [2, 2],
]

/** Where a drift fader puts the pitch, in octaves. The smooth range covers one
 * octave either way, the other four in whole semitones. */
const driftAt = (steps: number, fader: number) => (steps ? Math.round(96 * fader - 48) / 12 : 2 * fader - 1)
/** What a route passes on. Fine covers one semitone either way. */
const driftShare = (steps: number, route: number) => (route === 2 ? (steps ? 1 / 48 : 1 / 12) : route)

/** Both drifts in octaves. The stepped range glides from one semitone to the next. */
function createDrift(p: Patch) {
  const steps = [p.rangeA!, p.rangeB!] as const
  // The original's glide knob runs up to half a second, with a cubic taper.
  const glide = [0.5 * (p.glideA! / 100) ** 3, 0.5 * (p.glideB! / 100) ** 3]
  const goal = [NaN, NaN]
  const now = [0, 0]
  const slope = [0, 0]
  const octaves = [0, 0]
  return {
    octaves,
    /** Turn a pair of routes into two factors for `octaves`. */
    route: (a: number, b: number) => [driftShare(steps[0], a), driftShare(steps[1], b)] as const,
    /** Call once a block, with the seconds since the last call. */
    follow(v: Float64Array, seconds: number) {
      for (let k = 0; k < 2; k++) {
        const next = driftAt(steps[k]!, v[8 + k]!)
        if (!steps[k]) {
          octaves[k] = next
          continue
        }
        if (next !== goal[k]) {
          if (Number.isNaN(goal[k]) || glide[k]! <= seconds) now[k] = next
          slope[k] = (next - now[k]!) / Math.max(glide[k]!, seconds, 1e-9)
          goal[k] = next
        }
        const moved = now[k]! + slope[k]! * seconds
        now[k] = slope[k]! > 0 ? Math.min(moved, next) : Math.max(moved, next)
        octaves[k] = now[k]!
      }
    },
  }
}
type Drift = ReturnType<typeof createDrift>

// Cross-feedback repeats move to the opposite side with each return.
// The two routes have independent memories within this render.
function createEcho(k: AbyssalKernel, p: Patch, step: number) {
  if (!p.echo) return
  const samples = Math.max(1, Math.round(step * p.echo))
  const ring = createLine(k, 2 * samples)
  const state = k.make('Echo', { ring, end: 8 * samples, feedback: p.returnGain! / 100 })
  return (bus: number, n: number) => k.stages.echo(state, bus, n)
}

// A curve has 16 points in g, or 64. Then g holds every fourth one and h the
// 48 between them, seven to a number at seven bits each. A bank of 40 faders
// needs 280 numbers for that instead of 1920. The 49th place marks a curve
// of 64. With zero there the curve has 16.
const packed = 7
const place = 128
function motionPoints(p: Patch, i: number) {
  return Math.floor((p['h' + i + '_6'] || 0) / place ** 6) ? 64 : 16
}
function motionPoint(p: Patch, i: number, k: number, points: number) {
  if (points === 16) return clamp(p['g' + i + '_' + (k & 15)] || 0, 0, 100)
  const at = k & 63
  if (!(at & 3)) return clamp(p['g' + i + '_' + (at >> 2)] || 0, 0, 100)
  const slot = at - (at >> 2) - 1
  const word = p['h' + i + '_' + Math.floor(slot / packed)] || 0
  return clamp(Math.floor(word / place ** (slot % packed)) % place, 0, 100)
}
const readMotion = (p: Patch, i: number) => {
  const points = motionPoints(p, i)
  return Array.from({ length: points }, (_, k) => motionPoint(p, i, k, points))
}
/** The settings that hold a curve of 16 or 64 whole numbers from 0 to 100. */
function storeMotion(i: number, curve: readonly number[]): Patch {
  const patch: Patch = {}
  const wide = curve.length === 64
  for (let k = 0; k < 16; k++) patch['g' + i + '_' + k] = curve[wide ? 4 * k : k]!
  const words = Array<number>(packed).fill(0)
  if (wide) {
    curve.forEach((value, k) => {
      const slot = k - (k >> 2) - 1
      if (k & 3) words[Math.floor(slot / packed)]! += value * place ** (slot % packed)
    })
    words[6]! += place ** 6
  }
  words.forEach((word, k) => {
    patch['h' + i + '_' + k] = word
  })
  return patch
}

/** The recorder can hold sixteen bars of up to 24 sixteenths each. */
const longestPass = 24 * 16
const passIn = (s: Face) => Math.min(longestPass, (16 * s.length) / (s.bars ?? 1))
/** The longest loop that can be stored: 16 bars at the 4× motion rate. */
const longestLoop = 4 * longestPass
/** Sixteenths of one turn at 1×. Zero holds the fader. */
function motionLength(p: Patch, i: number) {
  const length = clamp(Math.round(p['len' + i] || 0), 0, 64)
  return length && length + clamp(Math.round(p['more' + i] || 0), 0, longestLoop - 64)
}
/** `len` holds up to 64 sixteenths, and `more` what a longer loop adds. */
const storeLength = (i: number, length: number): Patch => ({
  ['len' + i]: Math.min(64, length),
  ['more' + i]: Math.max(0, length - 64),
})
/** Hold a fader. `more` keeps the length of its loop meanwhile. */
const pauseLoop = (p: Patch, i: number): Patch => {
  const length = motionLength(p, i)
  return { ['len' + i]: 0, ...(length && { ['more' + i]: length }) }
}
/** The length a loop has, or had when it was paused. A fader that never had one
 * gets 16 sixteenths. */
const loopLength = (p: Patch, i: number) =>
  motionLength(p, i) || clamp(Math.round(p['more' + i] || 0), 0, longestLoop) || 16

/** Points of the curve per sixteenth. */
function motionRate(p: Patch, i: number) {
  const length = motionLength(p, i)
  return length ? ((motionPoints(p, i) / 2) * 2 ** p.speed!) / length : 0
}
/** Sixteenths that one turn takes at the chosen motion rate. */
const motionTurn = (p: Patch, i: number) => (2 * motionLength(p, i)) / 2 ** p.speed!
/** A loop with 64 points or more than 64 sixteenths. */
const isLongLoop = (p: Patch, i: number) =>
  motionLength(p, i) > 64 || (motionLength(p, i) > 0 && motionPoints(p, i) === 64)

/** Repeats counts bars, but a gesture counts sixteenths. Take the shortest
 * offered run that holds the whole gesture, up to the song's 16 bars.
 * Restart starts over in every bar and cuts every loop but a long one. */
function motionBars(p: Patch, steps = 16) {
  let turn = steps * soundBars(p)
  for (let i = 0; i < laneCount; i++)
    if ((p[soundRun.key] || isLongLoop(p, i)) && !laneIdle(p, i)) turn = Math.max(turn, motionTurn(p, i))
  return Math.min(16, 2 ** Math.ceil(Math.log2(turn / steps)))
}

// The harmonic mean preserves a ramp. At a turn or a plateau the tangent is flat.
function motionSlope(left: number, right: number) {
  return left * right > 0 ? (2 * left * right) / (left + right) : 0
}

function motionSegment(p: Patch, i: number, k: number, points = motionPoints(p, i)) {
  const before = motionPoint(p, i, k - 1, points)
  const value = motionPoint(p, i, k, points)
  const next = motionPoint(p, i, k + 1, points)
  const after = motionPoint(p, i, k + 2, points)
  const delta = next - value
  const slope = motionSlope(value - before, delta)
  const end = motionSlope(delta, after - next)
  return { value, slope, quadratic: 3 * delta - 2 * slope - end, cubic: slope + end - 2 * delta }
}

function motionValue(segment: ReturnType<typeof motionSegment>, x: number) {
  const { value, slope, quadratic, cubic } = segment
  return clamp(value + x * (slope + x * (quadratic + x * cubic)), 0, 100)
}

/** Seconds over which the host blends the end of the repeating pass into the
 * end of the first one. Long enough to hide a change of phase or pitch. */
const seam = 0.25

/** How far a fader is on its way back at `tick`, 0 to 1. Every pass reads the
 * faders from its own start. A loop that does not fit the pass would jump there.
 * It glides back instead, over the last quarter of the pass or its last bar,
 * whichever is shorter, but never before it has been heard once in full.
 * The two drifts and the tape's pitch do jump, on the downbeat, because a slide
 * back would play a scale. */
function motionReturn(tick: number, pass: number, turns: number, i: number) {
  if (!pass || i === 8 || i === 9 || i === 17 || Math.abs(turns - Math.round(turns)) < 1e-4) return 0
  const from = Math.max(pass - Math.min(16, pass / 4), turns > 1 ? pass / turns : 0)
  const u = clamp((tick - from) / (pass - from))
  return u * u * (3 - 2 * u)
}

/** One fader in percent. `tick` counts from the start of the pass. `pass` is
 * the length of one that runs on into the next, or 0. */
function laneAt(p: Patch, i: number, tick: number, pass = 0): number {
  const rate = motionRate(p, i)
  if (!rate) return clamp(p['v' + i] || 0, 0, 100)
  const points = motionPoints(p, i)
  const at = (time: number) => {
    const phase = (time - p.from!) * rate
    const k = Math.floor(phase)
    return motionValue(motionSegment(p, i, k, points), phase - k)
  }
  const back = motionReturn(tick, pass, (pass * rate) / points, i)
  return back ? at(tick) + back * (at(tick - pass) - at(tick)) : at(tick)
}

/** The highest place a fader reaches. A curve never passes its points. */
const laneMost = (p: Patch, i: number) =>
  motionRate(p, i) ? Math.max(...readMotion(p, i)) : clamp(p['v' + i] || 0, 0, 100)

/** All faders, 0 to 1, and a function that moves them to a place in the pass. */
function compileMotion(p: Patch, pass: number) {
  const v = new Float64Array(laneCount)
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
      v[i] = clamp(p['v' + i] || 0, 0, 100) / 100
      continue
    }
    const points = motionPoints(p, i)
    const segments = Array.from({ length: points }, (_, k) => motionSegment(p, i, k, points))
    moving.push({ index: i, rate, mask: points - 1, turns: (pass * rate) / points, segments })
  }
  const from = p.from!
  const move = (tick: number) => {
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
  return { v, move }
}

// A holds open fifths and octaves. B adds a slow beat against A and a high ninth.
const strandIntervals = [1, 0.5, 1.5, 2, 1.002, 0.749, 1.998, 2.25]
const strandSpread = [-0.28, 0.18, 0.72, -0.85, 0.32, -0.52, -0.68, 0.86]
/** The same intervals in whole semitones. The recordings sit 0 to 4 cents off
 * them, and keep that offset when they are tuned to another semitone. */
const strandNotes = [0, -12, 7, 12, 0, -5, 12, 14]

/** Pitch of a strand against the root. */
function strandRatio(p: Patch, i: number): number {
  const semitones = p['s' + i]!,
    cents = p['f' + i]!
  if (p[i < 4 ? 'oscA' : 'oscB']) return 2 ** (semitones / 12 + cents / 1200)
  return strandIntervals[i]! * 2 ** ((semitones - strandNotes[i]!) / 12 + cents / 1200)
}

/** Lay a recording down in the kernel's memory, with room for a read past its end. */
function keep(k: AbyssalKernel, pcm: Float32Array) {
  const at = createLine(k, pcm.length + 4)
  k.f32.set(pcm, at >> 2)
  return at
}

// Half-rate copies suppress folded highs on upward shifts. Both grain heads
// keep their own resolution until they fade out, even across a pitch change.
function strandMaterial(k: AbyssalKernel, pcm: Float32Array) {
  return k.table('strand', pcm, () => {
    const places = [keep(k, pcm)]
    let input = pcm
    while (input.length >= 64) {
      const half = new Float32Array(input.length >> 1)
      for (let i = 1; i < half.length - 1; i++) {
        const j = i * 2
        half[i] = (input[j - 2]! + 4 * (input[j - 1]! + input[j + 1]!) + 6 * input[j]! + input[j + 2]!) / 16
      }
      places.push(keep(k, half))
      input = half
    }
    const levels = k.reserve(places.length * Int32Array.BYTES_PER_ELEMENT)
    k.i32.set(places, levels >> 2)
    // A short pluck can leave a long quiet tail. Keep the far end of Scan
    // on the ringing portion, with room for two successive half-windows.
    const limit = (pcm.length - 1) / 12
    let end = pcm.length - 1
    while (end > limit && Math.abs(pcm[end]!) < 0.06) end--
    const travel = clamp(end - limit, limit, 8 * limit)
    return { levels, count: places.length, limit, travel }
  })
}

// When a frame skips several samples, integrate over its source footprint.
// A prefix sum keeps even large upward shifts at constant cost per frame.
function tapeMaterial(k: AbyssalKernel, pcm: Float32Array) {
  return k.table('tape', pcm, () => {
    const data = keep(k, pcm)
    const sum = k.reserve((pcm.length + 2) * Float64Array.BYTES_PER_ELEMENT)
    const { f64 } = k
    let total = 0
    for (let i = 0; i < pcm.length; i++) {
      total += pcm[i]!
      f64[(sum >> 3) + i + 1] = total
    }
    return { data, sum }
  })
}

/** The recordings that a patch plays. Their tables stay for the next render, so
 * they come before all that this one needs for itself. */
function loadTakes(k: AbyssalKernel, p: Patch, f: AudioFrame) {
  for (const index of [p.oscA ? -1 : p.bankA!, p.oscB ? -1 : p.bankB!]) {
    const source = take(f, index)
    if (source && playable(source)) strandMaterial(k, source.left)
  }
  const tape = take(f, p.tape!)
  if (tape && playable(tape)) for (const side of [tape.left, tape.right]) tapeMaterial(k, side)
  if (p.oscA || p.oscB) sineTable(k)
}
const playable = (source: Source) => Math.min(source.left.length, source.right.length) >= 2 && source.rate > 0

/** A bank adds one block of its four strands to a bus. */
type Bank = (v: Float64Array, hz: number, bus: number, n: number) => void

function createTakes(
  k: AbyssalKernel,
  p: Patch,
  f: AudioFrame,
  drift: Drift,
  bank: number,
): Bank | undefined {
  const index = bank ? p.bankB! : p.bankA!
  const source = take(f, index)
  if (!source || !playable(source)) return
  const glide = 1 - Math.exp(-1 / (0.002 * f.rate))
  const { levels, count, limit, travel } = strandMaterial(k, source.left)
  const nativeHz = noteHz(rootKeys[index]!)
  const period = Math.min(limit, source.rate / nativeHz)
  const base = (2 ** (bank ? p.octB! : p.octA!) * source.rate) / (nativeHz * f.rate)
  const first = k.i32[levels >> 2]!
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
      ratio: base * strandRatio(p, i),
      left: 0,
      right: 0,
    }
  })
  // Two voices share a struct. Stagger the envelopes of the four, so that they do not
  // pulse together.
  const states = [0, 2].map(i =>
    k.make('Strands', {
      ...{ levels, count, limit, period, reserve: limit },
      duration: [f.rate * (0.88 + 0.08 * i), f.rate * (0.96 + 0.08 * i)],
      ...{ oldA: first, oldB: first, nextA: first, nextB: first },
      ...{ oldScale: 1, nextScale: 1, fade: 1 },
    }),
  )
  const { octaves } = drift
  return (v, hz, bus, n) => {
    for (const s of voices) {
      const bend = s.a * octaves[0]! + s.b * octaves[1]!
      if (s.hz !== hz || s.bend !== bend) {
        s.hz = hz
        s.bend = bend
        s.target = Math.min(limit / 8, hz * s.ratio * 2 ** bend)
      }
      const pan = v[12 + bank]! * strandSpread[s.i]!
      const gain = 0.38 * v[s.i]! * v[32 + bank]!
      s.left = gain * Math.sqrt(1 - pan)
      s.right = gain * Math.sqrt(1 + pan)
    }
    // Move by whole source periods to keep the fundamental in phase
    // during the crossfade. Scan changes only move a head at zero gain.
    const center = period * 0.5 + travel * v[10 + bank]!
    const shape = v[14 + bank]!
    for (let i = 0; i < 2; i++) {
      const { target, left, right } = voices[2 * i]!
      const b = voices[2 * i + 1]!
      k.stages.strands(
        states[i]!,
        bus,
        n,
        glide,
        target,
        b.target,
        left,
        b.left,
        right,
        b.right,
        shape,
        center,
      )
    }
  }
}

const waveNames = ['Sine', 'Tri to saw', 'Pulse', 'Two-way pulse']
const noiseNames = ['Noise', 'Random clicks', 'Even clicks']
/** One turn in 2048 straight lines is a sine to within -118 dB. */
const sine = Float32Array.from({ length: 2049 }, (_, i) => Math.sin((Math.PI * i) / 1024))
const sineTable = (k: AbyssalKernel) => k.table('sine', sine, () => keep(k, sine))

/** A full sine is 15 dB above the average of the eight recordings, over three
 * places of Scan each. With this the two kinds of bank swap at one loudness. */
const oscillatorLevel = 0.18

/** Four free oscillators and a noise source, as the original has in each bank.
 * Shape turns a triangle into a saw and narrows both pulses. */
function createOscillators(k: AbyssalKernel, p: Patch, f: AudioFrame, drift: Drift, bank: number): Bank {
  const glide = 1 - Math.exp(-1 / (0.002 * f.rate))
  const base = 2 ** (bank ? p.octB! : p.octA!) / f.rate
  const table = sineTable(k)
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
      ratio: base * strandRatio(p, i),
      // Start apart, so eight strands do not begin as one click.
      state: k.make('Voice', { kind: p['w' + i]!, phase: (0.13 + 0.31 * i) % 1 }),
    }
  })
  const noise = createNoise(k, p, f.rate, bank, glide)
  // What is left of a glide in pitch after a block.
  const remains = (1 - glide) ** blockSize
  const { octaves } = drift
  return (v, hz, bus, n) => {
    const shape = v[14 + bank]!
    const full = 0.38 * oscillatorLevel * v[32 + bank]!
    for (const s of voices) {
      const bend = s.a * octaves[0]! + s.b * octaves[1]!
      if (s.hz !== hz || s.bend !== bend) {
        s.hz = hz
        s.bend = bend
        s.target = Math.min(0.45, hz * s.ratio * 2 ** bend)
      }
      const pan = v[12 + bank]! * strandSpread[s.i]!
      const left = full * v[s.i]! * Math.sqrt(1 - pan),
        right = full * v[s.i]! * Math.sqrt(1 + pan)
      k.stages.oscillator(s.state, bus, n, table, glide, remains, s.target, left, right, shape)
    }
    // The noise fader is squared, the oscillators' faders are straight.
    noise(full * v[10 + bank]! ** 2, bus, n)
  }
}

/** Noise or clicks. */
function createNoise(k: AbyssalKernel, p: Patch, rate: number, bank: number, glide: number) {
  const source = bank ? p.hissB! : p.hissA!
  const colour = (bank ? p.toneB! : p.toneA!) / 100
  const state = k.make('Noise', { seed: 0x5eed + 977 * bank })
  // The original's ranges: noise under a gentle low-pass at note 30 to 140,
  // clicks at note -100 to 100, which is one in 40 seconds up to 2637 a second.
  const soft = 1 - Math.exp((-2 * Math.PI * Math.min(noteHz(30 + 110 * colour), 0.4 * rate)) / rate)
  const density = noteHz(200 * colour - 100) / rate
  // A click falls by 1/e in 0.2 ms, or it would hardly have a body.
  const decay = Math.exp(-1 / (0.0002 * rate))
  const random = source === 1 ? 1 : 0
  return (level: number, bus: number, n: number) => {
    if (source) k.stages.clicks(state, bus, n, glide, decay, density, random, level)
    else k.stages.noise(state, bus, n, glide, soft, level)
  }
}

/** A 12 dB low-pass without a peak, for a whole bank. */
function createBankFilter(k: AbyssalKernel, rate: number) {
  const state = k.make('Filter', {})
  let set = 0,
    target = 0
  return (hz: number, bus: number, n: number) => {
    if (set !== hz) {
      set = hz
      target = Math.tan(Math.PI * Math.min(0.45, hz / rate))
    }
    k.stages.filter(state, bus, n, target)
  }
}

/** The tape of a bank of its own: one recording between two places, with its own
 * pitch, direction and speed. */
function createTape(k: AbyssalKernel, p: Patch, f: AudioFrame): Bank | undefined {
  // With the fader down for good, nothing of it can be heard.
  if (!motionRate(p, 16) && !p.v16) return
  const source = take(f, p.tape!)
  if (!source || !playable(source)) return
  const { left, right, rate } = source
  const last = Math.min(left.length, right.length) - 1
  const l = tapeMaterial(k, left),
    r = tapeMaterial(k, right)
  const cycle = rate / noteHz(rootKeys[p.tape!]!)
  // With the Speed fader at rest the tape runs in the chosen direction. Once
  // it moves, the heads run forward and take their sign from the fader.
  const free = motionRate(p, 39) > 0 || p.v39 !== 100
  const reverse = p.rev ? -1 : 1
  const direction = free ? 1 : reverse
  const shortest = Math.min(last, Math.max(1, Math.round(rate * 0.06)))
  const state = k.make('Tape', {
    ...{ dataL: l.data, sumL: l.sum, dataR: r.data, sumR: r.sum },
    ...{ head: k.make('Head', {}), next: k.make('Head', {}) },
    ...{ free: free ? 1 : 0, direction, blend: 1, level: -1 },
    slew: 1 - Math.exp(-1000 / f.rate),
    fadeStep: 1 / (f.rate * 0.016),
  })

  let start = NaN,
    size = NaN
  // Keep each head at tape speed. Moving a boundary seeks a second head,
  // aligning to the nearest cycle of the recording before fading across.
  function trim(v: Float64Array) {
    if (start === v[18]! && size === v[19]!) return
    start = v[18]!
    size = v[19]!
    const lo = Math.round((last - shortest) * v[18]!)
    const span = shortest + Math.round((last - lo - shortest) * v[19]!)
    const head = k.get('Tape', state, 'head')
    const before = k.get('Head', head, 'span')
    if (k.get('Head', head, 'lo') === lo && before === span) return
    // A whole number of periods keeps the fundamental in phase at the seam.
    const long = span - Math.min(span * 0.25, rate * 0.022)
    const aligned = Math.round(long / cycle) * cycle
    const travel = aligned >= span * 0.5 && aligned <= span * 0.95 ? aligned : long
    const origin = direction > 0 ? lo : lo + span
    const seek = (h: number, phase: number) => {
      for (const [key, value] of Object.entries({ lo, hi: lo + span, origin, span, travel, phase }))
        k.set('Head', h, key as 'lo', value)
    }
    // A tape that can turn round starts past the part it plays only once.
    if (!before) return seek(head, free ? span - travel : 0)
    const now = k.get('Head', head, 'phase')
    let phase = (now / before) * span
    if (span >= cycle) {
      const match = now + direction * (k.get('Head', head, 'origin') - origin)
      phase += mod(match - phase + cycle / 2, cycle) - cycle / 2
    }
    if (phase < 0) phase += cycle
    if (phase > span) phase -= cycle
    if (free) phase = clamp(phase, span - travel, span)
    seek(k.get('Tape', state, 'next'), phase)
    k.set('Tape', state, 'blend', 0)
  }

  const octaves = resting(x => 2 ** (4 * x - 2))
  let alone = 1
  return (v, hz, bus, n) => {
    // The fader runs from full speed backwards, through a stop at half way.
    const pull = free ? reverse * (2 * v[39]! - 1) : 1
    let target = ((hz * cycle) / f.rate) * octaves(v[17]!)
    if (free) target *= pull
    if (alone) trim(v)
    // A resting tape would hold one sample as a steady push on the speaker.
    // Below 5% of full speed it fades out, like a head that sees no change.
    const loud = free ? v[16]! * Math.min(1, Math.abs(pull) * 20) : v[16]!
    alone = k.stages.tape(state, bus, n, target, loud)
  }
}

/** The soft tone path: a low-pass, two shelves and a soft drive. */
function createSoftTone(k: AbyssalKernel, rate: number): Stage {
  function pole(frequency: number) {
    const t = Math.tan((Math.PI * frequency) / rate)
    return t / (1 + t)
  }
  const low = pole(210)
  const high = pole(Math.min(3100, rate * 0.3))
  const glide = 1 - Math.exp(-600 / rate)
  const range = Math.min(18000, rate * 0.43) / 55
  // Smooth reciprocal shelves. Full cut and boost are 1/3 and 3 times unity.
  const shelf = (value: number) => (2 * value - 1) / (1.5 - value)
  const state = k.make('Tone', {})
  const cutoff = resting(x => Math.tan((Math.PI * 55 * range ** x) / rate))
  return (v, bus, n) => {
    const target = cutoff(v[20]!)
    const damping = 1.45 - 1.12 * v[21]!
    const open = clamp(1 - 10 * (1 - v[20]!)) * (1 - v[21]!)
    const bass = shelf(v[22]!),
      air = shelf(v[23]!)
    k.stages.soft(state, bus, n, glide, target, damping, open, low, high, bass, air, v[30]!, v[35]!)
  }
}

// Resonance in six even steps with straight lines between: how much of the
// band comes back, and the input gain that makes room for the peak.
const resonanceSteps = [0, 0.2, 0.3, 0.5, 0.77, 0.9, 0.998]
const resonanceRoom = [0.9, 0.9, 1, 0.9, 0.85, 0.77, 0.35]
function between(table: readonly number[], x: number) {
  const at = clamp(x) * (table.length - 1)
  const i = Math.min(Math.floor(at), table.length - 2)
  return table[i]! + (at - i) * (table[i + 1]! - table[i]!)
}

// The hard drive's top (2) and its slope at rest are in the reference. That it
// bends as a parabola in between, and so holds from 4 on, is inferred.

/** The original's tone path: a filter that turns from low-pass to high-pass
 * and mixes with the dry sound, a drive with a ceiling, then two shelves. */
function createHardTone(k: AbyssalKernel, p: Patch, rate: number): Stage {
  const glide = 1 - Math.exp(-600 / rate)
  const type = p.ftype! / 100,
    wet = p.fmix! / 100
  // Both shelves turn at note 79. Moving the pole by the root of the gain puts
  // half of the decibels there, for a cut as well as a boost.
  const pole = (gain: number) => {
    const t = Math.tan(Math.PI * Math.min((noteHz(79) * gain) / rate, 0.45))
    return t / (1 + t)
  }
  const state = k.make('Tone', {})
  const cutoff = resting(x => Math.tan(Math.PI * Math.min(noteHz(30 + 110 * x) / rate, 0.45)))
  const bassGain = resting(x => 10 ** ((36 * x - 18) / 20)),
    airGain = resting(x => 10 ** ((24 * x - 12) / 20))
  const bassPole = resting(gain => pole(1 / Math.sqrt(gain))),
    airPole = resting(gain => pole(Math.sqrt(gain)))
  // The poles follow where the gains get to, and the make-up follows the drive.
  const bassEnd = createSlide(),
    airEnd = createSlide(),
    pushEnd = createSlide()
  return (v, bus, n) => {
    const target = cutoff(v[20]!)
    // Q = 1 / (2 - 2 * resonance), 0.5 up to 250. This is 1 / Q.
    const damping = 2 - 2 * between(resonanceSteps, v[21]!)
    const room = between(resonanceRoom, v[21]!)
    const bass = bassGain(v[22]!),
      air = airGain(v[23]!)
    const push = (1 + 8 * v[30]!) ** 2
    slide(bassEnd, bass, n)
    slide(airEnd, air, n)
    slide(pushEnd, push, n)
    const low = bassPole(bassEnd.to),
      high = airPole(airEnd.to)
    const after = 0.5 * Math.max(0.33, 1 / pushEnd.to)
    const mixed = v[35]!
    k.stages.hard(
      state,
      bus,
      n,
      glide,
      target,
      damping,
      room,
      wet,
      type,
      push,
      after,
      mixed,
      low,
      high,
      bass,
      air,
    )
  }
}

/** The slow turn between left and right. */
function createPan(k: AbyssalKernel, rate: number, stepSeconds: number): Stage {
  // Spin spans 256 to 2 sixteenths per revolution when following transport.
  const speed = (2 * Math.PI) / rate / (256 * stepSeconds)
  const pace = resting(x => speed * 2 ** (7 * x))
  const state = k.make('Pan', {})
  let phase = 0
  return (v, bus, n) => {
    const advance = pace(v[24]!)
    k.stages.pan(state, bus, n, 0.97 * v[25]! * Math.sin(phase + blockSize * advance))
    phase = (phase + n * advance) % (2 * Math.PI)
  }
}

/** The fade after a jump of a delay, in seconds. */
const jumpFade = 0.02

/** The samples in which a head gets 63% closer to its goal. It is there, to 5%,
 * after three times as many: 40 ms for the two delays, 10 ms for the combs. */
const headPull = (seconds: number, rate: number) => (seconds * rate) / 3
/** Two heads that read from a pair of delay lines. They reach a new goal within
 * `seconds`, or jump if it is too far, see steer in kernel.txt. `longest` is the most
 * that each line holds, in frames. */
function createHeads(
  k: AbyssalKernel,
  longest: number | readonly [number, number],
  seconds: number,
  rate: number,
) {
  return k.make('Heads', { heard: 1, longest, pull: headPull(seconds, rate), fade: jumpFade * rate })
}
/** The part of the way to its goal that a head covers in a block of n frames. */
function createPull(seconds: number, rate: number) {
  const part = (n: number) => 1 - Math.exp(-n / headPull(seconds, rate))
  const whole = part(blockSize)
  return (n: number) => (n === blockSize ? whole : part(n))
}

/** Spin as the original has it: two delays without any dry sound. The left one
 * also feeds both inputs. */
function createDelays(k: AbyssalKernel, p: Patch, rate: number): Stage {
  // One second and 5 ms at most, plus room for the interpolation. Memory that
  // fits a processor's cache is a good part of the speed.
  const longest = (i: number) => Math.ceil((0.01 * laneMost(p, i) + 0.01) * rate)
  const longestL = longest(24),
    longestR = longest(25)
  const l = createRing(k, longestL),
    r = createRing(k, longestR)
  const state = k.make('Delays', { dataL: l.data, dataR: r.data, maskL: l.mask, maskR: r.mask })
  // A new time is reached within 40 ms, so a moving fader bends the pitch.
  const heads = createHeads(k, [longestL, longestR], 0.04, rate)
  const pull = createPull(0.04, rate)
  const ahead = createBus(k)
  return (v, bus, n) => {
    const goalL = (v[24]! + 0.005 * v[36]!) * rate
    const goalR = v[25]! * rate
    k.stages.delays(state, heads, bus, ahead, n, goalL, goalR, pull(n), 1.6 * v[37]! - 0.8)
  }
}

/** Four damped complex rotations. Retuning preserves the energy in each mode. */
const ringIntervals = [
  [0, 7, 12, 19],
  [0, 3, 7, 12],
  [0, 4, 7, 12],
  [0, 5, 7, 12],
  [0, 1, 2, 7],
]
type Chord = (v: Float64Array, hz: number, bus: number, n: number) => void
function createRings(k: AbyssalKernel, p: Patch, rate: number): Chord {
  const radians = (2 * Math.PI) / rate
  const ratios = (ringIntervals[p.chord ?? 0] ?? ringIntervals[0]!).map(semitones => 2 ** (semitones / 12))
  const pans = [0.5, 0.13, 0.87, 0.35]
  // Two modes share a struct. one and two are their levels left and right.
  const states = [0, 2].map(i => {
    const [a, b] = [pans[i]!, pans[i + 1]!]
    return k.make('Modes', { pan: [a, b], one: [1 - a, a], two: [1 - b, b] })
  })
  const ring = k.make('Ring', {})
  // Seconds to fall 60 dB.
  const seconds = (x: number) => 0.13 + 4.8 * x ** 2
  const fade = resting(x => -6.908 / (rate * seconds(x)))
  // The logarithm of what is left, and the angle by which each mode turns in a sample.
  const fading = createSlide()
  const angles = ratios.map(createSlide)
  const goals = ratios.map(() => 0)
  // Keep excitation per second independent of sample rate. Feed less
  // into longer rings so sustained notes can still bloom without swamping.
  const struck = resting(x => 90 / (rate * Math.sqrt(seconds(x))))
  let pitch = 0,
    turned = 0
  /** Write what shortens the modes to `radius` and turns each by its angle. */
  function turn(cos: 'cos' | 'moreCos', sin: 'sin' | 'moreSin', radius: number, by: readonly number[]) {
    for (const [i, state] of states.entries()) {
      const [a, b] = [by[2 * i]!, by[2 * i + 1]!]
      k.set('Modes', state, cos, [radius * Math.cos(a), radius * Math.cos(b)])
      k.set('Modes', state, sin, [radius * Math.sin(a), radius * Math.sin(b)])
    }
  }
  // With the fader down for good, nothing of the ring can be heard.
  const unused = !motionRate(p, 26) && !p.v26
  return (v, hz, bus, n) => {
    if (unused) return
    if (pitch !== hz && hz > 0 && Number.isFinite(hz)) {
      // A new key bends the modes within 2 ms, like the strands. Turned at once,
      // a loud ring has a corner there that ticks.
      const near = pitch + (hz - pitch) * (1 - Math.exp(-n / (0.002 * rate)))
      pitch = pitch && Math.abs(near - hz) > 1e-4 * hz ? near : hz
    }
    if (!pitch) return
    slide(fading, fade(v[27]!), n)
    if (turned !== pitch) {
      for (const [i, ratio] of ratios.entries()) {
        let freq = Math.min(pitch, rate * 4) * ratio
        while (freq > rate * 0.46) freq *= 0.5
        goals[i] = radians * freq
      }
      if (!turned) turn('cos', 'sin', Math.exp(fading.from), goals)
      turned = pitch
    }
    for (const [i, angle] of angles.entries()) slide(angle, goals[i]!, n)
    const moving = fading.step !== 0 || angles.some(({ step }) => step !== 0)
    if (moving) {
      const steps = angles.map(({ step }) => step)
      turn('moreCos', 'moreSin', Math.exp(fading.step), steps)
    }
    k.stages.rings(states[0]!, states[1]!, ring, bus, n, moving ? 1 : 0, struck(v[27]!), v[26]!)
  }
}

// Six tuned combs, written for this device. Semitones from the root, in cents
// where a chord needs its own tuning. A comb with a hollow mark turns its signal
// round, sounds an octave lower and keeps only the odd partials.
interface CombChord {
  name: string
  notes: readonly number[]
  hollow?: readonly number[]
  cents?: readonly number[]
}
const combChords: readonly CombChord[] = [
  { name: 'Minor 11', notes: [0, 3, 7, 10, 14, 17] },
  { name: 'Major 9', notes: [0, 7, 11, 14, 16, 23] },
  { name: 'Six nine', notes: [0, 7, 12, 16, 21, 26] },
  { name: 'Dominant 13', notes: [0, 4, 10, 14, 16, 21] },
  { name: 'Fourths', notes: [0, 5, 10, 15, 20, 25] },
  { name: 'Fifths', notes: [0, 7, 14, 21, 28, 35] },
  { name: 'Suspended', notes: [0, 5, 7, 12, 17, 19] },
  { name: 'Diminished', notes: [0, 3, 6, 9, 12, 15] },
  { name: 'Augmented', notes: [0, 4, 8, 12, 16, 20] },
  { name: 'Deep steps', notes: [-48, -43, -38, -33, -29, -24] },
  { name: 'Below and above', notes: [-24, 0, -17, 7, -12, 12] },
  { name: 'Whole tones', notes: [0, 2, 4, 6, 8, 10] },
  { name: 'Octaves', notes: [-24, -12, 0, 12, 24, 36] },
  { name: 'Unison', notes: [0, 0, 0, 0, 0, 0], cents: [-15, 9, -3, 15, -9, 3] },
  { name: 'Pentatonic', notes: [0, 2, 4, 7, 9, 12] },
  // Partials one to six of a string. Five and six are not at their place on a keyboard.
  { name: 'Overtones', notes: [0, 12, 19, 24, 28, 31], cents: [0, 0, 2, 0, -14, 2] },
  { name: 'Hollow octaves', notes: [0, 12, 24, 0, 12, 24], hollow: [1, 1, 1, 1, 1, 1] },
  { name: 'Hollow minor', notes: [0, 7, 15, 12, 19, 27], hollow: [1, 1, 1, 1, 1, 1] },
  { name: 'Half hollow', notes: [0, 0, 7, 7, 12, 12], hollow: [1, 0, 1, 0, 1, 0] },
  { name: 'Cluster', notes: [0, 1, 2, 3, 4, 5] },
]
const chordNames = [...ringNames, ...combChords.map(c => 'Comb · ' + c.name)]
/** A few cents between combs keep a chord from freezing into one waveform. */
const combCents = [0, 4, -3, 6, -5, 3]
/** The note of the low-pass inside each comb with Tone fully open. The two sides
 * differ a little, so that a long ring moves between them as it darkens. */
const combTones = [128, 124, 126, 122, 124, 120]
/** All combs breathe together: 6 Hz, 0.02 ms, about a cent. */
const combWobble = { hz: 6, seconds: 0.00002 }

/** Loop gain of a comb. The knob is nearly linear to its middle, then opens
 * the last fractions. A comb at C3 rings 0.36 s half way up, 1.5 s at 0.6 and
 * 2 s at 1. Higher notes, which the shelf in the loop spares, ring longer. */
function combGain(x: number) {
  const y = 0.988 * between([0, 0.1, 0.6, 0.98, 0.99, 1], x)
  return 1 - (1 - y) * 10 ** ((-7 * y) / 20)
}

/** The lowest pitch a comb can get, at A440. Any key may come in Keys mode. */
function lowestComb(p: Patch) {
  const [viaA, viaB] = driftRoutes[p.chordRoute!]!
  const span = (steps: number, route: number) => (steps ? 48 : 12) * driftShare(steps, route)
  const reach = span(p.rangeA!, viaA) + span(p.rangeB!, viaB)
  const { notes } = combChords[p.chord! - ringNames.length]!
  return noteHz((p.mode ? 0 : p.key!) + p.lift! - reach) * 2 ** (Math.min(...notes) / 12)
}
/** Seconds that a comb can hold at most. */
const longestComb = 0.6

function createCombs(k: AbyssalKernel, p: Patch, rate: number): Chord {
  const chord = combChords[p.chord! - ringNames.length]!
  // The lowest comb of the deepest chord needs half a second under a low root,
  // most need a few ms. Twice the time leaves room for the song's own pitch.
  const longest = Math.ceil(Math.min(longestComb, 2 / lowestComb(p)) * rate) + 8
  const combs = chord.notes.map((note, i) => ({
    ...createRing(k, longest),
    ratio: 2 ** (note / 12 + (chord.cents ?? combCents)[i]! / 1200),
    sign: chord.hollow?.[i] ? -1 : 1,
    cut: resting(tone => Math.tan(Math.PI * Math.min(noteHz(combTones[i]! * tone) / rate, 0.45))),
  }))
  // Two combs share a struct, the first one plays left and the second one right.
  const pairs = [0, 2, 4].map(i => {
    const [l, r] = [combs[i]!, combs[i + 1]!]
    const state = k.make('Combs', { dataL: l.data, dataR: r.data, sign: [l.sign, r.sign] })
    return { l, r, state, places: (['cut', 'goal'] as const).map(key => k.place('Combs', state, key)) }
  })
  // A new pitch is reached within 10 ms.
  const heads = pairs.map(() => createHeads(k, longest, 0.01, rate))
  const pull = createPull(0.01, rate)
  const state = k.make('Chord', {
    mask: combs[0]!.mask,
    shelf: 1 - Math.exp((-2 * Math.PI * noteHz(54)) / rate),
    shelfCut: 1 - 10 ** (-0.2 / 20),
  })
  const ahead = createBus(k, 3)
  /** The low-pass and the delay of one comb. */
  function tune(s: (typeof combs)[number], hz: number, tone: number) {
    let freq = hz * s.ratio
    while (freq > rate * 0.2) freq *= 0.5
    const g = s.cut(tone)
    // The low-pass delays the loop too. Take that off, or a dark comb is flat.
    const x = Math.tan((Math.PI * freq) / rate) / g
    const late = (Math.atan2(Math.SQRT2 * x, 1 - x * x) * rate) / (2 * Math.PI * freq)
    return [g, rate / freq - late] as const
  }
  let tuned = 0,
    toned = -1
  const unused = !motionRate(p, 26) && !p.v26
  let turn = 0
  const held = resting(combGain)
  const loopEnd = createSlide()
  return (v, hz, bus, n) => {
    if (unused) return
    const loop = held(v[27]!)
    slide(loopEnd, loop, n)
    // Equal loudness from a short to a long ring, for sound without a pitch.
    const feed = 0.5 * Math.sqrt(1 - loopEnd.to * loopEnd.to)
    turn = (turn + (combWobble.hz * n) / rate) % 1
    const wobble = combWobble.seconds * rate * Math.sin(2 * Math.PI * turn)
    if (tuned !== hz || toned !== v[38]!) {
      tuned = hz
      toned = v[38]!
      for (const { l, r, places } of pairs) {
        const a = tune(l, tuned, toned),
          b = tune(r, tuned, toned)
        for (let i = 0; i < 2; i++) {
          k.f64[places[i]!] = a[i]!
          k.f64[places[i]! + 1] = b[i]!
        }
      }
    }
    k.stages.combs(pairs[0]!.state, heads[0]!, state, bus, ahead, n, loop, feed, wobble, pull(n), v[26]!)
  }
}

const roomNames = ['Plate', 'Booth', 'Cabin', 'Chamber', 'Cavern', 'Nave', 'Abyss']

/** Delay lines of so many frames, one after the other. */
function createLines(k: AbyssalKernel, lengths: readonly number[]) {
  const lines = lengths.map(length => ({ data: createLine(k, length), end: 4 * length }))
  return lines.map(line => k.make('Line', line))[0]!
}

/** Two all-pass diffusers and four lines that feed one another. */
function createPlate(k: AbyssalKernel, rate: number): Stage {
  const lines = createLines(
    k,
    [4.37, 6.11, 19.73, 26.81, 35.57, 42.89].map(ms => Math.round((rate * ms) / 1000) | 1),
  )
  const state = k.make('Plate', {})
  const damping = 1 - Math.exp(((-2 * Math.PI) / rate) * 4300)
  const glide = 1 - Math.exp(-600 / rate)
  // Time to fall 60 dB, per mean room round trip.
  const held = resting(x => Math.exp((-6.908 * 0.03125) / (0.33 + 6.4 * x ** 2)))
  const feedbackEnd = createSlide()
  return (v, bus, n) => {
    const feedback = held(v[29]!)
    slide(feedbackEnd, feedback, n)
    const gain = 1.35 * Math.sqrt(1 - feedbackEnd.to * feedbackEnd.to)
    k.stages.plate(state, lines, bus, n, feedback, damping, glide, gain, v[28]!)
  }
}

/** Six rooms of our own, small to vast. Each side has three all-pass delays and
 * a line that feeds the other side. The times are near primes, so that no two
 * echoes meet. l, r and sway[1] in ms, rt in seconds, cuts in dB a trip, sway[0] in Hz. */
const rooms = [
  {
    l: [9.1, 13.7, 19.3, 29.9],
    r: [10.3, 14.9, 20.9, 31.7],
    rt: 0.2,
    g: 0.5,
    cut: [-12, -15],
    sway: [1.1, 0.6],
  },
  {
    l: [21.1, 29.3, 41.9, 61.7],
    r: [23.3, 31.1, 44.3, 65.3],
    rt: 0.9,
    g: 0.55,
    cut: [-9, -14],
    sway: [0.9, 0.7],
  },
  {
    l: [43.1, 59.3, 83.9, 127],
    r: [46.1, 64.7, 89.3, 137],
    rt: 1.8,
    g: 0.6,
    cut: [-6, -9],
    sway: [0.4, 0.9],
  },
  {
    l: [34.7, 47.9, 67.3, 97.3],
    r: [37.9, 52.1, 71.9, 104],
    rt: 9,
    g: 0.58,
    cut: [-3.5, -9],
    sway: [0.7, 0.9],
  },
  { l: [61.3, 83.3, 113, 163], r: [67.9, 89.9, 127, 179], rt: 3.6, g: 0.62, cut: [-7, -5], sway: [0.6, 1.2] },
  { l: [79.3, 109, 151, 211], r: [86.9, 118, 163, 227], rt: 18, g: 0.64, cut: [-8, -5], sway: [0.3, 1.4] },
] as const

function createRoom(k: AbyssalKernel, p: Patch, rate: number): Stage {
  const { l, r, rt, g: scatter, cut, sway } = rooms[p.room! - 1]!
  const samples = (ms: number) => Math.round((rate * ms) / 1000)
  // Each shelf turns where half of its decibels are gone.
  const pole = (hz: number) => 1 - Math.exp((-2 * Math.PI * Math.min(hz, 0.4 * rate)) / rate)
  const high = 10 ** (cut[0] / 20),
    low = 10 ** (cut[1] / 20)
  const depth = (sway[1] * rate) / 1000
  const lines = createLines(
    k,
    [0, 1, 2].flatMap(i => [samples(l[i]!), samples(r[i]!)]),
  )
  const ahead = createBus(k)
  const ring = (ms: number) => createRing(k, samples(ms) + 2 * depth + 4)
  const ringL = ring(l[3]),
    ringR = ring(r[3])
  const highPole = (corner: number) => pole(noteHz(corner) * Math.sqrt(high))
  const state = k.make('Room', {
    ...{ dataL: ringL.data, maskL: ringL.mask, dataR: ringR.data, maskR: ringR.mask },
    ...{ depth, scatter, lowGain: low - 1, highGain: high },
    time: [samples(l[3]), samples(r[3])],
    lowPole: pole(noteHz(60) / Math.sqrt(low)),
    highPole: [highPole(112), highPole(96)],
  })
  let turn = 0
  let decay = -1,
    backL = 0,
    backR = 0,
    even = 0
  return (v, bus, n) => {
    // Decay half way up is the room as the table has it, a quarter to four times.
    if (decay !== v[29]!) {
      decay = v[29]!
      const seconds = rt * 16 ** (decay - 0.5)
      backL = 10 ** ((-3 * l[3]) / 1000 / seconds)
      backR = 10 ** ((-3 * r[3]) / 1000 / seconds)
      // The shelves take part of what comes round, so a long room needs only half
      // of the correction for its feedback to sound as loud as the plate.
      even = 0.85 * (1 - backL * backR) ** 0.25
    }
    turn = (turn + (sway[0] * n) / rate) % 1
    const swayTo = depth * Math.sin(2 * Math.PI * turn)
    k.stages.room(state, lines, bus, ahead, n, backL, backR, swayTo, even * v[28]!, 1 - 0.62 * v[28]!)
  }
}

// The last held key wins. Releasing it uncovers a still-held key. Build
// the list once so the sample loop never searches a score or allocates.
// A key that goes up under a newer one changes nothing and is left out: each
// change starts a block and reads the faders there, so a fast one would jump.
function keyChanges(notes: readonly Hit[], step: number) {
  const order = notes
    .filter(h => h.length > 0 && h.velocity > 0 && h.at >= 0 && Number.isFinite(h.note))
    .slice()
    .sort((a, b) => a.at - b.at)
  const keys = order.map(hit => ({
    hit,
    on: Math.round(hit.at * step),
    off: Math.round((hit.at + hit.length) * step),
  }))
  const frames = new Set<number>()
  for (const { on, off } of keys) {
    frames.add(on)
    frames.add(off)
  }
  // Two passes of 16 busy bars hold thousands of notes. Look only at the
  // few that are down.
  let down: typeof keys = []
  let next = 0
  return [...frames]
    .sort((a, b) => a - b)
    .map(at => {
      down = down.filter(key => key.off > at)
      while (keys[next] && keys[next]!.on <= at) {
        if (keys[next]!.off > at) down.push(keys[next]!)
        next++
      }
      return { at, hit: down.at(-1)?.hit }
    })
    .filter(({ hit }, i, all) => hit !== all[i - 1]?.hit)
}

function keyPitch(h: Hit, tick: number) {
  const bend = h.curves?.bend
  if (!bend?.length) return h.note + (h.bend ?? 0)
  const phase = clamp((tick - h.at) / h.length) * (bend.length - 1)
  const start = Math.floor(phase)
  const a = bend[start]!
  return h.note + a + (phase - start) * (bend[Math.ceil(phase)]! - a)
}

/** Add the banks, or multiply them. The Blend fader moves between the two. */
function createBlend(k: AbyssalKernel, p: Patch, rate: number) {
  const glide = 1 - Math.exp(-1 / (0.002 * rate))
  const byFader = p.blend === 5
  // In the original's units the fixed steps ring at 1.44. A strand plays at
  // 0.38 of full scale, and the product has that twice.
  const under = byFader ? p.under! / 100 : 1
  const product = byFader ? p.ringGain! / 100 / (0.38 * 0.38) : 10
  const fixed = p.blend! / 4
  const state = k.make('Blend', { ring: fixed })
  let running = !byFader
  return (v: Float64Array, a: number, b: number, out: number, n: number) => {
    const goal = byFader ? v[34]! : fixed
    if (!running) k.set('Blend', state, 'ring', goal)
    running = true
    k.stages.blend(state, a, b, out, n, goal, glide, under, product)
  }
}

/** Takes out what stands still. Two banks at one pitch multiply to a constant,
 * and a drive bends a narrow pulse to one side. The guard at the end would turn
 * that into a steady push on the speaker. A 12 dB high-pass at 8 Hz costs 0.1 dB
 * at 20 Hz. */
function createBlock(k: AbyssalKernel, rate: number) {
  const g = Math.tan((Math.PI * 8) / rate)
  const state = k.make('Block', { g, norm: 1 / (1 + g * (g + Math.SQRT2)) })
  return (bus: number, n: number) => k.stages.block(state, bus, n)
}

/** The level of a key, which swells and falls with it. */
function createSwell(k: AbyssalKernel, rate: number) {
  const state = k.make('Level', {})
  const attack = 1 - Math.exp(-420 / rate)
  const release = 1 - Math.exp(-54 / rate)
  return (target: number, bus: number, n: number) => k.stages.swell(state, bus, n, target, attack, release)
}

/** Width, level and the limiter. The sound leaves the kernel here. Many blocks
 * share one trip, because each costs a little. `fade` is the length in frames of
 * the fade at both ends of a run that the host does not join, or 0. */
function createOutput(
  k: AbyssalKernel,
  p: Patch,
  { rate, left, right }: AudioFrame,
  size: number,
  fade: number,
) {
  const most = 128 * blockSize
  const out = createLine(k, 2 * most)
  const outR = out + 4 * most
  const state = k.make('Output', {
    ...{ side: p.wide! / 100, fade, last: size - 1 },
    // Output moves within 2 ms like the other faders.
    glide: 1 - Math.exp(-1 / (0.002 * rate)),
  })
  let start = 0,
    filled = 0
  return (v: Float64Array, bus: number, n: number) => {
    const loud = 2.6 * v[31]!
    if (!start && !filled) k.set('Output', state, 'gain', loud)
    k.stages.output(state, bus, n, out + 4 * filled, outR + 4 * filled, loud, start + filled)
    filled += n
    if (filled + blockSize <= most && start + filled < size) return
    left.set(k.f32.subarray(out >> 2, (out >> 2) + filled), start)
    right.set(k.f32.subarray(outR >> 2, (outR >> 2) + filled), start)
    start += filled
    filled = 0
  }
}

/** Seconds until a run has all its sound. The two delays let nothing past them,
 * so a short bar would repeat their silence. The left one reaches 5 ms further.
 * A chord of combs starts late too, after one turn of its lowest one, and the
 * filters need a fifth of a second to come to rest. The echo comes after all. */
function abyssalWait(p: Patch, { tempo }: Score) {
  const delays = p.spin ? 0.01 * Math.max(laneMost(p, 24) + 0.005 * laneMost(p, 36), laneMost(p, 25)) : 0
  const combs = p.chord! >= ringNames.length && laneMost(p, 26) ? Math.min(longestComb, 1 / lowestComb(p)) : 0
  const echo = (p.echo! * 15) / tempo
  return delays + combs + echo + 0.2
}

// The stereo limiter has already set the level. Only round the last 1%
// of headroom in case the join or the DC correction lifts a peak.
function protectRepeat(x: number) {
  const excess = Math.abs(x) - 0.99
  return excess <= 0 ? x : Math.sign(x) * (1 - 0.01 / (1 + 100 * excess))
}

function renderAbyssal(p: Patch, f: AudioFrame) {
  const { rate, left, right } = f
  left.fill(0)
  right.fill(0)
  const size = Math.min(left.length, right.length)
  if (!size) return
  const step = (15 / f.tempo) * rate
  const changes = p.mode ? keyChanges(f.notes, step) : []
  // A run that the host joins to itself holds several passes, and the last one
  // repeats. Each reads the faders from its own start, so all of them move like
  // the panel does.
  const starts = (f.open && f.starts) || [0]
  if ((p.mode && !changes.length) || !f.sources.length) return
  const again = f.open ? !!f.starts : !!f.loop
  const fade = Math.max(1, Math.min(Math.round(0.006 * rate), size / 3))
  withAbyssal(k => renderRun(k, p, f, { size, step, starts, changes, fade: again || f.open ? 0 : fade }))
  const fadeAt = f.open ? 1 : (i: number) => Math.min(1, i / fade, (size - 1 - i) / fade)
  if (again) for (const samples of [left, right]) finishRepeat(f, samples, seam, protectRepeat, fadeAt)
}

/** What a render knows before it makes a sound. Sizes and places are in frames,
 * and so is `step`, one sixteenth. */
interface Run {
  size: number
  step: number
  starts: readonly number[]
  changes: ReturnType<typeof keyChanges>
  fade: number
}

/** Play one run from rest, block by block through all stages. */
function renderRun(k: AbyssalKernel, p: Patch, f: AudioFrame, { size, step, starts, changes, fade }: Run) {
  const { rate } = f
  loadTakes(k, p, f)
  const drift = createDrift(p)
  const { octaves } = drift
  const banks = [0, 1].map(bank =>
    p[bank ? 'oscB' : 'oscA'] ? createOscillators(k, p, f, drift, bank) : createTakes(k, p, f, drift, bank),
  )
  const filters = [p.filtA!, p.filtB!].map(on => (on ? createBankFilter(k, rate) : undefined))
  // Below zero: with the Cutoff fader.
  const cutoffs = [p.filtA === 1 ? -1 : p.cutA! / 100, p.filtB === 1 ? -1 : p.cutB! / 100]
  const tape = createTape(k, p, f)
  const blend = createBlend(k, p, rate)
  const swell = createSwell(k, rate)
  const echo = createEcho(k, p, step)
  const tone = p.stage ? createHardTone(k, p, rate) : createSoftTone(k, rate)
  const delays = p.spin ? createDelays(k, p, rate) : undefined
  const pan = p.spin ? undefined : createPan(k, rate, step / rate)
  const chord = p.chord! >= ringNames.length ? createCombs(k, p, rate) : createRings(k, p, rate)
  const room = p.room ? createRoom(k, p, rate) : createPlate(k, rate)
  const block = createBlock(k, rate)
  const output = createOutput(k, p, f, size, fade)
  const tapeRoute = drift.route(...driftRoutes[p.tapeRoute!]!)
  const chordRoute = drift.route(...driftRoutes[p.chordRoute!]!)
  const transpose = 2 ** (p.lift! / 12)
  const { v, move } = compileMotion(p, p[soundRun.key] ? (starts[1] ?? size) / step : 0)
  const buses = [createBus(k), createBus(k)] as const
  const [a, b] = buses
  const pitch = resting(note => 2 ** ((clamp(note, 0, 127) - 69) / 12))
  const tapeOctaves = resting(x => 2 ** x),
    chordOctaves = resting(x => 2 ** x)
  const cutoff = cutoffs.map(() => resting(x => noteHz(30 + 110 * x)))
  const mix = createBus(k)
  let index = 0,
    hz = 0,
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
    move((i - starts[turn]!) / step)
    if (held || !hz || !p.mode) {
      const note = held ? keyPitch(held, tick) : early ? keyPitch(early, early.at) : p.key!
      hz = f.root * pitch(note)
    }
    drift.follow(v, n / rate)
    const tapeHz = hz * tapeOctaves(tapeRoute[0] * octaves[0]! + tapeRoute[1] * octaves[1]!)
    const chordHz = hz * transpose * chordOctaves(chordRoute[0] * octaves[0]! + chordRoute[1] * octaves[1]!)

    for (let bank = 0; bank < 2; bank++) {
      banks[bank]?.(v, hz, buses[bank]!, n)
      const place = cutoffs[bank]! < 0 ? v[20]! : cutoffs[bank]!
      filters[bank]?.(cutoff[bank]!(place), buses[bank]!, n)
    }
    if (p.tapeIn) tape?.(v, tapeHz, a, n)
    blend(v, a, b, mix, n)
    if (!p.tapeIn) tape?.(v, tapeHz, mix, n)
    swell(target, mix, n)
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
    output(v, mix, n)
    i += n
  }
}

/** Settings that never change the sound: the fader on show and how far Random
 * throws. A host need not render again for them. */
export const silentKeys: readonly string[] = ['lane', 'chance']

/** Where every program starts: recordings in both banks at the pitch they were
 * made for, a pan, the soft tone path and the plate, over four bars. */
const settled: Patch = {
  [soundRun.key]: 3,
  oscA: 0,
  oscB: 0,
  hissA: 0,
  hissB: 0,
  toneA: 60,
  toneB: 60,
  filtA: 0,
  filtB: 0,
  cutA: 70,
  cutB: 70,
  rangeA: 0,
  rangeB: 0,
  glideA: 43,
  glideB: 59,
  under: 100,
  ringGain: 144,
  tapeIn: 0,
  stage: 0,
  ftype: 0,
  fmix: 100,
  spin: 0,
  lift: 0,
  room: 0,
  order: 0,
  wide: 100,
  chance: 25,
  from: 0,
}
for (let i = 0; i < 8; i++) {
  settled['w' + i] = 0
  settled['s' + i] = strandNotes[i]!
  settled['f' + i] = 0
}
extraHome.forEach((value, k) => {
  const i = 32 + k
  Object.assign(settled, { ['v' + i]: value, ['len' + i]: 0 }, storeMotion(i, Array(16).fill(value)))
})
for (let i = 0; i < laneCount; i++) {
  settled['more' + i] = 0
  for (let k = 0; k < packed; k++) settled['h' + i + '_' + k] = 0
}

// Each row follows one bank of eight strips. The two routing rows use strand order.
// Motion rows begin with their period in sixteenths, followed by sixteen points.
// The fifth row is Mix. A curve of steps holds each of its points for a quarter
// of the way to the next, so that a stepped drift jumps instead of sliding.
type AbyssalRow = [number, number, number, number, number, number, number, number]
type AbyssalMotion = [number, ...AbyssalRow, ...AbyssalRow]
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
  } & Patch,
  a: AbyssalRow,
  b: AbyssalRow,
  rows: [AbyssalRow, AbyssalRow, AbyssalRow, AbyssalRow],
  motion: Record<number, AbyssalMotion>,
  mix: readonly number[] = extraHome,
  steps: Record<number, AbyssalMotion> = {},
) {
  const patch: Patch = {
    ...settled,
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
  const levels = [...rows.flat(), ...mix]
  levels.forEach((value, i) => {
    const [length, ...points] = motion[i] ?? [0, ...levels.slice(0, 16).fill(value)]
    patch['v' + i] = value
    Object.assign(patch, storeLength(i, length), storeMotion(i, points))
  })
  for (const [key, [length, ...points]] of Object.entries(steps)) {
    const i = Number(key)
    const held = points.flatMap(value => [value, value, value, value])
    Object.assign(patch, storeLength(i, length), storeMotion(i, held))
  }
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
  // A recorded choir over tuned oscillators. The blend leans into their product
  // and back while two unequal delays spread both to the sides.
  abyssalProgram(
    'Drowned Organ',
    {
      bankA: 2,
      bankB: 7,
      oscB: 1,
      tape: 7,
      octA: 0,
      octB: 0,
      rev: 0,
      chord: 5,
      key: 50,
      mode: 0,
      lane: 34,
      blend: 5,
      ringGain: 170,
      w4: 1,
      w5: 3,
      w6: 2,
      s4: 0,
      s5: -12,
      s6: 7,
      s7: 15,
      f4: 4,
      f6: -3,
      f7: 5,
      toneB: 72,
      spin: 1,
      room: 4,
    },
    [0, 1, 1, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 2, 0, 2, 2],
    [
      [54, 40, 38, 22, 38, 46, 27, 20],
      [50, 50, 30, 34, 70, 88, 72, 40],
      [0, 50, 20, 46, 72, 30, 54, 56],
      [31, 47, 30, 52, 34, 46, 18, 92],
    ],
    {
      0: [64, 54, 60, 63, 60, 52, 41, 33, 30, 32, 40, 50, 57, 58, 52, 47, 49],
      2: [48, 38, 30, 18, 9, 8, 16, 30, 44, 52, 50, 42, 36, 34, 36, 40, 41],
      5: [32, 46, 50, 48, 40, 30, 24, 25, 32, 42, 50, 53, 50, 43, 38, 38, 42],
      6: [56, 27, 18, 10, 6, 10, 21, 33, 42, 45, 41, 32, 23, 19, 21, 27, 30],
      7: [40, 20, 28, 36, 38, 32, 21, 10, 4, 4, 10, 18, 22, 20, 15, 13, 15],
      9: [64, 50, 58, 66, 70, 66, 56, 44, 34, 30, 33, 41, 50, 57, 58, 54, 50],
      10: [64, 30, 34, 42, 53, 62, 67, 66, 59, 49, 40, 33, 29, 27, 26, 27, 28],
      11: [48, 34, 26, 15, 6, 3, 8, 20, 35, 45, 46, 38, 28, 24, 28, 35, 38],
      15: [40, 40, 52, 66, 76, 78, 70, 55, 38, 25, 18, 17, 22, 28, 32, 35, 37],
      20: [64, 72, 76, 80, 81, 78, 70, 61, 54, 52, 56, 64, 72, 77, 77, 74, 71],
      34: [64, 8, 4, 2, 6, 17, 33, 50, 62, 66, 60, 47, 32, 20, 13, 10, 9],
    },
    [100, 100, 8, 100, 42, 62, 84, 100],
  ),
  // Two banks of oscillators walk in whole semitones. The drive has a ceiling,
  // and the filter closes on it while the room keeps the last note.
  abyssalProgram(
    'Copper Stair',
    {
      bankA: 5,
      bankB: 7,
      oscA: 1,
      oscB: 1,
      tape: 3,
      octA: 0,
      octB: 0,
      rev: 1,
      chord: 9,
      key: 45,
      mode: 0,
      lane: 8,
      w0: 1,
      w1: 0,
      w2: 3,
      w3: 1,
      w4: 0,
      w5: 2,
      w6: 1,
      w7: 0,
      f2: -4,
      f3: 6,
      f4: 3,
      s5: 0,
      s6: 7,
      s7: 24,
      f6: 5,
      hissA: 1,
      toneA: 66,
      toneB: 64,
      rangeA: 1,
      rangeB: 1,
      filtA: 1,
      chordRoute: 1,
      stage: 1,
      fmix: 88,
      room: 5,
    },
    [1, 1, 1, 1, 1, 0, 1, 0],
    [0, 0, 2, 0, 2, 2, 0, 1],
    [
      [46, 60, 30, 24, 40, 24, 28, 12],
      [50, 50, 22, 20, 60, 86, 58, 30],
      [14, 38, 10, 40, 58, 46, 52, 54],
      [30, 34, 26, 46, 34, 44, 22, 96],
    ],
    {
      2: [24, 30, 12, 0, 0, 14, 38, 46, 30, 10, 0, 0, 8, 26, 40, 44, 38],
      5: [48, 24, 34, 40, 36, 24, 10, 0, 0, 6, 18, 30, 34, 28, 18, 14, 18],
      6: [32, 28, 40, 46, 38, 22, 8, 2, 6, 18, 32, 38, 32, 20, 14, 16, 22],
      7: [64, 12, 6, 0, 0, 5, 14, 24, 30, 28, 20, 10, 2, 0, 3, 9, 13],
      14: [40, 58, 72, 84, 88, 80, 64, 46, 32, 26, 28, 36, 44, 48, 50, 52, 55],
      20: [32, 58, 66, 72, 70, 60, 48, 40, 38, 44, 56, 68, 74, 70, 62, 56, 55],
      30: [64, 22, 28, 36, 44, 48, 45, 36, 26, 18, 14, 14, 18, 22, 24, 23, 22],
    },
    [100, 92, 0, 80, 0, 50, 90, 100],
    {
      // 0 0 3 3, -2 -2 5 5, 7 7 3 3, -5 -5 0 0 semitones
      8: [64, 50, 50, 53, 53, 48, 48, 55, 55, 57, 57, 53, 53, 45, 45, 50, 50],
      9: [48, 50, 50, 62, 62, 55, 55, 50, 50, 57, 57, 62, 62, 45, 45, 53, 53],
    },
  ),
  // The tape slows, stands still and runs back, three times in four bars. What
  // it says is inside the product of a gong and two narrow pulses.
  abyssalProgram(
    'Hand on the Reel',
    {
      bankA: 3,
      bankB: 0,
      oscB: 1,
      tape: 4,
      octA: -1,
      octB: 0,
      rev: 0,
      chord: 1,
      key: 53,
      mode: 0,
      lane: 39,
      blend: 5,
      under: 60,
      tapeIn: 1,
      w4: 3,
      w5: 2,
      w6: 0,
      w7: 0,
      s5: -12,
      s6: 12,
      s7: 19,
      f4: 5,
      f6: -4,
      f7: 3,
      toneB: 58,
      filtB: 1,
      room: 2,
      order: 1,
    },
    [1, 0, 0, 1, 0, 0, 1, 0],
    [0, 0, 2, 0, 2, 0, 0, 0],
    [
      [42, 36, 28, 16, 44, 52, 34, 18],
      [50, 50, 24, 14, 66, 78, 70, 62],
      [72, 38, 12, 58, 68, 34, 56, 54],
      [20, 30, 24, 54, 38, 52, 20, 100],
    ],
    {
      4: [48, 34, 24, 16, 20, 32, 46, 52, 44, 30, 18, 14, 20, 30, 38, 40, 38],
      5: [40, 40, 44, 40, 28, 16, 10, 14, 26, 40, 48, 46, 38, 30, 28, 32, 37],
      8: [64, 50, 51, 53, 54, 53, 50, 46, 43, 42, 43, 46, 49, 51, 52, 51, 50],
      10: [56, 24, 30, 40, 52, 60, 62, 56, 44, 32, 24, 18, 14, 12, 14, 17, 21],
      18: [64, 12, 16, 24, 34, 42, 46, 44, 36, 26, 18, 12, 8, 6, 6, 8, 10],
      20: [48, 68, 74, 78, 76, 68, 58, 50, 48, 52, 60, 68, 72, 72, 69, 66, 66],
      34: [64, 60, 72, 82, 86, 80, 68, 52, 38, 30, 30, 36, 44, 50, 54, 56, 58],
    },
    [100, 100, 60, 100, 0, 50, 100, 100],
    { 39: [32, 100, 100, 100, 88, 70, 54, 40, 22, 10, 6, 14, 32, 50, 68, 86, 98] },
  ),
  // Marble answers itself through combs so low that they become echoes. One
  // drift moves a single semitone, enough to make the answers disagree.
  abyssalProgram(
    'Well Shaft',
    {
      bankA: 6,
      bankB: 4,
      tape: 0,
      octA: 0,
      octB: -1,
      rev: 0,
      chord: 14,
      key: 60,
      mode: 0,
      lane: 26,
      s1: -5,
      s3: 10,
      s6: 7,
      rangeA: 1,
      spin: 1,
      room: 3,
      chordRoute: 5,
    },
    [2, 0, 0, 2, 0, 0, 0, 0],
    [0, 0, 2, 0, 1, 1, 0, 0],
    [
      [56, 40, 32, 26, 52, 44, 36, 22],
      [50, 50, 12, 40, 80, 72, 20, 74],
      [22, 50, 4, 30, 76, 24, 52, 58],
      [19, 37, 46, 58, 24, 40, 16, 100],
    ],
    {
      0: [16, 60, 22, 6, 0, 0, 0, 44, 18, 4, 0, 0, 52, 24, 8, 0, 0],
      2: [24, 0, 0, 40, 16, 4, 0, 0, 0, 34, 12, 2, 0, 0, 0, 0, 20],
      3: [40, 0, 26, 10, 2, 0, 0, 0, 0, 0, 30, 14, 4, 0, 0, 0, 0],
      5: [64, 34, 40, 44, 44, 38, 30, 22, 18, 18, 22, 28, 34, 36, 35, 33, 33],
      8: [64, 50, 54, 58, 60, 58, 54, 48, 42, 38, 38, 42, 47, 51, 53, 52, 50],
      9: [56, 50, 50, 51, 54, 57, 58, 56, 52, 47, 44, 43, 44, 46, 48, 49, 50],
      11: [48, 40, 48, 58, 66, 70, 66, 56, 44, 34, 28, 26, 28, 32, 36, 38, 39],
      20: [64, 76, 72, 66, 60, 58, 62, 70, 78, 82, 82, 78, 74, 72, 73, 75, 76],
    },
    [100, 100, 0, 100, 0, 66, 88, 100],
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
].map(row => row.map(([hz, early, late]) => ({ pitch: Math.log2(hz! / 440), early: early!, late: late! })))

function waterfall(s: Face): ReturnType<Face['html']> {
  const { html, svg, patch: p } = s
  const clock = ownClock(s, s.tick)
  const tick = Math.max(0, clock.tick)
  const bins = new Float32Array(129)
  // Sixteen columns per octave. Shorter windows spread each partial further.
  function project(index: number, octaves: number, level: number, scan: number, radius: number) {
    if (!level) return
    const origin = 3 + octaves + (69 - rootKeys[index]!) / 12
    for (const part of scopeProfiles[index]!)
      raise(16 * (origin + part.pitch), level * (part.early + scan * (part.late - part.early)), radius)
  }
  /** Six partials of an oscillator, as strong as they are in its wave. */
  function projectWave(kind: number, octaves: number, level: number, shape: number, radius: number) {
    if (!level) return
    for (let n = 1; n <= (kind ? 6 : 1); n++) {
      const even = n % 2 === 0
      // A triangle and an even pulse have odd partials only. Shape adds the others.
      const share =
        kind === 1 ? (even ? shape : shape + (1 - shape) / n) : even ? (kind === 2 ? shape : 0) : 1
      raise(16 * (3 + octaves + Math.log2(n)), (70 * level * share) / n, radius)
    }
  }
  function raise(center: number, weight: number, radius: number) {
    const end = Math.min(128, center + radius)
    for (let x = Math.max(0, Math.ceil(center - radius)); x <= end; x++) {
      const d = (x - center) / radius
      bins[x] = bins[x]! + weight * (1 - d * d) ** 3
    }
  }

  const height = (z: number) => Math.round(69 * Math.sqrt(z / (z + 15)))
  let peak = 0
  const rows = []
  for (let j = 20; j >= 0; j--) {
    bins.fill(0)
    const at = tick - j * 0.4
    const time = at < 0 && clock.pass ? mod(at, clock.pass) : at
    const value = (i: number) => laneAt(p, i, time, clock.loop) / 100
    const drifts = [driftAt(p.rangeA!, value(8)), driftAt(p.rangeB!, value(9))] as const
    const bent = (a: number, b: number) =>
      driftShare(p.rangeA!, a) * drifts[0] + driftShare(p.rangeB!, b) * drifts[1]
    for (let bank = 0; bank < 2; bank++) {
      const source = bank ? p.bankB! : p.bankA!
      const octave = bank ? p.octB! : p.octA!
      const scan = value(10 + bank)
      const radius = 5.5 - 3.2 * value(14 + bank)
      for (let i = bank * 4; i < bank * 4 + 4; i++) {
        const pitch = octave + bent(p['a' + i]!, p['b' + i]!) + Math.log2(strandRatio(p, i))
        const level = 0.38 * value(i) * value(32 + bank)
        if (p[bank ? 'oscB' : 'oscA']) projectWave(p['w' + i]!, pitch, level, value(14 + bank), radius)
        else project(source, pitch, level, scan, radius)
      }
    }
    const start = value(18)
    const pull = Math.abs(2 * value(39) - 1)
    project(
      p.tape!,
      4 * value(17) - 2 + bent(...driftRoutes[p.tapeRoute!]!) + Math.log2(Math.max(pull, 1 / 64)),
      0.42 * value(16) * Math.min(1, 20 * pull),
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
    if (!j)
      rows.push(svg`<path transform=${transform} d=${d}
      stroke="#08ffda" stroke-opacity=".36" stroke-width="5" />`)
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

/** The pass that each channel plays: its bars, the sixteenths in a bar and the bars
 * that its patch asked for. A panel gets the length of the whole song. */
const played = playerNotes<{ bars: number; bar: number; cycle: number }>('abyssal')
const panelClock: NonNullable<Device['panelClock']> = (p, score, frames) => {
  const { bars: all = 1, length, tempo, rate } = score
  // A sound that runs on comes with all passes up to the one that repeats.
  const passes = Math.round((length * 15 * rate) / (frames * tempo))
  const bar = Math.round(length / all)
  played(score.player).set(slotKey(score), { bars: all / passes, bar, cycle: motionBars(p, bar) })
}

/** Where this channel is in its own pass, in sixteenths, with a tick below zero
 * while stopped. The pass is shorter than the song when only another channel
 * needs all its bars. `loop` is its length if the sound runs on, or 0. */
function ownClock(s: Face, at = s.now?.() ?? s.tick) {
  const { bars = 1, length, patch: p } = s
  const bar = length / bars
  const cycle = motionBars(p, bar)
  const last = played(s.player).get(slotKey(s))
  let own = cycle
  if (last?.cycle === cycle && last.bar === Math.round(bar) && !(bars % last.bars)) own = last.bars
  else while (own < bars && bars % own) own += cycle
  const pass = Math.min(own, bars) * bar
  return { pass, tick: at < 0 || !pass ? at : at % pass, loop: p[soundRun.key] ? pass : 0 }
}
/** Sixteenths of a loop, as its menu counts them, that fit a pass too short for
 * all of it. Zero if it is heard to the end. */
const heardLength = (p: Patch, i: number, pass: number) =>
  motionTurn(p, i) > pass + 1e-6 ? Math.max(1, Math.round((pass * 2 ** p.speed!) / 2)) : 0

// Bind a native drag to the chain and patch that started it. The host can
// reuse the same eight DOM nodes across a channel, program or bank change.
const stripDrags = new WeakMap<HTMLInputElement, { channel: number; lane: number; expected: Patch }>()

function strips(s: Face): ReturnType<Face['html']> {
  const { html, svg, patch: p } = s
  const selected = clamp(Math.round(p.lane ?? 8), 0, laneCount - 1)
  const page = Math.floor(selected / 8)
  const clock = ownClock(s)
  const tick = Math.max(0, clock.tick)
  const select = (lane: number) => {
    if (selected !== lane) s.change({ lane }, p)
  }
  // The same place on another page, or the next fader there that is in use.
  const turnTo = (bank: number) => {
    const places = Array.from({ length: 8 }, (_, k) => bank * 8 + ((selected + k) % 8))
    select(places.find(lane => !laneIdle(p, lane)) ?? places[0]!)
  }
  const release = (event: Event) => {
    stripDrags.delete(event.currentTarget as HTMLInputElement)
  }
  const fader = (i: number) => {
    const name = laneName(p, i)
    const idle = laneIdle(p, i)
    const value = Math.round(laneAt(p, i, tick, clock.loop))
    const length = motionLength(p, i)
    const heard = heardLength(p, i, clock.pass)
    const motion = heard ? heard + ' of ' + length : length ? 'Loop · ' + length : 'Hold'
    const status = length
      ? 'loop of ' + length + ' sixteenths' + (heard ? ', ' + heard + ' of them play' : '')
      : 'manual'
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
      const before = drag?.expected ?? p
      const delta = { lane: i, ['v' + i]: input.valueAsNumber, ...pauseLoop(before, i) }
      s.change(delta, before)
      if (drag) drag.expected = { ...before, ...delta }
    }
    const curve = length ? readMotion(p, i) : []
    const head = length ? 64 * mod(((tick - p.from!) * motionRate(p, i)) / curve.length, 1) : 0
    const trace = length
      ? [...curve, curve[0]!].map((y, j) => (j * 64) / curve.length + ',' + (100 - y)).join(' ')
      : '0,' + (100 - value) + ' 64,' + (100 - value)
    const bipolar = [8, 9, 17, 22, 23, 37, 39].includes(i)
    return html`<div
      class="ab-strip-lane"
      data-lane=${i}
      ?data-picked=${selected === i}
      ?data-loop=${length > 0}
      ?data-center=${bipolar}
      ?data-idle=${idle}
      style=${'--ab-strip-position:' + value + '%'}
    >
      ${keyButton(
        html,
        {
          label: 'Select ' + name + ' motion',
          hint: name + ' · ' + status,
          class: 'ab-strip-key',
          pressed: selected === i,
          disabled: idle,
        },
        html`<span>${name}</span>
        <svg viewBox="0 -8 64 116" preserveAspectRatio="none" aria-hidden="true">
          ${svg`<polyline points=${trace} fill="none" stroke="currentColor" stroke-width="1.5"
            stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`}
          ${
            length
              ? svg`<path d=${'M' + head + ' -8v116'} stroke="var(--ab-gold)"
            vector-effect="non-scaling-stroke"/>`
              : null
          }
        </svg>`,
        () => select(i),
      )}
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
          ?disabled=${idle}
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
      .ab-strip-bank :is(button, music-key) {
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
      .ab-strip-bank :is(button, music-key)[aria-pressed='true'] {
        color: var(--ab-gold);
        background: #151e24;
        box-shadow:
          inset 0 2px 4px #000b,
          inset 0 -2px var(--ab-gold);
      }
      .ab-strip-bank :is(button, music-key):hover {
        border-color: var(--ab-ice);
      }
      .ab-strip-pages,
      .ab-strip-row {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 3px;
      }
      .ab-strip-pages {
        margin-bottom: 5px;
      }
      .ab-strip-pages :is(button, music-key) {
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
      .ab-strip-lane[data-idle] > * {
        opacity: 0.35;
        cursor: default;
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
      .ab-strip-bank :is(button:focus-visible, music-key[data-ring]),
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
        .ab-strip-bank :is(button, music-key),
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
        .ab-strip-bank :is(button, music-key)[aria-pressed='true'] {
          outline: 2px solid Highlight;
        }
      }
    </style>
    <div class="ab-strip-pages" role="group" aria-label="Fader bank">
      ${['Voices', 'Texture', 'Tape + EQ', 'Space', 'Mix'].map((title, bank) =>
        keyButton(
          html,
          { label: title, pressed: page === bank },
          html`${title}<span aria-hidden="true"
              >${String(bank * 8 + 1).padStart(2, '0')}–${String(bank * 8 + 8).padStart(2, '0')}</span
            >`,
          () => turnTo(bank),
        ),
      )}
    </div>
    <div class="ab-strip-row">${Array.from({ length: 8 }, (_, k) => fader(page * 8 + k))}</div>
  </section>`
}

// Knots sit at the centres of the touch columns. Both edges show the same
// wrap segment, with Bézier handles taken directly from the playback slopes.
function editorPath(p: Patch, i: number) {
  const count = motionPoints(p, i)
  const width = 480 / count
  const knots = Array.from({ length: count }, (_, j) => motionSegment(p, i, j, count))
  let path = `M${-width / 2} ${110 - knots.at(-1)!.value}`
  for (let j = -1; j < count; j++) {
    const a = knots.at(j)!
    const b = knots[(j + 1) % count]!
    const x = (j + 0.5) * width
    path += `C${x + width / 3} ${110 - a.value - a.slope / 3} ${x + (2 * width) / 3} ${110 - b.value + b.slope / 3} ${x + width} ${110 - b.value}`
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
// 64 points follow a long gesture to within 1% where 16 miss it by 4%.
// Sixteen bars can repeat, so a take ends there.
function editorTake(path: EditorPoint[], s: Face, i: number, speed: number): Patch {
  const { tempo } = s
  const end = Math.min(path[path.length - 1]!.at, (passIn(s) * 15000) / tempo)
  // A loop is counted at 1×. Another rate has to give back the time it took.
  const beats = 2 ** (speed - 1)
  const length = clamp(Math.round((end * tempo * beats) / 15000), 1, passIn(s) * beats)
  let right = 1
  const curve = Array.from({ length: 64 }, (_, j) => {
    const t = (end * j) / 64
    while (right < path.length - 1 && path[right]!.at < t) right++
    const a = path[right - 1]!
    const b = path[right] ?? a
    const f = b.at > a.at ? (t - a.at) / (b.at - a.at) : 1
    return Math.round(a.value + (b.value - a.value) * f)
  })
  return { ...storeLength(i, length), ...storeMotion(i, curve) }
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
  if (laneIdle(p, i)) return
  const clock = ownClock(s)
  const preview = pane.querySelector<SVGPathElement>('.ab-motion-preview')!
  const curve = readMotion(p, i)
  const previewPatch = storeMotion(i, curve)
  const path: EditorPoint[] = []
  let edits = storeLength(i, loopLength(p, i))
  let last = -1
  let value = Math.round(laneAt(p, i, Math.max(0, clock.tick), clock.loop))
  const draw = (time: number, next: number, column: number) => {
    if (record) {
      const at = Math.max(0, time - start.timeStamp)
      if (path.length >= 2048) path.splice(0, path.length, ...path.filter((_, j) => !(j & 1)))
      path.push({ at, value: next })
      edits = editorTake(path, s, i, p.speed!)
    } else {
      if (last < 0) last = column
      const steps = Math.max(1, Math.abs(column - last))
      for (let k = 1; k <= steps; k++) {
        curve[last + k * Math.sign(column - last)] = Math.round(value + ((next - value) * k) / steps)
      }
      edits = { ...storeLength(i, loopLength(p, i)), ...storeMotion(i, curve) }
      last = column
    }
    value = next
    preview.setAttribute('d', editorPath(Object.assign(previewPatch, edits), i))
    pane.dataset.reading = record ? `${motionLength(edits, i)}/16 · ${value}` : `${column + 1} · ${value}`
    target.style.setProperty('--ab-motion-level', (110 - value) / 1.2 + '%')
  }
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return
    const next = Math.round(clamp(110 - (120 * (e.clientY - box.top)) / box.height, 0, 100))
    const count = curve.length
    const column = clamp(Math.floor((count * (e.clientX - box.left)) / box.width), 0, count - 1)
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
    e => {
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
      e => {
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
  const name = laneName(p, i)
  const idle = laneIdle(p, i)
  const length = motionLength(p, i)
  const key = 'g' + i + '_'
  const points = readMotion(p, i)
  const count = points.length
  const fine = count === 64
  const { tick, pass } = ownClock(s)
  // Where the curve is at `at`, in percent of the grid. A point lies in the
  // middle of its column.
  const spot = (at: number) => (100 * mod((at - p.from!) * motionRate(p, i) + 0.5, count)) / count
  const head = length && !idle && tick >= 0 ? spot(tick) : -1
  // The part of a loop that a pass is too short for, in percent. It is dimmed.
  const cut = heardLength(p, i, pass) ? 100 * (1 - pass / motionTurn(p, i)) : 0
  const path = editorPath(p, i)
  const replace = (clear: boolean) => {
    const curve = clear ? points.map(() => p['v' + i]!) : [...points].reverse()
    s.change({ ...storeLength(i, clear ? 0 : loopLength(p, i)), ...storeMotion(i, curve) }, p)
  }
  const nudge = (e: KeyboardEvent, j: number) => {
    if (idle || (e.currentTarget as HTMLElement).closest('[data-paint]')) return
    const value = editorKey(e, points[j]!)
    if (value === undefined) return
    const curve = points.map((old, k) => (k === j ? value : old))
    s.change({ ...storeLength(i, loopLength(p, i)), ...storeMotion(i, curve) }, p)
  }
  // Four times the points along the same curve, or every fourth of them.
  const refine = () => {
    const curve = Array.from({ length: fine ? 16 : 64 }, (_, k) =>
      fine ? points[4 * k]! : Math.round(motionValue(motionSegment(p, i, k >> 2, 16), (k & 3) / 4)),
    )
    s.change(storeMotion(i, curve), p)
  }
  // Up to 16 bars at the chosen motion rate.
  const most = passIn(s) * 2 ** (p.speed! - 1)
  const lengths = Array.from({ length: 65 }, (_, n) => n)
  for (let n = 72; n <= most; n += n < 256 ? 8 : 64) lengths.push(n)
  if (!lengths.includes(length)) lengths.push(length)
  return html`<section
    class="ab-motion-unit"
    aria-label=${name + ' motion editor'}
    data-lane=${i}
    data-channel=${s.channel}
    ?data-idle=${idle}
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
        grid-template-columns: 1fr 1.45fr 0.8fr 1.25fr 1fr;
        gap: 4px;
        flex: 1 1 272px;
        max-width: 340px;
      }
      .ab-motion-unit .ab-motion-tools :is(button, music-key, select, music-dropdown),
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
      .ab-motion-unit .ab-motion-tools :is(select, music-dropdown, [aria-pressed='true']) {
        --drop-focus: var(--ab-gold);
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
      .ab-motion-unit .ab-motion-tools :is(button, music-key, select, music-dropdown):hover,
      .ab-motion-unit .ab-motion-rec:hover {
        border-color: var(--ab-dim);
      }
      .ab-motion-unit .ab-motion-tools :is(button, music-key):is(:active, [data-down]) {
        transform: translateY(1px);
      }
      .ab-motion-unit :is(button, select, music-dropdown):focus-visible,
      .ab-motion-unit music-key[data-ring] {
        outline: 2px solid var(--ab-gold);
        outline-offset: 1px;
      }
      .ab-motion-grid {
        position: relative;
        display: grid;
        grid-template-columns: repeat(var(--ab-points), minmax(0, 1fr));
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
      .ab-motion-grid[data-fine] .ab-motion-node {
        border-left: 0;
      }
      .ab-motion-grid[data-fine] .ab-motion-node::before {
        width: 2px;
        height: 2px;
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
      .ab-motion-cut {
        position: absolute;
        top: 0;
        bottom: 0;
        background: #01070ba8;
        pointer-events: none;
      }
      .ab-motion-unit[data-idle] :is(.ab-motion-tools, .ab-motion-grid, .ab-motion-rec) {
        opacity: 0.35;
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
        ${keyButton(
          html,
          {
            label: 'Loop ' + name,
            pressed: !!length,
            disabled: idle,
          },
          'Loop',
          () => s.change(length ? pauseLoop(p, i) : storeLength(i, loopLength(p, i)), p),
        )}
        ${rowMenu(
          html,
          {
            label: name + ' loop length in sixteenths',
            setting: 'len' + i,
            disabled: idle,
          },
          lengths.map(n => ({ id: String(n), label: n ? n + '/16' : 'Hold' })),
          String(length),
          id => s.change(Number(id) ? storeLength(i, Number(id)) : pauseLoop(p, i), p),
        )}
        ${keyButton(
          html,
          {
            label: '64 points in the ' + name + ' curve',
            pressed: fine,
            disabled: idle,
          },
          count,
          refine,
        )}
        ${keyButton(html, { label: 'Reverse ' + name + ' motion', disabled: idle }, 'Reverse', () =>
          replace(false),
        )}
        ${keyButton(html, { label: 'Clear ' + name + ' motion', disabled: idle }, 'Clear', () => replace(true))}
      </div>
    </div>
    <div
      class="ab-motion-grid"
      style=${'--ab-points:' + count}
      ?data-fine=${fine}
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
            tabindex=${idle ? -1 : 0}
            aria-disabled=${idle}
            data-key=${fine ? 'point' + j : key + j}
            aria-label=${name + ' point ' + (j + 1)}
            aria-orientation="vertical"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow=${value}
            style=${'--ab-y:' + (110 - value) / 1.2 + '%'}
            @keydown=${(e: KeyboardEvent) => nudge(e, j)}
          ></div>`,
      )}
      ${
        cut
          ? [0, 100].map(
              turn =>
                html`<span class="ab-motion-cut" style=${`left:${spot(pass) - turn}%;width:${cut}%`}></span>`,
            )
          : null
      }
      ${head >= 0 ? html`<span class="ab-motion-head" style=${'left:' + head + '%'}></span>` : null}
    </div>
    <button
      type="button"
      class="ab-motion-rec"
      aria-pressed="false"
      aria-label=${'Record ' + name + ' motion'}
      title=${'Record ' + name + ' motion'}
      aria-keyshortcuts="Enter Space ArrowUp ArrowDown Escape"
      ?disabled=${idle}
      @pointerdown=${(e: PointerEvent) => editorStroke(s, e, true)}
      @click=${(e: MouseEvent) => editorStroke(s, e, true)}
    >
      REC
    </button>
  </section>`
}

/** Pull every fader in use toward a throw of the dice by the random amount. A loop
 * gets new points and keeps its length. Output and the bank levels stay, so that
 * a throw is always heard. */
function randomFaders(p: Patch): Patch {
  const patch: Patch = {}
  const near = (value: number) => Math.round(value + (p.chance! / 100) * (100 * Math.random() - value))
  for (let i = 0; i < laneCount; i++) {
    if ((i >= 31 && i <= 33) || laneIdle(p, i)) continue
    patch['v' + i] = near(p['v' + i]!)
    if (p['len' + i]) Object.assign(patch, storeMotion(i, readMotion(p, i).map(near)))
  }
  return patch
}

const abyssalRoots = Array.from(
  { length: 61 },
  (_, i) =>
    ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][i % 12]! + (1 + Math.floor(i / 12)),
)

function abyssalFace(s: Face): ReturnType<Face['html']> {
  const { html, patch: p, change } = s
  function select(key: string, name: string, choices: readonly string[], base = 0, idle = false) {
    return html`<div class="ab-shell-select">
      ${choiceMenu(html, { label: name, setting: key, choices, min: base, disabled: idle }, p[key]!, n =>
        change({ [key]: n }, p),
      )}
    </div>`
  }

  // One list for a bank: the recordings, then the oscillators.
  function bankSource(bank: 'A' | 'B') {
    const osc = p['osc' + bank]!
    const choices = [...takeNames, 'Oscillators']
    const value = osc ? takeNames.length : p['bank' + bank]!
    return html`<div class="ab-shell-select">
      ${choiceMenu(
        html,
        { label: 'Bank ' + bank + ' source', setting: 'bank' + bank, choices },
        value,
        index =>
          change(
            index < takeNames.length ? { ['osc' + bank]: 0, ['bank' + bank]: index } : { ['osc' + bank]: 1 },
            p,
          ),
      )}
    </div>`
  }

  // A run too short for a fader's loop would play like the shortest one that
  // holds it, so the menu starts there.
  function repeats() {
    const { key, choices = [] } = soundRun
    const bar = s.length / (s.bars ?? 1)
    const least = 1 + Math.log2(motionBars({ ...p, [key]: 1 }, bar))
    const run = p[key] ?? 0
    const value = run && Math.max(run, least)
    return html`<div>
      <span>Repeats</span>
      <div class="ab-shell-select">
        ${rowMenu(
          html,
          { label: 'Bars before the sound repeats', setting: key },
          choices
            .map((label, i) => ({ id: String(i), label }))
            // Runs shorter than the loop would all play the same.
            .filter((_, i) => !i || i >= least),
          String(value),
          id => change({ [key]: Number(id) }, p),
        )}
      </div>
    </div>`
  }

  function menu(text: string, key: string, name: string, choices: readonly string[]) {
    return html`<div><span>${text}</span>${select(key, name, choices)}</div>`
  }

  function slider(text: string, key: string, name: string, min: number, max: number, unit = '%') {
    const value = p[key]!
    return html`<div>
      <span>${text} <output>${value}${unit}</output></span
      ><input
        type="range"
        min=${min}
        max=${max}
        step="1"
        aria-label=${name}
        aria-valuetext=${value + unit}
        data-key=${key}
        .value=${String(value)}
        @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber }, p)}
      />
    </div>`
  }

  function action(text: string, name: string, run: () => Patch, jump = false) {
    return html`<div>
      <span>${text}</span
      >${keyButton(
        html,
        { label: name, hint: name, class: 'ab-shell-latch', data: { plain: true } },
        text,
        () => change(run(), p, jump),
      )}
    </div>`
  }

  /** Pitch and wave of each strand, and what belongs to the bank as a whole. */
  function voices(bank: 'A' | 'B') {
    const start = bank === 'A' ? 0 : 4
    const osc = !!p['osc' + bank]
    const signed = (value: number) => (value > 0 ? '+' : '') + value
    const pitch = (key: string, name: string, most: number) => html`<input
      type="range"
      min=${-most}
      max=${most}
      step="1"
      aria-label=${name}
      title=${name + ' · ' + signed(p[key]!)}
      data-key=${key}
      .value=${String(p[key]!)}
      @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber }, p)}
    />`
    return html`<div class="ab-shell-extra ab-shell-voices" role="group" aria-label=${'Voices of bank ' + bank}>
      ${labels.slice(start, start + 4).map((voice, k) => {
        const i = start + k
        return html`<div>
          <span
            >${voice}
            <output>${signed(p['s' + i]!)} st ${p['f' + i] ? signed(p['f' + i]!) + ' ct' : ''}</output></span
          >
          ${osc ? select('w' + i, 'Wave of ' + voice, waveNames) : null}
          ${pitch('s' + i, 'Semitones of ' + voice, 60)}${pitch('f' + i, 'Cents of ' + voice, 50)}
        </div>`
      })}
      ${osc ? menu('Noise ' + bank, 'hiss' + bank, 'Noise of bank ' + bank, noiseNames) : null}
      ${osc ? slider(p['hiss' + bank] ? 'Rate' : 'Colour', 'tone' + bank, (p['hiss' + bank] ? 'Click rate of bank ' : 'Noise colour of bank ') + bank, 0, 100) : null}
      ${menu('Low-pass ' + bank, 'filt' + bank, 'Low-pass on bank ' + bank, filterNames)}
      ${p['filt' + bank] === 2 ? slider('Cutoff ' + bank, 'cut' + bank, 'Low-pass cutoff of bank ' + bank, 0, 100) : null}
      ${menu('Drift ' + bank, 'range' + bank, 'Range of drift ' + bank, rangeNames)}
      ${p['range' + bank] ? slider('Glide ' + bank, 'glide' + bank, 'Glide of drift ' + bank, 0, 100) : null}
    </div>`
  }

  function latch(key: string, name: string, text = '') {
    return keyButton(
      html,
      { label: name, hint: name, class: 'ab-shell-latch', data: { key }, pressed: !!p[key] },
      text,
      () => change({ [key]: p[key] ? 0 : 1 }, p),
    )
  }

  // Off, the whole range, or one semitone either way.
  function route(key: string, name: string) {
    const state = p[key]!
    return keyButton(
      html,
      {
        label: name,
        hint: name + ' · ' + ['off', 'on', 'one semitone'][state],
        class: 'ab-shell-latch',
        data: { key },
        pressed: state === 2 ? 'mixed' : !!state,
      },
      state === 2 ? '±1' : '',
      () => change({ [key]: (state + 1) % 3 }, p),
    )
  }

  function source(bank: 'A' | 'B' | 'Tape') {
    const tape = bank === 'Tape'
    const name = tape ? bank : 'Bank ' + bank
    return html`<div class="ab-shell-source" role="group" aria-label=${name}>
      <b>${bank}</b>
      ${tape ? select('tape', 'Tape source', takeNames) : bankSource(bank)}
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
            ${route('a' + (start + i), 'Drift A to ' + voice)}
            ${route('b' + (start + i), 'Drift B to ' + voice)}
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
      .ab-shell-select :is(select, music-dropdown) {
        /* Keep the longest option inside the chord field on narrow screens. */
        display: flex;
        --drop-focus: var(--ab-white);
        --drop-arrow: 0px;
        appearance: none;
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
      .ab-shell-select :is(select, music-dropdown):disabled {
        opacity: 0.35;
        cursor: default;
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
      .ab-shell-column :is(button, music-key):first-of-type {
        --lamp: var(--ab-ice);
      }
      .ab-shell-column :is(button, music-key):last-of-type,
      .ab-shell-source :is(button, music-key) {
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
      .ab-panel .ab-shell-latch:is(:active, [data-down]) {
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
      .ab-shell-select :is(select, music-dropdown):hover {
        border-color: var(--lamp, var(--ab-ice));
      }
      .ab-panel .ab-shell-latch:is(:focus-visible, [data-ring]),
      .ab-shell-select :is(select, music-dropdown):focus-visible {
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
        /* The long names of the chords get a row of their own. */
        .ab-shell-voicing {
          grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
          gap: 4px;
        }
        .ab-shell-voicing > div:last-child {
          grid-column: 1 / -1;
        }
        .ab-shell-voicing :is(select, music-dropdown) {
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
        .ab-shell-source :is(select, music-dropdown) {
          padding-left: 4px;
          font-size: 11px;
        }
      }
      @media (forced-colors: active) {
        .ab-shell-select :is(select, music-dropdown) {
          --drop-arrow: initial;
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
      .ab-shell-extra :is(select, music-dropdown),
      .ab-panel .ab-shell-extra .ab-shell-latch {
        height: 32px;
      }
      .ab-shell-latch[data-plain]::before {
        display: none;
      }
      .ab-panel .ab-shell-latch[aria-pressed='mixed'] {
        color: var(--lamp);
        background: linear-gradient(#101b23, #293940);
      }
      .ab-shell-latch[aria-pressed='mixed']::before {
        display: none;
      }
      .ab-shell-voices {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .ab-shell-voices span {
        white-space: nowrap;
      }
      @container ab-panel (width >= 766px) {
        .ab-shell-bridge.ab-shell-pair {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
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
            <div><span>Root</span>${select('key', 'Root note in Continuous mode', abyssalRoots, 24, !!p.mode)}</div>
            <div><span>Chord</span>${select('chord', 'Resonator chord', chordNames)}</div>
          </div>
        </div>
      </div>
      <div class="ab-shell-console">
        <div class="ab-shell-module">${strips(s)}</div>
        <div class="ab-shell-module">${motionEditor(s)}</div>
      </div>
      <div class="ab-shell-bridge ab-shell-pair">${voices('A')}${voices('B')}</div>
      <div class="ab-shell-extra" role="group" aria-label="Motion">
        ${repeats()}
        ${menu('Motion rate', 'speed', 'Motion speed', motionSpeeds)}
        ${action('Restart', 'Start all loops from here', () => {
          const { tick, pass } = ownClock(s)
          return { from: tick < 0 ? 0 : clamp(Math.round(tick) % (pass || 1), 0, 1023) }
        })}
        ${action('Random', 'Move all faders but Output and the bank levels by the random amount', () => randomFaders(p), true)}
        ${slider('Amount', 'chance', 'Random amount', 0, 100)}
        ${menu('Tape pitch', 'tapeRoute', 'Pitch to tape', driftOptions)}
        ${menu('Chord pitch', 'chordRoute', 'Pitch to chord', driftOptions)}
        ${slider('Transpose', 'lift', 'Chord transpose', -24, 24, ' st')}
      </div>
      <div class="ab-shell-extra" role="group" aria-label="Signal path">
        ${menu('Bank blend', 'blend', 'Bank blend', blends)}
        ${p.blend === 5 ? slider('B in sum', 'under', 'Bank B in the sum', 0, 100) : null}
        ${p.blend === 5 ? slider('Ring level', 'ringGain', 'Ring level', 0, 200) : null}
        ${p.blend ? menu('Tape to ring', 'tapeIn', 'Tape in the ring', tapeNames) : null}
        ${menu('Echo', 'echo', 'Echo length', echoTimes)}
        ${p.echo ? slider('Feedback', 'returnGain', 'Echo feedback', 0, 88) : null}
        ${menu('Tone', 'stage', 'Tone path', stageNames)}
        ${p.stage && p.fmix ? slider('Low to high', 'ftype', 'Filter from low-pass to high-pass', 0, 100) : null}
        ${p.stage ? slider('Filter mix', 'fmix', 'Filter mix', 0, 100) : null}
        ${menu('Spin', 'spin', 'Spin', spinNames)}
        ${menu('Room', 'room', 'Room', roomNames)}
        ${menu('Order', 'order', 'Order of chord and room', orderNames)}
        ${slider('Width', 'wide', 'Output width', 0, 100)}
      </div>
    </div>
  </div>`
}

function parameters() {
  // Drowned Organ, a recorded bank against a tuned one. Of the four ways to fill
  // the two banks of this program it has the most partials, 286 against 219 for
  // recordings only and 191 for oscillators only, and it reaches as wide as any.
  const initial = abyssalPrograms[12]!.patch
  const dials: Dial[] = []
  const add = (key: string, label: string, min: number, max: number, choices?: string[]) => {
    dials.push({
      key,
      label,
      min,
      max,
      step: 1,
      value: initial[key]!,
      ...(choices ? { choices } : {}),
    })
  }
  add('bankA', 'Source A', 0, 7, takeNames)
  add('bankB', 'Source B', 0, 7, takeNames)
  add('tape', 'Tape source', 0, 7, takeNames)
  add('octA', 'Octave A', -2, 2)
  add('octB', 'Octave B', -2, 2)
  add('rev', 'Tape direction', 0, 1, ['Forward', 'Reverse'])
  add('chord', 'Resonator chord', 0, chordNames.length - 1, chordNames)
  add('mode', 'Trigger', 0, 1, ['Continuous', 'Keys'])
  add('key', 'Base note', 24, 84)
  add('blend', 'Bank blend', 0, 5, blends)
  add('speed', 'Motion speed', 0, 3, motionSpeeds)
  add('tapeRoute', 'Pitch to tape', 0, 8, driftOptions)
  add('chordRoute', 'Pitch to chord', 0, 8, driftOptions)
  add('echo', 'Echo length', 0, 8, echoTimes)
  add('returnGain', 'Echo feedback', 0, 88)
  add('lane', 'Selected fader', 0, laneCount - 1, labels)
  dials.push({ ...soundRun, value: initial[soundRun.key]! })
  for (const [bank, name] of [
    ['A', 'bank A'],
    ['B', 'bank B'],
  ] as const) {
    add('osc' + bank, 'Sound of ' + name, 0, 1, ['Recording', 'Oscillators'])
    add('hiss' + bank, 'Noise of ' + name, 0, 2, noiseNames)
    add('tone' + bank, 'Noise colour of ' + name, 0, 100)
    add('filt' + bank, 'Low-pass on ' + name, 0, 2, filterNames)
    add('cut' + bank, 'Low-pass cutoff of ' + name, 0, 100)
    add('range' + bank, 'Range of drift ' + bank, 0, 1, rangeNames)
    add('glide' + bank, 'Glide of drift ' + bank, 0, 100)
  }
  for (let i = 0; i < 8; i++) {
    add('w' + i, 'Wave of ' + labels[i], 0, 3, waveNames)
    add('s' + i, 'Semitones of ' + labels[i], -60, 60)
    add('f' + i, 'Cents of ' + labels[i], -50, 50)
  }
  add('under', 'Bank B in the sum', 0, 100)
  add('ringGain', 'Ring level', 0, 200)
  add('tapeIn', 'Tape in the ring', 0, 1, tapeNames)
  add('stage', 'Tone path', 0, 1, stageNames)
  add('ftype', 'Filter type', 0, 100)
  add('fmix', 'Filter mix', 0, 100)
  add('spin', 'Spin', 0, 1, spinNames)
  add('lift', 'Chord transpose', -24, 24)
  add('room', 'Room', 0, 6, roomNames)
  add('order', 'Chord and room', 0, 1, orderNames)
  add('wide', 'Output width', 0, 100)
  add('chance', 'Random amount', 0, 100)
  add('from', 'Loops start at', 0, 1023)
  for (let i = 0; i < 8; i++) {
    // Off, on, and the fine mode.
    add('a' + i, 'Drift A on ' + labels[i], 0, 2)
    add('b' + i, 'Drift B on ' + labels[i], 0, 2)
  }
  labels.forEach((name, i) => {
    add('v' + i, name, 0, 100)
    add('len' + i, name + ' loop', 0, 64)
    for (let j = 0; j < 16; j++) add('g' + i + '_' + j, name + ' point ' + (j + 1), 0, 100)
    add('more' + i, name + ' loop past 64, or its length while paused', 0, longestLoop)
    for (let j = 0; j < packed; j++)
      add('h' + i + '_' + j, name + ' points between ' + (j + 1), 0, place ** 7 - 1)
  })
  return dials
}

export const device: Device = {
  id: 'abyssal',
  title: 'Abyssal Engine',
  kind: 'instrument',
  continuous: p => !p.mode,
  accent: '#77f2d9',
  surface: '#14252f',
  help: 'Start playback for a continuous texture, or choose Keys to follow the channel. Select a fader to draw or record its motion.',
  dials: parameters(),
  presets: abyssalPrograms,
  panelOnly: true,
  viewKey: 'lane',
  silent: silentKeys,
  cycle: motionBars,
  carries: p => (p[soundRun.key] ? seam : 0),
  settles: abyssalWait,
  background: true,
  switches: ['mode', 'key'],
  // After 6 ms a new program still moves a band by 17 dB within 5 ms, and after this by no
  // more than the sound does on its own. A longer one gains nothing.
  blend: 0.06,
  panelClock,
  render: renderAbyssal,
  face: abyssalFace,
}
