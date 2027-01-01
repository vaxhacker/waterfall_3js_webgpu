import { audioModule } from '@waterfallsim/sdk/audio/module'
import { chooseSpeaker, speakerReady } from '@waterfallsim/studio/scene/audio-output'
import { musicOutput } from '@waterfallmusic/sdk/output'
import type { TapeMonitor } from '@waterfallmusic/sdk/four-output'
import { FourEngine } from '@waterfallmusic/sdk/four-engine'
import { BLOCK, RATE, type FourCommand, type FourMessage } from '@waterfallmusic/sdk/four-model'

/** Every cassette and print uses the renderer's sample rate. Hardware resampling
 * happens at the speaker, outside the signal that is printed. */
export class FourAudio {
  readonly ctx = new AudioContext({ sampleRate: RATE })
  private node?: AudioNode
  private timer = 0
  private player: AudioBufferSourceNode | undefined
  private sendCommand?: (command: FourCommand) => void
  private release?: () => void
  private readonly speaker = () => chooseSpeaker(this.ctx, musicOutput.value.speaker?.id)
  private readonly out = this.ctx.createGain()
  private readonly level = () => this.out.gain.setTargetAtTime(this.monitor.gain, this.ctx.currentTime, 0.005)
  constructor(private readonly monitor: TapeMonitor) {
    this.out.gain.value = monitor.gain
    this.out.connect(this.ctx.destination)
    monitor.addEventListener('change', this.level)
    this.speaker()
    musicOutput.addEventListener('speaker', this.speaker)
  }
  async open(receive: (m: FourMessage) => void, fault: () => void) {
    const ctx = this.ctx
    await Promise.all([ctx.resume(), speakerReady(ctx)])
    const source = document.getElementById('four-processor')?.textContent
    if (source && ctx.audioWorklet) {
      await audioModule(() => source)(ctx)
      const node = new AudioWorkletNode(ctx, 'waterfall-four', { numberOfInputs: 0, outputChannelCount: [2] })
      node.port.onmessage = ({ data }: MessageEvent<FourMessage>) => receive(data)
      node.onprocessorerror = fault
      this.sendCommand = m => node.port.postMessage(m)
      this.release = () => {
        node.onprocessorerror = null
        node.port.close()
      }
      this.node = node
    } else {
      // Embedded SDK hosts without the inline worklet can still use the
      // exact same engine. Copy command state at the same boundary.
      const engine = new FourEngine(receive)
      const node = ctx.createScriptProcessor(2048, 0, 2)
      this.sendCommand = m => engine.command(structuredClone(m))
      node.onaudioprocess = ({ outputBuffer }) => {
        const l = outputBuffer.getChannelData(0),
          r = outputBuffer.getChannelData(1)
        for (let i = 0; i < l.length; i += BLOCK)
          engine.process(l.subarray(i, i + BLOCK), r.subarray(i, i + BLOCK))
      }
      this.release = () => {
        node.onaudioprocess = null
      }
      this.node = node
    }
    this.node.connect(this.out)
  }
  send(command: FourCommand) {
    this.sendCommand?.(command)
  }
  get listening() {
    return !!this.player
  }
  listen(buffer: AudioBuffer, done: () => void) {
    this.stopListening()
    const source = this.ctx.createBufferSource()
    this.node?.disconnect()
    source.buffer = buffer
    source.connect(this.out)
    this.player = source
    source.onended = () => {
      if (this.player === source) {
        this.stopListening()
        done()
      }
    }
    const start = this.ctx.currentTime
    // The source is a saved print. Its levels can be read directly without
    // touching the live deck, including while its processor is disconnected.
    this.timer = window.setInterval(() => {
      const first = Math.max(0, Math.floor((this.ctx.currentTime - start) * RATE))
      for (let ear = 0; ear < 2; ear++) {
        const samples = buffer.getChannelData(ear)
        let peak = 0
        for (let i = first; i < Math.min(first + 1600, samples.length); i++)
          peak = Math.max(peak, Math.abs(samples[i]!))
        this.monitor.peaks[ear] = peak
      }
    }, 33)
    source.start()
  }
  stopListening() {
    if (!this.player) return
    clearInterval(this.timer)
    this.monitor.peaks = [0, 0]
    this.player.onended = null
    this.player.stop()
    this.player.disconnect()
    this.player = undefined
    this.node?.connect(this.out)
  }
  dispose() {
    this.monitor.removeEventListener('change', this.level)
    this.out.disconnect()
    musicOutput.removeEventListener('speaker', this.speaker)
    this.stopListening()
    this.release?.()
    this.node?.disconnect()
    void this.ctx.close()
  }
}
