import { powerDb, spectrumDepth } from '@waterfallsim/sdk/audio/decibels'
import { matchedCoefficients } from '@waterfallsim/sdk/audio/mastering'

// EQ match in three steps: averageSpectrum listens to a channel, matchCurve
// compares two averages, and fitBands turns the difference into EQ bands.
// Every level comes from audio that is already playing in the mixer.

/** One level per column in dBFS. Columns divide 20 Hz to 20 kHz into equal
 * log steps, as stereoSpectrum does. Anything that is not a finite number
 * counts as silence, so a reference saved as JSON can hold null. */
export type SpectrumLevels = ArrayLike<number | null>

export interface HeardSpectrum {
  levels: Float32Array
  /** Time with sound in it. Pauses do not count. */
  seconds: number
  /** 0 to 1. At 1 the average has stopped moving by more than half a dB. */
  settled: number
}

const octaves = Math.log2(1000)
const groups = 30

/** Average the power of a playing channel for as long as add is called.
 * Pass the bins that stereoSpectrum fills and the time since the last call. */
export function averageSpectrum(columns: number) {
  if (!Number.isInteger(columns) || columns < 32) throw new RangeError('Expected at least 32 spectrum columns')
  const energy = new Float64Array(columns), power = new Float64Array(columns)
  // Second-long blocks in wide bands show how much the average still moves.
  // Single frames overlap, so their spread would look too small.
  const block = new Float64Array(groups), mean = new Float64Array(groups), spread = new Float64Array(groups)
  let seconds = 0, total = 0, filled = 0, blocks = 0

  function finish() {
    blocks++
    for (let i = 0; i < groups; i++) {
      const value = block[i]! / filled, change = value - mean[i]!
      mean[i] = mean[i]! + change / blocks
      spread[i] = spread[i]! + change * (value - mean[i]!)
    }
    block.fill(0)
    filled = 0
  }

  function settled() {
    if (blocks < 2) return 0
    const quiet = Math.max(...mean) * 1e-6
    let sum = 0, count = 0
    for (let i = 0; i < groups; i++) {
      if (mean[i]! <= quiet) continue
      // The standard error of the mean, relative to it.
      sum += spread[i]! / ((blocks - 1) * blocks * mean[i]! ** 2)
      count++
    }
    const error = 10 / Math.LN10 * Math.sqrt(sum / count)
    return Math.min(1, blocks / 5) * Math.min(1, (.5 / error) ** 2)
  }

  return {
    /** False when the frame was silent and left out. */
    add(bins: ArrayLike<number>, elapsed: number) {
      if (bins.length !== columns) throw new RangeError('Expected one level per spectrum column')
      if (!(elapsed > 0)) return false
      // One frame says nothing about a long gap, as after a hidden tab.
      const time = Math.min(elapsed, .25)
      let sum = 0, top = 0
      for (let i = 0; i < columns; i++) {
        const position = bins[i]!
        const value = position > 0 ? 10 ** ((Math.min(1, position) - 1) * spectrumDepth / 10) : 0
        power[i] = value
        sum += value
        top = Math.max(top, value)
      }
      // Skip frames under -84 dBFS, or 60 dB under the average so far.
      if (powerDb(top) < -84 || sum * seconds < total * 1e-6) return false
      seconds += time
      total += sum * time
      filled += time
      for (let i = 0; i < columns; i++) {
        const value = power[i]! * time, group = Math.floor(i * groups / columns)
        energy[i] = energy[i]! + value
        block[group] = block[group]! + value
      }
      if (filled >= 1) finish()
      return true
    },
    read(): HeardSpectrum {
      return { levels: Float32Array.from(energy, value => powerDb(value / seconds)), seconds, settled: settled() }
    },
    clear() {
      for (const list of [energy, block, mean, spread]) list.fill(0)
      seconds = total = filled = blocks = 0
    },
  }
}

export interface MatchOptions {
  /** Percent, 0 to 100. */
  strength?: number
  /** Largest boost or cut in dB, up to 24. */
  limit?: number
  /** Width of the smoothing in octaves. */
  smoothing?: number
}

export interface MatchCurve {
  hz: Float64Array
  /** What to add to the source. Always finite. */
  db: Float64Array
  /** 0 where a spectrum has no signal to compare, 1 where both do. */
  weight: Float64Array
  /** How much louder the reference is in dB. Already taken out of db. */
  level: number
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
const steps = 12 // per octave
const points = Math.round(octaves * steps) + 1
const gridOctave = (i: number) => i / (points - 1) * octaves

// Average the power under a raised cosine. Its half height is `width` wide.
function smooth(levels: SpectrumLevels, width: number) {
  const n = levels.length, power = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const db = levels[i]
    if (typeof db === 'number' && Number.isFinite(db)) power[i] = 10 ** (Math.min(60, db) / 10)
  }
  return Float64Array.from({ length: points }, (_, i) => {
    const center = gridOctave(i) / octaves * n - .5, reach = width / octaves * n
    let sum = 0, weights = 0
    for (let j = Math.max(0, Math.ceil(center - reach)); j <= Math.min(n - 1, center + reach); j++) {
      const weight = .5 + .5 * Math.cos(Math.PI * (j - center) / reach)
      sum += weight * power[j]!
      weights += weight
    }
    return weights ? powerDb(sum / weights) : -Infinity
  })
}

