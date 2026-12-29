import { advanceRunoff, limitedSlope, maxWaveSteps, stations, transportWeight, type TransitTube } from '@waterfallsim/studio/scene/transit-tube'
import { boilAmount, boils, boilSpan, landedShare, liquidShare } from '@waterfallsim/studio/scene/boil-away'
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { lowerPace, poolFlights } from '@waterfallsim/studio/scene/gorge-flow'
import { clockBlock, inBlocks } from '@waterfallsim/studio/scene/long-clock'
import { fallTime, tallTime } from '@waterfallsim/studio/scene/nappe'
import { sputterValve } from '@waterfallsim/studio/scene/nozzle'
import type { Settings } from '@waterfallsim/studio/scene/settings'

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
  // The double remainder wraps even a negative time into the pulse period. The
  // cubic 3u² − 2u³ has slope 6u(1 − u), so both ramps meet the flat parts without
  // a sudden change of slope.
  const ramp = Math.min(1, u / s.attack, (s.attack + s.hold + s.decay - u) / s.decay)
  return (1 - (s.pulse / 100) * (1 - ramp * ramp * (3 - 2 * ramp))) * sputterValve(time, s)
}

/** What the whole blocks in these seconds add to the rounds of the pulse and of the
 * valve, and to the two angles that make the valve uneven. See riverPulse in common.wgsl. */
export function pulsePlaces(s: Settings, seconds: number) {
  const gone = clockBlock * inBlocks(seconds)[1], valve = gone * s.sputterHz, turn = 2 * Math.PI
  return [gone / (s.attack + s.hold + s.decay) % 1, valve % 1, 1.17 * valve % turn, 3.09 * valve % turn]
}

/** Pace is there only for water that falls, or has fallen, slower than drawn:
 * the lead of the splash in seconds and flights, stretch and last slowness. */
export type TransitSnapshot = { seconds: number; cycles: number; profile: number[]; runoff?: number[]; mist?: number[]
  pace?: number[]; coils?: number[] }
/** Mist outlives the water that made it, by up to twelve seconds. It keeps
 * that feed in half-second steps, so a tap turned off leaves a clean end. */
export const mistStations = 24
const mistStep = .5
/** What boilUniforms are for falls that do not boil. */
export const noBoil: readonly number[] = Array.from({ length: 8 + stations }, () => 0)
export const MAX_WAVE_STEPS = maxWaveSteps

/** Travel to the pool that drives the wave grid and carries dye. */
export const poolTravel = (s: Settings) => hasGorge(s) ? 1 + poolFlights + lowerPace(s) : 1

/** Match runoffFlow(lowerLane(1.)) in the gorge. The first runoff station
 * is one interval beyond the upper impact. Use the last sample at the end. */
