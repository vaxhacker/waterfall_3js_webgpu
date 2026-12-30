import { liquidShare } from '@waterfallsim/studio/scene/boil-away'
import { transportWeight } from '@waterfallsim/studio/scene/transit-tube'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { riverAt, riverPoint } from '@waterfallsim/studio/scene/channel'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { jetImpacts } from '@waterfallsim/studio/scene/drains'
import { envelope, STEP, type Impact, type Simulation } from '@waterfallsim/studio/scene/dynamics'
import { fallTime, jetSection, LIP } from '@waterfallsim/studio/scene/nappe'
import { riverFlow, riverSurface, riverVelocity } from '@waterfallsim/studio/scene/environment'
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { slideBlow } from '@waterfallsim/studio/scene/slide-flow'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { whirlAt, whirlField } from '@waterfallsim/studio/scene/whirlpool'
import { landingShape } from '@waterfallsim/studio/scene/landing-shape'
import { AirborneSpray } from '@waterfallsim/studio/scene/airborne-spray'

export const sensors = [
  'senseRiver',
  'senseLip',
  'senseSheet',
  'sensePlunge',
  'sensePool',
  'senseSubmerged',
] as const
const square = (n: number) => n * n
// Preserve both endpoints exactly, especially the isolated return of a
// short contact after its much louder direct path has been removed.
const mix = (a: number, b: number, t: number) => (1 - t) * a + t * b

/** Use the contact pickup's quadratic falloff for continuous sources too. */
export function pickupAt(s: Pick<Settings, 'senseRadius' | 'senseX' | 'senseZ'>, x: number, z: number) {
  if (!s.senseRadius) return 1
  const distance = Math.hypot(s.senseX - x, s.senseZ - z) / s.senseRadius
  return Math.max(0, 1 - distance ** 2)
}

function upstream(s: Settings, sim: Simulation) {
  if (!s.riverEnabled) return 0
  const velocity = riverVelocity(s)
  let speed = Math.abs(velocity)
  let weight = 1
  if (s.senseRadius) {
    const local = riverAt(s, s.senseX, s.senseZ, s.senseRadius)
    if (local) {
      // The same transverse shear acts on floating bodies. Outside the
      // bank, fade the nearest wet edge out over the pickup radius.
      speed = Math.hypot(local.vx, local.vz)
      weight = Math.max(0, 1 - square(Math.min(0, local.margin) / s.senseRadius))
    } else {
      const station = Math.max(0, Math.min(s.riverLength, -3.26 - s.senseZ))
      const p = riverPoint(s, station)
      weight = pickupAt(s, p.x, p.z)
    }
  }
  const [turbulence, chop] = riverSurface(s)
  const roughness = 0.56 + 0.26 * turbulence + 0.14 * chop + s.rapids * s.riverRiffles
  // Kinetic power of the moving cross section, relative to the reference
  // channel. An unlinked river can still run with the waterfall shut off.
  let power = ((s.riverWidth * s.riverDepth) / 3.15) * (speed / 3.33) ** 3 * roughness * square(weight)
  const wakes = sim.riverWakes.data
  for (let i = 0; i < wakes.length; i += 4) {
    const strength = wakes[i + 3]
    if (!strength) continue
    const age = Math.max(0, sim.time - (wakes[i + 2] ?? 0))
    if (age > 3) continue
    const x = wakes[i] ?? 0,
      z = wakes[i + 1] ?? 0
    power += square(strength * pickupAt(s, x, z)) * Math.exp(-4 * age)
  }
  return power
}

// The detector runs in simulated time without an AudioContext. Fractional
// reads distribute each impact over adjacent control ticks. The fixed line
// covers 2.5 s of beat/free pre-delay, stereo offset and the longest tap.
class EnergyReturn {
  private readonly line = new Float32Array(Math.ceil(3.2 / STEP))
  private cursor = 0
  private diffuse = 0

