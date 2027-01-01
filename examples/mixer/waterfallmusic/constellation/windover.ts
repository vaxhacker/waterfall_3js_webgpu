import {
  legoweltCycle,
  preparedSample,
  sampleNames,
  toneNames,
  tunedCount,
} from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Frame, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const octaves = [10, 5, 4, 2, 1] as const
export const knotCount = 8
export const cycleSize = 128
const periods = [8, 16, 32, 64] as const
const middle = 63.5
const tau = 2 * Math.PI

// Slots 3–6 are saved tone cards. Keep the same numbering on hosts without the bank.
const substitutes = [
  { name: 'Brass', partials: [1, 0.72, 0.4, 0.25, 0.18, 0.11] },
  { name: 'Wood', partials: [1, 0.14, 0.11, 0.41] },
  { name: 'Vowel', partials: [1, 0.08, 0.48, 0.63, 0.21, 0.07, 0.19] },
  { name: 'Pulse', partials: [1, 0.04, 0.33, 0.02, 0.2, 0.01, 0.14, 0, 0.11] },
]
const cards = substitutes.map(({ partials }, i) =>
  toneNames[i] ? Array.from(legoweltCycle(i, cycleSize)) : synthesize(partials),
)
export const firstMeasured = 3 + cards.length
export const waveNames = [
  'Silk',
  'Reed',
  'Sine',
  ...substitutes.map(({ name }, i) => toneNames[i] ?? name),
  ...sampleNames.slice(0, tunedCount).map(name => name + ' cycle'),
]
const measured: number[][] = []

export type Point = { x: number; y: number }
export const period = (p: Patch) => periods[p.length!]!
export const bound = (value: number) => Math.round(Math.min(127, Math.max(0, value)) * 100) / 100

export function knot(p: Patch, i: number): Point {
  return { x: p['x' + i]!, y: p['y' + i]! }
}

// The two wheels offset the flight centre. Shrink the excursion close to
// either rail so each wheel can reach its endpoints without clipping a path.
function shift(place: number, center: number) {
  return center + ((place - middle) * Math.min(center, 127 - center)) / middle
}

export function flight(p: Patch, tick: number): Point {
  const phase = ((((tick / period(p)) % 1) + 1) % 1) * knotCount
  const i = Math.floor(phase)
  const a = knot(p, i)
  const b = knot(p, (i + 1) % knotCount)
  const t = phase - i
  return {
    x: shift(a.x + (b.x - a.x) * t, p.cc1!),
    y: shift(a.y + (b.y - a.y) * t, p.cc6!),
  }
}

export function position(p: Patch, tick: number): Point {
  return p.loop ? flight(p, tick) : { x: p.cc1!, y: p.cc6! }
}

export function flyLoop(): Patch {
  return { loop: 1, cc1: middle, cc6: middle }
}

export function hold({ x, y }: Point): Patch {
  return { loop: 0, cc1: bound(x), cc6: bound(y) }
}

export function pin(index: number, point: Point): Patch {
  return {
    ...hold(point),
    ['x' + index]: bound(point.x),
    ['y' + index]: bound(point.y),
    slot: (index + 1) % knotCount,
  }
}

export function interval(p: Patch, y: number) {
  const span = octaves[p.scale!]!
  // The patch truncates the scaled note before frequency conversion.
  // Count up from the lower rail so negative root offsets snap the same way.
  if (p.quantize) return 12 - 6 * span + Math.floor((y * 12 * span) / 127)
  return 12 * (1 + (y / 127 - 0.5) * span)
}

export function target(p: Patch, tick: number, root: number, sampleRate: number) {
  const { x, y } = position(p, tick)
  const frequency = Math.min(sampleRate * 0.47, root * 2 ** (interval(p, y) / 12))
  return { frequency, gain: 0.58 * (x / 127) * (p.volume! / 127) }
}

function synthesize(partials: number[]) {
  const table = Array.from({ length: cycleSize }, (_, i) =>
    partials.reduce((sum, gain, k) => sum + gain * Math.sin((tau * (k + 1) * i) / cycleSize), 0),
  )
  const peak = Math.max(...table.map(Math.abs))
  return table.map(v => v / peak)
}

function harmonic(table: ArrayLike<number>, k: number) {
  let a = 0
  let b = 0
  for (let i = 0; i < table.length; i++) {
    const t = (tau * k * i) / table.length
    a += table[i]! * Math.cos(t)
    b += table[i]! * Math.sin(t)
  }
  return { a, b }
}

