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
    const contrast = Math.max(head * 0.12, 2.65 * Math.sqrt(this.deviation))
    // Limit the influence of a single large hit on the following measures.
    this.deviation += (Math.min(rise, 0.5 * head) ** 2 - this.deviation) * decay
    const pulse = Math.tanh(rise / contrast)
    const sustain = energy / head
    const gate = Math.min(1, Math.max(0, energy / floor - 1))
    const wet = gate * 0.95 * (sustain + (pulse - sustain) * attack)
    return dry + (wet - dry) * amount
  }
}

interface Listener<T> {
  sample(settings: T, rms: number, peak: number, dt: number): void
}

// Resolve the same small time slices at every display refresh rate. The
// analyser holds a little over 150 ms so a quiet kick between slow frames
// need not be discarded. No input node connects to a speaker or recorder.
export class MusicWindow {
  private readonly stride: number
  private readonly powers = new Float64Array(16)
  private readonly peaks = new Float32Array(16)
  private readonly right: Float32Array<ArrayBuffer>
  private cursor = 0
  private lastFrame = -1
  private count = 0
  private power = 0
  private top = 0

  constructor(
    private readonly rate: number,
    length: number,
  ) {
    this.stride = Math.max(1, Math.round(rate * 0.006))
    this.right = new Float32Array(length)
  }

  reset() {
    this.lastFrame = -1
    this.count = this.power = this.top = this.cursor = 0
    this.powers.fill(0)
    this.peaks.fill(0)
  }

  read<T extends Sensitivity>(
    s: T,
    meters: readonly AnalyserNode[],
    left: Float32Array<ArrayBuffer>,
    time: number,
    dt: number,
    follower: Listener<T>,
  ) {
    const end = Math.round(time * this.rate)
    // Use the audio clock within the history. On a long interruption the
    // display can resume much later than a suspended context.
    const rendered = Math.round(dt * this.rate)
    const elapsed =
      this.lastFrame < 0 ? rendered : Math.max(rendered > left.length ? rendered : 0, end - this.lastFrame)
    this.lastFrame = end
    if (elapsed <= 0) return
    if (elapsed > left.length) {
      this.reset()
      this.lastFrame = end
      follower.sample(s, 0, 0, (elapsed - left.length) / this.rate)
    }
    meters[0]!.getFloatTimeDomainData(left)
    meters[1]!.getFloatTimeDomainData(this.right)
    const blocks = Math.min(
      this.powers.length,
      Math.max(1, Math.round((s.chainWindow * 0.001 * this.rate) / this.stride)),
    )
    for (let i = Math.max(0, left.length - elapsed); i < left.length; i++) {
      const a = left[i]!,
        b = this.right[i]!
      this.power += a * a + b * b
      this.top = Math.max(this.top, Math.abs(a), Math.abs(b))
      if (++this.count !== this.stride) continue
      this.powers[this.cursor] = this.power
      this.peaks[this.cursor] = this.top
      let sum = 0,
        peak = 0
      for (let n = 0; n < blocks; n++) {
        const slot = (this.cursor + this.powers.length - n) % this.powers.length
        sum += this.powers[slot]!
        peak = Math.max(peak, this.peaks[slot]!)
      }
      this.cursor = (this.cursor + 1) % this.powers.length
      follower.sample(s, Math.sqrt(sum / (2 * blocks * this.stride)), peak, this.stride / this.rate)
      this.count = this.power = this.top = 0
    }
  }
}
