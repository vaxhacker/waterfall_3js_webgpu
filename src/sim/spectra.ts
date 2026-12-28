import { stereoAnalysers } from './audio-nodes'

// Ten octaves, from 20 Hz to 20 kHz, with 20 columns per half octave.
// Keep physical levels for readout. Only the drawing clamps to the scale.
export const bands = 400
export const seconds = 4
export const maxHistory = 12
export const hzAt = (p: number) => 20 * 1000 ** p
export const hzPosition = (hz: number) => Math.log10(hz / 20) / 3
export const decibels = (x: number) => 20 * Math.log10(x)
export const silence = -96
export const intensity = (db: number, range = -silence) => Math.max(0, Math.min(1, 1 + db / range))

/** The analyser returns the magnitude of one side of a normalized DFT
 * after a Blackman window (mean 0.42). Calibrate a bin-centred sine at
 * full amplitude to 0 dBFS. These are narrowband peaks, not total power. */
// At 48 kHz with 8192 samples, a .5 sine at 750 Hz lands on bin 128. The raw peak
// read −19.58 dB and the corrected one −6.02. Moving half a bin to 752.93 Hz
// spread the same tone across bins. The highest then read −7.12 dB.
const calibration = -decibels(.42 / 2)
const band = () => new Float32Array(bands).fill(-Infinity)

function spectralScale(sampleRate: number, fft: number) {
  // A bin lies in [lo, hi) exactly when ceil(lo) ≤ j < ceil(hi), with both edges
  // in bin units. Adjacent columns never claim the same integer bin. A narrow
  // column with no bin interpolates at its centre instead.
  const centres = Float64Array.from({ length: bands }, (_, i) => hzAt((i + .5) / bands) * fft / sampleRate)
  const edges = Uint32Array.from({ length: bands + 1 }, (_, i) => Math.ceil(hzAt(i / bands) * fft / sampleRate))
  return (input: Float32Array, output: Float32Array) => {
    let max = -Infinity, hz = 0
    for (let i = 0; i < bands; i++) {
      const first = edges[i]!, last = Math.min(edges[i + 1]!, input.length)
      let peak = -Infinity
      for (let j = first; j < last; j++) {
        const db = input[j]!
        peak = Math.max(peak, db)
        if (db > max) {
          max = db
          hz = j * sampleRate / fft
        }
      }
      // Below one FFT line per column, interpolate to the centre. Never
      // extend the last visible line past the sample rate's Nyquist limit.
      const centre = centres[i]!
      if (first === last && centre < input.length) {
        const k = Math.floor(centre), p = centre - k
        const a = input[k]!, b = input[k + 1] ?? a
        peak = a === b ? a : a * (1 - p) + b * p
      }
      output[i] = peak + calibration
    }
    return { hz, max }
  }
}

export function stereoStats(left: Float32Array, right: Float32Array, start = 0) {
  let peakL = 0, peakR = 0, ll = 0, rr = 0, lr = 0
  for (let i = start; i < left.length; i++) {
    const l = left[i]!, r = right[i]!
    peakL = Math.max(peakL, Math.abs(l))
    peakR = Math.max(peakR, Math.abs(r))
    ll += l * l
    rr += r * r
    lr += l * r
  }
  return {
    peakL, peakR, peak: Math.max(peakL, peakR),
    // Opposite unit sines give zero in a mono sum but √((.5 + .5)/2) ≈ .707 here.
    // Silencing one side brings this stereo RMS down to .5.
    rms: Math.sqrt((ll + rr) / (2 * (left.length - start))),
    // Dividing by the two channel norms gives +1 for identical signals and -1 for
    // inverted copies. If either side is silent the angle is undefined. A displayed
    // zero would suggest two uncorrelated signals.
    correlation: ll && rr ? Math.max(-1, Math.min(1, lr / Math.sqrt(ll * rr))) : undefined,
  }
}

