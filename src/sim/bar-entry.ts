import type { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'

/** Only a rise from silence can arm a voice. Infinity means its bar has
 * yet to reach PulseClock's lookahead. Once queued, the audio thread owns
 * the attack even if the next frame or scheduler callback arrives late. */
export class BarEntry {
  private level = 0
  private due = 0
  private sent = 0

  constructor(
    private gain: AudioParam | undefined,
    private readonly clock?: PulseClock,
    private readonly fade = .035,
    private readonly start = (_last: number, now: number) => now,
  ) {}

  get idle() { return this.level === 0 }
  waiting(now: number) { return this.due > now }

  // Strata owns one permanent fader. Brïn Éo creates a fresh fader with
  // each phrase section, and may join a peer whose notes already sound.
  attach(gain: AudioParam | undefined, now: number) {
    if (this.waiting(now) && this.due !== Infinity) this.gain?.cancelScheduledValues(now)
    this.gain = gain
    if (this.due === Infinity) return
    // The section before it lets go at the same moment.
    this.sent = Math.max(this.due, this.start(0, now))
    gain?.setTargetAtTime(this.level, this.sent, this.fade)
  }

  /** Return the timestamp only on the first booking of a bar. */
  update(level: number, mode: number, now: number) {
    const pending = this.waiting(now)
    const arm = mode >= .5 && level > 0 && (pending || !this.level)
    if (level === this.level && pending === arm) return
    const last = this.level
    this.level = level
    if (pending && this.due !== Infinity) this.gain?.cancelScheduledValues(now)
    if (!arm) {
      this.due = 0
      this.sent = this.start(last, now)
      this.gain?.setTargetAtTime(level, this.sent, this.fade)
    } else if (pending && this.due !== Infinity) {
      // A fader move during lookahead changes the target, never the date.
      this.gain?.setTargetAtTime(level, this.due, this.fade)
    } else {
      this.due = Infinity
      // A late arm can still catch a downbeat the drums already queued.
      if (this.clock) for (const point of this.clock.points)
        if (point.step % 16 === 0 && point.time >= now) return this.downbeat(point.time)
    }
  }

  downbeat(time: number) {
    if (this.due !== Infinity) return
    this.due = time
    // Never before a fall that still waits, or that fall would come last.
    // A fade requested at 1.95 s with 100 ms of lead can already have a zero
    // target queued at 2.05. Booking a 2.00 s entry earlier than that would mute
    // the new voice 50 ms after the downbeat.
    this.gain?.setTargetAtTime(this.level, Math.max(time, this.sent), this.fade)
    return time
  }

  pause(now: number) {
    if (this.waiting(now)) this.update(0, 0, now)
  }
}
