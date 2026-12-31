/** The pulses that wait in an effect's processor for their time, in seconds of
 * the audio clock. The host sends them ahead, and an edit can take back those
 * that are still to come. */
export interface PulseQueue<T extends { time: number }> {
  /** The pulse that comes first. */
  readonly next: T | undefined
  push(pulse: T): void
  /** Remove the first one to play it. */
  take(): T | undefined
  /** Drop every pulse from this time on, and return the first of them. What sounds
   * already goes on. */
  cancel(from: number): T | undefined
}

/** Self-contained, so that a worklet can carry its source. */
export function pulseQueue<T extends { time: number }>(): PulseQueue<T> {
  const waiting: T[] = []
  let played = -Infinity
  return {
    get next() {
      return waiting[0]
    },
    push(pulse) {
      // An edit sends its pulses again. One of them can have begun a moment
      // before that message arrived, and must not strike twice.
      if (pulse.time !== played) waiting.push(pulse)
    },
    take() {
      const pulse = waiting.shift()
      if (pulse) played = pulse.time
      return pulse
    },
    cancel(from) {
      let first: T | undefined
      while (waiting.length && waiting.at(-1)!.time >= from) first = waiting.pop()
      return first
    },
  }
}
