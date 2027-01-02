import { EnergyWindow, splitBands } from '@waterfallsim/studio/scene/music-bands'

/** Extra detector controls are zero-impact on manual mic and Water patches. */
export const manualSensitivity = { chainAdapt: 0, chainMemory: 1.6, chainWindow: 24 }
type Sensitivity = typeof manualSensitivity
type Trim = Sensitivity & {
  chainGate: number
  chainTransient: number
}

/** Track the local crest and the scale of onsets independently. A limiter can
 * pin a song's peaks while its short-term power still contains the kick. */
export class MusicContrast {
  private crest = 0
  private deviation = 0

  reset() {
    this.crest = this.deviation = 0
  }

  shape(s: Trim, energy: number, bed: number, dt: number) {
    const amount = s.chainAdapt / 100
    const attack = s.chainTransient / 100
    const dry = Math.max(0, energy - bed * attack)
    if (!amount) {
      this.reset()
      return dry
    }
    // Release toward the current level over the selected memory. Limit
    // normalization below the noise floor even after a long, silent intro.
    const decay = -Math.expm1(-dt / s.chainMemory)
    this.crest = Math.max(energy, this.crest + (energy - this.crest) * decay)
    const floor = 10 ** (s.chainGate / 20)
    const head = Math.max(4 * floor, this.crest)
    const rise = Math.max(0, energy - bed)
    // Measure this rise against previous onsets before updating the running mean
    // square. Its square root has amplitude units again. The 12% floor keeps tiny
    // variations above a steady bed from looking like strong attacks.
    const contrast = Math.max(head * 0.12, 2.65 * Math.sqrt(this.deviation))
    // Limit the influence of a single large hit on the following measures.
    this.deviation += (Math.min(rise, 0.5 * head) ** 2 - this.deviation) * decay
    const pulse = Math.tanh(rise / contrast)
    const sustain = energy / head
    // At full adaptation and clear of both floors, scaling the whole input scales
    // rise, contrast, energy and head together. Taking 20 dB off a test signal
    // left the response unchanged. Near the floor the ratios stop cancelling. The
    // gate opens from one to two times floor.
    const gate = Math.min(1, Math.max(0, energy / floor - 1))
    const wet = gate * 0.95 * (sustain + (pulse - sustain) * attack)
    return dry + (wet - dry) * amount
  }
}

/** What the window asks of an analyser, one for each ear. */
export type Ear = Pick<AnalyserNode, 'getFloatTimeDomainData'>

interface Listener<T> {
  sample(settings: T, rms: number, peak: number, dt: number, weight?: number): void
}

// Resolve the same small time slices at every display refresh rate. The
// analyser holds a little over 150 ms so a quiet kick between slow frames
// need not be discarded. No input node connects to a speaker or recorder.
export class MusicWindow {
  private readonly stride: number
  private readonly right: Float32Array<ArrayBuffer>
  private combined = new EnergyWindow()
  private bands: ReturnType<typeof splitBands> | undefined
  private reference = 0
  private lastFrame = -1
  private count = 0

  constructor(
    private readonly rate: number,
    length: number,
  ) {
    this.stride = Math.max(1, Math.round(rate * 0.006))
    this.right = new Float32Array(length)
  }

  reset() {
    this.lastFrame = -1
    this.count = this.reference = 0
    this.combined = new EnergyWindow()
    this.bands = undefined
  }

  read<T extends Sensitivity>(
    s: T,
    meters: readonly Ear[],
    left: Float32Array<ArrayBuffer>,
    time: number,
    dt: number,
    follower: Listener<T>,
    listeners?: readonly Listener<T>[],
    manualStart = 0,
  ) {
    this.analyze(s, left, this.right, time, dt, follower, listeners, manualStart, meters)
  }

  /** The same detector for an authored sidechain, with no live input,
   * AnalyserNode or resampling required. Time is the end of this block. */
  readPCM<T extends Sensitivity>(
    s: T, left: Float32Array, right: Float32Array, time: number, dt: number,
    follower: Listener<T>, listeners?: readonly Listener<T>[],
  ) {
    if (!left.length || left.length !== right.length) throw RangeError('Expected equal, nonempty PCM channels')
    this.analyze(s, left, right, time, dt, follower, listeners, 0)
  }

