import { powerDb } from '@waterfallsim/sdk/audio/decibels'
import { fourier, prepareFourier, separate, workletFourier } from '@waterfallsim/sdk/audio/fourier'

// Only the FFT scratch can be shared between open EQ windows. Their PCM,
// Blackman windows and peak data stay independent, even at the same size.
const choose = workletFourier(fourier)

/** One-sided line peaks in dBFS. Feed the exact PCM captured for the
 * waveform. The display may smooth its drawing, never the measurement.
 * A bin-centred sine contributes half its amplitude per side times the
 * window sum. DC and Nyquist have only one side. */
function analysis(size: number, plotted: boolean) {
  if (!Number.isInteger(size) || size < 32 || size > 32768 || (size & (size - 1)))
    throw new RangeError('Expected a power of two from 32 to 32768 samples')
  const fallback = fourier(size), half = size >> 1
  let transform = fallback
  // Paint immediately and switch on the next frame after compilation.
  if (plotted && size <= 8192) void prepareFourier().then(module => {
    if (module) transform = choose(module)(size)
  })
  const re = new Float64Array(size), im = new Float64Array(size)
  const pairs = new Float32Array((half + 1) * 4)
  // Periodic Blackman. Derive the scale from the actual window.
  const window = new Float64Array(size)
  let sum = 0
  for (let i = 0; i < size; i++) {
    const angle = 2 * Math.PI * i / size
    const weight = .42 - .5 * Math.cos(angle) + .08 * Math.cos(2 * angle)
    window[i] = weight
    sum += weight
  }
  const scale = 2 / sum
  function read(l: Float32Array, r: Float32Array) {
    if (l.length !== size || r.length !== size) throw new RangeError('Expected one frame per channel')
    let haveL = false, haveR = false
    for (let i = 0; i < size; i++) {
      const a = l[i]!, b = r[i]!
      re[i] = Number.isFinite(a) ? a * window[i]! : 0
      im[i] = Number.isFinite(b) ? b * window[i]! : 0
      haveL ||= re[i] !== 0
      haveR ||= im[i] !== 0
    }
    if (!haveL && !haveR) return 0
    // The accelerated transform copies its results out only after success.
    try {
      transform(re, im)
    } catch {
      transform = fallback
      fallback(re, im)
    }
    separate(re, im, pairs, 0, scale)
    return (haveL ? 1 : 0) | (haveR ? 2 : 0)
  }
  return { read, pairs, half }
}

export function stereoLines(size: number) {
  const frame = analysis(size, false), { pairs, half } = frame
  const left = new Float32Array(half + 1), right = new Float32Array(half + 1)
  function read(l: Float32Array, r: Float32Array) {
    const mask = frame.read(l, r), haveL = mask & 1, haveR = mask & 2
    // Keep a silent channel exactly silent, even beside a loud one.
    if (!haveL) left.fill(-Infinity)
    if (!haveR) right.fill(-Infinity)
    if (!mask) return
    for (let i = 0, k = 0; i <= half; i++, k += 4) {
      const factor = i === 0 || i === half ? .25 : 1
      const a = pairs[k]!, b = pairs[k + 1]!, c = pairs[k + 2]!, d = pairs[k + 3]!
      if (haveL) left[i] = powerDb(factor * (a * a + b * b))
      if (haveR) right[i] = powerDb(factor * (c * c + d * d))
    }
  }
  return { left, right, read }
}

/** EQ plots need only the strongest line in each column. Power is
 * monotonic in dB, so take the maximum before the logarithm. Keep the
 * same float32 boundaries as stereoLines, even at Nyquist. */
export function stereoColumns(size: number) {
  const frame = analysis(size, true), { pairs, half } = frame
  return (left: Float32Array, right: Float32Array, edges: Uint32Array, bins: Float32Array) => {
    const mask = frame.read(left, right)
    if (!mask) return bins.fill(-Infinity)
    const haveL = mask & 1, haveR = mask & 2
    for (let i = 0; i < bins.length; i++) {
      const first = edges[i]!, last = Math.min(half + 1, Math.max(first + 1, edges[i + 1]!))
      let peak = 0
      for (let j = first; j < last; j++) {
        const k = j * 4, factor = j === 0 || j === half ? .25 : 1
        const a = pairs[k]!, b = pairs[k + 1]!, c = pairs[k + 2]!, d = pairs[k + 3]!
        if (haveL) peak = Math.max(peak, factor * (a * a + b * b))
        if (haveR) peak = Math.max(peak, factor * (c * c + d * d))
      }
      bins[i] = powerDb(peak)
    }
    return bins
  }
}
