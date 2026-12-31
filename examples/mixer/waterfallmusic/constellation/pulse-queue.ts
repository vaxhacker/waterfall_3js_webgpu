import type { Frame, Gesture } from '@waterfallmusic/sdk/constellation/types'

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

/** Elapsed time at a fractional step, measured in straight sixteenths. The
 * last step of an odd bar has no partner. The next downbeat stays on time. */
export function gridTime(position: number, barSteps: number, swing: number) {
  const step = Math.floor(position)
  const offbeat = (step % barSteps) % 2
  const next = ((step + 1) % barSteps) % 2
  return position + swing * (offbeat + (next - offbeat) * (position - step))
}

/** A pulse contains its own swung duration. Use the same grid for both
 * endpoints instead of stretching a whole note by its first step. */
export function pulseSpan(
  { step, seconds, barSteps = 16, swing = 0 }: Pick<Frame, 'step' | 'seconds' | 'barSteps' | 'swing'>,
  steps: number,
) {
  if (!swing || steps <= 1) return steps * seconds
  const phase = step % barSteps
  const start = gridTime(phase, barSteps, swing)
  const straight = seconds / (gridTime(phase + 1, barSteps, swing) - start)
  return straight * (gridTime(phase + steps, barSteps, swing) - start)
}

// A key already down at a seek starts with its current CC values. Retain
// only the remaining automation, with times relative to the new attack.
export function chaseGesture(g: Gesture | undefined, elapsed: number) {
  if (!g || !(elapsed > 0)) return g
  const next: Gesture = { ...g, offset: elapsed }
  if (g.controls?.length) {
    next.cc = { ...g.cc }
    next.controls = []
    for (const move of g.controls) {
      if (move.at <= elapsed) next.cc[move.cc] = move.value
      else next.controls.push({ ...move, at: move.at - elapsed })
    }
  }
  return next
}

/** Per-key expression is sampled over the note's entire held duration. */
export function gestureAt(g: Gesture | undefined, axis: 'bend' | 'pressure' | 'timbre', phase: number) {
  const values = g?.curves?.[axis]
  if (!values?.length) return g?.[axis]
  const from = g?.seconds && g.offset ? Math.min(1, g.offset / g.seconds) : 0
  const offset = (from + (1 - from) * Math.min(1, Math.max(0, phase))) * (values.length - 1)
  const index = Math.floor(offset)
  const current = values[index]!
  return current + ((values[index + 1] ?? current) - current) * (offset - index)
}

/** A voice-local detune lane leaves tuning and controller changes independent.
 * The score carries semitones. Native oscillator and sample detune use cents. */
export function bendKey(detune: AudioParam, g: Gesture | undefined, time: number, duration: number, age = 0) {
  const span = g?.seconds ?? duration
  const offset = g?.offset ?? 0
  const bend = gestureAt(g, 'bend', age / Math.max(0.001, span - offset))
  if (bend === undefined) return
  detune.setValueAtTime(100 * bend, time)
  const values = g?.curves?.bend
  if (!values || values.length < 2) return
  for (let i = 1; i < values.length; i++) {
    const at = (i * span) / (values.length - 1) - age - offset
    if (at > 0) detune.linearRampToValueAtTime(100 * values[i]!, time + at)
  }
}
