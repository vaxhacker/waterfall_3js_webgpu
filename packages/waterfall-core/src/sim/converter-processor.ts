import { softRail } from '@waterfallsim/studio/audio/headroom'
import { quadValve } from '@waterfallsim/studio/audio/quad-valve'
import { triode } from '@waterfallsim/studio/audio/triode'
import { crossover } from '@waterfallsim/studio/audio/crossover'
import { variableClock } from '@waterfallsim/studio/audio/variable-clock'
import { converter, converterKeys, type ConverterDesign } from '@waterfallsim/studio/scene/converter-design'
import { converterKernel, type ConverterTables } from '@waterfallsim/studio/scene/converter-kernel'
import { workletInput } from '@waterfallsim/studio/scene/worklet-input'
import { meterFeed } from '@waterfallsim/studio/scene/worklet-meter'

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
type Options = { processorOptions: { tables: ConverterTables, immediate: boolean, live: boolean } }
type Descriptor = {
  name: keyof ConverterDesign
  minValue: number
  maxValue: number
  defaultValue: number
  automationRate: 'k-rate'
}
declare function registerProcessor(name: string, processor: new (options: Options) => AudioWorkletProcessor): void

// Only blocks with input advance the meter. Resetting elapsed to zero discards the
// overshoot, so with B frames per block a report takes ceil(sampleRate / (24 B))
// blocks. For B = 128 that gives 15 blocks at 44.1 kHz and 16 at 48 kHz, or 22.97
// and 23.44 reports per second.
function register(
  make: typeof converterKernel, valve: typeof triode, oversample: typeof quadValve,
  clock: typeof variableClock, split: typeof crossover, rail: typeof softRail, feed: typeof meterFeed,
  channel: typeof workletInput, name: string, descriptors: Descriptor[],
) {
  class Converter extends AudioWorkletProcessor {
    static get parameterDescriptors() { return descriptors }
    private readonly settings = {} as ConverterDesign
    private readonly dsp: ReturnType<typeof make>
    private readonly meter: ReturnType<typeof meterFeed>
    private readonly left = channel()
    private readonly right = channel()
    private silence = new Float32Array(128)
    constructor({ processorOptions }: Options) {
      super()
      this.dsp = make(sampleRate, processorOptions.tables, processorOptions.immediate, valve, oversample, clock, split, rail)
      this.meter = feed(this.port, sampleRate, 24, processorOptions.live)
    }
    process(
      input: Float32Array[][], output: [[Float32Array, Float32Array]],
      params: Record<keyof ConverterDesign, Float32Array>,
    ) {
      if (this.meter.closed) return false
      // The sampling clock keeps moving with no cable plugged in.
      // Tick the dry delay and the held samples together or an old
      // attack can reappear when a silent source is connected.
      const frames = output[0][0].length
      if (frames !== this.silence.length) this.silence = new Float32Array(frames)
      const a = input[0]?.[0], b = input[0]?.[1]
      const l = a ? this.left(a) : this.silence
      const r = b ? this.right(b) : l
      for (let i = 0; i < descriptors.length; i++) {
        const { name, defaultValue } = descriptors[i]!
        this.settings[name] = params[name][0] ?? defaultValue
      }
      this.dsp.process(this.settings, l, r, output[0][0], output[0][1])
      this.meter.update(l.length, this.dsp.meter)
      return true
    }
  }
  registerProcessor(name, Converter)
}

export const converterName = 'cascade-master-converter'
export function converterSource() {
  const descriptors: Descriptor[] = converterKeys.map((name) => ({
    name, minValue: converter.controls[name][1], maxValue: converter.controls[name][2],
    defaultValue: converter.defaults[name], automationRate: 'k-rate',
  }))
  const factories = [converterKernel, triode, quadValve, variableClock, crossover, softRail, meterFeed, workletInput].map(fn => fn.toString()).join(',')
  return `(${register.toString()})(${factories}, '${converterName}', ${JSON.stringify(descriptors)})`
}
