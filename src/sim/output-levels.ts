import { overlay } from './mood-design'
import type { SoundScene } from './soundscape'

/** Triggers and effect pads inside the studio hear the common mix.
 * Reading the speaker slider there would gate a separate stream or
 * turn down the same pad twice. Never change the saved settings. */
export function atDrive(scene: SoundScene, level: number | undefined) {
  return level === undefined || scene.audioLevel === level ? scene : overlay(scene, { audioLevel: level })
}

// Ordinary playback keeps the original per-scene volume. Once split, both
// faders attenuate the same fixed-level mix after the limiter. Moving one
// destination cannot change compression or gain at the other.
export class OutputLevels {
  readonly speakers: GainNode
  readonly stream: GainNode
  private local = 0
  // Hold the mix at its current drive when turning down. Unlike changing
  // scene gains this reaches ringing effects and a deck awaiting a frame.
  private reference: number | undefined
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
    return this.split ? 100 : this.reference
  }
  /** The hand controls both linked destinations immediately. Raising the
   * fader beyond the old drive asks for more source level on the next
   * frame, never amplification after the limiter. */
  adjust(level: number) {
    if (!this.split) this.reference = Math.max(1, this.reference ?? this.local, level)
    this.local = level
    this.apply()
  }
  /** An authored level (including live mappings) takes over when it
   * changes. Matching snapshots simply acknowledge the listener. */
  listen(level: number, uneven = false) {
    if (this.local === level && !(uneven && this.reference !== undefined)) return
    this.local = level
    this.followScene()
  }
  followScene() {
    const releasing = this.reference !== undefined
    this.reference = undefined
    if (this.split || releasing) this.apply(false, false, releasing)
  }
  route(level: number | undefined, muted: boolean, starting = false) {
    if (!starting && this.separate === level && this.muted === muted) return
    const first = level !== undefined && !this.split
    if (first) this.reference = undefined
    this.split ||= first
    this.separate = level
    this.muted = muted
    this.apply(starting, first)
  }
  // Relink at the speaker level immediately, but don't restore unity gain
  // over a still-playing full-scale mix. Only return to scene gain at rest.
  retire() {
    if (this.separate !== undefined || (!this.split && this.reference === undefined)) return
    this.reference = undefined
    this.split = false
    this.apply()
  }
  private apply(starting = false, first = false, releasing = false) {
    const drive = this.master
    const speakers = this.muted ? 0 : drive === undefined ? 1 : this.local / drive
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
        // Returning to an authored mix lets its studio gains settle first.
        const transition = releasing ? .07 : first ? Math.min(.01, .035 * next) : .01
        param.setTargetAtTime(next, now, transition)
      }
    }
    set(this.speakers.gain, this.listening, speakers)
    set(this.stream.gain, this.sending, stream)
    this.listening = speakers
    this.sending = stream
  }
  close() {
    this.speakers.disconnect()
    this.stream.disconnect()
  }
}
