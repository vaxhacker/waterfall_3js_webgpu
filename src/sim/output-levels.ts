// Keep the two destinations on the same master bus. The louder fader sets
// the studio level, so neither branch ever needs to amplify the mix.
export class OutputLevels {
  readonly speakers: GainNode
  readonly stream: GainNode
  private local = 0
  private separate: number | undefined
  private muted = false
  private listening = 1
  private sending = 1

  constructor(ctx: BaseAudioContext, source: AudioNode) {
    this.speakers = ctx.createGain()
    this.stream = ctx.createGain()
    source.connect(this.speakers).connect(ctx.destination)
    source.connect(this.stream)
  }
  get master() {
    return this.separate === undefined ? undefined : Math.max(this.local, this.separate)
  }
  listen(level: number) {
    if (this.local === level) return
    this.local = level
    this.apply()
  }
  route(level: number | undefined, muted: boolean) {
    if (this.separate === level && this.muted === muted) return
    this.separate = level
    this.muted = muted
    this.apply()
  }
  private apply() {
    const master = this.master
    const speakers = this.muted ? 0 : master === undefined ? 1 : this.local / (master || 1)
    const stream = this.separate === undefined ? 1 : this.separate / (master || 1)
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