  sample(s: Settings, area: AreaResponse, power: number) {
    const line = this.line
    let early = 0
    for (const tap of area.taps) {
      const ticks = Math.max(1, (area.predelay + tap.delay) / STEP)
      const whole = Math.floor(ticks)
      const i = (this.cursor + line.length - whole) % line.length
      const before = i ? i - 1 : line.length - 1
      // This ring stores power. At 1¼ ticks and gain .5 a unit hit contributes .5²
      // × .75 and .5² × .25. With diffusion off, an all-reflection pickup reads
      // √.1875 ≈ .433 and √.0625 = .25 in successive ticks.
      early += square(tap.gain) * mix(line[i] ?? 0, line[before] ?? 0, ticks - whole)
    }
    line[this.cursor] = power
    this.cursor = (this.cursor + 1) % line.length
    const decay = Math.max(area.decay, s.audioTail)
    // A quiet tick multiplies the stored power by (10⁻⁶)^(STEP/decay). After one
    // decay interval the amplitude is √(10⁻⁶) = .001 of its starting value.
    this.diffuse += (early - this.diffuse) * -Math.expm1((Math.log(1e-6) * STEP) / decay)
    const spread = mix(area.scatter, 1, s.audioDiffusion / 100)
    return mix(early, this.diffuse, spread * 0.9)
  }
}

// Map relative power to detector amplitude. A soft knee leaves headroom
// for the simultaneous arrival of several sources and very dense liquids.
function amplitude(power: number, gain: number) {
  // At low power this follows √power. For large inputs the denominator grows in
  // step and the result approaches .0022 × gain / √.18. At power = 1/.18 the
  // amplitude is already 1/√2 of that limit.
  return 0.0022 * gain * Math.sqrt(power / (1 + 0.18 * power))
}

// Each lane owns its delay line and diffuse tail. Sharing the model and
// the terrain survey does not let an impact leak into the crest detector.
class WaterSignal {
  private readonly room = new EnergyReturn()
  direct = 0
  reflected = 0
  scene = 0
  rms = 0
  peak = 0
  measure(s: Settings, area: AreaResponse, dry: number, crest: number, contact = 0, peak = 0) {
    const reflected = this.room.sample(s, area, dry)
    const wet = s.senseReflections / 100
    const blend = s.senseFalls / 100
    this.direct = Math.sqrt(dry)
    this.reflected = Math.sqrt(reflected)
    // dry, crest and reflected are powers. Contact levels arrive as amplitudes, so
    // square them before blending. The final square root returns the follower to
    // amplitude units.
    const combined = mix(dry, reflected, wet)
    this.scene = Math.sqrt(combined)
    this.rms = Math.min(1, Math.sqrt(mix(square(contact), combined, blend)))
    this.peak = Math.min(1, Math.sqrt(mix(square(peak), mix(crest, reflected, wet), blend)))
  }
}

export class WaterfallPickup extends WaterSignal {
  lanes: [WaterSignal, WaterSignal, WaterSignal] | undefined
  private spray: AirborneSpray | undefined
  private pool = 0
  private deep = 0
  private end = 0
  private last: Impact | undefined
  private time = -1
  readonly levels = {
    senseRiver: 0,
    senseLip: 0,
    senseSheet: 0,
    sensePlunge: 0,
    sensePool: 0,
    senseSubmerged: 0,
  }
  contacts = 0
  constructor(private readonly source: Simulation) {
    super()
  }

  continues(sim: Simulation) {
    return this.source === sim && sim.time > this.time
  }

  // The renderer drains the CPU impact queue once per frame. Only consume
  // new impulses here, even when several physics ticks share that frame.
  private waves(s: Settings) {
    const impacts = this.source.impacts
    let energy = 0
    const wave = (hit: Impact) => square(hit.strength * Math.sqrt(hit.radius) * pickupAt(s, hit.x, hit.z))
    const start = this.last && impacts[this.end - 1] === this.last ? this.end : 0
    for (let i = start; i < impacts.length; i++) {
      const hit = impacts[i]
      if (hit) energy += wave(hit)
    }
    this.end = impacts.length
    this.last = impacts.at(-1)
    if (s.outfallCount) for (const jet of jetImpacts(s, STEP, this.time)) energy += wave(jet) / STEP
    return Math.min(12, energy)
  }

