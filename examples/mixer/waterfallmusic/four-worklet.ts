import { FourEngine } from '@waterfallmusic/sdk/four-engine'
import type { FourCommand } from '@waterfallmusic/sdk/four-model'

declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, ctor: typeof AudioWorkletProcessor): void

class TapeProcessor extends AudioWorkletProcessor {
  private tape?: FourEngine
  constructor(options?: { processorOptions?: { peakModule?: WebAssembly.Module } }) {
    super()
    try {
      const module = options?.processorOptions?.peakModule
      if (!module) throw Error('Four did not receive its SIMD limiter.')
      this.tape = new FourEngine(message => this.port.postMessage(message), module)
      this.port.onmessageerror = () => this.stop(Error('Four could not read the tape command.'))
      this.port.onmessage = ({ data }: MessageEvent<FourCommand>) => {
        try {
          this.tape?.command(data)
        } catch (error) {
          this.stop('Four tape command failed · ' + String(error))
        }
      }
      // The host can send a tape only once both detectors exist here.
      this.port.postMessage('ready')
    } catch (error) {
      this.stop('Four processor setup failed · ' + String(error))
    }
  }
  private stop(error: unknown) {
    delete this.tape
    this.port.onmessage = null
    this.port.onmessageerror = null
    this.port.postMessage({ failure: String(error) })
  }
  process(_inputs: Float32Array[][], outputs: Float32Array[][]) {
    if (!this.tape) return false
    const pair = outputs[0]!
    try {
      this.tape.process(pair[0]!, pair[1]!)
      return true
    } catch (error) {
      // Discard both ears even when the exception came after a partial write.
      for (const channel of pair) channel.fill(0)
      this.stop('Four audio render failed · ' + String(error))
      return false
    }
  }
}
registerProcessor('waterfall-four', TapeProcessor)
