// Ordinary playback keeps the original per-scene volume. Once split, both
// faders attenuate the same fixed-level mix after the limiter. Moving one
// destination cannot change compression or gain at the other.
export class OutputLevels {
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
  }
  get master() {
    return this.split ? 100 : undefined
  }
  listen(level: number) {
    if (this.local === level) return
    this.local = level
    this.apply()
  }
  route(level: number | undefined, muted: boolean) {
    if (this.separate === level && this.muted === muted) return
    if (level !== undefined) this.split = true
    this.separate = level
    this.muted = muted
    this.apply()
  }
  // Relink at the speaker level immediately, but don't restore unity gain
  // over a still-playing full-scale mix. Only return to scene gain at rest.
  retire() {
    if (this.separate !== undefined || !this.split) return
    this.split = false
    this.apply()
  }
  private apply() {
    const speakers = this.muted ? 0 : this.split ? this.local / 100 : 1
    const stream = this.separate === undefined ? speakers : this.separate / 100
    const now = this.speakers.context.currentTime
    if (this.listening !== speakers) this.speakers.gain.setTargetAtTime(speakers, now, .01)
    if (this.sending !== stream) this.stream.gain.setTargetAtTime(stream, now, .01)
    this.listening = speakers
    this.sending = stream
  }
  close() {
    this.speakers.disconnect()
    this.stream.disconnect()
  }
}
