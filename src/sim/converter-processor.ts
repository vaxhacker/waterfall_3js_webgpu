import { softRail } from '../audio/headroom'
import { quadValve } from '../audio/quad-valve'
import { triode } from '../audio/triode'
import { crossover } from '../audio/crossover'
import { variableClock } from '../audio/variable-clock'
import { converter, converterKeys, type ConverterDesign } from './converter-design'
import { converterKernel, type ConverterTables } from './converter-kernel'
import { meterFeed } from './worklet-meter'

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
  clock: typeof variableClock, split: typeof crossover, rail: typeof softRail, feed: typeof meterFeed, name: string, descriptors: Descriptor[],
) {
  class Converter extends AudioWorkletProcessor {
    static get parameterDescriptors() { return descriptors }
    private readonly settings = {} as ConverterDesign
    private readonly dsp: ReturnType<typeof make>
    private readonly meter: ReturnType<typeof meterFeed>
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
      const l = input[0]?.[0]
      if (!l) return true
      for (let i = 0; i < descriptors.length; i++) {
        const { name, defaultValue } = descriptors[i]!
        this.settings[name] = params[name][0] ?? defaultValue
      }
      this.dsp.process(this.settings, l, input[0]?.[1] ?? l, output[0][0], output[0][1])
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
  const factories = [converterKernel, triode, quadValve, variableClock, crossover, softRail, meterFeed].map(fn => fn.toString()).join(',')
  return `(${register.toString()})(${factories}, '${converterName}', ${JSON.stringify(descriptors)})`
}
