import { headDials, headKeys } from './tape-design'
import { tapeKernel, type TapeFrame } from './tape-kernel'

// AudioWorkletGlobalScope is separate from the DOM and has no imports.
declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, implementation: new (options: Options) => AudioWorkletProcessor): void

type Options = { processorOptions: { insert: boolean; seed: number } }
type Descriptor = {
  name: keyof TapeFrame
  minValue: number
  maxValue: number
  defaultValue: number
  automationRate: 'k-rate'
}

function register(make: typeof tapeKernel, name: string, descriptors: Descriptor[]) {
  class Tape extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return descriptors
    }

    private readonly frame = {} as TapeFrame
    private readonly dsp: ReturnType<typeof make>
    private active = true
    private frames = 0

    constructor({ processorOptions }: Options) {
      super()
      this.dsp = make(sampleRate, processorOptions.insert, processorOptions.seed)
      this.port.onmessage = () => { this.active = false }
    }

    process(input: Float32Array[][], output: Float32Array[][], params: Record<string, Float32Array>) {
      if (!this.active) return false
      const l = input[0]?.[0]
      if (!l) return true
      for (let i = 0; i < descriptors.length; i++) {
        const key = descriptors[i]!.name
        this.frame[key] = params[key]![0]!
      }
      this.dsp.process(this.frame, l, input[0]?.[1] ?? l, output[0]![0]!, output[0]![1]!)
      this.frames += l.length
      if (this.frames >= sampleRate / 24) {
        this.frames = 0
        this.port.postMessage(this.dsp.meter)
      }
      return true
    }
  }
  registerProcessor(name, Tape)
}

export const tapeProcessor = 'cascade-tape'
export function tapeSource() {
  const descriptors: Descriptor[] = headKeys.map((name) => ({
    name,
    minValue: headDials.controls[name][1],
    maxValue: headDials.controls[name][2],
    defaultValue: headDials.defaults[name],
    automationRate: 'k-rate',
  }))
  descriptors.push({ name: 'Mix', minValue: 0, maxValue: 100, defaultValue: 0, automationRate: 'k-rate' })
  return `(${register.toString()})(${tapeKernel.toString()}, '${tapeProcessor}', ${JSON.stringify(descriptors)})`
}
