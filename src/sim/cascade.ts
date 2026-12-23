import { advanceRunoff, limitedSlope, maxWaveSteps, stations, transportWeight, type TransitTube } from './transit-tube'
import { sputterValve } from './nozzle'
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
  return (1 - (s.pulse / 100) * (1 - ramp * ramp * (3 - 2 * ramp))) * sputterValve(time, s)
}

export type TransitSnapshot = { seconds: number; cycles: number; profile: number[]; runoff?: number[]; mist?: number[] }
/** Mist outlives the water that made it, by up to twelve seconds. It keeps
 * that feed in half-second steps, so a tap turned off leaves a clean end. */
export const mistStations = 24
const mistStep = .5
export const MAX_WAVE_STEPS = maxWaveSteps

/** A fixed strip of delayed discharge values. Upwind interpolation follows
 * the signed velocity and stays bounded even at extreme fall speeds. */
export class CascadeTransit {
  readonly profile = new Float32Array(stations)
  // A second flight at the same pitch for water slowed by a ledge.
  // Keep the original open boundary at station 15 for the main sheet.
  readonly runoff = new Float32Array(stations)
  private readonly mist = new Float32Array(mistStations)
  private misty = false
  // A display frame can contain several physical ticks. Keep each tick's
  // discharge until the wave solver consumes that batch. This is transient
  // like the wave grid itself, never part of a save or a photo checkpoint.
  private readonly arrivals = new Float64Array(MAX_WAVE_STEPS)
  private ticks = 0
  private initialized = false
  seconds = 0
  cycles = 0
  clear() {
    this.initialized = false
    this.ticks = 0
    this.seconds = this.cycles = 0
    this.profile.fill(0)
    this.runoff.fill(0)
    this.mist.fill(0)
    this.misty = false
  }
  advance(s: Settings, dt: number, flow: number, flight: number, elapsed = 0, tube?: TransitTube) {
    if (!this.initialized) {
      // Older scene links include simulation age but no separate transit clock.
      this.seconds = elapsed * s.fallDirection
      this.cycles = this.seconds / flight
      this.profile.fill(flow)
      this.runoff.fill(flow)
      this.initialized = true
    }
    const speed = s.fallDirection
    this.seconds += dt * speed
    this.cycles += (dt * speed) / flight
    if (!tube) this.transport(s, dt, flow, flight)
    const arrival = tube ? tube.advance(s, dt, flow, flight, this.profile, this.runoff)
      : flow + (this.profile[15]! - flow) * s.fallDelay
    this.arrivals[this.ticks++ % MAX_WAVE_STEPS] = arrival
    // Without the new mist, or with the water rising, the past is not kept. It
    // follows the arrival, so a slider raised while paused shows a full plume.
    const kept = s.realPlume + s.realVeil > 0 && speed >= 0
    if (kept && this.misty) advanceRunoff(this.mist, arrival, Math.min(1, dt * speed / mistStep))
    else this.mist.fill(arrival)
    this.misty = kept
  }
  /** Some water is still in the air as mist after the last of it has landed. */
  get lingering() {
    return this.misty && this.mist.some((q) => q > .001)
  }
  /** The feed every two seconds up to twelve back, three 8-bit roots in each number. */
  mistUniforms() {
    const level = (k: number) => Math.round(255 * Math.sqrt(Math.min(1, this.mist[4 * k + 3]! / 24)))
    return [0, 3].map((k) => level(k) + 256 * level(k + 1) + 65536 * level(k + 2))
  }
  discharge(ticksAgo: number) {
    if (ticksAgo >= this.ticks || ticksAgo >= MAX_WAVE_STEPS) return undefined
    return this.arrivals[(this.ticks - 1 - ticksAgo) % MAX_WAVE_STEPS]
  }
  private transport(s: Settings, dt: number, flow: number, flight: number) {
    const speed = s.fallDirection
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
      const tail = this.runoff
      if (speed > 0) advanceRunoff(tail, q[15]!, c)
      let previous = q[entry]!
      let incoming = previous
      for (let i=1; i<q.length; i++) {
        const j = entry + i * delta
        const here = q[j]!
        const left = here - previous
        const right = i+1 < q.length ? q[j+delta]! - here : 0
        const slope = limitedSlope(left, right)
        const outgoing = here + gain * slope
        const value = here + c * (incoming - outgoing)
        q[j] = Math.max(Math.min(previous,here),Math.min(Math.max(previous,here),value))
        previous = here
        incoming = outgoing
      }
      q[entry] = q[entry]! + (flow - q[entry]!) * amount
      if (speed < 0) tail.fill(q[15]!)
    }
  }
  /** The tap may be closed while the last parcel is still in flight. Match
   * arrivalFlow() at all stations, ignoring less than a millilitre per second. */
  flowing(s: Settings, feed: number) {
    const delay = transportWeight(s)
    return (
      feed * (1 - delay) > 0 ||
      (delay > 0 && (!this.initialized ? feed > 0 : this.profile.some((q) => q * delay > 1e-6)))
    )
  }
  snapshot(): TransitSnapshot | null {
    return this.initialized
      ? { seconds: this.seconds, cycles: this.cycles, profile: Array.from(this.profile),
          ...(this.runoff.some(q => q !== this.profile[15]) ? { runoff: Array.from(this.runoff) } : {}),
          ...(this.misty ? { mist: Array.from(this.mist) } : {}) }
      : null
  }
  restore(value: TransitSnapshot | null) {
    this.clear()
    if (value) {
      this.profile.set(value.profile)
      if (value.runoff) this.runoff.set(value.runoff)
      else this.runoff.fill(this.profile[15]!)
      this.misty = !!value.mist
      if (value.mist) this.mist.set(value.mist)
      else this.mist.fill(this.profile[15]!)
      this.seconds = value.seconds
      this.cycles = value.cycles
      this.initialized = true
    }
  }
  uniforms(s: Settings, time: number, flow: number, flight: number, fraction = 0) {
    const shift = fraction * s.fallDirection
    const seconds = (this.initialized ? this.seconds : time * s.fallDirection) + shift
    if (!this.initialized) {
      this.profile.fill(flow)
      this.runoff.fill(flow)
      this.mist.fill(flow)
    }
    return [
      seconds,
      this.initialized ? this.cycles + shift / flight : seconds / flight,
      s.fallDirection,
      s.fallSpread,
      transportWeight(s),
      s.fallFlutter,
      s.syrupTransmission / 100,
      s.syrupRise,
      ...this.profile,
    ]
  }
}
