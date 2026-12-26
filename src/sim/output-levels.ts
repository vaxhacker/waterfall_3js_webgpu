import { SpeakerJog } from './speaker-jog'

// Ordinary playback keeps the original per-scene volume. Once split, both
// faders attenuate the same fixed-level mix after the limiter. Moving one
// destination cannot change compression or gain at the other.
export class OutputLevels {
  readonly jog: SpeakerJog
  private awake = false
  readonly speakers: GainNode
  readonly stream: GainNode
  private local = 0
  private separate: number | undefined
  private muted = false
  private split = false
  private listening = 1
  private sending = 1

  constructor(ctx: BaseAudioContext, source: AudioNode) {
    this.speakers = ctx.createGain()
    this.stream = ctx.createGain()
    source.connect(this.speakers).connect(ctx.destination)
    source.connect(this.stream)
    this.jog = new SpeakerJog(this.speakers)
  }
  get master() {
    return this.split ? 100 : undefined
  }
  private updateJog() {
    this.jog.listen(this.muted ? 0 : this.local / 100, this.awake && !this.muted)
  }
  pause() {
    this.awake = false
    this.updateJog()
  }
  listen(level: number) {
    if (this.awake && this.local === level) return
    this.awake = true
    this.local = level
    this.updateJog()
    if (this.split) this.apply()
  }
  route(level: number | undefined, muted: boolean, starting = false) {
    if (!starting && this.separate === level && this.muted === muted) return
    const first = level !== undefined && !this.split
    this.split ||= first
    this.separate = level
    this.muted = muted
    this.updateJog()
    this.apply(starting, first)
  }
  // Relink at the speaker level immediately, but don't restore unity gain
  // over a still-playing full-scale mix. Only return to scene gain at rest.
  retire() {
    this.pause()
    if (this.separate !== undefined || !this.split) return
    this.split = false
    this.apply()
  }
  private apply(starting = false, first = false) {
    const speakers = this.muted ? 0 : this.split ? this.local / 100 : 1
    const stream = this.separate === undefined ? speakers : this.separate / 100
    const now = this.speakers.context.currentTime
    const set = (param: AudioParam, last: number, next: number) => {
      // On a silent start there is no sound to fade. Set both destinations
      // before the first sample, including a quiet but nonzero stream.
      if (starting || first && next === 0) {
        param.cancelScheduledValues(now).setValueAtTime(next, now)
      } else if (last !== next) {
        // On the first split the studio rises to full gain with a 35 ms
        // time constant. Attenuate at least as fast as that rise multiplied
        // by the requested level, so even a 1% fader cannot briefly surge.
        const transition = first ? Math.min(.01, .035 * next) : .01
        param.setTargetAtTime(next, now, transition)
      }
    }
    set(this.speakers.gain, this.listening, speakers)
    set(this.stream.gain, this.sending, stream)
    this.listening = speakers
    this.sending = stream
  }
  close() {
    this.jog.close()
    this.speakers.disconnect()
    this.stream.disconnect()
  }
}
