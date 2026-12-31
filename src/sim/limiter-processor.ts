import { createPeakLimiter, limiterAlgorithms, limiterParts, type PeakSettings } from '@waterfallsim/studio/audio/peak-limiter'
import { limiter, limiterFactors, type LimiterDesign } from '@waterfallsim/studio/scene/limiter-design'

/** What a host can choose beside the dials. See PeakSettings.countMainCut. */
export interface LimiterOptions {
  limiterCountsMainCut?: boolean
  limiterRecoversInGaps?: boolean
}
type Frame = LimiterDesign & LimiterOptions
export type LimiterMeter = ReturnType<typeof createPeakLimiter>['meter']

/** How far the limiter looks ahead, and so how late it plays, in seconds. */
export const limiterAhead = 0.0015

const bindings = { make: createPeakLimiter, parts: limiterParts, algorithms: limiterAlgorithms, factors: limiterFactors }

// Bind saved names and indexed menu codes here. The reusable processor
// has no dependency on scenes, Web Audio, worklet globals or the mixer.
export function limiterKernel(rate: number, immediate = true, seconds = limiterAhead, bank = bindings) {
  const dsp = bank.make(rate, immediate, seconds, bank.parts)
  const controls = {} as PeakSettings
  function process(s: Frame, left: Float32Array, right: Float32Array, outL: Float32Array, outR: Float32Array) {
    controls.countMainCut = !!s.limiterCountsMainCut
    controls.recoverInGaps = !!s.limiterRecoversInGaps
    controls.gainDb = s.audioLimiterGain
    controls.ceilingDb = s.audioLimiterCeiling
    controls.releaseMs = s.audioLimiterRelease
    controls.holdMs = s.audioLimiterHold ?? 13
    controls.kneeDb = s.audioLimiterKnee ?? 0
    controls.bypass = s.audioLimiterBypass >= .5
    controls.algorithm = bank.algorithms[Math.round(s.audioLimiterAlgorithm)] ?? 'Classic'
    controls.factor = bank.factors[Math.round(s.audioLimiterOversample)] ?? 1
    controls.recoveryMs = s.audioLimiterRecovery ?? 3
    controls.levelDb = s.audioLimiterLevel ?? 0
    controls.attackMs = s.audioLimiterAttack ?? 2
    controls.link = (s.audioLimiterLink ?? 80) / 100
    controls.enhance = (s.audioLimiterEnhance ?? 0) / 100
    controls.masking = (s.audioLimiterMasking ?? 75) / 100
    controls.trimDb = s.audioLimiterTrim ?? 0
    controls.transient = Math.round(s.audioLimiterTransient ?? 2)
    controls.order = 1 + Math.round(s.audioLimiterOrder ?? 1)
    controls.safe = (s.audioLimiterSafe ?? 1) >= .5
    controls.match = s.audioLimiterAuto >= .5
    controls.meterFactor = bank.factors[Math.round(s.audioLimiterRecon) - 1] ?? controls.factor
    controls.pre = s.audioLimiterInput >= .5
    dsp.process(controls, left, right, outL, outR)
  }
  return { process, meter: dsp.meter }
}

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type Options = { processorOptions: { immediate: boolean } & LimiterOptions }
type Descriptor = {
  name: keyof LimiterDesign
  minValue: number
  maxValue: number
  defaultValue: number
  automationRate: 'k-rate'
}
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

function register(make: typeof limiterKernel, name: string, descriptors: Descriptor[], seconds: number,
  bank: typeof bindings) {
  class Limiter extends AudioWorkletProcessor {
    static get parameterDescriptors() { return descriptors }
    private readonly settings = {} as Frame
    private readonly dsp: ReturnType<typeof make>
    private active = true
    private readonly silence = new Float32Array(128)
    private elapsed = 0
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = make(sampleRate, processorOptions.immediate, seconds, bank)
      this.settings.limiterCountsMainCut = !!processorOptions.limiterCountsMainCut
      this.settings.limiterRecoversInGaps = !!processorOptions.limiterRecoversInGaps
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
  // Keep every audio dependency in one table. Worklet globals have
  // no access to the application modules or their minified names.
  const parts = Object.entries(limiterParts).map(([name, factory]) =>
    JSON.stringify(name) + ':' + factory.toString()).join(',')
  return `(${register.toString()})(${limiterKernel.toString()}, '${limiterName}', ${JSON.stringify(descriptors)}, ${limiterAhead},
    { make: ${createPeakLimiter.toString()},
      parts: { ${parts} },
      algorithms: ${JSON.stringify(limiterAlgorithms)}, factors: ${JSON.stringify(limiterFactors)} })`
}
