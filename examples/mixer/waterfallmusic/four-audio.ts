import { kernelNode } from '@waterfallsim/sdk/audio/kernel'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { chooseSpeaker, speakerFailure, speakerReady } from '@waterfallsim/studio/scene/audio-output'
import { musicOutput } from '@waterfallmusic/sdk/output'
import type { TapeMonitor } from '@waterfallmusic/sdk/four-output'
import { fourPeakModule } from '@waterfallmusic/sdk/four-engine'
import { RATE, type FourCommand, type FourMessage, type FourReply } from '@waterfallmusic/sdk/four-model'

/** Tape playback and WAV export use the same sample rate. */
export class FourAudio {
  readonly ctx = new AudioContext({ sampleRate: RATE })
  private closed = false
  private sendCommand?: (command: FourCommand) => void
  private release?: () => void
  private refused?: (reason: string) => void
  private readonly checkSpeaker = () => {
    const failure = speakerFailure(this.ctx)
    if (failure && !this.closed) this.refused?.(failure)
  }
  private readonly speaker = () => {
    chooseSpeaker(this.ctx, musicOutput.value.speaker?.id)
    if (this.refused) void speakerReady(this.ctx).catch(this.checkSpeaker)
  }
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
    this.ctx.addEventListener('statechange', this.checkSpeaker)
    musicOutput.addEventListener('speaker', this.speaker)
  }
  async open(receive: (m: FourMessage) => void, fault: (reason: string) => void) {
    const ctx = this.ctx
    const source = document.getElementById('four-processor')?.textContent
    if (!source || !ctx.audioWorklet) {
      this.dispose()
      throw Error('Four requires its AudioWorklet.')
    }
    // Cover installation and the worklet handshake too. A blocked load
    // must not leave the transport waiting or start an engine after timeout.
    let timer: ReturnType<typeof setTimeout> | undefined
    const deadline = new Promise<never>((_, reject) => {
      this.refused = reason => reject(Error(reason))
      timer = setTimeout(() => reject(Error('Four audio startup timed out.')), 5000)
    })
    try {
      const [peakModule] = await Promise.race([
        Promise.all([fourPeakModule(), ctx.resume(), speakerReady(ctx), audioModule(() => source)(ctx)]),
        deadline,
      ])
      if (this.closed) return
      const options = { numberOfInputs: 0, outputChannelCount: [2] }
      const node = kernelNode(ctx, 'waterfall-four', options, { peakModule })
      this.release = () => {
        node.onprocessorerror = null
        node.port.onmessage = null
        node.port.onmessageerror = null
        node.port.close()
        node.disconnect()
        delete this.sendCommand
      }
      const initialized = new Promise<void>((resolve, reject) => {
        let active = false
        const failed = (reason: string) => {
          if (this.closed) return
          this.dispose()
          if (active) fault(reason)
          else reject(Error(reason))
        }
        node.onprocessorerror = () => failed('Four audio processor failed.')
        node.port.onmessageerror = () => failed('Four could not read the processor response.')
        const send = (command: FourCommand) => {
          try {
            node.port.postMessage(command)
          } catch (error) {
            failed('Four could not send the tape command. ' + String(error))
          }
        }
        node.port.onmessage = ({ data }: MessageEvent<FourReply>) => {
          if (this.closed) return
          if (data === 'ready') {
            active = true
            this.sendCommand = send
            resolve()
          } else if ('failure' in data) failed(data.failure)
          else receive(data)
        }
      })
      node.connect(this.out)
      await Promise.race([initialized, deadline])
      // A speaker can change between module loading and the worklet reply.
      await Promise.race([speakerReady(ctx), deadline])
      if (this.closed) return
      this.refused = reason => {
        this.dispose()
        fault(reason)
      }
    } catch (error) {
      this.dispose()
      throw error
    } finally {
      clearTimeout(timer)
    }
  }
  send(command: FourCommand) {
    this.sendCommand?.(command)
  }
  dispose() {
    if (this.closed) return
    this.closed = true
    this.monitor.removeEventListener('change', this.level)
    this.out.disconnect()
    delete this.refused
    this.ctx.removeEventListener('statechange', this.checkSpeaker)
    musicOutput.removeEventListener('speaker', this.speaker)
    this.release?.()
    void this.ctx.close()
  }
}
