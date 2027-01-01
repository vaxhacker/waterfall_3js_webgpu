import { meterKernel, meterPlan } from '@waterfallsim/studio/audio/meter-kernel'
import { LoudnessDistribution } from '@waterfallsim/studio/audio/meter-session'
import { fourier } from '@waterfallsim/sdk/audio/fourier'

/** In-memory stereo measurements. No clock, editor or playback dependencies. */
export type StereoSignal = { left: Float32Array; right: Float32Array; rate: number }
export const decibels = (gain: number) => (gain > 0 ? 20 * Math.log10(gain) : null)
export function delta(a: number | null, b: number | null) {
  return a === null || b === null ? null : a - b
}

// An indexing mistake must not silently become a zero or a missing dB reading.
export function sampleAt(channel: Float32Array | Float64Array, index: number) {
  const value = channel[index]
  if (value === undefined) throw RangeError('Outside the audio buffer.')
  return value
}

function check({ left, right, rate }: StereoSignal) {
  if (!Number.isInteger(rate) || rate < 8000 || rate > 192000) throw RangeError('Unsupported sample rate.')
  if (!left.length || left.length !== right.length) throw RangeError('Two equal channels are required.')
}

/** RMS uses both channel powers. Out-of-range samples count individually. */
export function levels(signal: StereoSignal) {
  check(signal)
  const { left, right, rate } = signal
  let peak = 0,
    l = 0,
    r = 0,
    cross = 0,
    overs = 0
  for (let i = 0; i < left.length; i++) {
    const a = sampleAt(left, i),
      b = sampleAt(right, i)
    peak = Math.max(peak, Math.abs(a), Math.abs(b))
    overs += Number(Math.abs(a) > 1) + Number(Math.abs(b) > 1)
    l += a * a
    r += b * b
    cross += a * b
  }
  if (!Number.isFinite(peak)) throw RangeError('Audio contains invalid samples.')
  const rmsDb = decibels(Math.sqrt((l + r) / (2 * left.length)))
  return {
    rate,
    frames: left.length,
    peakDb: decibels(peak),
    rmsDb,
    crestDb: delta(decibels(peak), rmsDb),
    overs,
    correlation: l && r ? Math.max(-1, Math.min(1, cross / Math.sqrt(l * r))) : null,
    sidePercent: l + r ? 50 * (1 - (2 * cross) / (l + r)) : null,
  }
}

export type Levels = ReturnType<typeof levels>

/** The correction is a suggestion only. It never changes a fader or the samples. */
export function compareLevels(current: Levels & { truePeakDb?: number | null }, reference: Levels) {
  const ceiling = current.truePeakDb ?? current.peakDb
  const gain = delta(current.rmsDb, reference.rmsDb)
  const peak = delta(current.peakDb, reference.peakDb)
  return {
    gain,
    peak,
    trim: gain === null || ceiling === null ? null : Math.min(-gain, -1 - ceiling),
  }
}

/** Average power over overlapping Hann windows with no gaps. The
 * strongest bin in each log interval is a peak amplitude in dBFS. Combine
 * powers instead of adding L and R so opposite polarities remain visible. */
export function spectrum(signal: StereoSignal) {
  check(signal)
  const { left, right, rate } = signal
  const n = 8192
  const transform = fourier(n)
  const window = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n))
  const re = new Float64Array(n),
    im = new Float64Array(n),
    power = new Float64Array(n / 2)
  // A half-window hop or less covers even a brief event in a long mix.
  // Centre the outer windows on the ends, with zero padding beyond the
  // signal. Weight each window by its actual coherent gain, including
  // those partial windows, so a steady bin-centred tone keeps its level.
  const hops = left.length <= n / 2 ? 0 : Math.ceil(left.length / (n / 2))
  let weightPower = 0
  for (let j = 0; j <= hops; j++) {
    const centre = hops ? Math.round((left.length * j) / hops) : Math.floor(left.length / 2)
    const start = centre - n / 2
    const from = Math.max(0, -start)
    const to = Math.min(n, left.length - start)
    let weight = 0
    for (let i = from; i < to; i++) weight += sampleAt(window, i)
    weightPower += weight * weight
    for (const channel of [left, right]) {
      re.fill(0)
      im.fill(0)
      for (let i = from; i < to; i++) re[i] = sampleAt(channel, i + start) * sampleAt(window, i)
      transform(re, im)
      for (let i = 1; i < n / 2; i++)
        power[i] = sampleAt(power, i) + sampleAt(re, i) ** 2 + sampleAt(im, i) ** 2
    }
  }
  const bins = 96
  const top = Math.min(20000, rate / 2)
  const peaks = new Float64Array(bins)
  for (let i = 1; i < n / 2; i++) {
    const hz = (i * rate) / n
    if (hz < 20 || hz >= top) continue
    const k = Math.min(bins - 1, Math.floor((bins * Math.log(hz / 20)) / Math.log(top / 20)))
    peaks[k] = Math.max(sampleAt(peaks, k), sampleAt(power, i))
  }
  return Array.from(peaks, (p, i) => ({
    hz: 20 * (top / 20) ** ((i + 0.5) / bins),
    db: decibels(2 * Math.sqrt(p / (2 * weightPower))),
  }))
}

function programme({ rate, left, right }: StereoSignal) {
  const plan = meterPlan(rate, { matrix: 'L/R', weight: 'Flat', integration: 300 })
  const loudness = new LoudnessDistribution()
  // Match MeterSession.measure exactly at the gate. Every 100 ms, sum
  // eight 50 ms slices newest first, using their actual frame counts.
  const lengths = new Float64Array(8)
  const powers = new Float64Array(8)
  let peak = 0,
    ticks = 0
  const feed = meterKernel(rate, plan, {
    programme(frames, powerK, rawTrue) {
      peak = Math.max(peak, rawTrue)
      lengths[ticks % 8] = frames
      powers[ticks % 8] = powerK
      ticks++
      if (ticks < 8 || ticks % 2) return
      let power = 0,
        total = 0
      for (let i = 1; i <= 8; i++) {
        const index = (ticks - i) % 8
        power += sampleAt(powers, index)
        total += sampleAt(lengths, index)
      }
      loudness.add(power / total, 10)
    },
  })
  feed(left, right)
  // Freeze the loudness before flushing the last partial block and interpolator.
  const integrated = loudness.integrated
  const drain = new Float32Array(Math.ceil(rate / 20) + 32)
  feed(drain, drain)
  return {
    truePeakDb: decibels(peak),
    lufs: Number.isFinite(integrated) ? integrated : null,
  }
}

export function analyzeSignal(signal: StereoSignal) {
  const stats = { ...levels(signal), ...programme(signal) }
  const { left, right } = signal
  const bins = Math.min(left.length, 240)
  const envelope = Array.from({ length: bins }, (_, k) => {
    const from = Math.floor((left.length * k) / bins),
      to = Math.floor((left.length * (k + 1)) / bins)
    let power = 0,
      peak = 0
    for (let i = from; i < to; i++) {
      const a = sampleAt(left, i),
        b = sampleAt(right, i)
      peak = Math.max(peak, Math.abs(a), Math.abs(b))
      power += a * a + b * b
    }
    return {
      ms: (1000 * from) / signal.rate,
      db: decibels(Math.sqrt(power / (2 * (to - from)))),
      peak: decibels(peak),
    }
  })
  return { stats, envelope, spectrum: spectrum(signal) }
}
