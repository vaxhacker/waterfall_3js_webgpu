// The tempo of somebody who taps along.
//
// A new tempo starts the song's clock again, so it is not enough to follow every
// tap. The taps are collected until they are even, and then there is one tempo.

/** The song's own limits, in beats per minute. */
const slowest = 30
const fastest = 300
/** Without a tap for this long somebody has stopped. A beat at 30 BPM takes 2 s,
 * and a late one a little more. In milliseconds. */
const pause = 2600
/** Three gaps are four taps: the one bar that people tap before they listen. */
const enough = 3
/** Eight gaps average out an uneven hand, and still follow a change within two
 * bars. */
const most = 8
/** How far one gap may be from the middle one. A tenth is about 50 ms at 120
 * BPM, twice what an untrained hand is off by. A wild tap is further away. */
const steady = 0.1

const middle = (values: readonly number[]) => values.toSorted((a, b) => a - b)[values.length >> 1]!

export class TapTempo {
  private last: number | undefined
  private gaps: number[] = []
  private quarters = 1
  /** The number of taps so far in this go. */
  get taps() {
    return this.last === undefined ? 0 : this.gaps.length + 1
  }
  reset() {
    this.last = undefined
    this.gaps = []
  }
  /** Tap at this time, in milliseconds, once for every beat of `quarters` quarter
   * notes. Returns a whole tempo once the taps are steady, and again whenever
   * later taps have made it more exact. */
  tap(at: number, quarters = 1): number | undefined {
    if (quarters !== this.quarters) {
      this.reset()
      this.quarters = quarters
    }
    const gap = this.last === undefined ? Infinity : at - this.last
    if (gap > pause * Math.max(1, quarters) || gap <= 0) {
      this.last = at
      this.gaps = []
      return
    }
    // A finger that bounces is no beat.
    if (gap < (60000 * quarters) / fastest / 2) return
    this.last = at
    this.gaps = [...this.gaps, gap].slice(-most)
    const usual = middle(this.gaps)
    const even = this.gaps.filter(value => Math.abs(value - usual) <= usual * steady)
    // One wild tap makes two wild gaps, one too long and one too short. Leave
    // them out. If most taps are uneven there is no tempo yet.
    if (even.length < enough || this.gaps.length - even.length > 2) {
      // Somebody has changed to another tempo when the newest taps agree with
      // each other, but not with the older ones.
      const newest = this.gaps.slice(-enough)
      const now = middle(newest)
      if (newest.length < enough || newest.some(value => Math.abs(value - now) > now * steady)) return
      this.gaps = newest
      return this.tempo(newest, quarters)
    }
    // The wild tap itself says nothing new.
    if (Math.abs(gap - usual) > usual * steady) return
    return this.tempo(even, quarters)
  }
  private tempo(gaps: readonly number[], quarters: number) {
    const average = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length
    return Math.max(slowest, Math.min(fastest, Math.round((60000 * quarters) / average)))
  }
}
