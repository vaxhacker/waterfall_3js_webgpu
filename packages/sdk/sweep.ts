/** Ranges are in thousandths of the rail. Integer endpoints survive a
 * mirror and a file round trip even for a selection one tick wide. */
export const sweepPatterns = ['Ping-pong', 'Pendulum', 'Restart', 'Reverse', 'Double back'] as const
export type SweepPattern = (typeof sweepPatterns)[number]
export interface Sweep {
  pattern: SweepPattern
  from: number
  to: number
  delay: number
}
export const fullSweep: Readonly<Sweep> = Object.freeze({ pattern: 'Ping-pong', from: 0, to: 1000, delay: 0 })

export function validSweep(data: unknown): data is Sweep {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  const { pattern, from, to, delay } = data as Sweep
  return (
    sweepPatterns.includes(pattern) &&
    Number.isInteger(from) &&
    Number.isInteger(to) &&
    from >= 0 &&
    to <= 1000 &&
    to > from &&
    Number.isFinite(delay) &&
    delay >= 0 &&
    delay <= 30
  )
}

export function mirrorSweep({ pattern, from, to, delay }: Sweep): Sweep {
  return {
    pattern: pattern === 'Restart' ? 'Reverse' : pattern === 'Reverse' ? 'Restart' : pattern,
    from: 1000 - to,
    to: 1000 - from,
    delay,
  }
}

function path(t: number, mode: SweepPattern) {
  if (mode === 'Pendulum') return 0.5 - 0.5 * Math.cos(Math.PI * t)
  // Cross the middle, pull back, then land. Each section covers 1.6
  // times its time fraction so speed stays constant past both reversals.
  // The path 0 → .65 → .35 → 1 has length .65 + .30 + .65 = 1.60. The turns are at
  // .65/1.6 = 13/32 and .95/1.6 = 19/32 of the duration. Half mix occurs three
  // times, at 5/16, 1/2 and 11/16.
  if (mode === 'Double back') return t < 0.40625 ? 1.6 * t : t < 0.59375 ? 1.3 - 1.6 * t : 1.6 * t - 0.6
  return t
}

function firstVisit(x: number, mode: SweepPattern) {
  if (mode === 'Pendulum') return Math.acos(1 - 2 * x) / Math.PI
  if (mode === 'Double back') return (x <= 0.65 ? x : x + 0.6) / 1.6
  return x
}

/** A single bounded clock, in seconds. Time in the end hold counts towards
 * the period. Modulo handles skipped frames even if more than one loop fits. */
export class SweepClock {
  private cursor: number
  private span: number
  private period: number
  private readonly forward: boolean
  constructor(
    private readonly spec: Sweep,
    private seconds: number,
    at: number,
    back?: boolean,
  ) {
    const { from, to, pattern, delay } = spec
    this.span = seconds + delay
    this.forward = pattern !== 'Reverse'
    const returns = pattern !== 'Restart' && pattern !== 'Reverse'
    this.period = this.span * (returns ? 2 : 1)
    const u = Math.min(1, Math.max(0, (at * 1000 - from) / (to - from)))
    const reverse = returns ? (back ?? u > 0.5) : !this.forward
    const x = reverse ? 1 - u : u
    this.cursor =
      (returns && reverse ? this.span : 0) + (x === 1 && !returns ? 0 : firstVisit(x, pattern) * seconds)
  }
  get duration() {
    return this.seconds
  }

  // A position alone cannot recover which of Double back's three passes
  // we're hearing, or how far we are into the hold at a loop boundary.
  retime(seconds: number) {
    const leg = this.cursor >= this.span ? 1 : 0
    const elapsed = this.cursor - leg * this.span
    // During travel the fraction elapsed identifies both position and direction.
    // In the hold the invariant is elapsed seconds, so 200 ms into a 500 ms hold
    // still leaves 300 ms after a tempo change.
    const next = elapsed < this.seconds
      ? (elapsed / this.seconds) * seconds
      : seconds + (elapsed - this.seconds)
    const returns = this.period > this.span
    this.seconds = seconds
    this.span = seconds + this.spec.delay
    this.period = this.span * (returns ? 2 : 1)
    this.cursor = (leg * this.span + next) % this.period
  }

  get backward() {
    return !this.forward || this.cursor >= this.span
  }
  advance(seconds: number) {
    this.cursor = (this.cursor + (seconds % this.period)) % this.period
    const { pattern, from, to } = this.spec
    const part = this.cursor >= this.span ? this.cursor - this.span : this.cursor
    const y = path(Math.min(1, part / this.duration), pattern)
    return (from + (to - from) * (this.backward ? 1 - y : y)) / 1000
  }
}

/** Exact integration of WaterfallSim's critically damped A/B fader.
 * Carry position and velocity between frames. dt is elapsed seconds.
 * The default 110 ms glide covers 95% of a step from rest. */
export function glideStep(position: number, velocity: number, target: number, dt: number, glideMs = 110) {
  const delta = position - target
  if (glideMs > 0 && delta !== 0) {
    // x'' + 2ωx' + ω²x = 0 gives x(t) = [x₀ + (v₀ + ωx₀)t] exp(−ωt).
    // From rest (1 + u) exp(−u) = .05 at u = ωt ≈ 4.7438645.
    const omega = 4743.8645 / glideMs
    // If the target reverses, discard momentum moving away from it.
    const v = velocity * delta > 0 ? 0 : velocity
    const pull = v + omega * delta
    const decay = Math.exp(-omega * dt)
    const remaining = (delta + pull * dt) * decay
    if (remaining * delta > 0 && Math.abs(remaining) > 0.00004) {
      return { position: target + remaining, velocity: (v - omega * pull * dt) * decay, settled: false }
    }
  }
  return { position: target, velocity: 0, settled: true }
}