  private analyze<T extends Sensitivity>(
    s: T, left: Float32Array, right: Float32Array, time: number, dt: number,
    follower: Listener<T>, listeners: readonly Listener<T>[] | undefined, manualStart: number,
    meters?: readonly Ear[],
  ) {
    const end = Math.round(time * this.rate)
    // Use the audio clock within the history. On a long interruption the
    // display can resume much later than a suspended context.
    const rendered = Math.round(dt * this.rate)
    const elapsed =
      this.lastFrame < 0 ? rendered : Math.max(rendered > left.length ? rendered : 0, end - this.lastFrame)
    if (elapsed > left.length) {
      this.reset()
      const gap = (elapsed - left.length) / this.rate
      if (s.chainAdapt) follower.sample(s, 0, 0, gap)
      if (listeners) for (const lane of listeners) lane.sample(s, 0, 0, gap)
    }
    this.lastFrame = end
    if (listeners) this.bands ??= splitBands(this.rate)
    else if (this.bands) {
      this.reference = 0
      this.bands = undefined
    }
    if (elapsed <= 0 && s.chainAdapt) return
    if (meters) {
      meters[0]!.getFloatTimeDomainData(left as Float32Array<ArrayBuffer>)
      meters[1]!.getFloatTimeDomainData(this.right)
    }
    // Opening meters on a manual patch must leave the original combined
    // 43 ms reading untouched. Reuse the two copies already made above.
    if (!s.chainAdapt) {
      let sum = 0,
        peak = 0
      for (const ear of [left, right]) {
        for (let i = manualStart; i < ear.length; i++) {
          const x = ear[i]!
          sum += x * x
          peak = Math.max(peak, Math.abs(x))
        }
      }
      follower.sample(s, Math.sqrt(sum / (2 * (left.length - manualStart))), peak, dt)
    }
    const blocks = Math.min(16, Math.max(1, Math.round((s.chainWindow * 0.001 * this.rate) / this.stride)))
    const interval = this.stride / this.rate
    const bands = this.bands
    // Only elapsed samples are new. At 48 kHz a 24 ms window spans four strides of
    // 288. One unit pulse in both ears at frame 287 gives RMS 1/√1152 for four
    // readings, then zero. Splitting that first stride into 127 + 161 frames gave
    // the same result.
    for (let i = Math.max(0, left.length - elapsed); i < left.length; i++) {
      const a = left[i]!,
        b = right[i]!
      this.combined.push(a, b)
      if (bands) {
        bands[0].push(a, b)
        bands[1].push(a, b)
        bands[2].push(a, b)
      }
      if (++this.count !== this.stride) continue
      this.count = 0
      this.combined.measure(blocks, this.stride)
      if (s.chainAdapt) follower.sample(s, this.combined.rms, this.combined.peak, interval)
      if (!listeners || !bands) continue
      this.reference = Math.max(this.combined.rms, this.reference * Math.exp(-interval / 0.09))
      for (let n = 0; n < bands.length; n++) {
        const band = bands[n]!
        band.measure(blocks, this.stride)
        // Don't let automatic gain turn filter leakage into a full beat in
        // an empty band. Scale the guard with the song, even at low volume.
        const ratio = this.combined.rms ? band.rms / this.reference : 0
        // At full adaptation the smooth ramp starts at 2% of the reference RMS and
        // reaches full weight at 15% for treble or 30% for bass and mids. With
        // adaptation off, every band has weight one.
        const focus = Math.max(0, Math.min(1, (ratio - 0.02) / (n === 2 ? 0.13 : 0.28)))
        const weight = 1 - (1 - focus * focus * (3 - 2 * focus)) * (s.chainAdapt / 100)
        listeners[n]!.sample(s, band.rms, band.peak, interval, weight)
      }
    }
  }
}
