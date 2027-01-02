import { audioModule } from '@waterfallsim/sdk/audio/module'
import { chooseSpeaker, speakerReady } from '@waterfallsim/studio/scene/audio-output'
import { musicOutput } from '@waterfallmusic/sdk/output'
import type { TapeMonitor } from '@waterfallmusic/sdk/four-output'
import { FourEngine, fourPeakModule } from '@waterfallmusic/sdk/four-engine'
import { BLOCK, RATE, type FourCommand, type FourMessage } from '@waterfallmusic/sdk/four-model'

function tapeNode(ctx: AudioContext) {
  const options = { numberOfInputs: 0, outputChannelCount: [2] }
  const peakModule = fourPeakModule()
  if (peakModule) {
    try {
      return new AudioWorkletNode(ctx, 'waterfall-four', { ...options, processorOptions: { peakModule } })
    } catch {
      // Some hosts can compile a module but cannot clone it into a worklet.
    }
  }
  return new AudioWorkletNode(ctx, 'waterfall-four', options)
}

/** Tape playback and WAV export use the same sample rate. */
export class FourAudio {
  readonly ctx = new AudioContext({ sampleRate: RATE })
  private node?: AudioNode
  private sendCommand?: (command: FourCommand) => void
  private release?: () => void
  private readonly speaker = () => chooseSpeaker(this.ctx, musicOutput.value.speaker?.id)
  private readonly out = this.ctx.createGain()
  private lastGain: number
  private readonly level = () => {
    const gain = this.monitor.gain
    if (gain === this.lastGain) return
    this.lastGain = gain
    this.out.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.005)
  }
  constructor(private readonly monitor: TapeMonitor) {
    this.lastGain = monitor.gain
    this.out.gain.value = this.lastGain
    this.out.connect(this.ctx.destination)
    monitor.addEventListener('change', this.level)
    this.speaker()
    musicOutput.addEventListener('speaker', this.speaker)
  }
  async open(receive: (m: FourMessage) => void, fault: () => void) {
    const ctx = this.ctx
    fourPeakModule()
    await Promise.all([ctx.resume(), speakerReady(ctx)])
    const source = document.getElementById('four-processor')?.textContent
    if (source && ctx.audioWorklet) {
      await audioModule(() => source)(ctx)
      const node = tapeNode(ctx)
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
      const engine = new FourEngine(receive, fourPeakModule())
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
  dispose() {
    this.monitor.removeEventListener('change', this.level)
    this.out.disconnect()
    musicOutput.removeEventListener('speaker', this.speaker)
    this.release?.()
    this.node?.disconnect()
    void this.ctx.close()
  }
}