// A level counts when it stands clear of the bottom of the analyser and is
// not too far under the strongest band. A boost would only raise noise there. Compare in equal parts of an octave,
// where the usual fall of music towards the top is 3 dB per octave less.
function presence(levels: Float64Array) {
  const tilted = levels.map((db, i) => db + 10 * Math.log10(2) * gridOctave(i))
  const top = Math.max(...tilted)
  return levels.map((db, i) => db === -Infinity ? 0
    : clamp((db + 88) / 10, 0, 1) * clamp((tilted[i]! - top + 60) / 12, 0, 1))
}

/** The change in dB that gives the source the balance of the reference.
 * A difference in loudness alone gives a flat curve. */
export function matchCurve(
  source: SpectrumLevels, reference: SpectrumLevels,
  { strength = 100, limit = 12, smoothing = 1 / 3 }: MatchOptions = {},
): MatchCurve {
  const hz = Float64Array.from({ length: points }, (_, i) => 20 * 2 ** gridOctave(i))
  const db = new Float64Array(points), weight = new Float64Array(points)
  const flat = { hz, db, weight, level: 0 }
  if (!source.length || !reference.length) return flat
  const width = clamp(smoothing, 1 / 12, 2)
  const from = smooth(source, width), to = smooth(reference, width)
  const a = presence(from), b = presence(to)
  const both = a.map((value, i) => Math.min(value, b[i]!))
  // Smoothing carries a level past the edge of a gap. Step back from each
  // edge until the levels are its own, then fade.
  const back = Math.round(1.5 * width * steps), fade = 2
  const inner = both.map((_, i) => Math.min(...both.subarray(Math.max(0, i - back), i + back + 1)))
  for (let i = 0; i < points; i++) {
    const near = inner.subarray(Math.max(0, i - fade), i + fade + 1)
    weight[i] = near.reduce((sum, value) => sum + value, 0) / near.length * Math.min(1, 4 * both[i]!)
  }
  const heard = weight.reduce((sum, value) => sum + value, 0)
  if (heard < steps) {
    // Less than an octave in common says nothing about balance.
    weight.fill(0)
    return flat
  }
  const change = from.map((value, i) => weight[i] ? to[i]! - value : 0)
  // The middle of all differences keeps the untouched part of a spectrum at
  // zero when a few regions differ. A mean would shift everything and need
  // more bands. A plain median would jump from one region to the other when
  // two weigh the same, so average the middle fifth of the weight.
  const order = Array.from(change.keys()).filter(i => weight[i]).sort((i, j) => change[i]! - change[j]!)
  const from40 = .4 * heard, to60 = .6 * heard
  let below = 0, middle = 0
  for (const i of order) {
    const above = below + weight[i]!
    middle += change[i]! * Math.max(0, Math.min(above, to60) - Math.max(below, from40))
    below = above
  }
  const level = middle / (to60 - from40)
  const amount = clamp(strength, 0, 100) / 100, most = clamp(limit, 0, 24)
  for (let i = 0; i < points; i++)
    if (weight[i]) db[i] = clamp(change[i]! - level, -most, most) * weight[i]! * amount
  return { hz, db, weight, level }
}

export type MatchBand = { type: 'lowshelf' | 'peaking' | 'highshelf'; hz: number; gain: number; q: number }

export interface FitOptions {
  rate?: number
  /** Most bands to use, up to 8. */
  bands?: number
  /** Stop adding bands once the average error is this small, in dB. */
  tolerance?: number
}

type Curve = { hz: ArrayLike<number>; db: ArrayLike<number>; weight?: ArrayLike<number> }

