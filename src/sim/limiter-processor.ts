import { limiter, type LimiterDesign } from '@waterfallsim/studio/scene/limiter-design'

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
//
// Return both finished samples. A single Clean board can put five +24 dB
// bells on one note. With trim, a quarter-scale input can arrive here at
// a million. The spacing of adjacent Floats there is .0625. A correction
// on a parallel dry wire loses a whole −36 dBFS note (.01585) in rounding.
export function limiterKernel(rate: number, immediate = true, seconds = limiterAhead) {
  const db = Math.LN10 / 20
  const slew = -Math.expm1(-1 / (0.008 * rate))
  const fall = Math.exp(-1 / (0.28 * rate))
  const ahead = Math.round(seconds * rate)
  const span = ahead + Math.round(0.013 * rate)
  const size = 2 ** Math.ceil(Math.log2(span + 2)), mask = size - 1
  // Keep the drive in doubles. A valid Float32 input can exceed the range
  // of that format once the input gain is applied, before attenuation.
  const delayL = new Float64Array(size), delayR = new Float64Array(size)
  // Gains wanted within the span, lowest first. Each new one removes those
  // before it that it undercuts, so the first is always the minimum.
  const wanted = new Float64Array(size), frames = new Float64Array(size)
  // Two running averages in a row make a smooth, triangular fade that spans
  // the lookahead exactly. A running sum that subtracts the departing
  // value can lose a very small gain under the ones already in the line.
  // The error then gets multiplied by the very peak we meant to catch.
  //
  // Instead, split the window at a fixed boundary. Once per width, add
  // up the previous group from the right. Read its shrinking suffix as
  // we write the new samples from the left. Only positive terms meet.
  // One array, no per-sample allocations, fewer than two extra additions
  // per sample even at 192 kHz.
  function average(width: number) {
    const line = new Float64Array(width + 1).fill(1, 0, width)
    let at = width, sum = 0
    return (value: number) => {
      if (at === width) {
        for (let i = width - 2; i > 0; i--) line[i] = line[i]! + line[i + 1]!
        at = 0
        sum = 0
      }
      line[at++] = value
      sum += value
      return (sum + line[at]!) / width
    }
  }
  // Cascading averages of lengths near and far spans near + far - 1 samples, including
  // the current sample. The oldest term is exactly ahead frames back, aligned with the
  // audio read below.
  const near = (ahead >> 1) + 1
  const attack = average(near), finish = average(ahead + 2 - near)
  const meter: LimiterMeter = { input: 0, left: 0, right: 0, reduction: 0 }
  let gain = 1, ceiling = 1, recovered = 1, blend = 0, reduction = 0
  let frame = 0, first = 0, end = 0
  function process(
    s: LimiterDesign, left: Float32Array, right: Float32Array,
    outputL: Float32Array, outputR: Float32Array,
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
      if (Math.abs(on - blend) < 1e-6) blend = on
      // One broken source mustn't wedge the linked detector or either
      // peak hold for every scene that follows. Keep the good ear.
      const a = left[i] ?? 0, b = right[i] ?? a
      const l = Number.isFinite(a) ? a : 0, r = Number.isFinite(b) ? b : 0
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
      // Every gain in this average already knows about the sample it is for.
      const attenuation = finish(attack(recovered))
      delayL[frame & mask] = gain * l
      delayR[frame & mask] = gain * r
      const outL = attenuation * delayL[(frame - ahead) & mask]!
      const outR = attenuation * delayR[(frame - ahead) & mask]!
      // Multiply each side of the fade first. Even within the worklet
      // dry + (wet − dry) can round to zero at full blend.
      // At 48 kHz with Peak guard (−6 dBFS), an impulse of 1 at frame
      // 127 gives silence there and +.501 at frame 199. Keep rendering
      // through the next block even if that block has no input.
      outputL[i] = (1 - blend) * l + blend * outL
      outputR[i] = (1 - blend) * r + blend * outR
      meter.input = Math.max(peak, meter.input * fall)
      meter.left = Math.max(Math.abs(outputL[i]!), meter.left * fall)
      meter.right = Math.max(Math.abs(outputR[i]!), meter.right * fall)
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
