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
  advance(s: Settings, dt: number, flow: number, flight: number) {
    if (!this.initialized) {
      this.profile.fill(flow)
      this.initialized = true
    }
    const speed = s.fallDirection
    this.seconds += dt * speed
    this.cycles += (dt * speed) / flight
    const q = this.profile
    const travel = Math.min(1, (Math.abs(speed) * dt * (q.length - 1)) / flight)
    const delta = speed < 0 ? -1 : 1
    const entry = speed < 0 ? q.length - 1 : 0
    for (let i = q.length - 1; i > 0; i--) {
      const j = entry + i * delta
      q[j] = q[j]! + (q[j - delta]! - q[j]!) * travel
    }
    const amount = s.fallSmoothing <= 0 ? 1 : -Math.expm1(-dt / s.fallSmoothing)
    q[entry] = q[entry]! + (flow - q[entry]!) * amount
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
  uniforms(s: Settings, time: number, flow: number, flight: number) {
    const seconds = this.initialized ? this.seconds : time * s.fallDirection
    if (!this.initialized) this.profile.fill(flow)
    return [
      seconds,
      this.initialized ? this.cycles : seconds / flight,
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