export function poolFeed(s: Settings, transit: CascadeTransit, feed: number) {
  let q = transit.profile[15] ?? feed
  if (hasGorge(s)) {
    const u = Math.min(15, (poolTravel(s) - 1) * 15 - 1)
    const i = Math.min(14, Math.floor(u)), a = transit.runoff[i] ?? q
    const b = transit.runoff[i + 1] ?? a
    q = a + (b - a) * (u - i)
  }
  return feed + (q - feed) * transportWeight(s)
}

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
  // The metered mass balance and mist still use the first landing.
  private lowerArrivals?: Float64Array
  private ticks = 0
  private initialized = false
  seconds = 0
  /** Flights of the falling water. */
  cycles = 0
  /** How far the splash, which keeps its speed, is ahead of the falling water. */
  private leadSeconds = 0
  private leadCycles = 0
  /** Flights as drawn that the pulses in the air are spread over. It follows
   * the slowness by less than the clock moves, so that no pulse climbs back. */
  stretch = 1
  private tall = 1
  /** The coils of a syrup cord, as Turns had them at the last tick: how many more
   * have passed than Turns times the flights, without whole ones, and Turns itself. */
  private coils: [ahead: number, turns: number] = [0, Number.NaN]
  /** Dye that is laid before its time comes down a cord that is this many coils ahead. */
  constructor(ahead = 0) {
    this.coils[0] = ahead % 1
  }
  /** The same for a setting at this moment. A cord keeps the coils that it has when
   * Turns moves. The picture and the dye that comes down the cord both read it here. */
  coilLead(s: Settings) {
    const [ahead, turns] = this.coils
    return Number.isNaN(turns) ? ahead : ahead - (s.syrupCoils - turns) * this.cycles
  }
  clear() {
    this.initialized = false
    this.ticks = 0
    this.seconds = this.cycles = this.leadSeconds = this.leadCycles = 0
    this.stretch = this.tall = 1
    this.coils = [0, Number.NaN]
    this.profile.fill(0)
    this.runoff.fill(0)
    this.mist.fill(0)
    this.misty = false
  }
  advance(s: Settings, dt: number, flow: number, flight: number, elapsed = 0, tube?: TransitTube) {
    const tall = tallTime(s), slow = flight * tall
    if (!this.initialized) {
      // Older scene links include simulation age but no separate transit clock.
      this.seconds = elapsed * s.fallDirection
      this.cycles = this.seconds / slow
      this.leadSeconds = this.seconds * (1 - 1 / tall)
      this.leadCycles = this.leadSeconds / flight
      this.stretch = this.tall = tall
      this.profile.fill(flow)
      this.runoff.fill(flow)
      this.initialized = true
    }
    const speed = s.fallDirection
    this.coils = [this.coilLead(s) % 1, s.syrupCoils]
    this.seconds += dt * speed
    this.cycles += (dt * speed) / slow
    const lead = dt * speed * (1 - 1 / tall)
    this.leadSeconds += lead
    this.leadCycles += lead / flight
    const ease = .5 * Math.abs(dt * speed) / flight, behind = tall - this.stretch
    this.stretch = Math.abs(behind) <= ease ? tall : this.stretch + Math.sign(behind) * ease
    // The same discharge fills a slower fall with more water.
    if (tube && tall !== this.tall) tube.scale(tall / this.tall)
    this.tall = tall
    if (!tube) this.transport(s, dt, flow, slow)
    const arrival = tube ? tube.advance(s, dt, flow, slow, this.profile, this.runoff)
      : flow + (this.profile[15]! - flow) * s.fallDelay
    const tick = this.ticks++ % MAX_WAVE_STEPS
    this.arrivals[tick] = arrival
    if (hasGorge(s)) {
      this.lowerArrivals ??= new Float64Array(MAX_WAVE_STEPS)
      this.lowerArrivals[tick] = poolFeed(s, this, flow)
    } else if (this.lowerArrivals) this.lowerArrivals[tick] = arrival
    // Without the new mist, or with the water rising, the past is not kept. It
    // follows the arrival, so a slider raised while paused shows a full plume.
    const kept = (s.realPlume + s.realVeil > 0 || boils(s)) && speed >= 0
    if (kept && this.misty) advanceRunoff(this.mist, arrival, Math.min(1, dt * speed / mistStep))
    else this.mist.fill(arrival)
    this.misty = kept
  }
  /** Some water is still in the air as mist after the last of it has landed. */
  get lingering() {
    return this.misty && this.mist.some((q) => q > .001)
  }
  /** What landed every two seconds up to twelve back, three 8-bit roots in each number. */
  mistUniforms(s: Settings) {
    const landed = landedShare(s)
    const level = (k: number) => Math.round(255 * Math.sqrt(Math.min(1, landed * this.mist[4 * k + 3]! / 24)))
    return [0, 3].map((k) => level(k) + 256 * level(k + 1) + 65536 * level(k + 2))
  }
  discharge(ticksAgo: number, lower = false) {
    if (ticksAgo >= this.ticks || ticksAgo >= MAX_WAVE_STEPS) return undefined
    const history = lower ? this.lowerArrivals : this.arrivals
    return history?.[(this.ticks - 1 - ticksAgo) % MAX_WAVE_STEPS]
  }
  private transport(s: Settings, dt: number, flow: number, flight: number) {
    const speed = s.fallDirection
    const q = this.profile
    // The 16 samples span 15 intervals. Splitting a move of d intervals into
    // ceil(d) equal pieces gives c ≤ 1. At c = 1 the slope term goes away and a
    // pulse moves one station intact on each pass.
    const distance = (Math.abs(speed) * dt * (q.length - 1)) / flight
    if (!distance) return
    const substeps = Math.max(1, Math.ceil(distance))
    const c = distance / substeps
    const gain = .5 * (1 - c) * s.jetTransport
    const delta = speed < 0 ? -1 : 1
    const entry = speed < 0 ? q.length - 1 : 0
    // Each substep of length h multiplies the gap to steady flow by exp(−h/τ). The
    // factors multiply to exp(−dt/τ), so a fixed input closes 1 − 1/e ≈ 63.2% of
    // the gap in one smoothing time τ, however the tick was split.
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
    if (feed * (1 - delay) > 0) return true
    if (delay <= 0 || !this.initialized) return feed > 0
    // In the gorge the last of the water can still be crossing the
    // intermediate pool or falling below its lip after the first sheet clears.
    const wet = (q: number) => q * delay > 1e-6
    return this.profile.some(wet) || (hasGorge(s) && this.runoff.some(wet))
  }
  /** With settings, the coils are those of the cord that they show. Turns may have
   * moved since the last tick, as in a scene that is paused. */
  snapshot(s?: Settings): TransitSnapshot | null {
    const coils = s ? [this.coilLead(s) % 1, s.syrupCoils] : [...this.coils]
    return this.initialized
      ? { seconds: this.seconds, cycles: this.cycles, profile: Array.from(this.profile),
          ...(this.runoff.some(q => q !== this.profile[15]) ? { runoff: Array.from(this.runoff) } : {}),
          ...(this.misty ? { mist: Array.from(this.mist) } : {}),
          ...(this.leadSeconds || this.leadCycles || this.stretch !== 1 || this.tall !== 1
            ? { pace: [this.leadSeconds, this.leadCycles, this.stretch, this.tall] } : {}),
          ...(coils[0] ? { coils } : {}) }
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
      if (value.coils) this.coils = value.coils as [number, number]
      if (value.pace) [this.leadSeconds, this.leadCycles, this.stretch, this.tall] = value.pace as [number, number, number, number]
      this.initialized = true
    }
  }
  /** Also what Turns was at the last tick, which a file does without. */
  copy(from: CascadeTransit) {
    this.restore(from.snapshot())
    this.coils = [...from.coils]
  }
  /** The seconds and the flights of the falling water, a fraction of a tick on. */
  private clocks(s: Settings, time: number, flight: number, fraction: number) {
    const shift = fraction * s.fallDirection, slow = flight * tallTime(s)
    const seconds = (this.initialized ? this.seconds : time * s.fallDirection) + shift
    return [seconds, this.initialized ? this.cycles + shift / slow : seconds / slow] as const
  }
  /** Flights of the falling water, also before the first tick. */
  flights(s: Settings, time: number) {
    return this.clocks(s, time, fallTime(s), 0)[1]
  }
  uniforms(s: Settings, time: number, flow: number, flight: number, fraction = 0) {
    if (!this.initialized) {
      this.profile.fill(flow)
      this.runoff.fill(flow)
      this.mist.fill(flow)
    }
    return [
      ...this.clocks(s, time, flight, fraction),
      s.fallDirection,
      s.fallSpread,
      transportWeight(s),
      s.fallFlutter,
      s.syrupTransmission / 100,
      s.syrupRise,
      ...this.profile,
    ] as const
  }
  /** The river at each station as if none of it had boiled away. */
  private whole(s: Settings, flow: number) {
    const weight = transportWeight(s)
    return Array.from(this.profile, (q) => flow + (q - flow) * weight)
  }
  /** The same uniforms and the runoff with only the water that has not boiled away.
   * It is mixed with the tap here, so that the tables hold all of it. */
  boiledUniforms(s: Settings, flow: number, uniforms: readonly number[]) {
    const weight = transportWeight(s), landed = landedShare(s)
    return {
      transit: [...uniforms.slice(0, 4), 1, ...uniforms.slice(5, -stations),
        ...this.whole(s, flow).map((q, i) => q * liquidShare(s, i / (stations - 1)))],
      runoff: Array.from(this.runoff, (q) => (flow + (q - flow) * weight) * landed),
    }
  }
  /** For the falls and the fog that boil: how much does, where it starts and ends
   * and the size of the bank, then the feed that the fog came from, now and
   * about two, five and nine seconds back, and the whole river at each station. */
  boilUniforms(s: Settings, flow: number) {
    const at = (from: number, to: number) =>
      this.mist.subarray(from, to).reduce((sum, q) => sum + q, 0) / (to - from)
    return [boilAmount(s), ...boilSpan(s), s.boilBank, at(0, 3), at(3, 7), at(8, 13), at(15, 22), ...this.whole(s, flow)]
  }
  /** What sets the falling water apart from the splash, which keeps the time
   * of the falls as drawn: the water's own seconds, the splash's flights, the
   * seconds in the air and the drawn ones for each of them. */
  paceUniforms(s: Settings, time: number, flight: number, fraction = 0) {
    const [seconds, cycles] = this.clocks(s, time, flight, fraction)
    const share = 1 - 1 / tallTime(s)
    const lead = (fraction + (this.initialized ? 0 : time)) * s.fallDirection * share
    const stretch = this.initialized ? this.stretch : tallTime(s)
    return [seconds - this.leadSeconds - lead, cycles + this.leadCycles + lead / flight, flight * stretch, 1 / stretch] as const
  }
}
