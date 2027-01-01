import { SpeakerJog } from '@waterfallsim/studio/scene/speaker-jog'
import { overlay } from '@waterfallsim/studio/scene/mood-design'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'

/** Instruments and effects inside the studio hear the common mix.
 * Reading the speaker slider there would gate a separate stream or
 * turn down the same signal twice. Never change the saved settings. */
export function atDrive(scene: SoundScene, level: number | undefined) {
  return level === undefined || scene.audioLevel === level ? scene : overlay(scene, { audioLevel: level })
}

// A lower listener limit must settle just as fast on either side of
// the limiter. After 40 ms less than 0.005% of the old level remains.
export const levelDrop = 0.004

// The studio rises with a 35 ms time constant. When that rise is
// cancelled by a falling gain, attenuate at least as fast as the
// rise multiplied by the fraction to keep. Even a 1% mix stays quiet.
const compensate = (fraction: number) => Math.min(.01, .035 * fraction)

// Ordinary playback keeps the original per-scene volume. Once split, both
// faders attenuate the same fixed-level mix after the limiter. Moving one
// destination cannot change compression or gain at the other.
export class OutputLevels {
  readonly jog: SpeakerJog
  private awake = false
  readonly speakers: GainNode
  readonly stream: GainNode
  readonly trims: [GainNode, GainNode]
  private local = 0
  // When A and B have their own levels, apply their gains ahead of
  // the shared effects. Moving the crossfader must not turn up A's
  // old reverb just because B has a louder fader.
  private individual: [number, number] | undefined
  private readonly gains: [number, number] = [1, 1]
  private opening = 0
  private retiring: 0 | 1 | undefined
  // Hold the mix at its current drive when turning down. Unlike changing
  // scene gains this reaches ringing effects and a deck awaiting a frame.
  private reference: number | undefined
  private separate: number | undefined
  private muted = false
  private split = false
  private listening = 1
  private sending = 1