// Fold three Hann-windowed periods into one cycle. Combine energy, not phase,
// so the attack and sustain can contribute without cancelling each other.
export function measureCycle({ signal, rate, root }: ReturnType<typeof preparedSample>) {
  const samples = rate / (440 * 2 ** ((root - 69) / 12))
  const last = signal.length - 2 - 3 * samples
  if (!(samples > 0 && last >= 0)) return synthesize([1])
  const power = Array<number>(24).fill(0)
  const folded = new Float64Array(cycleSize)
  for (const seconds of [0.01, 0.055, 0.16, 0.38]) {
    const start = Math.min(last, Math.round(seconds * rate))
    folded.fill(0)
    for (let i = 0; i < cycleSize * 3; i++) {
      const x = start + (samples * i) / cycleSize
      const j = Math.floor(x)
      const v = signal[j]! + (x - j) * (signal[j + 1]! - signal[j]!)
      const bin = i % cycleSize
      folded[bin] = folded[bin]! + v * (0.5 - 0.5 * Math.cos((tau * i) / (cycleSize * 3)))
    }
    for (let k = 0; k < power.length; k++) {
      const { a, b } = harmonic(folded, k + 1)
      power[k] = power[k]! + a * a + b * b
    }
  }
  const partials = power.map(Math.sqrt)
  const total = partials.reduce((sum, v) => sum + v, 0)
  if (!Number.isFinite(total) || total < 1e-6) return synthesize([1])
  // Keep the played pitch audible even for noisy or inharmonic sources.
  partials[0] = Math.max(partials[0]!, 0.2 * total)
  return synthesize(partials)
}

export function waveform(p: Patch) {
  const wave = p.wave!
  if (Number.isInteger(wave) && wave >= 3 && wave < waveNames.length) {
    if (wave < firstMeasured) return cards[wave - 3]!
    const index = wave - firstMeasured
    measured[index] ??= measureCycle(preparedSample(index))
    return measured[index]!
  }
  return Array.from({ length: cycleSize }, (_, i) => {
    const t = (tau * i) / cycleSize
    if (wave === 0) return Math.sin(t) + 0.16 * Math.sin(2 * t) + 0.08 * Math.cos(3 * t)
    if (wave === 1)
      return Math.sin(t) + 0.45 * Math.sin(3 * t) + 0.17 * Math.sin(5 * t) + 0.09 * Math.sin(7 * t)
    return Math.sin(t)
  })
}

/** Real Fourier series with DC removed. A unit sum of harmonic magnitudes
 * bounds the peak even when Web Audio suppresses upper bands at high pitch. */
export function spectrum(p: Patch) {
  const table = waveform(p)
  const real = new Float32Array(cycleSize / 2)
  const imag = new Float32Array(real.length)
  let total = 0
  for (let k = 1; k < real.length; k++) {
    const { a, b } = harmonic(table, k)
    real[k] = a
    imag[k] = b
    total += Math.hypot(a, b)
  }
  if (total < 1e-6) {
    imag[1] = 1
  } else {
    for (let k = 1; k < real.length; k++) {
      real[k] = real[k]! / total
      imag[k] = imag[k]! / total
    }
  }
  return { real, imag }
}

export function createKite(ctx: BaseAudioContext, output: AudioNode): Processor {
  const carrier = ctx.createOscillator()
  const level = ctx.createGain()
  level.gain.value = 0
  carrier.connect(level).connect(output)
  let previous: Patch | undefined
  let previousRoot = 0
  let onset: number | undefined
  let closed = false
  const queue: Frame[] = []

  function timbre(p: Patch) {
    if (previous && previous.wave === p.wave) return
    const { real, imag } = spectrum(p)
    carrier.setPeriodicWave(ctx.createPeriodicWave(real, imag, { disableNormalization: true }))
  }

  function steer(p: Patch, tick: number, root: number, time: number) {
    const tone = target(p, tick, root, ctx.sampleRate)
    carrier.frequency.setTargetAtTime(tone.frequency, time, p.glide! / 1000)
    level.gain.setTargetAtTime(tone.gain, time, 0.009)
  }

  function steerPatch(p: Patch, frame: Frame, age: number) {
    const gesture = frame.gesture
    if (!gesture) return p
    const values = { ...p, cc1: gesture.cc?.[1] ?? p.cc1!, cc6: gesture.cc?.[6] ?? p.cc6! }
    for (const move of gesture.controls ?? []) {
      if (move.at > age + 1e-9) break
      if (move.cc === 1) values.cc1 = move.value
      if (move.cc === 6) values.cc6 = move.value
    }
    return values
  }
  function schedule(p: Patch, frame: Frame, from: number) {
    const { step, seconds, time, root } = frame
    const slices = p.loop ? 8 : 1
    const times = Array.from({ length: slices }, (_, i) => (seconds * i) / slices)
    for (const move of frame.gesture?.controls ?? []) if (move.cc === 1 || move.cc === 6) times.push(move.at)
    for (const age of times.sort((a, b) => a - b)) {
      if (time + age >= from) steer(steerPatch(p, frame, age), step + age / seconds, root, time + age)
    }
  }

  function cancel(time: number) {
    level.gain.cancelScheduledValues(time)
    carrier.frequency.cancelScheduledValues(time)
  }

  function trim(time: number) {
    while (queue.length > 1 && queue[1]!.time <= time) queue.shift()
  }

  return {
    pulse(p, frame) {
      if (closed) return
      const time = Math.max(frame.time, ctx.currentTime)
      if (onset === undefined) {
        onset = time
        timbre(p)
        previous = p
        previousRoot = frame.root
        carrier.frequency.value = target(
          steerPatch(p, frame, 0),
          frame.step,
          frame.root,
          ctx.sampleRate,
        ).frequency
        carrier.start(time)
      }
      trim(ctx.currentTime)
      queue.push(frame)
      // A swung pulse can arrive before the last slices of the prior step.
      cancel(time)
      schedule(p, { ...frame, time }, time)
    },
    update(p, root) {
      if (closed || onset === undefined) return
      if (
        previous &&
        previousRoot === root &&
        (previous === p || Object.keys(p).every(key => p[key] === previous![key]))
      )
        return
      timbre(p)
      previous = p
      previousRoot = root
      const now = Math.max(onset, ctx.currentTime)
      trim(now)
      cancel(now)
      // A hand move takes effect immediately, even with future pulses queued.
      // Refresh the remaining slices so the old loop cannot take control back.
      const current = queue[0]!
      const phase = Math.min(1, Math.max(0, (now - current.time) / current.seconds))
      steer(steerPatch(p, current, now - current.time), current.step + phase, root, now)
      if (!p.loop && !current.gesture) return
      for (const frame of queue) {
        const at = Math.max(now, frame.time)
        if (at > now) cancel(at)
        schedule(p, frame === current ? { ...frame, root } : frame, now)
      }
    },
    close() {
      if (closed) return
      closed = true
      queue.length = 0
      if (onset !== undefined) carrier.stop()
      carrier.disconnect()
      level.disconnect()
    },
  }
}