  sample(s: Settings, area: AreaResponse, contact: number, peak: number, split = false) {
    const sim = this.source
    this.time = sim.time
    const flight = fallTime(s)
    const q = riverFlow(s)
    const thaw = 1 - s.freeze / 100
    const motion = thaw * Math.min(1.5, Math.abs(s.fallDirection))
    // In a gorge it is the short lower fall that strikes the pool.
    const speed = ((2 * LIP) / flight) * (hasGorge(s) ? slideBlow(s) : 1)
    const drag = Math.log10(1 + s.viscosity)
    const density = Math.sqrt(s.density / 1000)
    // Mirror arrivalFlow and the signed pulse clock in the ribbon and wave
    // shaders. The 16-point profile also carries a reversed or draining feed.
    const arrival = (i: number) =>
      (mix(q, sim.transit.profile[i] ?? q, transportWeight(s)) *
        envelope(sim.transit.seconds - (flight * sim.transit.stretch * i) / 15, s) *
        liquidShare(s, i / 15) *
        motion) /
      10.5
    // The endpoints of the 16-station transit profile represent the lip and the foot.
    // Sampling each at its own flight age lets a pulse reach the crest pickup before
    // the plunge pickup.
    const lip = arrival(0)
    const shape = designerUniforms(s)
    const [half, arc, broad, stepped, ax, az, width, reach] = landingShape(s, shape)
    const foot = arrival(15)
    const velocity = Math.sqrt(foot)
    if (split) {
      this.lanes ??= [new WaterSignal(), new WaterSignal(), new WaterSignal()]
      this.spray ??= new AirborneSpray()
    } else this.spray = this.lanes = undefined
    const x = -0.53 + 0.38 * sheetWind(s)
    const z = -3.14 + mix(reach * (1.48 + 0.75 * velocity), 3.02, stepped)
    const span = Math.max(0.19, half * (0.13 + 0.87 * velocity) + 0.48 * broad + 0.41 * arc + 0.11)
    // Concentrate the three integration points around a small pickup,
    // including the space between the centre and either end of the jet.
    const focus = s.senseRadius ? Math.max(0, 1 - s.senseRadius / (2 * span)) : 0
    const dx = s.senseX - x,
      dz = s.senseZ - z
    const signed = (v: number) => Math.max(-1, Math.min(1, v))
    const along = signed((dx * ax + dz * az) / span)
    let curtain = 0,
      pressure = 0,
      rim = 0
    const tongue = (t: number, local: number, launch: boolean) => {
      const bend = 0.62 * arc * (1 - Math.cos(1.365 * t)) + 0.13 * broad * Math.sin(6 * t)
      const offset = local ? local * signed((-dx * az + dz * ax - bend) / width) : 0
      const across = bend + width * offset
      const px = x + t * span * ax - across * az
      const pz = z + t * span * az + across * ax
      // Same pressure oscillations and surge as waves.wgsl, evaluated in
      // the local coordinates of the curved landing band.
      const surge =
        0.61 * Math.sin(3.53 * px - 4.88 * this.time + 0.83 * Math.sin(this.time * 1.34)) +
        0.39 * Math.cos(2.66 * offset + 2.78 * px + 5.71 * this.time)
      const impulse =
        Math.sin(px * 8 + this.time * 10) * Math.cos(offset * 8 - this.time * 14) +
        0.5 * Math.sin(px * 21 + offset * 14 + this.time * 22)
      const stress =
        Math.exp(-3.8 * square(offset - 0.17 * s.impactSurge * surge) - t ** 6) *
        Math.max(0.19, 1 + 0.52 * s.impactSurge * surge)
      if (launch && this.spray) {
        const feed = foot * stress * (0.62 + 0.68 * square(impulse)) * s.plunge
        this.spray.launch(s, px, pz, ax, az, feed, speed, this.time * 283.2)
      }
      return (square(stress * pickupAt(s, px, pz)) * (0.52 + 1.35 * square(impulse))) / 3
    }
    const release = this.spray ? Math.round(this.time / STEP) % 3 - 1 : -2
    for (let lane = -1; lane <= 1; lane++) {
      const brink = riverPoint(s, 0, 0.36 * lane)
      rim += square(pickupAt(s, brink.x, brink.z)) / 3
      // Moving a local pickup must not move the launch positions of the
      // fan or change its packet masses. Reuse the global samples when possible.
      const position = 0.72 * lane
      const launch = lane === release
      pressure += tongue(mix(position, along, focus), focus, launch && !focus)
      if (launch && focus) tongue(position, 0, true)
      const i = 8 + lane * 4
      const u = i / 15,
        h = u * u
      const bow = 4 * h * (1 - h) * shape[0]
      const sx = mix(-0.72, x, h) + shape[8] * bow + shape[10] * shape[0] * Math.sin(2 * Math.PI * h)
      const feed = arrival(i)
      const section = jetSection(s, u, feed * 10.5)
      const sz = -3.26 + u * section.distance + shape[9] * bow
      const turn = Math.PI * 2 * h * shape[6] * shape[0]
      const tx = Math.cos(turn),
        tz = Math.sin(turn)
      const radius = section.width * 0.5 * (0.13 + 0.87 * Math.sqrt(feed)) * (0.94 + h * s.fallSpread)
      const offsetX = radius * signed(((s.senseX - sx) * tx + (s.senseZ - sz) * tz) / radius)
      const pickup = pickupAt(s, sx + tx * offsetX, sz + tz * offsetX)
      // Relative kinetic power of the liquid, with a stronger acoustic
      // contribution from the aerated part of each moving section.
      const kinetic = square(section.speed / 11.2) * (1.72 + 1.28 * section.voidFraction)
      curtain += (feed * kinetic * square(pickup)) / 3
    }
    const falling = square(speed / 11.2) * density
    const plunge = foot * falling * pressure * s.plunge
    const vortex = whirlField(s)
    const whirl = s.senseRadius
      ? whirlAt(s, vortex, s.senseX, s.senseZ)
      : { vx: vortex.speed, vz: vortex.draw }
    const swirl = whirl ? (square(whirl.vx) + square(whirl.vz)) / 12 : 0
    const forcing = plunge * (0.58 + Math.abs(s.current) + 0.21 * s.foamCurl) + swirl
    const loss = ((0.64 + drag * 1.8) * s.damping) / s.fluidity
    const impulse = this.waves(s)
    this.pool += (forcing - this.pool) * -Math.expm1(-STEP * loss) + impulse
    this.deep +=
      (0.68 * this.pool + 0.32 * plunge - this.deep) * -Math.expm1(-STEP / (0.062 + 0.092 * s.depth))
    const texture = (0.4 + 0.25 * s.turbulence + 0.21 * s.breakup + 0.25 * s.airPockets) / (1 + 0.4 * drag)
    const v = this.levels
    v.senseRiver = amplitude(upstream(s, sim), s.senseRiver)
    v.senseLip = amplitude((lip * rim * (0.68 + 0.5 * s.crestRoll)) / s.lip, s.senseLip)
    v.senseSheet = amplitude(curtain * density * texture, s.senseSheet)
    v.sensePlunge = amplitude(plunge, s.sensePlunge)
    v.sensePool = amplitude(this.pool, s.sensePool)
    v.senseSubmerged = amplitude(this.deep * density, s.senseSubmerged)

    let energy = 0
    for (const key of sensors) energy += square(v[key])
    const hits = s.senseContacts / 100
    this.contacts = hits * contact
    const dry = energy + square(this.contacts)
    const crest = energy + square(hits * peak) + 0.55 * square(v.sensePlunge)
    this.measure(s, area, dry, crest, contact, peak)
    if (this.lanes && this.spray) {
      const [rim, impact, air] = this.lanes
      const toe = square(v.sensePlunge)
      rim.measure(s, area, square(v.senseLip), square(v.senseLip))
      impact.measure(s, area, toe + square(this.contacts), 1.55 * toe + square(hits * peak), contact, peak)
      // Strands detach from the curtain, then the landing fan sends up
      // discrete packets. The two existing source trims govern each part.
      const strands = square(v.senseSheet) * s.jetTear * s.fallLace * 0.54
      const rebound = amplitude(this.spray.sample(s, pickupAt) * density, s.sensePlunge)
      const airborne = (strands + square(rebound)) * square(s.spray / 100)
      air.measure(s, area, airborne, 1.4 * airborne)
    }
  }
}
