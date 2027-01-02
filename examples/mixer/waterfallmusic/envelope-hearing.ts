// What the followers of Envelope Factory hear while the song plays.
import { peakReader } from '@waterfallsim/sdk/audio/nodes'
import { InputSource } from '@waterfallsim/studio/scene/input-source'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import type { Hearing } from '@waterfallmusic/sdk/envelope-player'
import type { FollowerSource } from '@waterfallmusic/sdk/envelope-rack'

export class DeskHearing implements Hearing {
  /** One microphone for all followers. It only opens when somebody asks for it. */
  private mic: InputSource | undefined
  constructor(private readonly audio: () => FallsAudio) {}

  context(source: FollowerSource) {
    return source === 'Mic' ? this.mic?.source?.context : this.audio().context
  }
  open(source: FollowerSource) {
    if (source === 'Mic') {
      const node = this.mic?.source
      // The other followers may go on with it, so closing one of them leaves it open.
      return node && { node, close() {} }
    }
    // After the effects of a channel and ahead of its fader. Main comes after everything.
    return source === 'Main' ? this.audio().masterTap() : this.audio().tap(source, 'post')
  }
  meter(context: BaseAudioContext, node: AudioNode) {
    return peakReader(context, node)
  }

  get listening() {
    return !!this.mic
  }
  /** Call this from a click. The browser asks for permission there and then. */
  async connect() {
    if (this.mic) return
    const input: InputSource = new InputSource(
      'Mic',
      () => this.drop(input),
      () => {},
    )
    this.mic = input
    try {
      await input.open(() => undefined)
    } catch (error) {
      this.drop(input)
      throw new Error(input.failure(error), { cause: error })
    }
  }
  private drop(input: InputSource) {
    input.close()
    if (this.mic === input) this.mic = undefined
  }
  /** Turns the microphone off, and the light beside it. */
  hangUp() {
    if (this.mic) this.drop(this.mic)
  }
}
