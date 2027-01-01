import { MusicSensors, type Signal, silence } from '@phosphor/sdk/music'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'

/** Follow the same audible Master as SPECTRASCOPE, including output changes.
 * Only the analyser belongs to the wallpaper. The desk owns the mix and clock. */
export class PhosphorAudio {
  private tap: AudioNode | undefined
  private sensors: MusicSensors | undefined

  constructor(private audio: Pick<FallsAudio, 'state' | 'scopeTap' | 'context'> | undefined) {}

  read(trace = true): Signal {
    const context = this.audio?.state === 'running' ? this.audio.context : undefined
    const tap = context && this.audio?.scopeTap('Master')
    if (tap !== this.tap) {
      this.release()
      if (tap && context && tap.context === context) {
        this.sensors = new MusicSensors(context, tap)
        this.tap = tap
      }
    }
    // MusicSensors counts actual samples, independent of the picture's frame rate.
    return this.sensors?.read(trace) ?? silence()
  }

  private release() {
    this.sensors?.close()
    this.sensors = undefined
    this.tap = undefined
  }

  close() {
    this.audio = undefined
    this.release()
  }
}
