import { amplitudeDb as decibels, dbPosition as intensity, spectrumDepth } from '@waterfallsim/sdk/audio/decibels'
import { stereoLines } from '@waterfallsim/sdk/audio/spectrum'
import { stereoStats } from '@waterfallsim/sdk/audio/stereo-stats'
import { analyserWindow, stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'

export { stereoStats }

// Ten octaves, from 20 Hz to 20 kHz, with 20 columns per half octave.
// Keep physical levels for readout. Only the drawing clamps to the scale.
export const bands = 400
export const seconds = 4
export const maxHistory = 12
export const hzAt = (p: number) => 20 * 1000 ** p
export const hzPosition = (hz: number) => Math.log10(hz / 20) / 3
export { decibels, intensity }
export const silence = -spectrumDepth

// A .5 sine on a line reads −6.02 dBFS. Between lines the same energy
// spreads across several bins. The strongest line alone will read lower.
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
        peak = a === b || !p ? a : a * (1 - p) + b * p
      }
      output[i] = peak
    }
    return { hz, max }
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

function snapshot(left: Float32Array<ArrayBuffer>, start: number) {
  const right = new Float32Array(left.length)
  return { left, right, l: band(), r: band(), levels: stereoStats(left, right, start), strongest: 0 }
}

// A desktop projection and a window can display the same tap. Keep the
// analyser pair and FFT plan until the last reader leaves. Only a snapshot
// at the same audio time can stand in for a fresh one.
function spectrum(tap: AudioNode) {
  const ctx = tap.context, history = .16
  // A denied compile or a failed instance cannot leave a half-open tap.
  // Build the exact FFT window before allocating or connecting either ear.
  const { size } = analyserWindow(ctx.sampleRate, history)
  const fft = stereoLines(size)
  const scale = spectralScale(ctx.sampleRate, size)
  const feed = ctx.createGain()
  const { meters, samples, start, disconnect } = stereoAnalysers(ctx, feed, history)
  try {
    tap.connect(feed)
  } catch (cause) {
    disconnect()
    throw cause
  }
  function measure(current: ReturnType<typeof snapshot>) {
    const { left, right, l, r } = current
    meters[0]!.getFloatTimeDomainData(left)
    meters[1]!.getFloatTimeDomainData(right)
    current.levels = stereoStats(left, right, start)
    fft.read(left, right)
    const a = scale(fft.left, l), b = scale(fft.right, r)
    current.strongest = a.max > b.max ? a.hz : b.hz
  }
  let at = -Infinity
  let latest: ReturnType<typeof snapshot> | undefined
  return {
    readers: 0, start,
    allocate() {
      const left = this.readers ? new Float32Array(samples.length) : samples
      this.readers++
      return snapshot(left, start)
    },
    measure(now: number, current: ReturnType<typeof snapshot>) {
      // Public frames are writable. Keep a private reading only when
      // several views share the analyser. A lone reader needs no copies.
      if (this.readers === 1) {
        latest = undefined
        measure(current)
        return
      }
      if (!latest || at !== now) {
        latest ??= snapshot(new Float32Array(samples.length), start)
        measure(latest)
        at = now
      }
      current.left.set(latest.left)
      current.right.set(latest.right)
      current.l.set(latest.l)
      current.r.set(latest.r)
      current.levels = { ...latest.levels }
      current.strongest = latest.strongest
    },
    close() {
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
const spectra = new WeakMap<AudioNode, ReturnType<typeof spectrum>>()

/** Hold, peak decay and history belong to a view. Never write a live
 * update into the arrays a paused window may still be displaying. */
export function openSpectra(tap: AudioNode) {
  const input = spectra.get(tap) ?? spectrum(tap)
  if (input.readers === 0) spectra.set(tap, input)
  const history = new SpectraHistory()
  const data = input.allocate()
  const frame = { ...data, history, start: input.start, rate: tap.context.sampleRate, rangePeak: 0 }
  let closed = false
  return {
    tap, frame,
    read() {
      const now = tap.context.currentTime
      if (closed || history.current.at === now) return false
      input.measure(now, data)
      const { levels, strongest, l, r } = data
      frame.levels = levels
      frame.strongest = strongest
      // Let a transient widen both axes immediately, then ease back.
      frame.rangePeak = Math.max(levels.peak, frame.rangePeak * Math.exp((history.current.at - now) / .8))
      history.add(now, l, r, levels)
      return true
    },
    close() {
      if (closed) return
      closed = true
      if (--input.readers) return
      spectra.delete(tap)
      input.close()
    },
  }
}
export type SpectraFrame = ReturnType<typeof openSpectra>['frame']
