import type { Settings } from './settings'

export const cascadeDefaults = {
  fallDirection: 1,
  fallSpread: 0.12,
  fallSmoothing: 0.085,
  fallDelay: 0.79,
  fallFlutter: 0.62,
}
export const cascadeControls = {
  fallDirection: ['Fall direction', -2, 2, 0.01, '×'],
  fallSpread: ['Plunge spread', -0.64, 0.91, 0.01, '×'],
  fallSmoothing: ['Flow smoothing', 0, 1, 0.005, 's'],
  fallDelay: ['Travel delay', 0, 1, 0.01, ''],
  fallFlutter: ['Sheet flutter', 0, 2, 0.01, '×'],
} as const
export const cascadeAdvice = {
  fallDirection:
    'Positive values fall, zero holds the sheet and negative values lift water from the pool. A linked river follows. Loose objects keep normal gravity.',
  fallSpread: 'Open or narrow the lower part of each jet without widening the brink.',
  fallSmoothing:
    'Soften abrupt changes to the feed. A time constant of 0.1 s keeps the beat while rounding each peak.',
  fallDelay:
    'Carry changes in flow from one end of the sheet to the other. At zero the whole sheet responds together.',
  fallFlutter:
    'Scale lateral motion of the silhouette. Zero calms the geometry without freezing streaks, spray or foam.',
}
export const directionRecipes = {
  Upstream: { fallDirection: -1 },
  Suspended: { fallDirection: 0 },
  Downstream: { fallDirection: 1 },
} as const
export function envelope(time: number, s: Settings) {
  const u =
    ((time % (s.attack + s.hold + s.decay)) + (s.attack + s.hold + s.decay)) % (s.attack + s.hold + s.decay)
  const ramp = Math.min(1, u / s.attack, (s.attack + s.hold + s.decay - u) / s.decay)
  return 1 - (s.pulse / 100) * (1 - ramp * ramp * (3 - 2 * ramp))
}

export type TransitSnapshot = { seconds: number; cycles: number; profile: number[] }

/** A fixed strip of delayed discharge values. Upwind interpolation follows
 * the signed velocity and stays bounded even at extreme fall speeds. */
export class CascadeTransit {
  readonly profile = new Float32Array(16)
  private initialized = false
  seconds = 0
  cycles = 0
  clear() {
    this.initialized = false
    this.seconds = this.cycles = 0
    this.profile.fill(0)
  }
  advance(s: Settings, dt: number, flow: number, flight: number, elapsed = 0) {
    if (!this.initialized) {
      // Older scene links include simulation age but no separate transit clock.
      this.seconds = elapsed * s.fallDirection
      this.cycles = this.seconds / flight
      this.profile.fill(flow)
      this.initialized = true
    }
    const speed = s.fallDirection
    this.seconds += dt * speed
    this.cycles += (dt * speed) / flight
    const q = this.profile
    const distance = (Math.abs(speed) * dt * (q.length - 1)) / flight
    if (!distance) return
    const substeps = Math.max(1, Math.ceil(distance))
    const c = distance / substeps
    const gain = .5 * (1 - c) * s.jetTransport
    const delta = speed < 0 ? -1 : 1
    const entry = speed < 0 ? q.length - 1 : 0
    const amount = s.fallSmoothing <= 0 ? 1 : -Math.expm1(-dt / (substeps*s.fallSmoothing))
    // Monotonized central slopes. Each face's outgoing flux is the next
    // cell's incoming flux. A local extremum reverts to first-order upwind.
    // Walk in flow order so the old stencil fits in three scalar registers.
    for (let n=0; n<substeps; n++) {
      let previous = q[entry]!
      let incoming = previous
      for (let i=1; i<q.length; i++) {
        const j = entry + i * delta
        const here = q[j]!
        const left = here - previous
        const right = i+1 < q.length ? q[j+delta]! - here : 0
        const slope = left*right <= 0 ? 0 :
          Math.sign(left)*Math.min(2*Math.abs(left),2*Math.abs(right),.5*Math.abs(left+right))
        const outgoing = here + gain * slope
        const value = here + c * (incoming - outgoing)
        q[j] = Math.max(Math.min(previous,here),Math.min(Math.max(previous,here),value))
        previous = here
        incoming = outgoing
      }
      q[entry] = q[entry]! + (flow - q[entry]!) * amount
    }
  }
  /** The tap may be closed while the last parcel is still in flight. Match
   * arrivalFlow() at all stations, ignoring less than a millilitre per second. */
  flowing(s: Settings, feed: number) {
    return (
      feed * (1 - s.fallDelay) > 0 ||
      (s.fallDelay > 0 && (!this.initialized ? feed > 0 : this.profile.some((q) => q * s.fallDelay > 1e-6)))
    )
  }
  snapshot(): TransitSnapshot | null {
    return this.initialized
      ? { seconds: this.seconds, cycles: this.cycles, profile: Array.from(this.profile) }
      : null
  }
  restore(value: TransitSnapshot | null) {
    this.clear()
    if (value) {
      this.profile.set(value.profile)
      this.seconds = value.seconds
      this.cycles = value.cycles
      this.initialized = true
    }
  }
  uniforms(s: Settings, time: number, flow: number, flight: number, fraction = 0) {
    const shift = fraction * s.fallDirection
    const seconds = (this.initialized ? this.seconds : time * s.fallDirection) + shift
    if (!this.initialized) this.profile.fill(flow)
    return [
      seconds,
      this.initialized ? this.cycles + shift / flight : seconds / flight,
      s.fallDirection,
      s.fallSpread,
      s.fallDelay,
      s.fallFlutter,
      s.syrupTransmission / 100,
      s.syrupRise,
      ...this.profile,
    ]
  }
}
