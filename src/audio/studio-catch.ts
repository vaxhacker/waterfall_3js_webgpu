import type { gainWindow } from '@waterfallsim/studio/audio/gain-window'
import type { peakCurve } from '@waterfallsim/studio/audio/peak-limiter'
import type { PeakFactor, peakInterpolator } from '@waterfallsim/studio/audio/true-peak'

/** One independent channel. Split, never stack, the host delay between a
 * sample attack and the final intersample detector. A change of voicing
 * changes gain only. The read heads never move. */
export function studioCatch(rate: number, ahead: number, parts: {
  window: typeof gainWindow
  interpolate: typeof peakInterpolator
  curve: typeof peakCurve
}) {
  const first = Math.floor(ahead / 4), last = ahead - first
  const size = 2 ** Math.ceil(Math.log2(ahead + 2)), mask = size - 1
  const audio = new Float64Array(size), caught = new Float64Array(size)
  const main = new Float64Array(size).fill(1)
  const maxHold = Math.round(.05 * rate)
  const bassHold = Math.round(.013 * rate)
  const peak = parts.window(first, maxHold)
  const short = peak.attack(Math.floor(first / 3)), smooth = peak.attack(first)
  const recon = parts.window(last, maxHold), curve = parts.curve()
  const width = Math.max(2, Math.min(64, 2 * last))
  const long = parts.interpolate(width).channel()
  const near = width > 24 ? parts.interpolate().channel() : undefined
  const shape = recon.attack(Math.max(0, last - width / 2 - 6))
  let recover = 1
  const release = -Math.expm1(-1 / (.012 * rate))
  let frame = 0, gain = 1, correction = 1, fast = 0, soft = 0
  let factor: PeakFactor = 1
  const step = 1 / Math.max(1, ahead)
  function configure(quality: PeakFactor, recoveryMs: number) {
    recover = -Math.expm1(-1000 / (recoveryMs * rate))
    factor = quality
    curve.configure(0, factor, last, true)
  }
  function tick(x: number, ceiling: number, mode: number, hold: number, program?: number, steady = false) {
    // Keep React clipping and the short recovery on isolated tips. On a
    // sustained overload, bridge bass crests in both detectors and fade
    // React into the short predictor instead of shaving every cycle.
    if (program !== undefined && steady) {
      hold = Math.max(hold, bassHold)
      if (!mode) mode = 1
    }
    audio[frame & mask] = x
    const y = audio[(frame - first) & mask]!
    // Hold the total cut. Pay only the part still missing at the delayed sample.
    main[frame & mask] = program ?? 1
    const limit = ceiling * (program ?? 1)
    const want = Math.abs(x) > limit ? limit / Math.abs(x) : 1
    const low = peak.minimum(want, hold)
    gain = Math.min(low, gain + (low - gain) * recover)
    const a = short(gain), b = smooth(gain)
    const react = Math.abs(y) > ceiling ? ceiling / Math.abs(y) : 1
    // Crossfade the three bounded gains. Keeping both predictors warm
    // prevents even a single frame from escaping on live mode changes.
    const shortTarget = +(mode === 1), smoothTarget = +(mode === 2)
    if (!frame) {
      fast = shortTarget
      soft = smoothTarget
    }
    fast += Math.max(-step, Math.min(step, shortTarget - fast))
    soft += Math.max(-step, Math.min(step, smoothTarget - soft))
    // A rapid reversal can leave two fades overlapping. Use the residual
    // as the React weight and keep all three nonnegative.
    soft = Math.min(soft, 1 - fast)
    const applied = main[(frame - first) & mask]!
    state.catchGain = program === undefined
      ? (1 - fast - soft) * react + fast * a + soft * b
      : (1 - fast - soft) * react + fast * Math.min(1, a / applied) + soft * Math.min(1, b / applied)
    const v = y * state.catchGain
    caught[frame & mask] = v
    const p = Math.max(long(v, factor), near ? near(v, factor) : 0)
    // The intersample margin needs the same hold across low-frequency peaks.
    const required = recon.minimum(curve.gain(p, ceiling), program === undefined ? 0 : hold)
    correction = Math.min(required, correction + (required - correction) * release)
    state.correction = shape(correction)
    return caught[(frame++ - last) & mask]! * state.correction
  }
  const state = { configure, tick, catchGain: 1, correction: 1 }
  return state
}