// Audio-clock history. Short gaps between samples are quantized to the
// nearest measured frame. Long gaps stay empty, including after a hold.
export class SpectraHistory {
  private readonly frames = Array.from({ length: maxHistory * 20 + 2 }, () => ({
    at: -Infinity, bins: band(), peakL: 0, peakR: 0, rms: 0,
  }))
  private first = 0
  get current() { return this.frames[this.first]! }
  add(now: number, l: Float32Array, r: Float32Array, levels: ReturnType<typeof stereoStats>) {
    this.first = (this.first + 1) % this.frames.length
    const row = this.current
    row.at = now
    row.peakL = levels.peakL
    row.peakR = levels.peakR
    row.rms = levels.rms
    for (let i = 0; i < bands; i++) row.bins[i] = Math.max(l[i]!, r[i]!)
  }
  /** Return one snapshot per step, from now back to the oldest visible row. */
  rows(count: number, tolerance: number, span = seconds) {
    const list = this.frames
    const result = []
    let pos = this.first, row = this.current
    for (let i = 0; i < count; i++) {
      // Both ends are visible, so n rows span n−1 gaps. With five rows and
      // readings at 0, 1, 3 and 4 s, tolerance .1 s leaves the centre row empty.
      const target = this.current.at - i * span / (count - 1)
      while (row.at > target) {
        const prev = (pos + list.length - 1) % list.length
        const before = list[prev]!
        if (before.at >= row.at || target - before.at > row.at - target) break
        row = before
        pos = prev
      }
      result.push(Math.abs(target - row.at) <= tolerance ? row : undefined)
    }
    return result
  }
}

/** Only the visible instrument owns this tap. The temporary feed never
 * touches a speaker, recorder, mix fader or the equalizer's own analyser. */
export function openSpectra(tap: AudioNode) {
  const ctx = tap.context
  const feed = tap.connect(ctx.createGain())
  const { meters, samples: left, start, disconnect } = stereoAnalysers(ctx, feed, .16)
  for (const analyser of meters) analyser.smoothingTimeConstant = 0
  const right = new Float32Array(left.length)
  const fft = new Float32Array(left.length / 2)
  const scale = spectralScale(ctx.sampleRate, left.length)
  const l = band(), r = band()
  const history = new SpectraHistory()
  let closed = false
  const frame = {
    left, right, l, r, history, start,
    rate: ctx.sampleRate,
    levels: stereoStats(left, right, start),
    strongest: 0, rangePeak: 0,
  }
  return {
    tap, frame,
    read() {
      const now = ctx.currentTime
      if (closed || history.current.at === now) return false
      meters[0]!.getFloatTimeDomainData(left)
      meters[1]!.getFloatTimeDomainData(right)
      frame.levels = stereoStats(left, right, start)
      // Let a transient widen both axes immediately, then ease back.
      // The displayed samples, peak and RMS remain untouched.
      frame.rangePeak = Math.max(frame.levels.peak, frame.rangePeak * Math.exp((history.current.at - now) / .8))
      if (frame.levels.peak < 1e-7) {
        l.fill(-Infinity)
        r.fill(-Infinity)
        frame.strongest = 0
        history.add(now, l, r, frame.levels)
        return true
      }
      meters[0]!.getFloatFrequencyData(fft)
      const a = scale(fft, l)
      meters[1]!.getFloatFrequencyData(fft)
      const b = scale(fft, r)
      frame.strongest = a.max > b.max ? a.hz : b.hz
      history.add(now, l, r, frame.levels)
      return true
    },
    close() {
      if (closed) return
      closed = true
      disconnect()
      feed.disconnect()
      try {
        tap.disconnect(feed)
      } catch (error) {
        // Retiring a cue can already have disconnected all its outputs.
        if (!(error instanceof DOMException && error.name === 'InvalidAccessError')) throw error
      }
    },
  }
}
export type SpectraFrame = ReturnType<typeof openSpectra>['frame']
