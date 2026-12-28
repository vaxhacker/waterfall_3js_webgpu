import { limiter, type LimiterDesign } from './limiter-design'

export interface LimiterMeter {
  input: number
  left: number
  right: number
  reduction: number
}

/** How far the limiter looks ahead, and so how late it plays, in seconds. */
export const limiterAhead = 0.0015

// Linked sample-peak limiter. It plays 1.5 ms late, so the gain is already
// down when a peak arrives and never has to jump. Holding the lowest gain for
// 13 ms more spans half a cycle of the deepest bass. Without that the gain
// follows each swing of the wave, which is heard as buzz.
// Send a correction to a permanent wire, as on the Glue bus.
export function limiterKernel(rate: number, immediate = true, seconds = limiterAhead) {
  const db = Math.LN10 / 20
  const slew = -Math.expm1(-1 / (0.008 * rate))
  const fall = Math.exp(-1 / (0.28 * rate))
  const ahead = Math.round(seconds * rate)
  const span = ahead + Math.round(0.013 * rate)
  const size = 2 ** Math.ceil(Math.log2(span + 2)), mask = size - 1
  const delayL = new Float32Array(size), delayR = new Float32Array(size)
  // Gains wanted within the span, lowest first. Each new one removes those
  // before it that it undercuts, so the first is always the minimum.
  const wanted = new Float64Array(size), frames = new Float64Array(size)
  // Two running averages in a row make a smooth, triangular fade that spans
  // the lookahead exactly, for the cost of four additions.
  // Cascading averages of lengths near and far spans near + far - 1 samples, including
  // the current sample. The oldest term is exactly ahead frames back, aligned with the
  // audio read below.
  const near = (ahead >> 1) + 1, far = ahead + 2 - near
  const held = new Float64Array(size).fill(1), eased = new Float64Array(size).fill(1)
  let nearSum = near, farSum = far
  const meter: LimiterMeter = { input: 0, left: 0, right: 0, reduction: 0 }
  let gain = 1, ceiling = 1, recovered = 1, blend = 0, reduction = 0
  let frame = 0, first = 0, end = 0, limited = -Infinity
  function process(
    s: LimiterDesign, left: Float32Array, right: Float32Array,
    deltaL: Float32Array, deltaR: Float32Array,
  ) {
    const target = Math.exp(s.audioLimiterGain * db)
    const limit = Math.exp(s.audioLimiterCeiling * db)
    const release = -Math.expm1(-1000 / (s.audioLimiterRelease * rate))
    const on = s.audioLimiterBypass >= 0.5 ? 0 : 1
    if (immediate) {
      blend = on
      gain = target
      ceiling = limit
      immediate = false
    }
    for (let i = 0; i < left.length; i++, frame++) {
      gain += (target - gain) * slew
      ceiling += (limit - ceiling) * slew
      blend += (on - blend) * slew
      if (!on && blend < 1e-6) blend = 0
      const l = left[i] ?? 0, r = right[i] ?? l
      const peak = gain * Math.max(Math.abs(l), Math.abs(r))
      const want = peak > ceiling ? ceiling / peak : 1
      // Keep a monotonic queue of gain requests. A newer, lower gain outlives every
      // larger one it removes. Expire old frames at the front. Only array addresses
      // wrap, so age comparisons still work across the ring boundary.
      while (end > first && wanted[(end - 1) & mask]! >= want) end--
      wanted[end & mask] = want
      frames[end & mask] = frame
      end++
      while (frames[first & mask]! < frame - span) first++
      const lowest = wanted[first & mask]!
      recovered = Math.min(lowest, recovered + (lowest - recovered) * release)
      if (recovered > 0.9999999) recovered = lowest
      held[frame & mask] = recovered
      if (recovered < 1) limited = frame
      // Every gain in this average already knows about the sample it is for.
      nearSum += recovered - held[(frame - near) & mask]!
      const average = nearSum / near
      farSum += average - eased[(frame - far) & mask]!
      eased[frame & mask] = average
      let attenuation = farSum / far
      if (frame - limited > ahead) {
        // Nothing to limit. Drop the rounding errors of both sums.
        attenuation = eased[frame & mask] = 1
        nearSum = near
        farSum = far
      }
      delayL[frame & mask] = gain * l
      delayR[frame & mask] = gain * r
      const outL = attenuation * delayL[(frame - ahead) & mask]!
      const outR = attenuation * delayR[(frame - ahead) & mask]!
      // Adding l back gives (1−blend)l + blend·outL. At 48 kHz with Peak guard (−6
      // dBFS), an impulse of 1 at frame 127 gave corrections of −1 there and +.501
      // at frame 199. The audible peak lands in the next block even if that block
      // has no input.
      deltaL[i] = blend * (outL - l)
      deltaR[i] = blend * (outR - r)
      meter.input = Math.max(peak, meter.input * fall)
      meter.left = Math.max(Math.abs(l + blend * (outL - l)), meter.left * fall)
      meter.right = Math.max(Math.abs(r + blend * (outR - r)), meter.right * fall)
      reduction = Math.max(1 - attenuation, reduction * fall)
    }
    meter.reduction = -Math.log(Math.max(1e-8, 1 - reduction)) / db
  }
  return { process, meter }
}

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type Options = { processorOptions: { immediate: boolean } }
type Descriptor = {
  name: keyof LimiterDesign
  minValue: number
  maxValue: number
  defaultValue: number
  automationRate: 'k-rate'
}
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

function register(make: typeof limiterKernel, name: string, descriptors: Descriptor[], seconds: number) {
  class Limiter extends AudioWorkletProcessor {
    static get parameterDescriptors() { return descriptors }
    private readonly settings = {} as LimiterDesign
    private readonly dsp: ReturnType<typeof make>
    private active = true
    private readonly silence = new Float32Array(128)
    private elapsed = 0
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = make(sampleRate, processorOptions.immediate, seconds)
      this.port.onmessage = () => { this.active = false }
    }
    process(
      input: Float32Array[][], output: [[Float32Array, Float32Array]],
      params: Record<keyof LimiterDesign, Float32Array>,
    ) {
      if (!this.active) return false
      const l = input[0]?.[0]
      // No input means silence. Keep going, or the last 1.5 ms would wait in
      // the delay and play when the sound returns.
      const silence = this.silence
      for (const { name, defaultValue } of descriptors) this.settings[name] = params[name][0] ?? defaultValue
      this.dsp.process(this.settings, l ?? silence, input[0]?.[1] ?? l ?? silence, output[0][0], output[0][1])
      this.elapsed += output[0][0].length
      if (this.elapsed >= sampleRate / 24) {
        this.elapsed = 0
        this.port.postMessage(this.dsp.meter)
      }
      return true
    }
  }
  registerProcessor(name, Limiter)
}
export const limiterKeys = Object.keys(limiter.defaults) as (keyof LimiterDesign)[]
export const limiterName = 'cascade-master-limiter'
export function limiterSource() {
  const descriptors: Descriptor[] = limiterKeys.map((name) => ({
    name, minValue: limiter.controls[name][1], maxValue: limiter.controls[name][2],
    defaultValue: limiter.defaults[name], automationRate: 'k-rate',
  }))
  return `(${register.toString()})(${limiterKernel.toString()}, '${limiterName}', ${JSON.stringify(descriptors)}, ${limiterAhead})`
}
