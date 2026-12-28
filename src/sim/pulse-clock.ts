type Pulse = { step: number; time: number; seconds: number; swing: number; swung: number }

export function swungSpan(step: number, tick: number, swing: number) {
  return tick * (1 + (step % 2 ? -1 : 1) * swing / 100)
}

/** A deck shares one straight clock with the grains and one swung start
 * for the other players. Keep just enough history to cover lookahead. */
export class PulseClock {
  private readonly beats: Pulse[] = []
  private next = 0
  private index = 0
  private seconds = 0
  private swing = 0

  constructor(private readonly recover?: (point: Pulse, clock: number) => void) {}

  // An explicit pause freezes the score. A quick restart can still have
  // queued notes, so keep their timestamps until their interval expires.
  resume(clock: number, start = clock) {
    if (this.seconds && this.next >= clock) return this.beats.filter(point => point.swung >= clock)
    this.next = start
    this.seconds = 0
    this.clear()
    return []
  }

  schedule(
    clock: number, horizon: number, tick: number, swing: number,
    play: (point: Pulse) => void, straight?: (point: Pulse) => void,
  ) {
    while (this.next < horizon) {
      // A slide, roll or ensemble note can already extend all the way
      // to the second swung attack. Finish that pair before a tempo edit.
      if (!this.seconds || this.index % 2 === 0) {
        this.seconds = tick
        this.swing = swing
      }
      if (this.index % 2 === 0 && this.next < clock) {
        // A late callback must not move the downbeat. Skip whole elapsed
        // pairs in one jump, then check the remaining attacks individually.
        // At 120 BPM and 40% swing, a callback at 2.410 s on a grid starting at
        // zero can still use step 18's last 15 ms. Step 19's straight onset at
        // 2.375 s is past, but its swung onset at 2.425 s is still ahead.
        const skipped = 2 * Math.floor((clock - this.next) / (2 * tick))
        this.next += skipped * tick
        this.index += skipped
      }
      const point = this.remember(this.index, this.next, this.seconds, this.swing)
      // Move on first. A player that fails must not get the same step again.
      this.next += this.seconds
      this.index++
      // A straight roll can have subdivisions left even after both
      // onsets elapsed. Its player filters the individual attacks.
      if (point.time + point.seconds > clock) straight?.(point)
      if (point.swung >= clock) play(point)
      // Never replay a late attack. A roll can still have notes left
      // between that attack and the next swung sixteenth.
      else if (point.swung + swungSpan(point.step, point.seconds, point.swing) > clock) {
        this.recover?.(point, clock)
      }
    }
  }

  remember(step: number, time: number, seconds: number, swing = 0) {
    // At 120 BPM a sixteenth lasts 125 ms. With 20% swing the pair lasts 150 + 100
    // ms, still 250 ms. At 140 ms beatAt reports tick 1.12 on the straight grid
    // while stepAt still reports step 0.
    const swung = time + (step % 2 ? seconds * swing / 100 : 0)
    const point = { step, time, seconds, swing, swung }
    this.beats.push(point)
    if (this.beats.length > 6) this.beats.shift()
    return point
  }
  get points(): readonly Pulse[] { return this.beats }
  stepAt(time: number) {
    return this.beats.findLast(point => point.swung <= time)?.step ?? -1
  }
  private pulseAt(time: number) {
    for (let i = this.beats.length - 1; i >= 0; i--) {
      const point = this.beats[i]!
      if (point.time <= time) return point
    }
    return undefined
  }
  /** The step that plays now, or the first one still to come. */
  beat(time: number): Readonly<Pulse> | undefined {
    return this.beats.findLast(point => point.time <= time) ?? this.beats[0]
  }
  private tick(point: Pulse, time: number) {
    return point.step + Math.min(1, (time - point.time) / point.seconds)
  }
  at(time: number) {
    const point = this.pulseAt(time)
    return point && this.tick(point, time)
  }
  /** The pulse being heard can still have the tempo from before an edit. */
  beatAt(time: number) {
    const point = this.pulseAt(time)
    return point && { tick: this.tick(point, time), tempo: 15 / point.seconds }
  }
  clear() {
    this.beats.length = 0
  }
}
