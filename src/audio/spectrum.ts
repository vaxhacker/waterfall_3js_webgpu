import { powerDb } from '@waterfallsim/sdk/audio/decibels'
import { fourier, separate } from '@waterfallsim/sdk/audio/fourier'

/** One-sided line peaks in dBFS. Feed the exact PCM captured for the
 * waveform. The display may smooth its drawing, never the measurement.
 * A bin-centred sine contributes half its amplitude per side times the
 * window sum. DC and Nyquist have only one side. */
export function stereoLines(size: number) {
  if (!Number.isInteger(size) || size < 32 || size > 32768 || (size & (size - 1)))
    throw new RangeError('Expected a power of two from 32 to 32768 samples')
  const transform = fourier(size), half = size >> 1
  const re = new Float64Array(size), im = new Float64Array(size)
  const pairs = new Float32Array((half + 1) * 4)
  const left = new Float32Array(half + 1), right = new Float32Array(half + 1)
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
    // Keep a silent channel exactly silent, even beside a loud one.
    if (!haveL) left.fill(-Infinity)
    if (!haveR) right.fill(-Infinity)
    if (!haveL && !haveR) return
    transform(re, im)
    separate(re, im, pairs, 0, scale)
    for (let i = 0, k = 0; i <= half; i++, k += 4) {
      const factor = i === 0 || i === half ? .25 : 1
      const a = pairs[k]!, b = pairs[k + 1]!, c = pairs[k + 2]!, d = pairs[k + 3]!
      if (haveL) left[i] = powerDb(factor * (a * a + b * b))
      if (haveR) right[i] = powerDb(factor * (c * c + d * d))
    }
  }
  return { left, right, read }
}
