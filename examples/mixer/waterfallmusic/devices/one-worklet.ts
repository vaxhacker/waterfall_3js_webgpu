import { Reader, protectStereo } from '@waterfallmusic/sdk/devices/one-engine'
import type { PreviewMessage } from '@waterfallmusic/sdk/devices/one-preview'

declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void

if (typeof AudioWorkletProcessor !== 'undefined') {
  class OneWaveProcessor extends AudioWorkletProcessor {
    private reader: Reader | undefined
    private revision = 0
    private count = 0
    private untilMeter = 0

    constructor() {
      super()
      this.port.onmessage = ({ data }: MessageEvent<PreviewMessage>) => {
        if (data.type !== 'load') {
          this.reader?.receive(data)
          return
        }
        const audio = data.audio ?? this.reader?.audio
        if (!audio) return
        this.revision = data.revision
        this.count = 0
        this.reader = new Reader(sampleRate, data.concertA)
        this.reader.receive({ type: 'load', audio, bank: data.bank, s: data.s })
        // Restore the current controls before the next strike, even on the first gesture.
        this.reader.receive(data.expression)
      }
    }

    process(_inputs: Float32Array[][], outputs: [[Float32Array, Float32Array]]) {
      if (!this.reader) return true
      const [left, right] = outputs[0]
      this.reader.render(left, right)
      const count = this.reader.voices.length
      // Report the newest key's actual clock, including return trips and
      // releases. Meter traffic stops when no stretch head is moving.
      const voice = this.reader.voices.at(-1)
      this.untilMeter -= left.length
      if (count !== this.count || (voice?.warp && this.untilMeter <= 0)) {
        this.count = count
        this.untilMeter = sampleRate / 24
        const position = voice?.warp ? voice.pos / voice.len : -1
        this.port.postMessage({ revision: this.revision, count, position })
      }
      return true
    }
  }

  class StereoGuard extends AudioWorkletProcessor {
    process(inputs: Float32Array[][], outputs: [[Float32Array, Float32Array]]) {
      const [l, r] = outputs[0],
        input = inputs[0]
      if (input?.[0]) {
        l.set(input[0])
        r.set(input[1] ?? input[0])
        protectStereo(l, r)
      }
      return true
    }
  }
  registerProcessor('one-wave', OneWaveProcessor)
  registerProcessor('one-wave-output', StereoGuard)
}
