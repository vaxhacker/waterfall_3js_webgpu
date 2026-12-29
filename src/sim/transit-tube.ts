import { maxDischarge, worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const stations = 16
export const maxWaveSteps = 128

/** Monotonized central limiter. An extremum reverts to first-order upwind. */
export function limitedSlope(left: number, right: number) {
  // A linear run has equal differences and keeps its slope. When neighbours rise
  // by 1 and then 10, the centred estimate 5.5 is cut to 2. The half-slope
  // correction can then reach at most 1, the smaller rise.
  return left * right <= 0 ? 0 :
    Math.sign(left) * Math.min(2 * Math.abs(left), 2 * Math.abs(right), 0.5 * Math.abs(left + right))
}

export function advanceRunoff(tail: Float32Array, input: number, c: number) {
  // Walking backwards keeps every upstream sample at its old time. A pulse away
  // from the ends spreads like n independent steps of size 1 with probability c.
  // Eight half-steps put its centre four cells on, with variance 2 cells².
  for (let j = tail.length - 1; j >= 0; j--) {
    const upstream = j ? tail[j - 1]! : input
    tail[j] = tail[j]! + c * (upstream - tail[j]!)
  }
}

// A metered sheet already includes both paths. Only legacy profiles need a
// mix with the current tap when a shader or an impact samples the profile.
export function transportWeight(s: Settings) {
  return worksRunning(s) ? 1 : s.fallDelay
}

/** Conservative companion to the 16 visual stations. Store the actual
 * inventory in m³, not a discharge that changes meaning when flight time
 * changes. The first station is the entrance filter, the other 15 are cells.
 * Runoff is a delayed view of the same water for rock deflection. */
export class TransitTube {
  /** Exact discharge samples currently consumed by the waterfall mesh. */
  profile: Readonly<Float32Array> | undefined
  readonly cells = new Float64Array(stations)
  private initialized = false
  seedVolume = 0
  shedVolume = 0

  get volume() {
    let volume = 0
    for (const v of this.cells) volume += v
    return volume
  }

  clear() {
    this.profile = undefined
    this.cells.fill(0)
    this.seedVolume = this.shedVolume = 0
    this.initialized = false
  }

  restore(cells: readonly number[], profile?: Readonly<Float32Array>) {
    this.profile = profile
    this.cells.set(cells)
    this.initialized = true
    this.seedVolume = this.shedVolume = 0
  }

  /** Give a flight that now takes longer or less long the water it holds at
   * the same discharge. What comes in counts as there from the start, what goes
   * as drained. */
  scale(share: number) {
    if (!this.initialized) return
    const before = this.volume
    // The first cell is the entrance filter, which does not fall.
    this.cells.forEach((water, j) => { if (j) this.cells[j] = water * share })
    const more = this.volume - before
    if (more > 0) this.seedVolume += more
    else this.shedVolume -= more
  }

  advance(s: Settings, dt: number, flow: number, flight: number, q: Float32Array, tail: Float32Array) {
    this.profile = q
    const duration = flight / (s.fallDirection * (stations - 1))
    const substeps = Math.max(1, Math.ceil(dt / duration))
    const h = dt / substeps
    const c = h / duration
    const gain = 0.5 * (1 - c) * s.jetTransport
    const alpha = s.fallSmoothing > 0 ? -Math.expm1(-h / s.fallSmoothing) : 1
    const delayed = s.fallDelay * flow
    const fast = flow - delayed
    const capacity = maxDischarge - fast
    const cells = this.cells
    if (!this.initialized) {
      // Pick up the running sheet when the operator enables the works.
      // A sine crossing can be a few ulps above zero. Fade the inferred
      // inventory to zero below the first forward dial step instead of
      // extrapolating an infinite sheet. Actual transport keeps its speed.
      const firstStep = .01
      const seedDuration = s.fallDirection < firstStep
        ? (s.fallDirection / firstStep) * flight / (firstStep * (stations - 1))
        : duration
      // A steady delayed inflow Q adds Qh each pass. Releasing fraction α of the
      // available water must give Qh back, so α(V + Qh) = Qh. The stored remainder
      // V is about .959 m³ for Q = 10 m³/s, h = 1/120 s and τ = .1 s.
      cells[0] = q[0]! * s.fallDelay * h * (1 - alpha) / alpha
      for (let j = 1; j < stations; j++) cells[j] = q[j]! * s.fallDelay * seedDuration
      this.seedVolume = this.volume
      this.initialized = true
    }

    let landed = 0
    for (let n = 0; n < substeps; n++) {
      advanceRunoff(tail, q[stations - 1]!, c)
      const available = cells[0]! + delayed * h
      let incoming = Math.min(capacity, available * alpha / h)
      cells[0] = Math.max(0, available - incoming * h)
      q[0] = fast + incoming
      let previous = incoming
      for (let j = 1; j < stations; j++) {
        const here = cells[j]! / duration
        const slope = j === stations - 1 ? 0 : limitedSlope(here - previous, cells[j + 1]! / duration - here)
        // Bound the face flux, never the stored volume. A sudden speed-up
        // may otherwise silently discard water above the renderer's ceiling.
        const outgoing = Math.max(0, Math.min(capacity, cells[j]! / h, here + gain * slope))
        cells[j] = Math.max(0, cells[j]! + (incoming - outgoing) * h)
        q[j] = fast + outgoing
        previous = here
        incoming = outgoing
      }
      landed += fast + incoming
    }
    // Each outflow feeds the next cell, so internal transfers cancel in the sum.
    // The substeps are equal in length. Their mean outlet rate times dt gives the
    // landed volume up to roundoff.
    const arrival = landed / substeps
    q[stations - 1] = arrival
    return arrival
  }
}
