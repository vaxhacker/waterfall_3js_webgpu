import { PadVoice, type PadMessage, type PadStart } from '@waterfallmusic/sdk/devices/pad-voice'
declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, processor: typeof PadProcessor): void

// A node owns a single strike so individual chop, release and per-note
// pressure messages can never affect another pad or another strip.
class PadProcessor extends AudioWorkletProcessor {
  private readonly voice: PadVoice
  constructor(options: { processorOptions: PadStart }) {
    super()
    this.voice = new PadVoice(sampleRate, options.processorOptions)
    this.port.onmessage = ({ data }: MessageEvent<PadMessage>) => this.voice.message(data)
  }
  process(_inputs: Float32Array[][], outputs: [[Float32Array, Float32Array]]) {
    const [l, r] = outputs[0]
    this.voice.render(l, r)
    if (!this.voice.active) this.port.postMessage('done')
    return this.voice.active
  }
}
registerProcessor('legowelt-strike', PadProcessor)
