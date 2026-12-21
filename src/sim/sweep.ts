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
  private readonly span: number
  private readonly period: number
  private readonly forward: boolean
  constructor(
    private readonly spec: Sweep,
    readonly duration: number,
    at: number,
    back?: boolean,
  ) {
    const { from, to, pattern, delay } = spec
    this.span = duration + delay
    this.forward = pattern !== 'Reverse'
    const returns = pattern !== 'Restart' && pattern !== 'Reverse'
    this.period = this.span * (returns ? 2 : 1)
    const u = Math.min(1, Math.max(0, (at * 1000 - from) / (to - from)))
    const reverse = returns ? (back ?? u > 0.5) : !this.forward
    const x = reverse ? 1 - u : u
    this.cursor =
      (returns && reverse ? this.span : 0) + (x === 1 && !returns ? 0 : firstVisit(x, pattern) * duration)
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
