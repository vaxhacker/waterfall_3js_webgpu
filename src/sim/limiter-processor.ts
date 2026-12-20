import { limiter, type LimiterDesign } from './limiter-design'

export interface LimiterMeter {
  input: number
  left: number
  right: number
  reduction: number
}

// Linked sample-peak limiter. A transient in either ear reduces both on
// that exact frame. No lookahead, channel skew, or extra graph latency.
// Send a correction to a permanent wire, as on the Glue bus.
export function limiterKernel(rate: number, immediate = true) {
  const db = Math.LN10 / 20
  const slew = -Math.expm1(-1 / (0.008 * rate))
  const fall = Math.exp(-1 / (0.28 * rate))
  const hold = Math.round(0.0015 * rate)
  const meter: LimiterMeter = { input: 0, left: 0, right: 0, reduction: 0 }
  let gain = 1, ceiling = 1, attenuation = 1, remaining = 0
  let blend = 0, reduction = 0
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
    for (let i = 0; i < left.length; i++) {
      gain += (target - gain) * slew
      ceiling += (limit - ceiling) * slew
      blend += (on - blend) * slew
      if (!on && blend < 1e-6) blend = 0
      const l = left[i] ?? 0, r = right[i] ?? l
      const peak = gain * Math.max(Math.abs(l), Math.abs(r))
      if (remaining > 0) remaining--
      else attenuation += (1 - attenuation) * release
      if (peak * attenuation > ceiling) {
        attenuation = ceiling / peak
        remaining = hold
      }
      const delta = blend * (gain * attenuation - 1)
      deltaL[i] = l * delta
      deltaR[i] = r * delta
      meter.input = Math.max(peak, meter.input * fall)
      meter.left = Math.max(Math.abs(l * (1 + delta)), meter.left * fall)
      meter.right = Math.max(Math.abs(r * (1 + delta)), meter.right * fall)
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

function register(make: typeof limiterKernel, name: string, descriptors: Descriptor[]) {
  class Limiter extends AudioWorkletProcessor {
    static get parameterDescriptors() { return descriptors }
    private readonly settings = {} as LimiterDesign
    private readonly dsp: ReturnType<typeof make>
    private active = true
    private elapsed = 0
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = make(sampleRate, processorOptions.immediate)
      this.port.onmessage = () => { this.active = false }
    }
    process(
      input: Float32Array[][], output: [[Float32Array, Float32Array]],
      params: Record<keyof LimiterDesign, Float32Array>,
    ) {
      if (!this.active) return false
      const l = input[0]?.[0]
      if (!l) return true
      for (const { name, defaultValue } of descriptors) this.settings[name] = params[name][0] ?? defaultValue
      this.dsp.process(this.settings, l, input[0]?.[1] ?? l, output[0][0], output[0][1])
      this.elapsed += l.length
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
  return `(${register.toString()})(${limiterKernel.toString()}, '${limiterName}', ${JSON.stringify(descriptors)})`
}