// Compare a curve with the response of engine 5. In dB the bands simply add,
// so each keeps its own list of levels.
function fitting(curve: Curve, rate: number) {
  const rows: { s: number; db: number; weight: number }[] = []
  for (let i = 0; i < curve.hz.length; i++) {
    const hz = curve.hz[i]!, db = curve.db[i]!
    if (!(hz >= 20 && hz <= 20000 && hz < .49 * rate) || !Number.isFinite(db)) continue
    // The curve is zero where nothing was heard. Keep the bands close to
    // that as well, with a little less weight than the parts that had sound.
    const known = curve.weight ? clamp(curve.weight[i]! || 0, 0, 1) : 1
    const edge = hz < 40 || hz > 16000 ? .5 : 1
    rows.push({ s: Math.sin(Math.PI * hz / rate) ** 2, db: clamp(db, -24, 24), weight: edge * (.7 + .3 * known) })
  }
  const total = rows.reduce((sum, { weight }) => sum + weight, 0)
  const target = Float64Array.from(rows, ({ db }) => db)
  const sine = Float64Array.from(rows, ({ s }) => s)
  const weight = Float64Array.from(rows, row => row.weight / total)
  function shape(band: MatchBand) {
    const [b0, b1, b2, , a1, a2] = matchedCoefficients(band, rate)
    const b = (b0 + b1 + b2) ** 2, c = 4 * (b0 * b1 + 4 * b0 * b2 + b1 * b2), d = 16 * b0 * b2
    const e = (1 + a1 + a2) ** 2, f = 4 * (a1 + 4 * a2 + a1 * a2), g = 16 * a2
    const list = new Float64Array(sine.length)
    for (let i = 0; i < list.length; i++) {
      const s = sine[i]!
      list[i] = 10 * Math.log10((b - s * (c - s * d)) / (e - s * (f - s * g)))
    }
    return list
  }
  // What the bands leave over, its weighted rms, and its peak where both
  // spectra had sound.
  function rest(shapes: readonly Float64Array[]) {
    const left = target.slice()
    for (const list of shapes) for (let i = 0; i < left.length; i++) left[i] = left[i]! - list[i]!
    let sum = 0, peak = 0
    for (let i = 0; i < left.length; i++) {
      sum += weight[i]! * left[i]! ** 2
      if (weight[i]! * total > .6) peak = Math.max(peak, Math.abs(left[i]!))
    }
    return { left, rms: Math.sqrt(sum), peak }
  }
  return { target, weight, shape, rest }
}

/** How far a set of bands is from a curve in dB, on engine 5. */
export function matchError(curve: Curve, bands: readonly MatchBand[], rate = 48000) {
  const { shape, rest } = fitting(curve, rate)
  const { rms, peak } = rest(bands.map(shape))
  return { rms, peak }
}

// Solve a symmetric positive system in place. False when it is singular.
function cholesky(a: Float64Array[], x: Float64Array) {
  const n = x.length
  for (let i = 0; i < n; i++) {
    const row = a[i]!
    for (let j = 0; j <= i; j++) {
      const other = a[j]!
      let sum = row[j]!
      for (let k = 0; k < j; k++) sum -= row[k]! * other[k]!
      if (i > j) row[j] = sum / other[j]!
      else if (sum > 0) row[i] = Math.sqrt(sum)
      else return false
    }
    let sum = x[i]!
    for (let k = 0; k < i; k++) sum -= row[k]! * x[k]!
    x[i] = sum / row[i]!
  }
  for (let i = n - 1; i >= 0; i--) {
    let sum = x[i]!
    for (let k = i + 1; k < n; k++) sum -= a[k]![i]! * x[k]!
    x[i] = sum / a[i]![i]!
  }
  return true
}

/** Find the fewest bands that follow the curve on engine 5, low to high.
 * The values sit on the steps of the EQ dials. The same curve always gives
 * the same bands. */
