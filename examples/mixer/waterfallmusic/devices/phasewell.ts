import { choiceMenu, keyButton } from '@waterfallmusic/sdk/choice'
import { soundBars, soundRun } from '@waterfallmusic/sdk/devices/types'
import type { AudioFrame, Device, Dial, Face, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const circuits = ['Loop', 'Intake', 'Arc', 'Cavity', 'Morph', 'Sum']
const paths = [
  'Pulse · filters and gain control in the return',
  'Pulse · filters before the delay',
  'Parabolic wave · unfiltered delay',
  'Twin pulses · resonant return',
  'Twin pulses · variable filter before the delay',
  'Twin parabolas · seven voices modulate each one',
]
const rows = [
  ['pitch', 'Pitch'],
  ['amp', 'Level'],
  ['fm', 'Freq mod'],
  ['am', 'Amp mod'],
  ['high', 'High pass'],
  ['low', 'Low pass'],
  ['time', 'Delay'],
  ['back', 'Feedback'],
] as const
const voices = [1, 2, 3, 4, 5, 6, 7, 8]
const pan = [-0.24, 0.33, -0.8, 0.97, 0.66, -0.51, 0.08, -0.99]
const tau = Math.PI * 2
const clip = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const reflect = (x: number) => 100 - Math.abs((((x % 200) + 200) % 200) - 100)

function matrix(...values: number[][]) {
  const patch: Patch = {}
  rows.forEach(([key], i) => {
    for (const v of voices) patch[key + v] = values[i]![v - 1]!
  })
  return patch
}

// Each drawing is independent of the master curves used to play it.
const programs = [
  {
    name: 'Porcelain tide',
    patch: {
      engine: 0,
      contour: 50,
      aperture: 51,
      span: 58,
      flow: 49,
      coupling: 34,
      drift: 25,
      width: 86,
      volume: 67,
      ...matrix(
        [43, 57, 66, 71, 80, 86, 52, 94],
        [81, 59, 55, 39, 31, 13, 37, 10],
        [8, 7, 4, 12, 8, 22, 6, 16],
        [44, 77, 63, 82, 79, 95, 73, 98],
        [8, 14, 24, 18, 22, 31, 8, 47],
        [36, 44, 39, 50, 43, 57, 29, 63],
        [22, 71, 43, 91, 11, 56, 84, 33],
        [64, 78, 42, 75, 62, 86, 53, 80],
      ),
    },
  },
  {
    name: 'Obsidian rotor',
    patch: {
      engine: 1,
      contour: 42,
      aperture: 44,
      span: 12,
      flow: 81,
      coupling: 80,
      drift: 33,
      width: 62,
      volume: 65,
      ...matrix(
        [61, 61, 62, 45, 69, 71, 54, 80],
        [73, 62, 54, 72, 35, 31, 80, 13],
        [36, 20, 71, 27, 63, 24, 12, 87],
        [87, 80, 70, 62, 84, 92, 56, 98],
        [9, 11, 3, 14, 27, 11, 8, 22],
        [56, 34, 55, 40, 36, 40, 30, 59],
        [43, 42, 45, 28, 61, 73, 29, 54],
        [85, 87, 78, 51, 96, 83, 94, 82],
      ),
    },
  },
  {
    name: 'Ice on wire',
    patch: {
      engine: 2,
      contour: 62,
      aperture: 50,
      span: 87,
      flow: 47,
      coupling: 14,
      drift: 7,
      width: 98,
      volume: 60,
      ...matrix(
        [29, 41, 56, 56, 68, 69, 79, 92],
        [52, 53, 71, 43, 37, 18, 13, 12],
        [0, 1, 2, 4, 0, 1, 2, 6],
        [91, 87, 92, 76, 96, 82, 73, 95],
        [15, 27, 18, 16, 37, 44, 21, 50],
        [40, 51, 57, 26, 66, 38, 45, 68],
        [52, 93, 24, 84, 96, 31, 71, 68],
        [57, 78, 42, 73, 81, 50, 70, 78],
      ),
    },
  },
  {
    name: 'Shorted relay',
    patch: {
      engine: 0,
      contour: 39,
      aperture: 79,
      span: 24,
      flow: 91,
      coupling: 96,
      drift: 61,
      width: 92,
      volume: 58,
      ...matrix(
        [54, 82, 45, 76, 62, 64, 95, 41],
        [92, 30, 69, 41, 58, 69, 35, 89],
        [95, 64, 89, 100, 71, 65, 20, 43],
        [35, 51, 82, 69, 48, 79, 90, 62],
        [27, 58, 34, 44, 22, 18, 67, 2],
        [70, 97, 66, 92, 80, 73, 61, 45],
        [5, 15, 73, 92, 11, 10, 35, 97],
        [96, 87, 99, 92, 88, 90, 81, 95],
      ),
    },
  },
  {
    name: 'Silt cathedral',
    patch: {
      engine: 1,
      contour: 25,
      aperture: 33,
      span: 96,
      flow: 55,
      coupling: 51,
      drift: 93,
      width: 96,
      volume: 71,
      ...matrix(
        [56, 71, 67, 80, 41, 64, 30, 78],
        [76, 65, 75, 60, 87, 66, 65, 38],
        [35, 43, 51, 40, 13, 15, 21, 54],
        [96, 92, 85, 99, 94, 96, 78, 89],
        [12, 9, 40, 33, 0, 13, 1, 17],
        [13, 40, 48, 57, 42, 55, 36, 39],
        [99, 83, 52, 91, 70, 94, 90, 53],
        [95, 100, 96, 77, 90, 89, 98, 88],
      ),
    },
  },
  {
    name: 'Ribbon fracture',
    patch: {
      engine: 2,
      contour: 55,
      aperture: 50,
      span: 42,
      flow: 90,
      coupling: 94,
      drift: 78,
      width: 71,
      volume: 62,
      ...matrix(
        [34, 63, 47, 28, 60, 61, 77, 88],
        [95, 38, 79, 85, 60, 68, 48, 36],
        [44, 71, 32, 38, 56, 83, 76, 62],
        [63, 42, 86, 97, 77, 87, 53, 95],
        [11, 20, 9, 6, 33, 43, 51, 63],
        [29, 37, 60, 63, 78, 70, 72, 80],
        [82, 78, 59, 75, 54, 39, 31, 25],
        [43, 53, 45, 66, 88, 77, 92, 84],
      ),
    },
  },
]

// A low register of parabolas with short tuned reflections. A new device starts
// here, so this names every dial of the sound, also those that Sum leaves alone.
const deepCurrent: Patch = {
  engine: 5,
  contour: 50,
  aperture: 51,
  span: 50,
  flow: 66,
  coupling: 34,
  drift: 25,
  width: 86,
  volume: 46,
  ...matrix(
    [61, 65, 68, 72, 75, 79, 54, 47],
    [69, 51, 36, 25, 21, 16, 42, 29],
    [5, 9, 12, 7, 16, 8, 11, 6],
    [12, 19, 14, 6, 11, 20, 8, 18],
    [61, 51, 57, 45, 58, 60, 48, 52],
    [38, 42, 51, 28, 45, 12, 35, 22],
    [36, 45, 57, 30, 61, 48, 68, 22],
    [64, 52, 41, 58, 69, 55, 35, 60],
  ),
}
const twinPrograms = [
  {
    name: 'Hollow stone',
    patch: {
      engine: 3,
      contour: 46,
      aperture: 54,
      span: 47,
      flow: 39,
      volume: 46,
      ...matrix(
        [45, 61, 72, 43, 51, 28, 67, 77],
        [50, 62, 26, 71, 39, 22, 46, 11],
        [31, 15, 6, 48, 73, 34, 84, 94],
        [76, 50, 13, 92, 69, 35, 25, 16],
        [32, 29, 45, 58, 28, 56, 19, 71],
        [51, 59, 54, 49, 63, 57, 71, 60],
        [42, 53, 12, 57, 69, 34, 42, 78],
        [76, 83, 43, 77, 82, 69, 58, 86],
      ),
    },
  },
  {
    name: 'Copper mesh',
    patch: {
      engine: 4,
      contour: 47,
      aperture: 53,
      span: 44,
      flow: 42,
      volume: 46,
      ...matrix(
        [60, 43, 38, 69, 57, 76, 45, 55],
        [74, 35, 69, 57, 49, 38, 21, 61],
        [25, 0, 88, 63, 38, 13, 50, 75],
        [50, 38, 75, 13, 88, 25, 0, 63],
        [62, 50, 41, 52, 44, 61, 54, 49],
        [12, 36, 24, 6, 28, 31, 50, 31],
        [44, 25, 37, 64, 58, 79, 21, 48],
        [83, 64, 62, 76, 45, 78, 84, 63],
      ),
    },
  },
  { name: 'Deep current', patch: deepCurrent },
]

const macros = [
  ['contour', 'Pitch curve'],
  ['aperture', 'Cutoff'],
  ['span', 'Delay span'],
  ['flow', 'Flow'],
  ['coupling', 'Cross feed'],
  ['drift', 'Tape drift'],
  ['width', 'Stereo width'],
  ['volume', 'Output'],
] as const
const percent = (key: string, label: string, advanced = false): Dial => ({
  key,
  label,
  min: 0,
  max: 100,
  // Half-percent positions let the Output rail reach every half dB.
  step: key === 'volume' ? 0.5 : 1,
  value: deepCurrent[key]!,
  unit: '%',
  advanced,
})
const choice = (key: string, label: string, choices: string[], value = 0): Dial => ({
  key,
  label,
  min: 0,
  max: choices.length - 1,
  step: 1,
  value,
  choices,
  advanced: true,
})
const dials: Dial[] = [
  { ...soundRun, value: 1 },
  ...macros.map(([key, label]) => percent(key, label, key === 'aperture' || key === 'volume')),
  choice('engine', 'Circuit', circuits, deepCurrent.engine),
  choice(
    'row',
    'Edit row',
    rows.map(r => r[1]),
    6,
  ),
  choice('tool', 'Bar gesture', ['Draw', 'Reflect', 'Rand']),
  choice('mute', 'Mute', ['Off', 'On']),
  { key: 'scale', label: 'Scope zoom', min: 1, max: 12, step: 1, value: 4, unit: '×', advanced: true },
  { key: 'scatter', label: 'Mutation', min: 1, max: 100, step: 1, value: 33, unit: '%', advanced: true },
  { key: 'seed', label: 'Variation seed', min: 1, max: 65535, step: 1, value: 93, advanced: true },
  ...rows.flatMap(([key, label]) => voices.map(v => percent(key + v, label + ' ' + v, true))),
]

// The centre of each curve is linear. The two ends bend the drawing
// towards zero or one without shifting the limits of its range.
function shape(x: number, knob: number) {
  const t = (knob - 50) / 50
  return x + Math.abs(t) * ((t < 0 ? x ** 4 : x ** 0.25) - x)
}
const tuning = (note: number) => 2 ** ((note - 69) / 12)

function ratio(p: Patch, v: number) {
  if (p.engine! >= 3) return tuning(-60 + 172 * shape(p['pitch' + v]! / 100, p.contour!))
  const curve = 2 ** ((50 - p.contour!) / 28)
  return 2 ** (7 * (p['pitch' + v]! / 100) ** curve - 6)
}

// The panel can preview a delay at concert A before its first render.
// The audio path always receives the song's tuning from the host.
function tapTime(p: Patch, v: number, root = 440) {
  const x = p['time' + v]! / 100
  if (p.engine! >= 3) return Math.min(3, 1 / (root * tuning(136 - 186 * shape(x, p.span!))))
  return 0.00035 * 2 ** (2.4 + 5.1 * x + (p.span! - 50) * (0.04 + x * 0.011))
}

function correction(phase: number, step: number) {
  if (phase < step) return -((1 - phase / step) ** 2)
  if (phase > 1 - step) return (1 + (phase - 1) / step) ** 2
  return 0
}

function wave(arc: boolean, phase: number, step: number, duty: number) {
  if (arc) {
    const x = phase * 4
    return x < 2 ? x * (2 - x) : (x - 2) * (x - 4)
  }
  // Cancel the discontinuity at each edge of the asymmetrical pulse.
  const fall = phase - duty
  return (
    (fall < 0 ? 1 : 0) - duty + (correction(phase, step) - correction(fall < 0 ? fall + 1 : fall, step)) * 0.5
  )
}

function emitter(p: Patch, v: number) {
  if (p.engine! >= 3) {
    // An unmodulated pair starts in unison, with no pan or width control.
    return { phase: 0, duty: 0.5, left: 1, right: 1, amp: p['amp' + v]! * 0.01 }
  }
  const angle = ((1 + (pan[v - 1]! * p.width!) / 100) * Math.PI) / 4
  return {
    phase: (v * 0.381966) % 1,
    duty: 0.21 + ((v * 3) % 8) * 0.04,
    left: Math.cos(angle),
    right: Math.sin(angle),
    amp: p['amp' + v]! * 0.01,
  }
}

function makeVoice(p: Patch, v: number, frame: AudioFrame) {
  const { rate, tempo, root } = frame
  const pole = (hz: number) => 1 - Math.exp(-tau * Math.min(0.42, hz / rate))
  const curve = 2 ** ((50 - p.aperture!) / 45)
  const flow = p.flow! / 100
  const depth = flow * p.drift! * 0.0016
  const time = Math.max(2, tapTime(p, v, root) * rate)
  const seed = (v * 0.731) % 1
  const chaos = 3.873 + 0.015 * v
  // Keep a fixed field layout for the inner loop. Spreading the emitter
  // here can push the per-sample voice updates onto slow property lookups.
  const { phase, duty, left, right, amp } = emitter(p, v)
  return {
    phase,
    duty,
    left,
    right,
    amp,
    speed: (root * ratio(p, v)) / rate,
    fm: ((p.engine === 2 ? 2.1 : p.engine === 1 ? 0.94 : 1.47) * flow * p['fm' + v]!) / 100,
    am: ((p.engine === 1 ? 1 - (1 - flow) ** 2 : flow) * p['am' + v]!) / 100,
    hp: pole(12 * 2 ** (8 * (p['high' + v]! / 100) ** curve)),
    lp: pole(120 * 2 ** (7 * (p['low' + v]! / 100) ** curve)),
    high: 0,
    low: 0,
    power: 0,
    time,
    depth,
    back: Math.sqrt(p['back' + v]! / 100) * 0.986,
    memory: new Float32Array(Math.ceil(time * (1 + depth)) + 3),
    head: 0,
    // Smoothly read successive states of a logistic map. Every section
    // has its own traversal speed in beats and a distinct starting orbit.
    chaos,
    from: seed,
    to: chaos * seed * (1 - seed),
    t: 0,
    advance: (tempo / (60 * rate)) * (0.31 + ((v * 5) % 8) * 0.19),
  }
}

// The twin circuits have eight independent loops on each side. Flow moves
// all five settings together, including the floor of the level detector.
function dynamics(mode: number, flow: number) {
  const between = (a: number, b: number) => a + flow * (b - a)
  if (mode === 3)
    return {
      fm: between(2.06, 12.22),
      am: between(2.01, 4.02),
      resonance: between(0.8, 0.33),
      smooth: between(1, 10.13),
      floor: between(0.49, 1),
    }
  if (mode === 4)
    return {
      fm: between(2.18, 12.1),
      am: between(2.05, 4.09),
      resonance: between(0.66, 0.5),
      smooth: between(1, 20),
      floor: between(1, 0.49),
    }
  return {
    fm: between(1.35, 4.07),
    am: between(0.24, 2.01),
    resonance: 0,
    smooth: between(1, 20),
    floor: between(1, 0.05),
  }
}

// Two integrators with trapezoidal feedback. Mix the three outputs of one
// resonator, from low (0) through band (1) to high (2). Q = 1 / (2 - 2R).
function resonator(hz: number, rate: number, resonance: number, type: number) {
  const g = Math.tan(Math.PI * Math.min(0.49, hz / rate))
  const damping = 2 - 2 * resonance
  const scale = 1 / (1 + g * (g + damping))
  const high = Math.max(0, type - 1)
  const band = 1 - Math.abs(type - 1) - high * damping
  const low = 1 - type
  return { g, scale, high, band, low, a: 0, b: 0 }
}

function filtered(s: ReturnType<typeof resonator>, x: number) {
  const bp = s.scale * (s.a + s.g * (x - s.b))
  const lp = s.b + s.g * bp
  s.a = 2 * bp - s.a
  s.b = 2 * lp - s.b
  return s.high * x + s.band * bp + s.low * lp
}

function twin(p: Patch, v: number, frame: AudioFrame, settings: ReturnType<typeof dynamics>) {
  const { rate, root } = frame
  const { smooth, floor, resonance } = settings
  const high = shape(p['high' + v]! / 100, p.aperture!)
  const low = shape(p['low' + v]! / 100, p.aperture!)
  // In the return path the high-pass corner follows the low-pass corner.
  const lp = low + (1 - low) * 0.5 * high
  const filter = (note: number, type: number) => resonator(root * tuning(note), rate, resonance, type)
  // Pitch and delay have one fixed target for the whole score. A fractional
  // delay only needs ceil(T * rate) samples, up to the three-second cap.
  const time = tapTime(p, v, root)
  const samples = Math.max(1, time * rate)
  const size = Math.ceil(samples)
  const release = time * smooth
  return {
    phase: 0,
    speed: (root * ratio(p, v)) / rate,
    level: p['amp' + v]! / 100,
    feedback: p['back' + v]! / 100,
    hp: p.engine === 3 ? filter(-60 + 170 * lp * high, 2) : undefined,
    color:
      p.engine === 3
        ? filter(-40 + 176 * lp, 0)
        : p.engine === 4
          ? filter(-40 + 176 * high, 2 * low)
          : undefined,
    line: new Float64Array(size),
    head: 0,
    fraction: size - samples,
    decay: Math.exp(-1 / (rate * release)),
    follow: 1 - Math.exp(-tau * Math.min(0.45, 1 / (rate * release))),
    peak: 0,
    envelope: floor,
    output: 0,
  }
}

type Twin = ReturnType<typeof twin>

// Both banks read the same drawing. Share the two voice selections per
// column and stop updating them once the initial 200 ms sweep ends.
function route(p: Patch, v: number) {
  return { fm: p['fm' + v]! / 100, am: p['am' + v]! / 100, fmVoice: 0, amVoice: 0, fmMix: 0, amMix: 0 }
}

const voicePosition = (row: number, glide: number) => (row === 1 ? 0 : 8 * row * glide)
const voiceAt = (x: number, nearest: boolean) => (nearest ? Math.round(x) & 7 : Math.floor(x))

function selectVoices(routes: ReturnType<typeof route>[], glide: number, nearest: boolean) {
  for (const m of routes) {
    const f = voicePosition(m.fm, glide)
    const a = voicePosition(m.am, glide)
    m.fmVoice = voiceAt(f, nearest)
    m.amVoice = voiceAt(a, nearest)
    m.fmMix = f - m.fmVoice
    m.amMix = a - m.amVoice
  }
}

function delayed(s: Twin, input: number) {
  // After the write, the two oldest samples bracket the tap. Feedback
  // supplies the last sample of the round trip, even for a one-sample line.
  const line = s.line
  let head = s.head
  line[head] = input
  if (++head === line.length) head = 0
  s.head = head
  const a = line[head]!
  return a + s.fraction * (line[head + 1 === line.length ? 0 : head + 1]! - a)
}

// Keep the stored fader position in percent. The twin circuits sum eight
// taps, so the centre (-18 dB) is close to their mean. The lower half of
// the travel spans 36 dB and the upper half 18 dB, in half-dB steps.
function outputDb(position: number) {
  const db = position < 50 ? -54 + 0.72 * position : 0.36 * (position - 100)
  return Math.round(2 * db) / 2
}

function outputPosition(db: number) {
  const position = db < -18 ? (db + 54) / 0.72 : 100 + db / 0.36
  return Math.round(2 * position) / 2
}

const twinGain = (p: Patch) => (p.mute ? 0 : 10 ** (outputDb(p.volume!) / 20))

// Leave normal levels linear. Round only the last quarter of full scale,
// outside the feedback path, to catch peaks from several coincident taps.
function guard(x: number) {
  const excess = Math.abs(x) - 0.75
  return excess <= 0 ? x : Math.sign(x) * (1 - 0.25 / (1 + 4 * excess))
}

// An 8 Hz Butterworth high-pass loses about 0.1 dB at 20 Hz. Integrate
// the guarded output so even asymmetric peaks cannot leave a DC bias.
// These states belong to the stereo mix only, never to a voice or its tap.
// What comes out still has to go through the guard.
function acOutput(rate: number) {
  const step = (tau * 8) / rate
  let band = 0,
    low = 0
  return (x: number) => {
    const high = x - low - Math.SQRT2 * band
    band += step * guard(high)
    low += step * band
    return high
  }
}

/** The last stage of the first three circuits. */
const squash = (x: number) => x / (1 + Math.abs(x))

// Keep the original 7 ms edges for stand-alone passes. The host blends
// an open render itself, with no dips between the two passes.
function outputLevel({ left, rate, open }: AudioFrame, gain: number) {
  const fade = Math.max(1, Math.min(rate / 140, left.length / 4))
  return (i: number) => (open ? gain : gain * Math.min(1, i / fade, (left.length - 1 - i) / fade))
}

/** Seconds over which the host leads one pass into the next. A fifth of a
 * second gives the slower loops room to overlap. */
const seam = 0.2

/** Join and center one side of a repeating drone. Even after a high-pass,
 * repeating part of a bass cycle can leave a steady push on the speaker.
 * Measure the actual repeat with its limiter and edge fades in place. */
export function finishRepeat(
  { starts = [0], rate }: AudioFrame,
  side: Float32Array,
  seam: number,
  limit: (x: number) => number,
  levelAt: (i: number) => number,
) {
  const size = side.length
  // The last pass repeats. Without one before it, the buffer is all there is.
  const from = starts.at(-1)!
  const pass = from - (starts.at(-2) ?? from)
  const last = size - from
  // The host eases the end of the repeat into the end of the pass before it, and
  // turns that up where the two differ, which would move the mean again. So let
  // them agree over that stretch, and ease from one to the other just ahead of it.
  const joined = pass && Math.min(Math.round(seam * rate), last >> 2)
  const lead = size - joined
  let aa = 0,
    ab = 0,
    bb = 0
  for (let i = lead - joined; i < lead; i++) {
    const own = side[i]!
    const other = side[i - last]!
    aa += own * own
    ab += own * other
    bb += other * other
  }
  // 1 for the same signal, 0 for an unrelated one. This keeps the power even.
  const alike = aa && bb ? Math.max(-0.9, ab / Math.sqrt(aa * bb)) : 1
  for (let k = 0; k < joined; k++) {
    const i = lead - joined + k
    const u = (k + 1) / joined
    const b = u * u * (3 - 2 * u)
    const a = 1 - b
    side[i] = (a * side[i]! + b * side[i - last]!) / Math.sqrt(a * a + b * b + 2 * a * b * alike)
  }
  side.copyWithin(lead, lead - last, size - last)

  // Restart can be silent until the first delay tap. Start the fade one
  // sample before that tap, leaving the wait silent in both the measurement
  // and the result. The fade at the other end stays where it was.
  const first = side.findIndex(x => x !== 0)
  if (first < 0) return
  const onset = Math.max(0, first - 1)
  const gain =
    !pass && onset ? (i: number) => (i <= onset ? 0 : Math.min(levelAt(i - onset), levelAt(i))) : levelAt
  // Ease the preceding pass to the same offset before the host join. If
  // even the first key falls near that join, leave both ends untouched and
  // ease the offset in and out inside the repeat, over one join each way.
  const start = Math.max(from - pass, onset)
  const drift = from - joined - start
  const late = joined > 0 && drift < joined
  const weight = (i: number) => {
    if (!late && i >= from) return 1
    const u = late ? clip(Math.min(i - Math.max(from, onset), lead - i) / joined) : clip((i - start) / drift)
    return u * u * (3 - 2 * u)
  }
  const sample = (i: number, offset: number) => limit(side[i]! - offset * weight(i)) * gain(i)
  const mean = (offset: number) => {
    let sum = 0
    for (let i = Math.max(from, onset); i < size; i++) sum += sample(i, offset)
    return sum / last
  }
  // Measure the uncorrected pass while finding the range for the search.
  let low = Infinity,
    high = -Infinity,
    total = 0
  for (let i = from; i < size; i++) {
    const x = side[i]!
    low = Math.min(low, x)
    high = Math.max(high, x)
    total += limit(x) * gain(i)
  }
  // The mean falls by one at most when the offset grows by one. Follow the line
  // through the last two tries, or halve the range where the line leaves it.
  let offset = 0,
    rest = total / last,
    slope = 1
  for (let n = 0; n < 40 && Math.abs(rest) > 1e-6; n++) {
    if (rest > 0) low = Math.max(low, offset)
    else high = Math.min(high, offset)
    let next = offset + rest / slope
    if (!(next > low && next < high)) next = (low + high) / 2
    const then = mean(next)
    slope = clip((rest - then) / (next - offset), 1e-3)
    offset = next
    rest = then
  }
  for (let i = 0; i < size; i++) side[i] = sample(i, offset)
}

function renderTwins(p: Patch, frame: AudioFrame) {
  const { left, right, rate } = frame
  const mode = p.engine!
  const settings = dynamics(mode, p.flow! / 100)
  const logDepth = Math.log(settings.fm)
  const { am: ampDepth, floor } = settings
  const sumMode = mode === 5
  const morph = mode === 4
  const carrierScale = sumMode ? 1 : 2
  const sweep = sumMode ? 0 : rate * 0.2
  const routes = voices.map(v => route(p, v))
  const side = () => voices.map(v => twin(p, v, frame, settings))
  const l = side()
  const r = side()
  const gain = twinGain(p)
  const leftOut = acOutput(rate)
  const rightOut = acOutput(rate)
  const fadeAt = outputLevel(frame, 1)
  // What repeats goes through its limiter afterwards.
  const again = frame.open ? !!frame.starts : !!frame.loop

  function advance(bank: Twin[], other: Twin[], sum: number) {
    let out = 0
    for (let k = 0; k < bank.length; k++) {
      const s = bank[k]!
      const m = routes[k]!
      let fm: number, am: number
      if (sumMode) {
        const others = sum - other[k]!.output
        fm = m.fm * others
        am = m.am * others
      } else {
        fm = other[m.fmVoice]!.output
        am = other[m.amVoice]!.output
        if (!morph) {
          fm += m.fmMix * (other[(m.fmVoice + 1) & 7]!.output - fm)
          am += m.amMix * (other[(m.amVoice + 1) & 7]!.output - am)
        }
      }
      // Exponential pitch modulation spans reciprocal ratios. Amplitude
      // modulation can invert the carrier. A half-width pulse is bipolar.
      const step = Math.min(0.49, s.speed * Math.exp(logDepth * clip(fm, -1, 1)))
      s.phase += step
      if (s.phase >= 1) s.phase -= 1
      const carrier = wave(sumMode, s.phase, step, 0.5) * carrierScale
      const source = carrier * s.level * (1 + ampDepth * am)
      const echo = s.output * s.feedback
      // Cavity filters each return. Morph colors only the new pulse.
      let input = source + echo
      if (!sumMode) {
        input = morph ? filtered(s.color!, source) + echo : filtered(s.color!, filtered(s.hp!, input))
      }
      const tap = delayed(s, input)
      // Only the meter is clipped. Attack is immediate, decay and smoothing
      // follow the delay. Quiet loop gain is feedback / floor.
      s.peak = Math.max(Math.abs(tap), s.peak * s.decay)
      s.envelope += s.follow * (clip(s.peak, floor, 300) - s.envelope)
      s.output = tap / s.envelope
      out += s.output
    }
    return out
  }
  let rightSum = 0
  for (let i = 0; i < left.length; i++) {
    if (i < sweep) selectVoices(routes, Math.min(1, (i + 1) / sweep), morph)
    // Only the left side sees a one-sample-old modulator. Both sides use
    // complete eight-voice banks, independent of iteration order within one.
    const leftSum = advance(l, r, rightSum)
    rightSum = advance(r, l, leftSum)
    const outL = leftOut(gain * leftSum)
    const outR = rightOut(gain * rightSum)
    const fade = fadeAt(i)
    left[i] = again ? outL : fade * guard(outL)
    right[i] = again ? outR : fade * guard(outR)
  }
  if (again) for (const samples of [left, right]) finishRepeat(frame, samples, seam, guard, fadeAt)
}

function renderClassic(p: Patch, frame: AudioFrame) {
  const { left, right, rate } = frame
  const mode = p.engine
  const sections = voices.map(v => makeVoice(p, v, frame))
  const trim = 1 - Math.exp(-75 / rate)
  const reject = 1 - Math.exp((-tau * 12) / rate)
  const slew = 1 - Math.exp((-tau * 1400) / rate)
  const cross = 0.01 * p.coupling!
  const levelAt = outputLevel(frame, p.mute ? 0 : 0.01 * p.volume!)
  // What repeats goes through its limiter afterwards.
  const again = frame.open ? !!frame.starts : !!frame.loop
  let dcL = 0,
    dcR = 0,
    bus = 0
  for (let i = 0; i < left.length; i++) {
    let sum = 0,
      l = 0,
      r = 0
    for (const s of sections) {
      const u = s.t * s.t * (3 - 2 * s.t)
      const motion = (s.from + (s.to - s.from) * u) * 2 - 1
      s.t += s.advance
      if (s.t >= 1) {
        s.t -= 1
        s.from = s.to
        s.to = s.chaos * s.to * (1 - s.to)
      }

      const step = clip(s.speed * (1 + s.fm * (motion + 1.8 * bus)), 0.000001, 0.32)
      const carrier = wave(mode === 2, s.phase, step, s.duty)
      s.phase += step
      if (s.phase >= 1) s.phase -= 1
      const gate = 1 - s.am * clip((1 - motion) * 0.59 + bus * 0.6)
      const source = carrier * s.amp * gate

      const line = s.memory
      let pos = s.head - s.time * (1 + s.depth * motion)
      if (pos < 0) pos += line.length
      const a = Math.floor(pos)
      const b = a + 1 === line.length ? 0 : a + 1
      const tap = line[a]! + (line[b]! - line[a]!) * (pos - a)
      const echo = tap * s.back
      let input = mode === 0 ? source + echo : source
      if (mode !== 2) {
        s.high += (input - s.high) * s.hp
        s.low += (input - s.high - s.low) * s.lp
        input = s.low
      }
      if (mode === 0) {
        // Power follower in the loop limits sustained resonance, leaving
        // quiet returns at unity so the filter shapes each circulation.
        s.power += (input * input - s.power) * trim
        if (s.power > 0.16) input *= 0.4 / Math.sqrt(s.power)
      } else input += echo
      const write = input / (1 + Math.abs(input) * 0.19)
      line[s.head++] = write
      if (s.head === line.length) s.head = 0
      const signal = 0.64 * write + 0.36 * tap
      sum += signal
      l += signal * s.left
      r += signal * s.right
    }
    // All sections read the same previous sum, independent of their order.
    bus += ((cross * sum) / (0.7 + Math.abs(sum)) - bus) * slew
    dcL += (l - dcL) * reject
    dcR += (r - dcR) * reject
    l -= dcL
    r -= dcR
    const level = levelAt(i)
    left[i] = again ? l : (level * l) / (1 + Math.abs(l))
    right[i] = again ? r : (level * r) / (1 + Math.abs(r))
  }
  if (again) for (const samples of [left, right]) finishRepeat(frame, samples, seam, squash, levelAt)
}

function render(p: Patch, frame: AudioFrame) {
  if (p.engine! >= 3) renderTwins(p, frame)
  else renderClassic(p, frame)
  rememberTrace(p, frame)
}

// The host renders a complete pass and supplies a fresh patch copy on
// each paint. Keep only short stereo strips, never a reference to audio
// buffers. This display cache is write-only to the synthesizer.
interface Trace {
  player: EventTarget | undefined
  channel: number
  /** All that shapes the sound and that a panel knows too. */
  sound: string
  /** 2 for a pass that runs on, 1 for one that starts over, 0 for one that ends. */
  rank: number
  root: number
  bars: number
  strips: Float32Array[]
}
// The panel already has its project's event target for audition. A bounce
// has a deck of its own, even for an identical patch on the same channel.
// Stand-alone renders without a player stay separate from every project.
const scopes = new WeakMap<EventTarget, Map<number, Trace>>()
const standalone = new Map<number, Trace>()
function traces(player?: EventTarget) {
  if (!player) return standalone
  let channels = scopes.get(player)
  if (!channels) {
    channels = new Map()
    scopes.set(player, channels)
  }
  return channels
}
/** What each editor last showed as the output of its playing song. An edit takes
 * the host a moment to render. The figure stays meanwhile, without a level. */
const heard = new WeakMap<Face['change'], Trace>()
const displayOnly = new Set(['scale', 'row', 'tool', 'seed', 'scatter'])
const signalKeys = dials.filter(d => !displayOnly.has(d.key)).map(d => d.key)
const points = 224

/** The oscillator and delay settings a panel can compare with its last render. */
const soundOf = (p: Patch, { tempo, length, bars = 1 }: Score) =>
  [tempo, Math.round(length / bars), ...signalKeys.map(k => p[k])].join('/')

function rememberTrace(p: Patch, frame: AudioFrame & { player?: EventTarget }) {
  const { left, right, rate, channel, open, player } = frame
  if (channel < 1 || channel > 16 || !left.length) return
  const sound = soundOf(p, frame)
  const rank = open ? 2 : frame.loop ? 1 : 0
  // A stand-alone preview has no player to identify it. A closed render
  // cannot replace the repeating pass, even at another tuning.
  const channels = traces(player)
  const shown = channels.get(channel)
  if (!player && shown?.sound === sound && shown.rank > rank) return
  // An open frame holds the first pass, any that nobody hears and the one that
  // repeats, which the panel shows.
  const starts = (open && frame.starts) || [0]
  const passes = starts.length
  const length = left.length - starts.at(-1)!
  const bars = (frame.bars ?? passes) / passes
  const count = Math.max(1, Math.min(128, Math.ceil((20 * length) / rate)))
  const stride = Math.max(1, Math.round(rate / 12000))
  const strips = Array.from({ length: count }, (_, index) => {
    const start = Math.floor(((index + 0.5) * length) / count)
    const strip = new Float32Array(points * 2)
    for (let i = 0; i < points; i++) {
      const n = left.length - length + ((start + i * stride) % length)
      strip[i * 2] = left[n]!
      strip[i * 2 + 1] = right[n]!
    }
    return strip
  })
  channels.set(channel, { player, channel, sound, rank, root: frame.root, bars, strips })
}

// Before the first pass, plot the unprocessed carriers against a common
// phase axis. No local tuning or timebase is needed for the sketch.
function portrait(p: Patch) {
  const strip = new Float32Array(points * 2)
  const gain = p.engine! >= 3 ? twinGain(p) : p.volume! / 300
  for (const v of voices) {
    const s = emitter(p, v)
    const speed = (p.engine! >= 3 ? 1 / 32 : 0.114) * ratio(p, v)
    for (let j = 0; j < points; j++) {
      const x = wave(p.engine === 2 || p.engine === 5, s.phase, speed, s.duty) * s.amp * gain
      strip[2 * j] = strip[2 * j]! + s.left * x
      strip[2 * j + 1] = strip[2 * j + 1]! + s.right * x
      s.phase = (s.phase + speed) % 1
    }
  }
  return strip
}

function scope(f: Face) {
  const { patch: p, html, svg, tick, length } = f
  // Only a playing song has an output, and only the sound of this very patch is it.
  const playing = (f.now?.() ?? tick) >= 0
  const player = f.audition?.events
  const last = traces(player).get(f.channel)
  const live =
    playing && last?.sound === soundOf(p, f) && (!f.audition || f.audition.root === last.root)
      ? last
      : undefined
  const before = heard.get(f.change)
  if (live) heard.set(f.change, live)
  else if (!playing || before?.player !== player || before?.channel !== f.channel) heard.delete(f.change)
  const trace = p.mute ? undefined : heard.get(f.change)
  const recorded = trace?.strips
  // A longer sibling can extend the panel clock beyond this channel's own cycle.
  const period = (length / (f.bars ?? 1)) * (trace?.bars ?? 1)
  const index =
    recorded && period > 0 ? Math.floor(((Math.max(0, tick) % period) / period) * recorded.length) : 0
  const strip = recorded ? recorded[index]! : portrait(p)
  const zoom = p.scale! * 77
  let d = '',
    peak = 0
  for (let i = 0; i < points && !p.mute; i++) {
    const l = strip[2 * i]!,
      r = strip[2 * i + 1]!
    peak = Math.max(peak, Math.abs(l), Math.abs(r))
    d += (i ? 'L' : 'M') + (l * zoom).toFixed(1) + ' ' + (-r * zoom).toFixed(1)
  }
  const named = p.mute
    ? 'Muted'
    : live
      ? 'Stereo output phase trace'
      : trace
        ? 'Phase trace from before the edit'
        : 'Dry oscillator phase preview'
  const db = 20 * Math.log10(live ? peak : 0)
  const level = Number.isFinite(db) ? Math.max(0, 100 + db * 2) : 0
  return html`<div class="pwProbe">
    <div class="pwRim"><div class="pwGlass">
      <svg viewBox="-100 -100 200 200" role="img" aria-label=${named}>
        <g fill="none" stroke="#c6ffab" stroke-width=".6" opacity=".33">
          ${[20, 40, 60, 80, 94].map(r => svg`<circle r=${r} stroke-dasharray=${r === 94 ? 'none' : '2 3'} />`)}
          <path d="M-97 0H97M0 -97V97M-67 -67L67 67M-67 67L67 -67"/>
          ${Array.from({ length: 60 }, (_, i) => svg`<path transform=${'rotate(' + i * 6 + ')'} d=${i % 5 ? 'M0 94v-3' : 'M0 94v-8'}/>`)}
        </g>
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d=${d} stroke="#5aff70" opacity=".18" stroke-width="4.6"/>
          <path d=${d} stroke="#c3ff94" opacity=".87" stroke-width="1.05"/>
          <path class="pwBeam" d=${d} stroke="#fcffcc" pathLength="100" stroke-dasharray="7 93" stroke-width="1.6">
            ${trace && live ? svg`<animate attributeName="stroke-dashoffset" from="100" to="0" dur="0.83s" repeatCount="indefinite"/>` : null}
          </path>
        </g>
        <circle r="1.4" fill="#ebff9c"/>
      </svg>
    </div></div>
    <div class="pwMonitor">
      <div class="pwReadout"><span>${recorded || p.mute ? 'L / R' : 'DRY'}</span>
        <span>${peak === 0 ? '−∞ dB' : live ? db.toFixed(1) + ' dB' : trace ? '' : 'PREVIEW'}</span></div>
      <div class="pwMeter" aria-hidden="true"><i style=${'width:' + level + '%'}></i></div>
      ${rail(f, 'scale', 'Zoom', 1, 12, '×')}
      ${rail(f, 'volume', 'Output')}
    </div>
  </div>`
}

function rail(f: Face, key: string, label: string, min = 0, max = 100, unit = '%') {
  const db = key === 'volume' && f.patch.engine! >= 3
  const value = db ? outputDb(f.patch[key]!) : f.patch[key]!
  const readout = db ? value.toFixed(1) + ' dB' : value + unit
  return f.html`<label class="pwRail">
    <span>${label}<output>${readout}</output></span>
    <input type="range" aria-label=${'Phase Well ' + label} aria-valuetext=${readout}
      min=${db ? -54 : min} max=${db ? 0 : max} step=${db ? 0.5 : 1} .value=${String(value)}
      @input=${(e: Event) => {
        const next = (e.currentTarget as HTMLInputElement).valueAsNumber
        f.change({ [key]: db ? outputPosition(next) : next })
      }}>
  </label>`
}

function mutate(p: Patch, row: number, all: boolean) {
  const result: Patch = {}
  let seed = p.seed!
  rows.forEach(([prefix], index) => {
    if (!all && index !== row) return
    for (const v of voices) {
      seed = (seed * 25173 + 13849) & 65535
      const key = prefix + v
      const value = p[key]!
      const jump = Math.round((seed / 32767.5 - 1) * p.scatter!)
      const moved = reflect(value + jump)
      result[key] = moved === value ? reflect(value + (jump < 0 ? -1 : 1)) : moved
    }
  })
  result.seed = seed || 1
  return result
}

// The rack keeps one change callback per device. Keep one drawing with
// that editor, out of the song, and only undo while the new bars match.
const stirs = new WeakMap<Face['change'], { before: Patch; after: Patch }>()

function stirAll({ patch, change }: Face) {
  const before: Patch = {}
  const after: Patch = {}
  for (const [key] of rows) {
    for (const v of voices) {
      before[key + v] = patch[key + v]!
      after[key + v] = Math.floor(Math.random() * 101)
    }
  }
  stirs.set(change, { before, after })
  change(after, patch)
}

function shift(p: Patch, key: string, distance: number, speeds?: number[]) {
  return Object.fromEntries(
    voices.map((v, i) => {
      const travel = distance * (speeds?.[i] ?? 1)
      return [key + v, Math.round(reflect(p[key + v]! + travel))]
    }),
  )
}

function keyEdit(f: Face, key: string, v: number, e: KeyboardEvent) {
  const p = f.patch,
    value = p[key + v]!
  const step = e.shiftKey ? 10 : 1
  const jumps: Record<string, number> = {
    ArrowUp: step,
    ArrowRight: step,
    ArrowDown: -step,
    ArrowLeft: -step,
    Home: -value,
    End: 100 - value,
    PageUp: 10,
    PageDown: -10,
  }
  if (!Object.hasOwn(jumps, e.key)) return
  e.preventDefault()
  const delta = jumps[e.key]!
  f.change(p.tool === 1 ? shift(p, key, delta) : { [key + v]: clip(value + delta, 0, 100) })
}

function draw(f: Face, key: string, start: PointerEvent) {
  if (start.button !== 0 || !start.isPrimary) return
  const p = f.patch,
    field = start.currentTarget as HTMLElement
  const box = field.getBoundingClientRect()
  if (!box.width || !box.height) return
  const paired = p.engine! >= 3
  // One signed speed per bar for this entire press, including reversals.
  const speeds = paired && p.tool === 2 ? voices.map(() => 4 * Math.random() - 2) : undefined
  const column = (x: number) => 1 + Math.floor(clip((x - box.left) / box.width, 0, 0.9999) * 8)
  let last = column(start.clientX)
  let height = Math.round(100 * clip((box.bottom - start.clientY) / box.height))
  const expected = { ...p }
  field.setPointerCapture(start.pointerId)
  const focus = field.children[last - 1] as HTMLElement | undefined
  focus?.focus({ preventScroll: true })
  function move(event: PointerEvent) {
    if (event.pointerId !== start.pointerId) return
    const v = column(event.clientX)
    const y = Math.round(100 * clip((box.bottom - event.clientY) / box.height))
    // Reflect the original drawing. A bar that bounced off a boundary
    // must keep travelling back as the pointer moves farther.
    let patch: Patch
    if (speeds || p.tool === 1) {
      const up = (100 * (start.clientY - event.clientY)) / box.height
      const across = speeds ? (100 * (event.clientX - start.clientX)) / box.width : 0
      patch = shift(p, key, paired ? (up + across) / 2 : Math.round(up), speeds)
    } else {
      patch = {}
      const steps = Math.abs(v - last)
      for (let i = 0; i < steps; i++)
        patch[key + (last + i * Math.sign(v - last))] = Math.round(height + ((y - height) * i) / steps)
      patch[key + v] = y
      last = v
      height = y
    }
    if (Object.keys(patch).every(k => expected[k] === patch[k])) return
    f.change(patch, { ...expected })
    Object.assign(expected, patch)
  }
  function finish(event: PointerEvent) {
    if (event.pointerId !== start.pointerId) return
    field.removeEventListener('pointermove', move)
    field.removeEventListener('pointerup', finish)
    field.removeEventListener('pointercancel', finish)
    field.removeEventListener('lostpointercapture', finish)
    if (field.hasPointerCapture(start.pointerId)) field.releasePointerCapture(start.pointerId)
  }
  field.addEventListener('pointermove', move)
  field.addEventListener('pointerup', finish)
  field.addEventListener('pointercancel', finish)
  field.addEventListener('lostpointercapture', finish)
  move(start)
}

function editor(f: Face) {
  const { patch: p, html, change } = f
  const paired = p.engine! >= 3
  const tool = !paired && p.tool === 2 ? 0 : p.tool
  const undo = stirs.get(change)
  if (undo && (!paired || Object.keys(undo.after).some(key => p[key] !== undo.after[key])))
    stirs.delete(change)
  const picksVoice = p.engine === 3 || p.engine === 4
  const off = p.engine === 2 || p.engine === 5
  const root = f.audition?.root ?? standalone.get(f.channel)?.root
  const title = (i: number) => {
    if (picksVoice && i === 2) return 'FM voice'
    if (picksVoice && i === 3) return 'AM voice'
    if (p.engine === 4 && i === 4) return 'Cutoff'
    if (p.engine === 4 && i === 5) return 'Low-band-high'
    return rows[i]![1]
  }
  const row = off && (p.row === 4 || p.row === 5) ? 6 : p.row!
  const [key] = rows[row]!
  const label = title(row)
  const readouts = voices.map(v => {
    const value = p[key + v]!
    if (picksVoice && (key === 'fm' || key === 'am')) {
      // Label the destination of the sweep, including the blend from 8 to 1.
      const x = voicePosition(value / 100, 1)
      const index = voiceAt(x, p.engine === 4)
      const a = index + 1
      const b = ((index + 1) & 7) + 1
      const mix = p.engine === 4 ? 0 : Math.round(100 * (x - index))
      return {
        digits: mix ? a + '/' + b : a,
        text:
          value + '% · Voice ' + a + (mix ? ' at ' + (100 - mix) + '%, voice ' + b + ' at ' + mix + '%' : ''),
      }
    }
    const unit = key === 'time' ? ' · ' + (1000 * tapTime(p, v, root)).toFixed(2) + ' ms' : ''
    return { digits: value, text: value + '%' + unit }
  })
  return html`<div class="pwEdit">
    <div class="pwRows" role="group" aria-label="Function matrix" data-short=${String(off)}>
      ${rows.map(([k], i) =>
        off && (i === 4 || i === 5)
          ? null
          : keyButton(
              html,
              { label: title(i), pressed: i === row },
              html`${title(i)}
          <span aria-hidden="true">${voices.map(v => html`<i style=${'height:' + (1 + p[k + v]! * 0.085) + 'px'}></i>`)}</span>`,
              () => change({ row: i }),
            ),
      )}
    </div>
    <div class="pwBed">
      <div class="pwDigits" aria-hidden="true">${readouts.map(r => html`<span>${r.digits}</span>`)}</div>
      <div class="pwFaders" @pointerdown=${(e: PointerEvent) => draw(f, key, e)}>
        ${voices.map((v, i) => {
          const value = p[key + v]!
          const { text } = readouts[i]!
          return html`<div tabindex="0" role="slider" aria-orientation="vertical"
            aria-label=${'Phase Well ' + label + ' ' + v} title=${label + ' ' + v + ' · ' + text}
            aria-valuemin="0" aria-valuemax="100" aria-valuenow=${value} aria-valuetext=${text}
            @keydown=${(e: KeyboardEvent) => keyEdit(f, key, v, e)}>
            <i style=${'height:' + value + '%'}></i>
          </div>`
        })}
      </div>
      <div class="pwDigits pwNumbers" aria-hidden="true">${voices.map(v => html`<span>0${v}</span>`)}</div>
    </div>
    <div class="pwTools">
      ${keyButton(html, { label: 'Draw', pressed: !tool }, 'Draw', () => change({ tool: 0 }))}
      ${keyButton(html, { label: 'Reflect', pressed: tool === 1 }, 'Reflect', () => change({ tool: 1 }))}
      ${keyButton(
        html,
        { label: paired ? 'Rand' : 'Stir row', pressed: paired ? tool === 2 : undefined },
        paired ? 'Rand' : 'Stir row',
        () => (paired ? change({ tool: 2 }) : change(mutate(p, row, false))),
      )}
      ${keyButton(html, { label: 'Stir all', hint: 'Randomize all eight rows' }, 'Stir all', () =>
        paired ? stirAll(f) : change(mutate(p, row, true)),
      )}
      ${
        paired
          ? keyButton(
              html,
              { label: 'Undo Stir all', class: 'pwUndo', disabled: !stirs.has(change) },
              'Undo',
              () => {
                if (!undo || stirs.get(change) !== undo) return
                stirs.delete(change)
                change(undo.before, undo.after)
              },
            )
          : null
      }
    </div>
    ${paired ? null : html`<div class="pwTwin">${rail(f, 'scatter', 'Mutation', 1)}${rail(f, 'seed', 'Seed', 1, 65535, '')}</div>`}
  </div>`
}

function face(f: Face) {
  const { patch: p, html, change } = f
  const paired = p.engine! >= 3
  const filters = p.engine !== 2 && p.engine !== 5
  return html`<style>
    .pwDeck {
      padding:clamp(8px,1.65cqi,17px); border-radius:16px; border:1px solid #6c624f;
      box-shadow:inset 0 2px 2px #fffce8,inset 0 -3px 3px #796c54,0 5px 8px #0007;
      background:repeating-linear-gradient(115deg,#fff4d30a 0 2px,#79553009 3px 4px),
        linear-gradient(147deg,#fff9e2,#d9c9ab 43%,#ede0c3 68%,#cdbda2);
      font:700 12px/1.25 system-ui,sans-serif; color:#342e24; color-scheme:light;
      text-shadow:0 1px #fff9db; user-select:none;
    }
    .pwDeck .pwHeader { display:flex; gap:11px; flex-wrap:wrap; align-items:center; padding-bottom:12px }
    .pwDeck .pwMode { flex:1 1 275px; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:4px }
    .pwDeck .pwRun { display:grid; gap:3px; align-items:center; grid-template-columns:auto minmax(84px,1fr) }
    .pwDeck .pwRun :is(select, music-dropdown) {
      min-width:0; min-height:35px; font:inherit; color:inherit; padding:4px; background:#fff9e8;
      border:1px solid #877959; border-radius:5px;
    }
    .pwDeck :is(button, music-key) {
      min-width:0; padding:4px 2px; border-radius:5px; min-height:35px; cursor:pointer;
      color:#3f3526; border:1px solid #877959; text-shadow:0 1px #fffeec;
      font:750 clamp(11px,1.8cqi,13px)/1.12 system-ui; letter-spacing:-0.02em;
      background:linear-gradient(#fff9e8,#f1e5cd 49%,#e6d9bb 50%,#d6c3a0);
      box-shadow:0 2px 2px #5d492556,inset 0 1px 1px white,inset 0 -2px 1px #9d855ea6;
    }
    .pwDeck :is(button, music-key):is(:active, [data-down], [aria-pressed="true"]) {
      color:#eaffc7; text-shadow:0 0 5px #beff7566; border-color:#283225;
      background:linear-gradient(#25392f,#475442); box-shadow:inset 0 3px 5px #0b160f,0 1px #fffee7;
    }
    .pwDeck :is(button, music-key):disabled { opacity:.55; cursor:default }
    .pwDeck :is(button, music-key):enabled:hover,.pwDeck input:hover { filter:brightness(1.07) }
    .pwDeck .pwMode :is(button, music-key):before {
      content:""; display:inline-block; width:6px; height:6px; margin-right:5px; border-radius:100%;
      background:#877959; box-shadow:inset 0 1px 2px #1a160d,0 1px #ffffec;
      vertical-align:2px;
    }
    .pwDeck .pwMode :is(button, music-key)[aria-pressed="true"]:before {
      background:#cdff9f; box-shadow:0 0 6px 2px #acfc70aa;
    }
    .pwDeck .pwMode .pwMute { grid-area:1 / 4 / 3 / 5; color:#862e12 }
    .pwDeck .pwMode .pwMute[aria-pressed="true"] {
      background:#722809; border-color:#431400; color:#ffe9b3; box-shadow:inset 0 3px 4px #351300;
    }
    .pwDeck .pwMode .pwMute[aria-pressed="true"]:before { background:#ffe49d; box-shadow:0 0 4px 2px #ff9437 }
    .pwDeck .pwMain { display:grid; gap:clamp(9px,2cqi,20px); grid-template-columns:minmax(0,1fr) minmax(0,2fr) }
    .pwDeck .pwProbe {
      display:grid; gap:10px; padding:clamp(7px,1.25cqi,14px); align-content:center; min-width:0;
      background:linear-gradient(132deg,#aea183,#e4d5b7 43%,#d2c2a3);
      border-radius:12px; box-shadow:inset 0 2px 4px #5b472e8a,0 1px #fffde5;
    }
    .pwDeck .pwRim {
      margin:auto; width:min(100%,228px); padding:6px; border:1px solid #736749;
      box-shadow:0 3px 4px #3d291ac2,0 -2px 1px #fffae4,inset 0 -1px #fffff293;
      border-radius:50%; background:conic-gradient(from -30deg,#d7c594,#fffde0,#99885c,#4d4030,#c09b60,#f8efbc,#d7c594);
    }
    .pwDeck .pwGlass {
      border-radius:50%; overflow:hidden; border:4px solid #282e23; position:relative;
      background:radial-gradient(circle at 55% 48%,#325e34,#16391f 58%,#051712);
      box-shadow:inset 0 4px 12px 3px #020f09,0 1px #fffee4;
    }
    .pwDeck .pwGlass:after {
      content:""; position:absolute; inset:0;
      background:radial-gradient(ellipse 100% 65% at 31% -5%,#ffffe666,transparent 68%),
        repeating-linear-gradient(transparent 0 2px,#04190826 2px 3px);
    }
    .pwDeck .pwGlass svg { display:block; width:100%; aspect-ratio:1; height:auto }
    .pwDeck .pwReadout,.pwDeck .pwRail > span {
      display:flex; justify-content:space-between; align-items:center; gap:3px;
    }
    .pwDeck .pwReadout { font:bold 11px ui-monospace,monospace; color:#433a27 }
    .pwDeck .pwMeter {
      margin:4px 0 9px; height:10px; padding:1px; border:1px solid #524930; border-radius:3px;
      background:#343b2c; box-shadow:inset 0 1px 2px #111b0c,0 1px #fff8d8;
    }
    .pwDeck .pwMeter i { display:block; height:100%; background:repeating-linear-gradient(90deg,#beee76 0 5px,transparent 5px 7px) }
    .pwDeck .pwMacros { display:grid; gap:5px 12px; grid-template-columns:repeat(4,minmax(0,1fr)); margin-top:10px }
    .pwDeck .pwMacros.pwTrio { grid-template-columns:repeat(3,minmax(0,1fr)) }
    .pwDeck .pwRail > span { flex-wrap:wrap }
    .pwDeck .pwRail { display:block; min-width:0; font-size:12px }
    .pwDeck .pwRail output { color:#534727; font:bold 12px ui-monospace,monospace }
    .pwDeck .pwRail input {
      display:block; width:100%; margin:0; height:30px; appearance:none; border:none; cursor:ew-resize;
      background:linear-gradient(#3a2f20,#655735 64%,#f7ecce) center/100% 6px no-repeat,
        repeating-linear-gradient(90deg,#786c4e 0 1px,transparent 1px 10%) center/98% 12px no-repeat;
    }
    .pwDeck .pwRail input::-webkit-slider-thumb {
      appearance:none; width:23px; height:19px; border-radius:4px; border:1px solid #353428;
      background:linear-gradient(90deg,transparent 45%,#ffd98d 45% 55%,transparent 55%),linear-gradient(#877e62,#3e4337 45%,#252d24);
      box-shadow:inset 0 1px #fffeeb91,0 2px 2px #4b3c24;
    }
    .pwDeck .pwRail input::-moz-range-thumb {
      width:22px; height:18px; border-radius:4px; background:#364532; border:1px solid #353428;
    }
    .pwDeck .pwRail input:disabled { opacity:.45; cursor:default }
    .pwDeck .pwEdit { display:grid; gap:9px; grid-template-rows:auto 1fr auto }
    .pwDeck .pwRows,.pwDeck .pwTools,.pwDeck .pwTwin { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:5px }
    .pwDeck .pwTools:has(.pwUndo) { grid-template-columns:repeat(5,minmax(0,1fr)) }
    .pwDeck .pwRows[data-short="true"] { grid-template-columns:repeat(3,minmax(0,1fr)) }
    .pwDeck .pwRows :is(button, music-key) { display:grid; place-items:center; align-content:center; gap:3px; min-height:41px }
    .pwDeck .pwRows :is(button, music-key) span { display:flex; width:76%; max-width:62px; gap:2px; height:10px; align-items:end }
    .pwDeck .pwRows i { flex:1; background:#736749; border-radius:1px }
    .pwDeck .pwRows [aria-pressed="true"] i { background:#ccff94; box-shadow:0 0 3px #caff5777 }
    .pwDeck .pwTwin { grid-template-columns:repeat(2,minmax(0,1fr)); gap:clamp(10px,3cqi,30px); padding-inline:2px }
    .pwDeck .pwBed {
      display:grid; grid-template-rows:auto 1fr auto; min-height:160px; border:3px solid #4a4635;
      background:linear-gradient(#0d211ce8,#09261c82 37%,#0821198f 72%,#111d18ed),var(--cascade) center 45%/cover no-repeat,#143a27;
      box-shadow:inset 0 3px 10px #05120d,0 2px 1px #ffffdf,0 -1px 1px #68542d;
      border-radius:9px; color:#edffce; text-shadow:0 1px 2px black; font:bold clamp(12px,2cqi,15px) ui-monospace,monospace;
    }
    .pwDeck .pwFaders,.pwDeck .pwDigits { display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); text-align:center }
    .pwDeck .pwDigits { padding:7px 0 }
    .pwDeck .pwNumbers { font-size:11px; color:#d0e9b8 }
    .pwDeck .pwFaders {
      touch-action:none; cursor:crosshair; min-height:90px;
      background:repeating-linear-gradient(to top,#edffe535 0 1px,transparent 1px 20%);
    }
    .pwDeck .pwFaders > div {
      display:flex; align-items:end; justify-content:center; border-left:1px solid #eafdd129; position:relative;
    }
    .pwDeck .pwFaders > div:hover { background:#b5fb6730 }
    .pwDeck .pwFaders i {
      width:68%; position:relative; pointer-events:none;
      background:repeating-linear-gradient(to top,#13271666 0 1px,transparent 1px 5px),
        linear-gradient(to top,#499062be,#cefb80ec);
      box-shadow:inset 1px 0 #f4ff9769,inset -1px 0 #f4ff9769;
    }
    .pwDeck .pwFaders i:before {
      content:""; position:absolute; height:5px; top:-2px; left:-5%; right:-5%; border-radius:2px;
      background:linear-gradient(#fff9dd,#f7c580); box-shadow:0 0 5px #ffe187,0 2px #1a3c1c;
    }
    .pwDeck :is(button,input,select,music-dropdown):focus-visible,.pwDeck music-key[data-ring] { outline:3px solid #175e59; outline-offset:1px }
    .pwDeck [role="slider"]:focus-visible { outline:2px solid #fff4bc; outline-offset:-2px }
    @container (width < 550px) {
      .pwDeck .pwMain { grid-template-columns:minmax(0,1fr) }
      .pwDeck .pwProbe { grid-template-columns:minmax(0,1fr) minmax(0,1fr); align-items:center }
      .pwDeck .pwRim { max-width:158px; padding:4px }
      .pwDeck .pwHeader { gap:7px; padding-bottom:7px }
      .pwDeck .pwMacros:not(.pwTrio) { grid-template-columns:repeat(2,minmax(0,1fr)) }
      .pwDeck .pwRows,.pwDeck .pwTools { gap:3px }
    }
    @container (width < 313px) {
      .pwDeck .pwMode :is(button, music-key):before { margin-right:3px; width:5px; height:5px }
      .pwDeck .pwRows :is(button, music-key),.pwDeck .pwTools :is(button, music-key) { font-size:10.5px; padding-inline:0 }
      .pwDeck .pwRows :is(button, music-key) span { gap:1px }
      .pwDeck .pwRail,.pwDeck .pwRail output { font-size:11px }
    }
    @media (prefers-reduced-motion:reduce) { .pwDeck .pwBeam { display:none } }
  </style>
  <div class="pwDeck">
    <div class="pwHeader">
      <div class="pwMode" role="group" aria-label="Oscillator circuit">
        ${circuits.map((name, i) =>
          keyButton(html, { label: name + ' · ' + paths[i], pressed: i === p.engine }, name, () =>
            change({ engine: i }),
          ),
        )}
        ${keyButton(html, { label: 'Mute', class: 'pwMute', pressed: !!p.mute }, 'Mute', () => change({ mute: 1 - p.mute! }))}
      </div>
      <label class="pwRun">${soundRun.label}
        ${choiceMenu(html, { ...soundRun, label: 'Phase Well Repeats' }, p.repeats!, repeats => change({ repeats }))}
      </label>
    </div>
    <div class="pwMain">${scope(f)}${editor(f)}</div>
    <div class=${filters ? 'pwMacros' : 'pwMacros pwTrio'}>
      ${rail(f, 'contour', 'Pitch curve')}
      ${filters ? rail(f, 'aperture', paired ? 'Filter curve' : 'Cutoff') : null}
      ${rail(f, 'span', paired ? 'Delay curve' : 'Delay span')}
      ${rail(f, 'flow', 'Flow')}
    </div>
    ${
      paired
        ? null
        : html`<div class="pwMacros pwTrio">
      ${rail(f, 'coupling', 'Cross feed')}
      ${rail(f, 'drift', 'Tape drift')}
      ${rail(f, 'width', 'Stereo width')}
    </div>`
    }
  </div>`
}

export const device: Device = {
  id: 'phasewell',
  title: 'Phase Well',
  kind: 'instrument',
  continuous: () => true,
  help: 'Draw eight voices. Cavity and Morph pick modulators from the opposite side. Sum takes the other seven voices together. Flow shapes their motion and feedback.',
  accent: '#d8f69d',
  surface: '#29362c',
  dials,
  cycle: soundBars,
  carries: p => (p.repeats ? seam : 0),
  // The latest first tap, with room for a reference pitch down to 293 Hz.
  settles: p => {
    let late = 0
    for (let v = 1; v <= 8; v++) if (p['amp' + v]) late = Math.max(late, tapTime(p, v, 440))
    return 1.5 * late
  },
  presets: [...programs, ...twinPrograms],
  // The generic parameter grid cannot hide rows when the circuit changes.
  panelOnly: true,
  render,
  face,
}
