import { FourEngine } from '@waterfallmusic/sdk/four-engine'
import type { FourCommand } from '@waterfallmusic/sdk/four-model'

declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, ctor: typeof AudioWorkletProcessor): void

class TapeProcessor extends AudioWorkletProcessor {
  private readonly tape: FourEngine
  constructor(options?: { processorOptions?: { peakModule?: WebAssembly.Module } }) {
    super()
    const module = options?.processorOptions?.peakModule
    this.tape = new FourEngine(message => this.port.postMessage(message), module)
    this.port.onmessage = ({ data }: MessageEvent<FourCommand>) => this.tape.command(data)
  }
  process(_inputs: Float32Array[][], outputs: Float32Array[][]) {
    const pair = outputs[0]!
    this.tape.process(pair[0]!, pair[1]!)
    return true
  }
}
registerProcessor('waterfall-four', TapeProcessor)