  private windowGain?: GainNode
  constructor(ctx: BaseAudioContext, private readonly source: AudioNode, private readonly clear?: () => number) {
    this.trims = [ctx.createGain(), ctx.createGain()]
    this.speakers = ctx.createGain()
    this.stream = ctx.createGain()
    source.connect(this.speakers).connect(ctx.destination)
    source.connect(this.stream)
    this.jog = new SpeakerJog(this.speakers)
  }
  /** Bound a cued performance in device seconds. Keep this envelope separate
   * from both faders so edits, including a stream split, cannot reopen it.
   * The ordinary simulator path keeps its original graph. */
  playbackWindow(start: number | undefined, end = Infinity) {
    if (start !== undefined && (!Number.isFinite(start) || start < 0 || !(end > start)))
      throw RangeError('Invalid playback window')
    const { source, speakers, stream } = this
    const ctx = speakers.context
    if (!this.windowGain) {
      const gate = ctx.createGain()
      source.disconnect(speakers)
      source.disconnect(stream)
      source.connect(gate)
      gate.connect(speakers)
      gate.connect(stream)
      this.windowGain = gate
    }
    const param = this.windowGain.gain, now = ctx.currentTime
    param.cancelScheduledValues(now)
    // Hold the output closed while the first graph has no cue yet.
    if (start === undefined) {
      param.setValueAtTime(0, now)
      return
    }
    param.setValueAtTime(start <= now && now < end ? 1 : 0, now)
    if (start > now) param.setValueAtTime(1, start)
    if (Number.isFinite(end) && end > now) param.setValueAtTime(0, end)
  }
  private updateJog() {
    this.jog.listen(this.muted ? 0 : this.local / 100, this.awake && !this.muted)
  }
  pause() {
    this.awake = false
    this.updateJog()
  }
  get level() { return this.local }
  get master() {
    return this.split ? 100 : this.reference
  }
  drive(port: 0 | 1) { return this.individual?.[port] ?? this.master }
  // Master effects follow the deck trims.
  get bus() { return this.individual ? this.local : this.master }
  /** The hand controls both linked destinations immediately. Raising the
   * fader beyond the old drive asks for more source level on the next
   * frame, never amplification after the limiter. */
  adjust(level: number) {
    const first = !!this.individual
    this.individual = undefined
    if (!this.split) this.reference = Math.max(1, this.reference ?? this.local, level)
    this.local = level
    this.updateJog()
    // Bring down the output before raising either studio trim.
    this.apply(false, first)
    if (first) this.trim(1, 1, false)
  }
  listen(level: number) {
    if (!this.awake) {
      this.awake = true
      this.updateJog()
    }
    // A single scene can attenuate its whole output, including any tail.
    if (this.individual) this.adjust(level)
    else if (level !== this.local) this.update(level, level, level)
  }
  /** A saved mix or automation can give the decks different levels.
   * Keep the trims in place while those levels cross each other. */
  private update(level: number, left: number, right: number) {
    const before = this.master
    const entering = !this.individual && left !== right && before !== undefined && this.separate === undefined
    if (this.reference !== undefined) this.reference = Math.max(this.reference, left, right)
    this.local = level
    this.awake = true
    this.updateJog()
    if (entering) this.individual = [before, before]
    if (this.individual) {
      // Loading a loud B must not change the source gain of a quiet A.
      // Otherwise two ramps with different time constants briefly fight.
      this.individual[0] = Math.max(this.individual[0], left)
      this.individual[1] = Math.max(this.individual[1], right)
      const reset = entering && this.listening < 1
      this.trim(left / this.individual[0], right / this.individual[1], reset)
      if (reset) {
        // Do not open over a loud echo or a sample already in the limiter.
        const delay = this.clear?.() ?? 0
        if (delay) this.opening = this.speakers.context.currentTime + delay
      }
    }
    if (before !== undefined) this.apply()
  }
  blend(position: number, from: number, to: number, port: 0 | 1) {
    if (from === to && !this.individual) return this.listen(from)
    // An effective level combines the two squared fader gains. Halfway from 20 to
    // 80 the result is √((20² + 80²)/2) ≈ 58.31. This describes the controls. Two
    // correlated sounds can add or cancel at the speakers.
    const angle = position * Math.PI / 2
    const level = from === to || !position ? from : position === 1 ? to : Math.hypot(from * Math.cos(angle), to * Math.sin(angle))
    this.update(level, port ? to : from, port ? from : to)
  }
  // A muted deck must stay muted until the crossfade has finished.
  hold(port?: 0 | 1) {
    if (port === this.retiring) return
    this.retiring = port
    if (port !== undefined) {
      const current = this.trims[port].gain.value
      if (current < this.gains[port]) this.snap(port, current)
    }
  }
  // Disconnecting the old studio and restoring its gain in one callback
  // can let a final block through. Only open the port for the next voice.
  prepare(port: 0 | 1) {
    if (this.trims[port].gain.value !== this.gains[port]) this.snap(port, this.gains[port])
  }
  private snap(port: 0 | 1, value: number) {
    const now = this.speakers.context.currentTime, param = this.trims[port].gain
    param.cancelScheduledValues(now)
    param.setValueAtTime(value, now)
  }
  private trim(a: number, b: number, immediate: boolean) {
    const now = this.speakers.context.currentTime
    for (const i of [0, 1] as const) {
      const next = i ? b : a, last = this.gains[i]
      this.gains[i] = next
      if (i === this.retiring || last === next && !immediate) continue
      if (immediate) this.snap(i, next)
      else this.trims[i].gain.setTargetAtTime(next, now, next < last ? levelDrop : .035)
    }
  }
  route(level: number | undefined, muted: boolean, starting = false) {
    if (!starting && this.separate === level && this.muted === muted) return
    const first = level !== undefined && !this.split
    if (first) this.reference = undefined
    const reset = !!this.individual && level !== undefined
    if (reset) this.individual = undefined
    // Relinking immediately shares the speaker gain with the stream. At speaker 20
    // and stream 60 this takes (.2,.6) to (.2,.2) while the mix still runs at 100.
    // Only retirement can drop that full-scale reference.
    this.split ||= first
    this.separate = level
    this.muted = muted
    this.updateJog()
    this.apply(starting, first || reset)
    if (reset) this.trim(1, 1, starting)
  }
  // Relink at the speaker level immediately, but don't restore unity gain
  // over a still-playing full-scale mix. Only return to scene gain at rest.
  retire() {
    this.pause()
    this.hold()
    if (this.separate !== undefined || (!this.split && this.reference === undefined)) return
    this.reference = undefined
    this.split = false
    if (this.individual) this.trim(1, 1, true)
    this.individual = undefined
    this.apply()
  }
  private apply(starting = false, first = false) {
    const drive = this.master
    const silent = this.muted || (this.individual && this.local === 0)
    // Fader levels are on a 0–100 scale. With a linked drive of 80 and a requested 20,
    // the output gain is 20/80. With individual trims the attenuation already happened
    // upstream, so applying that ratio again would turn the mix down twice.
    const speakers = silent ? 0 : drive === undefined || this.individual ? 1 : this.local / drive
    const stream = this.separate === undefined ? speakers : this.separate / 100
    const now = this.speakers.context.currentTime
    const cancel = this.opening > now && (!this.individual || starting)
    const set = (param: AudioParam, last: number, next: number) => {
      if (cancel || this.opening > now && !next && last) param.cancelScheduledValues(this.opening)
      // On a silent start there is no sound to fade. Set both destinations
      // before the first sample, including a quiet but nonzero stream.
      if (starting || first && next === 0) {
        param.cancelScheduledValues(now).setValueAtTime(next, now)
      } else if (last !== next || cancel) {
        const transition = first ? compensate(next) : next < last ? levelDrop : .01
        param.setTargetAtTime(next, !cancel && next ? Math.max(now, this.opening) : now, transition)
      }
    }
    set(this.speakers.gain, this.listening, speakers)
    set(this.stream.gain, this.sending, stream)
    this.listening = speakers
    this.sending = stream
    if (cancel || this.opening <= now) this.opening = 0
  }
  close() {
    this.jog.close()
    this.windowGain?.disconnect()
    for (const trim of this.trims) trim.disconnect()
    this.speakers.disconnect()
    this.stream.disconnect()
  }
}
