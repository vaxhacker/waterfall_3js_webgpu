import { headDials, tapeSignalKeys } from '@waterfallsim/studio/scene/tape-design'
import { tapeDeckSource, type createTapeDeck, type TapeFrame } from '@waterfallsim/studio/scene/tape-kernel'
import { workletInput } from '@waterfallsim/studio/scene/worklet-input'
import { meterFeed } from '@waterfallsim/studio/scene/worklet-meter'

// AudioWorkletGlobalScope is separate from the DOM and has no imports.
declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, implementation: new (options: Options) => AudioWorkletProcessor): void

type Options = {
  processorOptions: {
    insert: boolean; seed: number; stripSeed: number; live: boolean; renderEnd?: number
    extraOversampling?: boolean; differentialCrosstalk?: boolean
    cassetteQuality?: 0 | 4 | 8; sumInput?: boolean; engaged?: boolean
    packet4?: WebAssembly.Module; packet8?: WebAssembly.Module
  }
}
type Descriptor = {
  name: keyof TapeFrame
  minValue: number
  maxValue: number
  defaultValue: number
  automationRate: 'k-rate'
}

// With continuous input, the first live watch after idle reports on the next
// block. At 48 kHz a single 400 ms watch spans 150 blocks of 128 frames. Blocks 1,
// 17, …, 145 post readings. The tape keeps moving after those ten reports stop.
function register(make: typeof createTapeDeck, feed: typeof meterFeed, channel: typeof workletInput, name: string, descriptors: Descriptor[]) {
  class Tape extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return descriptors
    }

    private readonly frame = {} as TapeFrame
    private readonly sumInput: boolean
    private readonly dsp: ReturnType<typeof make>
    private readonly meter: ReturnType<typeof feed>
    private readonly left = channel()
    private readonly right = channel()
    private silence = new Float32Array(128)

    constructor({ processorOptions }: Options) {
      super()
      const { insert, seed, stripSeed, extraOversampling = false, differentialCrosstalk = false, engaged = false } = processorOptions
      const { packet4, packet8, cassetteQuality } = processorOptions
      this.sumInput = insert && !!processorOptions.sumInput
      this.dsp = make(sampleRate, {
        mode: insert ? 'insert' : 'wet', seed, stripSeed, extraOversampling, differentialCrosstalk, engaged,
        ...(packet4 && packet8 ? { cassetteModules: { packet4, packet8 } } : {}),
      })
      if (cassetteQuality) this.dsp.primeCassette(cassetteQuality === 8)
      this.meter = feed(this.port, sampleRate, 24, processorOptions.live, processorOptions.renderEnd, message => {
        if (message === 'prepare') {
          this.port.postMessage('prepared')
          return true
        }
        if (message !== 'prime4' && message !== 'prime8') return false
        this.dsp.primeCassette(message === 'prime8')
        return true
      })
    }

    process(input: Float32Array[][], output: Float32Array[][], params: Record<string, Float32Array>) {
      if (this.meter.closed) return false
      try {
        // No upstream connection means time is still passing. Advance
        // the filters, meter and delay through silence. Otherwise the
        // last transient waits in memory until the next connection.
        const frames = output[0]![0]!.length
        if (frames !== this.silence.length) this.silence = new Float32Array(frames)
        const a = input[0]?.[0], b = input[0]?.[1]
        const l = a ? this.left(a) : this.silence
        const r = b ? this.right(b) : l
        for (let i = 0; i < descriptors.length; i++) {
          const key = descriptors[i]!.name
          this.frame[key] = params[key]![0]!
        }
        const left = output[0]![0]!, right = output[0]![1]!
        this.dsp.process(this.frame, l, r, left, right)
        // Rack inserts own the complete output. A processor fault silences
        // this path immediately, before the page receives processorerror.
        if (this.sumInput) for (let i = 0; i < frames; i++) {
          left[i] = l[i]! + left[i]!
          right[i] = r[i]! + right[i]!
        }
        this.meter.update(frames, this.dsp.meter)
        return true
      } catch (error) {
        // Order the fault before a possible close on the same port.
        for (const channel of output[0]!) channel.fill(0)
        this.meter.failed()
        throw error
      }
    }
  }
  registerProcessor(name, Tape)
}

export const tapeProcessor = 'cascade-tape'
export function tapeSource() {
  const descriptors: Descriptor[] = tapeSignalKeys.map((name) => ({
    name,
    minValue: headDials.controls[name][1],
    maxValue: headDials.controls[name][2],
    defaultValue: headDials.defaults[name],
    automationRate: 'k-rate',
  }))
  descriptors.push({ name: 'Mix', minValue: 0, maxValue: 100, defaultValue: 0, automationRate: 'k-rate' })
  return `(${register.toString()})(${tapeDeckSource()}, ${meterFeed.toString()}, ${workletInput.toString()}, '${tapeProcessor}', ${JSON.stringify(descriptors)})`
}