export function fitBands(curve: Curve, { rate = 48000, bands: most = 8, tolerance = .25 }: FitOptions = {}): MatchBand[] {
  const { target, weight, shape, rest } = fitting(curve, rate)
  const count = target.length
  if (!count) return []
  const enough = ({ rms, peak }: { rms: number; peak: number }) => rms <= tolerance && peak <= 3 * tolerance
  const largest = target.reduce((peak, db) => Math.max(peak, Math.abs(db)), 0)
  // Two bands could otherwise fight each other with huge opposite gains.
  const cap = Math.min(24, 1.1 * largest + 1)
  const top = Math.min(20000, .49 * rate)
  function bounded({ type, hz, gain, q }: MatchBand): MatchBand {
    const shelf = type !== 'peaking'
    return {
      type, hz: clamp(hz, 20, top), gain: clamp(gain, -cap, cap),
      q: shelf ? clamp(q, .35, 1.41) : clamp(q, .2, 6),
    }
  }

  // Candidates for the next band. Levels grow almost in step with gain, so
  // one curve per place and width is enough to find a good start.
  const candidates: { band: MatchBand; list: Float64Array; size: number }[] = []
  for (let octave = 0; octave < octaves; octave += 1 / 4) {
    const hz = 20 * 2 ** octave
    if (hz >= top) break
    const kinds: MatchBand[] = [.5, 1, 2, 4].map(q => ({ type: 'peaking', hz, gain: 6, q }))
    for (const type of ['lowshelf', 'highshelf'] as const) kinds.push({ type, hz, gain: 6, q: Math.SQRT1_2 })
    for (const band of kinds) {
      const list = shape(band)
      let size = 0
      for (let i = 0; i < count; i++) size += weight[i]! * list[i]! ** 2
      if (size > 0) candidates.push({ band, list, size })
    }
  }
  function next(bands: readonly MatchBand[], left: Float64Array) {
    let best: MatchBand | undefined, gained = 0
    for (const { band, list, size } of candidates) {
      if (band.type !== 'peaking' && bands.some(({ type }) => type === band.type)) continue
      let overlap = 0
      for (let i = 0; i < count; i++) overlap += weight[i]! * list[i]! * left[i]!
      const scale = clamp(overlap / size, -cap / 6, cap / 6)
      const gain = scale * (2 * overlap - scale * size)
      if (gain <= gained) continue
      gained = gain
      best = { ...band, gain: 6 * scale }
    }
    return best
  }

  // Move all bands together, a damped Gauss-Newton search over log
  // frequency, gain and log Q.
  const nudge = .01
  const move = ({ type, hz, gain, q }: MatchBand, a: number, b: number, c: number): MatchBand =>
    ({ type, hz: hz * 2 ** a, gain: gain + b, q: q * 2 ** c })
  function refine(bands: MatchBand[], rounds: number) {
    let shapes = bands.map(shape), now = rest(shapes)
    let damping = .01
    const n = 3 * bands.length
    for (let round = 0; round < rounds; round++) {
      const slopes: Float64Array[] = []
      bands.forEach((band, k) => {
        for (let axis = 0; axis < 3; axis++) {
          const list = shape(move(band, axis === 0 ? nudge : 0, axis === 1 ? nudge : 0, axis === 2 ? nudge : 0))
          for (let i = 0; i < count; i++) list[i] = (list[i]! - shapes[k]![i]!) / nudge
          slopes.push(list)
        }
      })
      const square = slopes.map(() => new Float64Array(n)), pull = new Float64Array(n)
      for (let j = 0; j < n; j++) {
        const a = slopes[j]!
        for (let k = 0; k <= j; k++) {
          const b = slopes[k]!
          let sum = 0
          for (let i = 0; i < count; i++) sum += weight[i]! * a[i]! * b[i]!
          square[j]![k] = sum
        }
        for (let i = 0; i < count; i++) pull[j] = pull[j]! + weight[i]! * a[i]! * now.left[i]!
      }
      let better = false
      for (let attempt = 0; attempt < 5 && !better; attempt++) {
        const system = square.map((row, j) => {
          const copy = row.slice()
          copy[j] = copy[j]! * (1 + damping) + 1e-6
          return copy
        })
        const step = pull.slice()
        if (!cholesky(system, step)) {
          damping *= 5
          continue
        }
        const trial = bands.map((band, k) => bounded(move(band,
          clamp(step[3 * k]!, -1, 1), step[3 * k + 1]!, clamp(step[3 * k + 2]!, -1, 1))))
        const lists = trial.map(shape), result = rest(lists)
        if (result.rms < now.rms) {
          better = result.rms < now.rms * .999
          bands = trial
          shapes = lists
          now = result
          damping /= 5
          if (!better) return { bands, ...now }
        } else damping *= 5
      }
      if (!better) break
    }
    return { bands, ...now }
  }

  const rounds = 8
  let fit = refine([], 0)
  const fits = [fit]
  const limit = clamp(Math.floor(most), 0, 8)
  while (fits.length <= limit && !enough(fit)) {
    const band = next(fit.bands, fit.left)
    if (!band) break
    fit = refine([...fit.bands, bounded(band)], rounds)
    fits.push(fit)
  }
  // Without a close fit, leave out the last bands that hardly helped.
  if (!enough(fit)) {
    const best = Math.min(...fits.map(({ rms }) => rms))
    fit = fits.find(({ rms }) => rms <= 1.1 * best)!
  }
  // An early band can lose its use once the later ones have settled.
  while (fit.bands.length > 1) {
    const least = fit.bands.reduce((a, b) => Math.abs(b.gain) < Math.abs(a.gain) ? b : a)
    const fewer = refine(fit.bands.filter(band => band !== least), rounds)
    if (enough(fit) ? !enough(fewer) : fewer.rms > 1.05 * fit.rms) break
    fit = fewer
  }
  // Match the dials, so the song keeps exactly what was fitted.
  const round = (value: number) => Math.round(value * 100) / 100
  return fit.bands
    .map(({ type, hz, gain, q }) => ({ type, hz: Math.round(hz), gain: round(gain), q: round(q) }))
    .filter(({ gain }) => Math.abs(gain) >= .1)
    .sort((a, b) => a.hz - b.hz)
}