function program(
  wave: number,
  scale: number,
  length: number,
  glide: number,
  volume: number,
  points: number[][],
) {
  const p: Patch = {
    wave,
    scale,
    length,
    glide,
    volume,
    quantize: 1,
    loop: 1,
    slot: 0,
    cc1: middle,
    cc6: middle,
  }
  points.forEach((pair, i) => {
    p['x' + i] = pair[0]!
    p['y' + i] = pair[1]!
  })
  return p
}

const initial = program(0, 3, 2, 34, 90, [
  [87, 82],
  [101, 104],
  [76, 95],
  [49, 68],
  [28, 53],
  [54, 48],
  [73, 61],
  [90, 63],
])

function dial(key: string, label: string, min: number, max: number, step: number, hidden = false): Dial {
  return { key, label, min, max, step, value: initial[key]!, hidden }
}

export const device: Module = {
  tone: ['volume', 'glide', 'wave', 'quantize'],
  id: 'windover',
  active: (key, p) => key !== 'length' || !!p.loop,
  title: 'Breezy Boardwalk',
  accent: '#ffbc83',
  kind: 'instrument',
  trackGesture: true,
  help: 'Drag the kite or use arrows to take over. Up raises pitch and right gets louder. Pick a knot, move it, then pin it. Fly loop replays the path.',
  dials: [
    {
      ...dial('scale', 'Scale', 0, 4, 1),
      choices: octaves.map(n => (n === 1 ? '1 octave' : n + ' octaves')),
    },
    {
      ...dial('quantize', 'Pitch snap', 0, 1, 1),
      choices: ['Continuous', 'Semitones'],
    },
    dial('volume', 'Volume', 0, 127, 1),
    dial('cc6', 'Pitch · CC6', 0, 127, 0.01),
    dial('cc1', 'Swell · CC1', 0, 127, 0.01),
    { ...dial('glide', 'Glide', 3, 180, 1), unit: ' ms' },
    { ...dial('length', 'Loop length', 0, 3, 1), choices: ['½ bar', '1 bar', '2 bars', '4 bars'] },
    dial('loop', 'Fly loop', 0, 1, 1, true),
    dial('slot', 'Knot', 0, knotCount - 1, 1, true),
    {
      ...dial('wave', 'Waveform', 0, waveNames.length - 1, 1, true),
      choices: [...waveNames],
      sourceMenu: true,
    },
    ...Array.from({ length: knotCount }, (_, i) => [
      dial('x' + i, 'Knot ' + (i + 1) + ' swell', 0, 127, 0.01, true),
      dial('y' + i, 'Knot ' + (i + 1) + ' pitch', 0, 127, 0.01, true),
    ]).flat(),
  ],
  presets: [
    {
      name: 'Skywriter',
      patch: program(2, 4, 1, 18, 78, [
        [52, 38],
        [97, 63],
        [65, 110],
        [31, 83],
        [50, 45],
        [83, 30],
        [112, 68],
        [84, 97],
      ]),
    },
    {
      name: 'Steam whistle',
      patch: program(1, 2, 0, 14, 80, [
        [8, 54],
        [114, 63],
        [97, 63],
        [7, 57],
        [10, 52],
        [105, 68],
        [85, 67],
        [37, 60],
      ]),
    },
    {
      name: 'Fog bank',
      patch: program(0, 1, 3, 126, 106, [
        [93, 50],
        [112, 41],
        [60, 37],
        [27, 46],
        [55, 58],
        [86, 63],
        [48, 69],
        [14, 60],
      ]),
    },
  ],
  create: createKite,
}
