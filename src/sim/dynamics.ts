import { sceneFrame } from '@waterfallsim/studio/scene/scene-frame'
import { type DebrisFeed, forwardFeed, nextPiece, outletLift, releaseRate } from '@waterfallsim/studio/scene/debris'
import { debrisLimit, debrisMaterials, type DebrisForm } from '@waterfallsim/studio/scene/debris-design'
import { poolFlow, type PoolFlow } from '@waterfallsim/studio/scene/pool-flow'
import { landedShare } from '@waterfallsim/studio/scene/boil-away'
import { dropletRadius } from '@waterfallsim/studio/scene/drop-profile'
import { stationRoof } from '@waterfallsim/studio/scene/station'
import { insideResort } from '@waterfallsim/studio/scene/resort'
export { dropletRadius } from '@waterfallsim/studio/scene/drop-profile'
import { FLOOR_RIM, HardFloor } from '@waterfallsim/studio/scene/hard-floor'
import { PatternPickup } from '@waterfallsim/studio/scene/wet-patterns'
import { SphereContacts } from '@waterfallsim/studio/scene/sphere-contacts'
import { ForgeDrive } from '@waterfallsim/studio/scene/forge'
import { AirMotion } from '@waterfallsim/studio/scene/air-motion'
import { checkerScale, launchChecker, reboundChecker, steerChecker, type CheckerDrive } from '@waterfallsim/studio/scene/checker'
import { fanField, fanSpeed } from '@waterfallsim/studio/scene/airjet'
import { airLoad, dragTravel } from '@waterfallsim/studio/scene/decompression'
import { airTime, clockSpeed, jetReach, fallTime } from '@waterfallsim/studio/scene/nappe'
export { LIP, fallTime } from '@waterfallsim/studio/scene/nappe'
import { duckDensity, duckDraft, rockDuck, settleDuck, trimDuck } from '@waterfallsim/studio/scene/duck'
import { DrumFires } from '@waterfallsim/studio/scene/drum-fires'
import { DyeFlow } from '@waterfallsim/studio/scene/dye-flow'
import { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { Surges } from '@waterfallsim/studio/scene/surges'
import { surgeSeconds } from '@waterfallsim/studio/scene/surge-kinds'
import { pushWidth } from '@waterfallsim/studio/scene/surge-view'
import { whirlAt, whirlField } from '@waterfallsim/studio/scene/whirlpool'
import { bindWorks, Headworks, worksFrame } from '@waterfallsim/studio/scene/headworks'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { FloodMemory, prescribedFlood } from '@waterfallsim/studio/scene/flood-memory'
import { MossGrowth } from '@waterfallsim/studio/scene/moss-growth'
import { displacementLimit, poolDisplacement, poolStage, poolSurface, SwellClock } from '@waterfallsim/studio/scene/ripples'
import { MoteClocks } from '@waterfallsim/studio/scene/mote-clocks'
import { PaceClocks, patternPace, ventPace, videoPace } from '@waterfallsim/studio/scene/pace-clocks'
import type { WaterInput } from '@waterfallsim/studio/scene/sidechain'
import { grainRestitution } from '@waterfallsim/studio/scene/sand'
import { pickRiver, riverAt, riverPoint, riverCeiling, RiverWakes } from '@waterfallsim/studio/scene/channel'
import { pourCrown, pourDrop, pourRate, pourWakeSlot } from '@waterfallsim/studio/scene/pour'
import { initialDropSeed, nextDropSeed, sampleValue, pourRadius, splashRadius } from '@waterfallsim/studio/scene/launch-sample'
import { burstVelocity, burstCohesion } from '@waterfallsim/studio/scene/splash'
import { rainStrikes, riverFlow, riverVelocity, weatherFrame } from '@waterfallsim/studio/scene/environment'
import { liquidFraction, snowing } from '@waterfallsim/studio/scene/weather-input'
import { type Ray, Vector3 } from 'three'
import { outsidePool, POOL, type Terrain } from '@waterfallsim/studio/scene/terrain'
export { POOL } from '@waterfallsim/studio/scene/terrain'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { vents } from '@waterfallsim/studio/scene/thermal'
import { Hearth, PIT } from '@waterfallsim/studio/scene/hearth'
import { Quench } from '@waterfallsim/studio/scene/steam'
import { SkipSchedule } from '@waterfallsim/studio/scene/skipping'
import { skipLift, skipSpin, skipTurn, stoneAtRelease, stoneProfiles, type Stone } from '@waterfallsim/studio/scene/stone'

import { MAX_IMPACTS, STEP } from '@waterfallsim/studio/scene/wave-step'
export { MAX_IMPACTS, STEP, solverSteps, waveSpeed } from '@waterfallsim/studio/scene/wave-step'

export const MAX_BODIES = 4096

export function fresnel(ior: number) {
  // At normal incidence the reflected field has magnitude |n − 1| / (n + 1) for
  // air against index n. Squaring gives reflected power, about 2.04% for n =
  // 1.333. Swapping sides replaces n by 1/n and gives the same fraction.
  return ((ior - 1) / (ior + 1)) ** 2
}

export { envelope } from '@waterfallsim/studio/scene/cascade'

// Illustrative restitution and tangential velocity retained on a wet ledge.
export const surfaceResponse: Record<Settings['bed'], readonly [number, number]> = {
  'Mossy basalt': [0.39, 0.81],
  'Glacial ice': [0.68, 0.98],
  Sandstone: [0.39, 0.81],
  Obsidian: [0.56, 0.88],
  Chrome: [0.76, 0.81],
  Sand: [0.11, 0.59],
  Opal: [0.48, 0.89],
  Copper: [0.6, 0.83],
  Marble: [0.62, 0.94],
  Jade: [0.54, 0.87],
  Ametrine: [0.55, 0.91],
  'Lava rock': [0.29, 0.64],
  Clay: [0.14, 0.66],
  Slate: [0.51, 0.84],
  'Brushed steel': [0.72, 0.92],
  'Weathering steel': [0.58, 0.73],
  'Diamond plate': [0.66, 0.67],
  'Corrugated zinc': [0.48, 0.71],
  'Formwork concrete': [0.44, 0.72],
  'Glazed tile': [0.65, 0.96],
  'Safety enamel': [0.61, 0.82],
  'Cast iron': [0.53, 0.74],
  Travertine: [0.4, 0.76],
  'Rose granite': [0.58, 0.84],
  Malachite: [0.48, 0.88],
  'Blue agate': [0.57, 0.93],
  'Rippled sand': [0.11, 0.59],
}
export const solidDensity = {
  stone: 2650,
  Cork: 410,
  Rubber: 940,
  Steel: 7850,
  'Beach ball': 85,
  Wood: 670,
  Door: 530,
  Crate: 345,
  'Tennis ball': 380,
  Basketball: 92,
  Checkerball: 92,
  Ball: 750,
  'Oil drum': 425,
  'Rubber duck': duckDensity,
}
type Kind = 'drop' | keyof typeof solidDensity
export interface Body {
  kind: Kind
  /** A generated piece uses the crate's solid path, never a manual Drop. */
  debris?: DebrisForm
  p: Vector3
  v: Vector3
  radius: number
  age: number
  skips: number
  angle: number
  pitch?: number
  pitchRate?: number
  heat?: number
  overBrink?: boolean
  /** Originating suspended material hue offset for airborne droplets. */
  suspended?: number
  /** A primary nozzle parcel, even after the user releases Pour. */
  poured?: boolean
  stone?: Stone
  drive?: CheckerDrive
}

// The bottom of the rendered shape contacts both the solid bed and the
// water. In particular the top of a disc is much closer than its rim.
export function halfHeight(b: Body, s: Settings) {
  if (b.kind === 'drop') return 0
  if (b.kind === 'stone') return b.radius * stoneProfiles[(b.stone ?? s).skipShape].half
  if (b.kind === 'Rubber duck') return duckDraft(b)
  if (b.kind === 'Door') return b.radius * 0.093
  if (b.debris) return b.radius * debrisMaterials[b.debris].depth
  if (b.kind === 'Crate') return b.radius * 0.8
  if (b.kind === 'Oil drum') return b.radius * 1.4375
  if (b.drive) return b.radius * checkerScale(s, b)
  return b.radius
}
export interface Impact {
  /** Fixed simulation time of the contact, in seconds. */
  time?: number
  /** Distinguish precipitation from a stone, poured water or a vent. */
  weather?: Settings['weather']
  x: number
  z: number
  strength: number
  radius: number
}

function wrapEnd(p: Vector3, v: Vector3, span: number) {
  // centre − span/2 = −POOL/2, so enlarging the basin keeps the upstream seam
  // fixed. Crossing it reflects both x and its time derivative. A second crossing
  // restores the original handedness.
  const center = (span - POOL) / 2
  const half = span / 2
  if (Math.abs(p.z - center) > half) {
    p.z -= Math.sign(p.z - center) * span
    p.x = -p.x
    v.x = -v.x
  }
}
export function wrapKlein(p: Vector3, v: Vector3, span = POOL) {
  wrapEnd(p, v, span)
  if (Math.abs(p.x) > span / 2) p.x -= Math.sign(p.x) * span
}

function debrisMass(form: DebrisForm, radius: number, s?: Settings) {
  const { density, depth } = debrisMaterials[form]
  // Approximate the submerged solid by a long axis and two short axes.
  const width = form === 'Leaves' ? .53 : depth
  return density * (s?.debrisDensity ?? 1) * radius ** 3 * depth * width / .64
}

// Resolve only solids, in a uniform spatial hash. Spray never enters the contact pairs.
export function collide(bodies: Body[], bounce: number, dt = 0, s?: Settings) {
  if (bodies.length < 2) return
  // Bound each swept sphere by its end position plus one tick of travel.
  // A fast throw can cross a cell before the next rendered frame.
  let width = 1.2
  let solids = 0
  for (const b of bodies) {
    if (b.kind === 'drop') continue
    solids++
    // Each swept radius fits in half a cell. After a hit the endpoints can differ
    // by at most one cell width per axis, so 3³ bins cover every possible pair.
    width = Math.max(width, 2 * (b.radius + dt * b.v.length()))
  }
  if (solids < 2) return
  const bins = new Map<number, Body[]>()
  const axis = new Vector3(),
    relative = new Vector3()
  let coincident = 0
  let correction: Map<Body, number> | undefined
  for (const a of bodies) {
    if (a.kind === 'drop') continue
    const bucket =
      Math.floor(a.p.x / width) + 64 * Math.floor(a.p.z / width) + 4096 * Math.floor(a.p.y / width)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const neighbors = bins.get(bucket + i + 64 * j + 4096 * k)
          if (!neighbors) continue
          for (const b of neighbors) {
            if (b.kind === 'drop') continue
            axis.subVectors(a.p, b.p)
            const radii = a.radius + b.radius
            relative.subVectors(a.v, b.v)
            // Keep the horizontal reach but sweep the vertical drafts of
            // floating pieces. A stack of logs touches at its thickness.
            const vertical = a.debris && b.debris
              ? radii / (a.radius * debrisMaterials[a.debris].depth + b.radius * debrisMaterials[b.debris].depth)
              : 1
            axis.y *= vertical
            relative.y *= vertical
            const d2 = axis.lengthSq()
            // Solve |r − v·t|² = (ra + rb)² backwards from the end of the
            // step. The larger root is the first contact moving forwards.
            // Advance the post-impact velocities for the leftover fraction.
            let remaining = 0
            if (dt > 0) {
              const speed2 = relative.lengthSq()
              const projection = axis.dot(relative)
              const disc = projection * projection - speed2 * (d2 - radii * radii)
              if (disc > 0 && speed2 > 1e-12) {
                const time = (projection + Math.sqrt(disc)) / speed2
                if (time > 0 && time <= dt) remaining = time
              }
            }
            if (!remaining && d2 >= radii * radii) continue
            if (remaining) axis.addScaledVector(relative, -remaining)
            const d = axis.length()
            let overlap = Math.max(0, radii - d)
            relative.y /= vertical
            if (d < 1e-7 || (vertical !== 1 && solids > 2 && a.age === STEP && b.age === STEP && Math.hypot(axis.x, axis.z) < 1e-7)) {
              // A paused burst can start at one point. Spread successive
              // pairs around the source instead of making a line across it.
              const turn = vertical !== 1 && solids > 2 ? ++coincident * 2.4 : 0
              axis.set(Math.cos(turn), 0, Math.sin(turn))
            } else {
              // Transform the contact normal back to world space. Project
              // the separation onto that normal before splitting by mass.
              axis.y *= vertical
              const length = axis.length()
              overlap *= d / length
              axis.divideScalar(length)
            }
            const ma = a.debris ? debrisMass(a.debris, a.radius, s) : solidDensity[a.kind] * a.radius ** 3
            const mb = b.debris ? debrisMass(b.debris, b.radius, s) : solidDensity[b.kind] * b.radius ** 3
            // Splitting the correction inversely by mass keeps the centre of mass
            // fixed. Double one sphere's radius at the same density and its
            // partner takes 8/9 of the separation.
            const weight = mb / (ma + mb)
            if (vertical !== 1 && solids > 2 && dt > 0 && overlap > 0) {
              // Multiple neighbours must share a single tick's correction.
              // Bound position changes, leaving actual impacts at full speed.
              correction ??= new Map()
              const leftA = correction.get(a) ?? 12 * dt
              const leftB = correction.get(b) ?? 12 * dt
              overlap = Math.min(overlap, leftA / weight, leftB / (1 - weight))
              correction.set(a, Math.max(0, leftA - overlap * weight))
              correction.set(b, Math.max(0, leftB - overlap * (1 - weight)))
            }
            a.p.addScaledVector(axis, overlap * weight)
            b.p.addScaledVector(axis, -overlap * (1 - weight))
            const closing = relative.dot(axis)
            if (closing >= 0) continue
            const rebound = s && (a.debris || b.debris) ? bounce * s.debrisBounce : bounce
            // The two weights sum to one. This change in relative speed turns
            // closing into −rebound × closing, leaving tangential motion alone.
            // For an elastic hit the normal speed simply reverses.
            const impulse = -(1 + rebound) * closing
            if (remaining) {
              a.p.addScaledVector(axis, remaining * impulse * weight)
              b.p.addScaledVector(axis, -remaining * impulse * (1 - weight))
            }
            a.v.addScaledVector(axis, impulse * weight)
            b.v.addScaledVector(axis, -impulse * (1 - weight))
            if (a.kind === 'Rubber duck') rockDuck(a, impulse * weight * (0.34 + axis.y))
            if (b.kind === 'Rubber duck') rockDuck(b, impulse * (1 - weight) * (0.34 - axis.y))
          }
        }
    if (!bins.has(bucket)) bins.set(bucket, [])
    bins.get(bucket)!.push(a)
  }
}
export class Simulation {
  readonly drumFires = new DrumFires()
  readonly hearth = new Hearth()
  readonly quench = new Quench(this.hearth)
  readonly skipSchedule = new SkipSchedule()
  readonly ventData = new Float32Array(48 * 4)
  waterInput?: WaterInput
  readonly bodies: Body[] = []
  readonly debrisFeed: DebrisFeed = { fraction: 0, sequence: 0 }
  private checker: Body | undefined
  readonly impacts: Impact[] = []
  readonly rings = new Float32Array(8 * 4)
  readonly riverWakes = new RiverWakes()
  private nextRing = 0
  // One bit per wake. Automated pours may recycle only their own live slots.
  private pourRings = 0
  wakeSnapshot() {
    if (!this.rings.some((x) => x !== 0)) return
    return { cursor: this.nextRing, rings: Array.from(this.rings), ...(this.pourRings && { poured: this.pourRings }) }
  }
  restoreWakes(cursor: number, rings: number[], poured = 0) {
    this.nextRing = cursor
    this.pourRings = poured
    this.rings.set(rings)
  }
  private ring(p: Vector3, size: number) {
    if (p.y > 5) {
      this.riverWakes.hit(p, this.time, size)
      return
    }
    this.rings.set([p.x, p.z, this.time, size], 4 * this.nextRing)
    this.pourRings &= ~(1 << this.nextRing)
    this.nextRing = (this.nextRing + 1) % 8
  }
  get remainder() {
    return Math.max(0, this.budget)
  }
  restoreRemainder(seconds: number) {
    this.budget = seconds
  }
  get fractionalTime() {
    return this.paused ? 0 : this.remainder
  }
  /** Withdraw once per ejection. Only emitted beads count against the
   * budget. Preserve their relative sizes, including at a dry bank or
   * when the particle pool is nearly full. The river has its own feed. */
  private liftSpray(floor: HardFloor, p: Vector3, start: number) {
    const end = this.bodies.length
    if (end === start) return
    let sum = 0
    for (let i = start; i < end; ++i) sum += this.bodies[i]!.radius ** 3
    const requested = (4 * Math.PI / 3) * sum
    const removed = -floor.land(p.x, p.z, -requested, 0, 0, 0)
    if (removed <= 0 || requested <= 0) {
      this.bodies.length = start
      return
    }
    const factor = Math.cbrt(removed / requested)
    for (let i = start; i < end; ++i) this.bodies[i]!.radius *= factor
  }

  private skipSpray(p: Vector3, v: Vector3, s: Settings, floor?: HardFloor) {
    const start = this.bodies.length
    const speed = Math.hypot(v.x, v.z)
    const dx = v.x / speed,
      dz = v.z / speed
    const factor = Math.min(1.4, speed / 9)
    this.ring(p, 0.34 * factor * s.wake)
    if (p.y < 5) {
      this.hit(p, 1.44 * factor * s.wake, 0.135, 'solid')
      for (let j = 1; j <= 4; j++) {
        this.hit(new Vector3(p.x - 0.092 * j * dx, 0, p.z - 0.092 * j * dz), s.wake * (0.67 - j * 0.1), 0.11, 'solid')
      }
    }
    for (let i = 0; i < (85 * factor * s.skipMist * s.spray) / 100; i++) {
      const forward = speed * (this.random() * 0.49 - 0.12)
      const across = (this.random() - 0.5) * 3.7 * factor
      const velocity = new Vector3(
        dx * forward - dz * across,
        0.35 + this.random() ** 2 * 1.91 * factor,
        dz * forward + dx * across,
      )
      this.emit(
        'drop',
        new Vector3(p.x, p.y, p.z),
        velocity,
        dropletRadius(s, this.random() ** 1.5) * 0.5 * s.splashSize,
      )
    }
    if (floor) this.liftSpray(floor, p, start)
  }
  terrain?: Terrain
  floor: HardFloor | undefined
  syncFloor(s: Settings) {
    if (!s.hardFloor) {
      this.floor = undefined
      return
    }
    this.floor ??= new HardFloor()
    this.floor.configure(s, this.terrain)
    return this.floor
  }
  time = 0
  roofAge = 0
  roofShift = 0
  paused = false
  signalTime = 0
  readonly spheres = new SphereContacts()
  readonly patterns = new PatternPickup()
  private readonly shed = (p:Vector3,v:Vector3,r:number,tint=0) => {
    if(this.bodies.length<MAX_BODIES)this.bodies.push({kind:'drop',p,v,radius:r,age:0,angle:0,skips:0,suspended:tint})
  }
  readonly forge = new ForgeDrive()
  readonly airMotion = new AirMotion()
  readonly floodMemory = new FloodMemory()
  readonly mossGrowth = new MossGrowth()
  readonly transit = new CascadeTransit()
  readonly surges = new Surges()
  readonly works = new Headworks()
  readonly dye = new DyeFlow()
  swell = new SwellClock()
  motes = new MoteClocks()
  paces = new PaceClocks(patternPace)
  videoPaces = new PaceClocks(videoPace)
  boils = new PaceClocks(ventPace)
  riverTravel = 0
  skips = 0
  pourAt: Vector3 | null = null
  private budget = 0
  private outlet = 0
  private pourBudget = 0
  private seed = initialDropSeed

  // Continuous pours may still have hundreds of parcels in flight.
  // Save their emission phase and the deterministic scatter sequence
  // along with the floor so a file resumes at the same impact pattern.
  floorSnapshot() {
    if (!this.floor) return
    return {
      field: this.floor.snapshot(),
      seed: this.seed,
      outlet: this.outlet,
      rain: this.airMotion.partial,
      pour: this.pourBudget,
    }
  }
  restoreFloor(floor: HardFloor, seed: number, outlet: number, rain: number, pour: number) {
    this.floor = floor
    this.seed = seed
    this.outlet = outlet
    this.airMotion.partial = rain
    this.pourBudget = pour
  }
  private random() {
    this.seed = nextDropSeed(this.seed)
    return sampleValue(this.seed)
  }

  /** A private exposure starts at the exact live pose. Never clone the
   * sidechain connection, and share only the read-only collision terrain. */
  forkForPhoto() {
    const out = new Simulation()
    if (this.terrain) out.terrain = this.terrain
    out.floor = this.floor?.fork()
    Object.assign(out.debrisFeed, this.debrisFeed)
    out.budget = this.remainder
    out.seed = this.seed
    out.time = this.time
    out.roofAge = this.roofAge
    out.roofShift = this.roofShift
    out.signalTime = this.signalTime
    out.riverTravel = this.riverTravel
    out.swell = this.swell.fork()
    out.motes = this.motes.fork()
    out.paces = this.paces.fork()
    out.videoPaces = this.videoPaces.fork()
    out.boils = this.boils.fork()
    out.skips = this.skips
    out.pourAt = this.pourAt?.clone() ?? null
    out.outlet = this.outlet
    out.pourBudget = this.pourBudget
    out.ventData.set(this.ventData)
    out.rings.set(this.rings)
    out.nextRing = this.nextRing
    out.pourRings = this.pourRings
    out.riverWakes.copy(this.riverWakes)
    out.skipSchedule.restore(this.skipSchedule.snapshot())
    out.transit.copy(this.transit)
    out.surges.copy(this.surges)
    out.works.restore(this.works.snapshot(), out.transit.profile)
    out.dye.copy(this.dye)
    out.forge.phase = this.forge.phase
    out.forge.age = this.forge.age
    out.airMotion.restore(this.airMotion.snapshot())
    out.floodMemory.copy(this.floodMemory)
    out.mossGrowth.copy(this.mossGrowth)
    out.patterns.copy(this.patterns)
    out.hearth.copy(this.hearth)
    out.quench.restore(this.quench.snapshot())
    out.drumFires.restore(this.drumFires.snapshot())
    out.spheres.restore(this.spheres.responses.map(r => r && ({
      ...r, offset: r.offset.clone(), velocity: r.velocity.clone(), normal: r.normal.clone(),
    })),this.spheres.dripPhase)
    for (const impact of this.impacts) out.impacts.push({ ...impact })
    out.restoreBodies(this.bodies.map(b => ({
      ...b, p:b.p.clone(), v:b.v.clone(),
      ...(b.drive && { drive:{...b.drive} }),
      ...(b.stone && { stone:{...b.stone} }),
    })))
    return out
  }

  clear() {
    this.waterInput?.resetWater?.()
    this.bodies.length = this.impacts.length = 0
    this.debrisFeed.fraction = this.debrisFeed.sequence = 0
    this.floor = undefined
    this.checker = undefined
    this.roofShift = this.roofAge = 0
    this.skips = this.budget = this.pourBudget = this.time = this.signalTime = this.riverTravel = 0
    this.outlet = 0
    this.pourAt = null
    this.seed = initialDropSeed
    this.riverWakes.clear()
    this.transit.clear()
    this.surges.clear()
    this.works.clear()
    this.dye.clear()
    this.swell = new SwellClock()
    this.motes = new MoteClocks()
    this.paces = new PaceClocks(patternPace)
    this.videoPaces = new PaceClocks(videoPace)
    this.boils = new PaceClocks(ventPace)
    this.forge.clear()
    this.airMotion.clear()
    this.floodMemory.clear()
    this.mossGrowth.clear()
    this.spheres.restore()
    this.patterns.reset()
    this.rings.fill(0)
    this.pourRings = 0
    this.nextRing = 0
    this.drumFires.restore()
    this.hearth.reset()
    this.quench.restore()
    this.skipSchedule.restore()
  }

  restoreBodies(bodies: Body[]) {
    this.bodies.push(...bodies)
    this.checker = bodies.find((b) => b.kind === 'Checkerball')
  }

  /** Use the right inventory for this deck, including a private photo shutter. */
  waterFrame(s: Settings) {
    return worksRunning(s) && worksFrame(s) !== this.works ? bindWorks(draftFrame(s), this.works) : s
  }

  poolLevel(s: Settings, x: number, z: number) {
    s = this.waterFrame(s)
    if (s.hardFloor) return this.syncFloor(s)!.level(x, z)
    const funnel = s.whirlSpeed && whirlAt(s, whirlField(s), x, z)?.height
    return (funnel ?? 0) + poolDisplacement(s, this.time, x, z, this.rings, undefined, this.swell.turns(s, this.time))
  }

  poolPoint(s: Settings, x: number, z: number) {
    return new Vector3(x, this.poolLevel(s, x, z), z)
  }

  // A shallow ray can meet more than one crest. Search from the eye and
  // refine the first crossing, keeping the upper channel a separate target.
  pickPool(ray: Ray, s: Settings, waterline = s.diveEnabled) {
    const { origin, direction } = ray
    const below = waterline && origin.y < this.poolLevel(s, origin.x, origin.z)
    if (!waterline && direction.y >= 0) return null
    const top = s.hardFloor ? FLOOR_RIM : displacementLimit(s, this.time, this.rings) + 0.0001
    const funnel = s.whirlSpeed ? whirlField(s).depth : 0
    const lo = -top - funnel
    const down = direction.y < 0
    const start = direction.y ? Math.max(0, ((down ? top : lo) - origin.y) / direction.y) : 0
    const end = direction.y ? Math.min(160, ((down ? lo : top) - origin.y) / direction.y) : 160
    const point = new Vector3()
    const gap = (distance: number) => {
      ray.at(distance, point)
      const dy = point.y - this.poolLevel(s, point.x, point.z)
      return below ? -dy : dy
    }
    const stride = Math.max(0.04, (end - start) / 512)
    let near = start
    for (let t = start; t <= end; t = Math.min(t + stride, end)) {
      if (gap(t) <= 0) {
        let far = t
        for (let i = 0; i < 12; i++) {
          const middle = 0.5 * (near + far)
          if (gap(middle) > 0) near = middle
          else far = middle
        }
        ray.at(far, point)
        if (outsidePool(point, s.basin)) return null
        if (
          s.space !== 'Klein bottle' &&
          s.space !== 'Möbius strip' &&
          (this.terrain?.at(point.x, point.z) ?? 0) > Math.max(0, point.y)
        )
          return null
        return point
      }
      if (t === end) break
      near = t
    }
    return null
  }

  pickWater(ray: Ray, s: Settings, waterline = s.diveEnabled) {
    const river = pickRiver(ray, s)
    const pool = this.pickPool(ray, s, waterline)
    if (!river || !pool) return river ?? pool
    return ray.origin.distanceToSquared(river) < ray.origin.distanceToSquared(pool) ? river : pool
  }

  // Also called on a paused edit or the first frame of a preview. Keep
  // exactly one physical ball, with no dependency on the renderer's clock.
  syncChecker(s: Settings) {
    if (!s.checkerBall) {
      if (this.checker) {
        const i = this.bodies.indexOf(this.checker)
        if (i >= 0) this.bodies.splice(i, 1)
        this.checker = undefined
      }
      return
    }
    if (!this.checker) {
      if (this.bodies.length >= MAX_BODIES) {
        const spray = this.bodies.findIndex((b) => b.kind === 'drop')
        if (spray < 0) return
        this.bodies.splice(spray, 1)
      }
      const x = s.checkerX,
        z = s.checkerZ
      const wrapped = s.space === 'Klein bottle' || s.space === 'Möbius strip'
      const floor = wrapped ? undefined : this.terrain?.at(x, z)
      const level = riverAt(s, x, z)?.height ?? Math.max(floor ?? -s.depth, this.poolLevel(s, x, z))
      this.checker = launchChecker(s, level)
      this.bodies.push(this.checker)
    }
    const b = this.checker
    const drive = b.drive!
    // X/Z edits translate the existing flight, preserving all momentum.
    b.p.x += s.checkerX - drive.x
    b.p.z += s.checkerZ - drive.z
    drive.x = s.checkerX
    drive.z = s.checkerZ
    b.radius = s.checkerBall
    return b
  }

  private releaseDebris(s: Settings, tide: number) {
    const feed = this.debrisFeed
    feed.fraction += STEP * releaseRate(s, this.time) / 60
    if (feed.fraction < 1 - 1e-9) return
    feed.fraction = Math.max(0, feed.fraction - 1)
    if (!forwardFeed(s)) return
    this.dropDebris(s, tide)
  }

  /** A single hand release also works while the feed or simulation rests. */
  dropDebris(s: Settings, tide = poolStage(s, this.time)) {
    if (s.freeze >= 99 || this.bodies.length >= MAX_BODIES) return false
    let pieces = 0
    for (const b of this.bodies) if (b.debris && ++pieces >= debrisLimit) return false
    const count = this.debrisFeed.sequence + 1
    const { form, radius, x, z } = nextPiece(s, this.time, count)
    const automatic = s.debrisOutlet === 'Automatic'
    const lane = .25 * Math.sin(count * 2.4)
    let p: Vector3, v: Vector3
    if (automatic && s.riverEnabled) {
      p = riverPoint(s, Math.min(5, .7 * s.riverLength), lane)
      const stream = riverAt(s, p.x, p.z)
      if (!stream) return false
      p.y += radius
      v = new Vector3(stream.vx, 0, stream.vz)
    } else {
      if (automatic && !landedShare(s)) return false
      const { x: across, z: along } = automatic
        ? poolFlow(s, this.transit, this.time).land(lane)
        : { x, z }
      const level = this.floor?.level(across, along) ?? tide
      const lift = outletLift(s, this.terrain, across, along, level)
      p = new Vector3(across, level + lift + Math.max(.38, radius), along)
      v = new Vector3(0, -1, 0)
    }
    this.debrisFeed.sequence = count
    this.bodies.push({ kind: 'Crate', debris: form, p, v, radius, angle: form === 'Crates' ? 0 : count * 2.4 % (2 * Math.PI), age: 0, skips: 0 })
    return true
  }

  clearDebris() {
    for (let i = this.bodies.length - 1; i >= 0; i--) if (this.bodies[i]!.debris) this.bodies.splice(i, 1)
  }

  private emit(kind: Kind, p: Vector3, v: Vector3, radius: number) {
    if (this.bodies.length >= MAX_BODIES) return
    const body: Body = { kind, p, v, radius, angle: 0, age: 0, skips: 0 }
    this.bodies.push(body)
    return body
  }

  private hit(p: Vector3, strength: number, radius: number, source?: Settings['weather'] | 'solid') {
    // A long frame can fill the pressure buffer with rain before a solid
    // lands. Keep the solid without evicting any other object or splash.
    if (this.impacts.length >= MAX_IMPACTS) {
      if (source !== 'solid') return
      const rain = this.impacts.findIndex(hit => hit.weather)
      if (rain < 0) return
      this.impacts.splice(rain, 1)
    }
    const hit: Impact = { x: p.x, z: p.z, strength, radius, time: this.time }
    if (source && source !== 'solid') hit.weather = source
    this.impacts.push(hit)
  }

  /** Touch the pool. The same ring and pressure as a splash, without drops.
   * Nothing happens on a bank or a hard floor. */
  touchPool(x: number, z: number, s: Settings) {
    const level = this.poolLevel(s, x, z)
    if (s.hardFloor || (this.terrain?.at(x, z) ?? -s.depth) > level) return false
    const p = new Vector3(x, level, z)
    this.waterInput?.impact(s, 'senseSplash', 0.92, x, z)
    this.ring(p, 1)
    this.hit(p, 4, 0.35)
    return true
  }

  /** Send one heavy push of water over the lip now, on top of whatever is
   * falling. Across is -1 at the left end of the lip and 1 at the right, size
   * .5 to 2. Only falls with Surges above zero show it. With the settings, a
   * second one at the same place comes a moment later. Those that a drag lays
   * beside each other do not wait. */
  sendSurge(across: number, size: number, s?: Settings) {
    if (!s) return this.surges.send(across, size, this.transit)
    const own = surgeSeconds(s)
    this.surges.send(across, size, this.transit, own / airTime(s), Surges.apart * clockSpeed(s) / own, 1.5 * pushWidth(s, size))
  }

  splash(p: Vector3, s: Settings, scale = 1, direction = new Vector3(), target?: Vector3) {
    const lens = this.spheres.splash(p,s,this.time,this.riverTravel,scale*s.burstPower)
    if (!lens) this.drumFires.splash(p, s, scale)
    const pit = !lens && s.fire && Math.hypot(p.x - PIT.x, p.z - PIT.z) <= Math.max(0.66, s.flameRadius)
    if (pit) this.quench.water(s, scale)
    else if (this.hearth.state === 'Held' && this.hearth.tip.distanceToSquared(p) < 0.2 ** 2)
      this.hearth.quench(scale)
    // For a drag ending on a fire, aim the spray at the raised target.
    // Integrate the same linear crosswind drag as the individual drops.
    const y = (pit ? Math.max(p.y, PIT.y) : p.y) + 0.04
    const flight =
      target && Math.sqrt((2 * (Math.max(0, target.y - y) + 0.75)) / s.gravity) + Math.sqrt(1.5 / s.gravity)
    const travel = flight && dragTravel(0.19 * airLoad(s), flight)
    scale *= s.burstPower
    this.waterInput?.impact(s, 'senseSplash', scale * 0.92, p.x, p.z)
    if (!lens && s.burstWake > 0) {
      this.ring(p, scale * s.burstWake)
      if (p.y < 5) this.hit(p, 4 * scale * s.burstWake, 0.35 * scale * s.burstRadius)
    }
    const cohesion = burstCohesion(s)
    const count = Math.min(
      MAX_BODIES - this.bodies.length,
      (820 * scale * s.spray * s.burstDrops) / 85 / cohesion,
    )
    for (let i = 0; i < count; i++) {
      const v = burstVelocity(s, scale, cohesion, i, this.random(), this.random(), this.random())
      v.addScaledVector(direction, s.force * scale * 0.45 * s.burstToss)
      if (target && flight && travel) {
        v.set(
          (target.x - p.x - s.wind * (flight - travel) + this.random() - 0.5) / travel,
          (target.y - y + 0.5 * s.gravity * flight ** 2 + this.random() * 0.6 - 0.3) / flight,
          (target.z - p.z + this.random() - 0.5) / flight,
        )
      }
      this.emit(
        'drop',
        target ? new Vector3(p.x, y, p.z) : new Vector3(p.x + v.x * 0.04, y, p.z + v.z * 0.04),
        v,
        splashRadius(s, cohesion, this.random(), !!target),
      )
    }
  }

  beginPour(point: Vector3, s: Settings) {
    this.outlet = 0
    this.pourAt = point
    this.jet(s, 16)
  }
  private jet(s: Settings, count: number) {
    const source = this.pourAt?.clone() ?? new Vector3(s.pourX, -s.depth, s.pourZ)
    const pit = s.fire && Math.hypot(source.x - PIT.x, source.z - PIT.z) < 0.75
    const river = riverAt(s, source.x, source.z)
    const base = river?.height ?? Math.max(
      pit ? PIT.y : this.poolLevel(s, source.x, source.z),
      this.terrain?.at(source.x, source.z) ?? -s.depth,
    )
    const surface = this.spheres.top(s,this.time,this.riverTravel,source.x,source.z)
    source.y = Math.max(base,source.y,surface) + s.pourHeight
    const sample = () => this.random()
    for (let i = 0; i < count && this.bodies.length < MAX_BODIES; i++) {
      this.outlet %= s.pourJets
      const { position, velocity } = pourDrop(s, this.time, this.outlet++, source, sample)
      // Stagger each drop within this tick to avoid visible stacks at high flow rates.
      position.addScaledVector(velocity, (STEP * i) / count)
      const drop = this.emit('drop', position, velocity, pourRadius(s, sample()))
      if (drop) drop.poured = true
    }
  }

  private landPour(s: Settings, b: Body, surface: number) {
    const { p, v, radius } = b
    const size = pourCrown(s, radius, -v.y)
    if (!size) return
    const slot = pourWakeSlot(s, this.rings, this.pourRings, this.time, p)
    if (slot < 0) return
    this.rings.set([p.x, p.z, this.time, size], 4 * slot)
    this.pourRings |= 1 << slot

    // A few beads peel off the rim. Derive their directions from the
    // incoming parcel without advancing the nozzle's random sequence.
    // These ordinary drops cannot spawn another crown on their return.
    const count = Math.min(8, Math.round(8 * Math.sqrt(s.spray / 100)), MAX_BODIES - this.bodies.length)
    const lift = Math.min(-v.y * .4, Math.sqrt(2 * s.gravity * size))
    const offset = radius * .9
    for (let j = 0; j < count; j++) {
      const angle = radius * 1000 + 2 * Math.PI * j / count
      const x = Math.cos(angle), z = Math.sin(angle)
      const speed = lift * (.64 + .18 * Math.sin(3 * angle))
      this.emit('drop',
        new Vector3(p.x + x * offset, surface + .012, p.z + z * offset),
        new Vector3(.24 * v.x + x * speed, lift * (.82 + .18 * Math.cos(5 * angle)), .24 * v.z + z * speed),
        radius * (.24 + .06 * Math.sin(7 * angle)),
      )
    }
  }

  skip(p: Vector3, direction: Vector3, s: Settings, speed = s.force) {
    if (this.bodies.length >= MAX_BODIES) return
    this.skips = 0
    const v = new Vector3(direction.x, 0, direction.z).normalize().multiplyScalar(speed)
    this.emit('stone', new Vector3(p.x, p.y + s.skipHeight, p.z), v, s.skipRadius)
    this.bodies.at(-1)!.stone = stoneAtRelease(s)
  }

  /** Aim a tap along the view ray, compensating gravity over a short
   * approach. A drag still uses the ordinary stone release. */
  skipToLens(eye:Vector3,point:Vector3,s:Settings) {
    const path=point.clone().sub(eye)
    const distance=Math.min(path.length()*.85,s.force*.24,2.5)
    if (distance<.01 || this.bodies.length>=MAX_BODIES) return
    const t=distance/s.force
    const v=path.normalize().multiplyScalar(s.force)
    const release=point.clone().addScaledVector(v,-t)
    // Each tick subtracts g Δt before moving. Over n ticks the lost height is g
    // Δt²(1 + … + n) = g t(t + Δt)/2. Divide by t to get the launch correction.
    // Using only gt/2 would land 8.175 mm low after 0.2 s at 9.81 m/s² and 120 Hz.
    v.y+=.5*s.gravity*(t+STEP)
    this.skips=0
    this.emit('stone',release,v,s.skipRadius)
    this.bodies.at(-1)!.stone=stoneAtRelease(s)
  }

  float(p: Vector3, s: Settings, direction = new Vector3()) {
    if (s.ball === 'Stick') return this.hearth.release(s, p)
    if (this.bodies.length >= MAX_BODIES) return
    const lens=this.spheres.top(s,this.time,this.riverTravel,p.x,p.z)
    const height = Math.max(p.y+s.dropHeight,lens+1.45*s.radius+.01)
    this.emit(
      s.ball,
      new Vector3(p.x, height, p.z),
      direction.clone().multiplyScalar(s.force * 0.55),
      s.radius,
    )
    if (s.ball === 'Rubber duck') {
      const body = this.bodies.at(-1)!
      body.angle = direction.lengthSq() > 0.0001 ? Math.atan2(-direction.x, direction.z) : 0.68
      body.pitch = 0.08
      body.pitchRate = 0
    }
    if (s.ball === 'Oil drum') this.bodies.at(-1)!.heat = s.barrelFlame > 0 ? 1 : 0
  }

  /** A photo replays real seconds whatever the scale is, with the same settings. */
  advance(seconds: number, s: Settings, scale = s.timeScale) {
    if (this.paused) return 0
    const dt = Math.min(seconds, 0.1)
    // The modulation clock runs independently so an oscillator can accelerate out of slow motion.
    this.signalTime += dt
    this.budget += dt * scale
    let steps = 0
    while (this.budget + 1e-10 >= STEP) {
      this.budget -= STEP
      this.tick(s)
      steps++
    }
    return steps
  }

  // A droplet can shed a smaller bead on a fast, shallow impact.
  // Reuse its body and keep exactly that fraction out of the film until
  // the second landing. Decorative waterfall spray is already in the feed.
  private floorDrop(s: Settings, floor: HardFloor, b: Body, surface: number) {
    const { p, v, radius } = b
    const speed = Math.max(0, -v.y)
    const shallow = Math.max(0, 1 - floor.sample(p.x, p.z, 1) / (0.06 + radius * 2))
    const release = speed > 1.6 && !b.skips && shallow && this.random() < s.spray * 0.006 * shallow
    const retained = release ? 0.16 * shallow : 0
    floor.land(p.x, p.z, (1 - retained) * 4 / 3 * Math.PI * radius ** 3, v.x, v.z, speed * 0.8)
    if (!retained) return
    const angle = 2 * Math.PI * this.random()
    const impulse = Math.min(5, speed * (0.19 + 0.28 * this.random()))
    b.radius *= Math.cbrt(retained)
    b.skips++
    v.set(0.46 * v.x + impulse * Math.cos(angle), impulse * (0.27 + this.random() * 0.54),
      0.46 * v.z + impulse * Math.sin(angle))
    p.y = Math.max(surface, floor.level(p.x, p.z)) + 0.003
  }

  private floorBounce(s: Settings, floor: HardFloor, b: Body) {
    const { p, v, drive, kind } = b
    const bed = floor.sample(p.x, p.z, 0)
    const half = halfHeight(b, s)
    if (p.y - half >= bed) return
    const r = floor.spacing / 2
    const normal = new Vector3(
      floor.sample(p.x - r, p.z, 0) - floor.sample(p.x + r, p.z, 0),
      2 * r,
      floor.sample(p.x, p.z - r, 0) - floor.sample(p.x, p.z + r, 0),
    ).normalize()
    const speed = -v.dot(normal)
    if (speed > 0) {
      const [bounce, slip] = surfaceResponse[s.bed]
      const depth = floor.sample(p.x, p.z, 1)
      const shallow = Math.max(0, 1 - depth / (half * 2))
      const driven = drive ? Math.sqrt(2 * s.gravity * s.checkerHeight * s.bounce) : 0
      const rebound = speed > 2 * STEP * s.gravity ? speed * bounce * s.bounce * (b.debris ? s.debrisBounce : 1) : 0
      // Only the checker has a drive. Its next launch is triggered by
      // contact with the floor, even when a thin sheet lies over it.
      v.addScaledVector(normal, speed).multiplyScalar(slip)
      v.addScaledVector(normal, shallow * Math.max(driven, rebound))
      if (drive) drive.compression = Math.max(drive.compression, Math.min(1, speed / 5))
      if (speed > 0.5 && depth < 0.0001) {
        const amount = speed * b.radius
        this.waterInput?.impact(s, kind === 'stone' ? 'senseStone' : 'senseObjects', amount, p.x, p.z, b)
      }
      if (b === this.hearth.wood && speed < 0.3) this.hearth.state = 'Resting'
    }
    if (kind === 'Rubber duck') settleDuck(b, STEP)
    b.overBrink = false
    p.y = bed + halfHeight(b, s)
  }

  tick(s: Settings) {
    s = this.waterFrame(sceneFrame(weatherFrame(s, this.time, this.airMotion)))
    const previousStage = worksRunning(s) ? poolStage(s, this.time) : undefined
    if (worksRunning(s)) {
      this.works.begin(s, STEP, this.works.active ? 0 : prescribedFlood(s, this.time))
    } else this.works.clear()
    const floor = this.syncFloor(s)
    this.syncChecker(s)
    this.forge.advance(s, this.time, STEP)
    this.airMotion.advance(s, STEP, this.quench.burn, this.hearth.heat, this.time)
    // Integrate both water clocks from the same start so editing speed or
    // opening an old link cannot send the curtain back to time zero.
    const previousTravel = this.riverTravel
    this.riverWakes.advance(s, this.time, STEP)
    this.riverTravel += STEP * riverVelocity(s)
    const tube = this.works.active ? this.works.tube : undefined
    this.transit.advance(s, STEP, riverFlow(s), fallTime(s), this.time, tube)
    this.surges.advance(s, this.transit.seconds)
    if (tube) this.works.finish(s, STEP, this.transit.discharge(0)!)
    this.mossGrowth.step(s, this.time, STEP)
    this.time += STEP
    this.swell.follow(s, this.time)
    this.motes.follow(s, this.time)
    this.paces.follow(s, this.time)
    this.videoPaces.follow(s, this.time)
    this.boils.follow(s, this.time)
    if (s.roofWorkers > 0 && stationRoof(s)) {
      // Count only time on this job. Changing the interval never slides
      // a walking foot or puts someone halfway through the next crossing.
      this.roofAge += STEP
      if (this.roofAge >= s.roofInterval) {
        this.roofAge = 0
        this.roofShift++
      }
    } else if (this.roofAge || this.roofShift) this.roofShift = this.roofAge = 0
    floor?.tick(s, this.transit, STEP)
    const tide = poolStage(s, this.time)
    if (s.debrisRate) this.releaseDebris(s, tide)
    this.floodMemory.step(s, tide, STEP)
    if (s.dyeEnabled) this.dye.advance(s, this.transit, this.time, STEP, this.terrain)
    const wrapped = s.space === 'Klein bottle' || s.space === 'Möbius strip'
    const stone = this.skipSchedule.tick(STEP, s, wrapped ? undefined : this.terrain, tide)
    if (stone) {
      const { x, z, heading, speed } = stone
      this.skip(new Vector3(x, floor?.level(x, z) ?? tide, z), new Vector3(Math.sin(heading), 0, -Math.cos(heading)), s, speed)
    }
    const drag = Math.log10(1 + s.viscosity) / s.fluidity
    this.quench.tick(STEP, s)
    this.drumFires.tick(STEP, s)
    this.hearth.tick(STEP, s, this.quench.burn)
    this.quench.transfer(s)
    const rain = rainStrikes(s, STEP)
    if (rain > 0) {
      const hail = s.weather === 'Hail', snow = snowing(s)
      const air = this.airMotion
      air.partial += rain
      while (air.partial >= 1) {
        air.partial--
        const strike = new Vector3(air.scatter() * 10 - 5, 0, air.scatter() * 11 - 2)
        // Powder on a cold floor stays in the snow pack. Warm flakes
        // release less liquid than drops, with much weaker impulses.
        const liquid = snow ? .2 * liquidFraction(s) : 1
        if (floor && liquid) floor.land(strike.x, strike.z, .00003 * s.flakes * liquid, 0, 0, snow ? .16 : 1.5)
        this.hit(strike, hail ? 1.3 : snow ? .045 : .27, (hail ? .16 : snow ? .045 : .095) * s.flakes, s.weather)
        this.waterInput?.impact(s, 'senseRain', hail ? .63 : snow ? .055 : .21, strike.x, strike.z)
      }
    }
    if (s.temperature > s.boilingPoint)
      vents(this.ventData, s, this.time, this.terrain, STEP, (x, z, r, v) => {
        const start = this.bodies.length
        const origin = new Vector3(x, (floor?.level(x, z) ?? tide) + 0.012, z)
        this.hit(origin, Math.min(3, r * v * 3), r * 1.25)
        for (let i = 0; i < (r * 44 * s.spray) / 100 && v > 0; i++) {
          const a = this.random() * Math.PI * 2
          const velocity = new Vector3(
            Math.cos(a) * 0.52,
            0.5 + this.random(),
            Math.sin(a) * 0.52,
          ).multiplyScalar(v)
          this.emit('drop', origin.clone(), velocity, r * dropletRadius(s, this.random()) * 6)
        }
        if (floor) this.liftSpray(floor, origin, start)
      }, this.boils.apart(s, this.time).vents)
    if (this.pourAt || s.pourLocked) {
      this.pourBudget += STEP * pourRate(s, this.time)
      const count = Math.floor(this.pourBudget)
      this.pourBudget -= count
      this.jet(s, count)
    }
    const fan = s.fanPower ? fanField(s, this.time) : undefined
    const field = s.whirlSpeed ? whirlField(s) : undefined
    let debrisCurrent: PoolFlow | undefined
    const rebound = grainRestitution(s)
    const fires = (s.barrelCount > 0 && s.barrelFlame > 0) || s.fire || this.hearth.state !== 'Ready'
    // A released stick shares the solver but keeps its own saved state,
    // heat, shader and draw slot. It consumes no spray-buffer capacity.
    const stick = this.hearth.wood
    const pressureLoad = airLoad(s)
    const first = this.hearth.moving ? -1 : 0
    // Thousands of drops read these each step.
    const { gravity, wind, space, basin, riverEnabled, barrelCount, fire, depth: poolDepth, density: fluidDensity, bounce } = s
    const lenses = this.spheres.advance(s,this.time,this.riverTravel,previousTravel,STEP,
      this.bodies.length>0||this.hearth.moving,this.shed)
    // Each stage is shared by every contact in this tick, including spray.
    const oldTide = previousStage ?? poolStage(s, this.time - STEP)
    const band = floor ? FLOOR_RIM :
      this.bodies.length || this.hearth.moving ? displacementLimit(s, this.time - STEP, this.rings) : 0
    const poolBefore = poolSurface(s, this.time - STEP, this.rings, oldTide, this.swell.turns(s, this.time - STEP))
    const poolNow = poolSurface(s, this.time, this.rings, tide, this.swell.turns(s, this.time))
    for (let i = this.bodies.length - 1; i >= first; i--) {
      const b = i < 0 ? stick : this.bodies[i]!
      const { p, v, radius, kind } = b
      const oldX = p.x,
        oldY = p.y,
        oldZ = p.z,
        incoming = v.y
      const oldHalf = halfHeight(b, s)
      const material = b.debris && debrisMaterials[b.debris]
      const density = material ? material.density * s.debrisDensity : kind === 'drop' ? fluidDensity : solidDensity[kind]
      const impactBounce = material ? bounce * s.debrisBounce : bounce
      const vortex = field && oldY <= band + oldHalf ? whirlAt(s, field, p.x, p.z) : undefined
      b.age += STEP
      if (b.drive) steerChecker(s, b, STEP)
      v.y -= gravity * STEP
      v.x += (wind - v.x) * STEP * pressureLoad * (kind === 'drop' ? 0.19 : 0.012)
      if (fan && p.y > 0) {
        const delta = fanSpeed(s, fan, p.x, p.y, p.z) * STEP * pressureLoad * (kind === 'drop' ? 0.54 : 0.044)
        v.x += delta * fan.x
        v.y += delta * fan.y
        v.z += delta * fan.z
      }
      if (space === 'Vortex') {
        v.x -= p.z * STEP * s.warp
        v.z += p.x * STEP * s.warp
      }
      // The CPU terrain raster contains the undeformed mesh. Within the
      // channel, buoyancy and bed contact must use the local water level.
      const before = kind !== 'drop' && oldY > 4 && !b.overBrink ? riverAt(s, p.x, p.z, radius) : undefined
      // A drop needs the level it came from only in the step in which it lands.
      const previous = kind === 'drop' ? 0 :
        before?.height ??
        floor?.level(p.x, p.z) ??
        (vortex?.height ?? 0) +
          (oldY <= oldHalf + band ? poolBefore(p.x, p.z) : 0)
      if (kind !== 'drop') {
        const water = floor && !before ? floor.sample(p.x, p.z, 1) : Infinity
        const depth = Math.min(water, oldHalf + previous - p.y)
        // A ledge can be dry at low water and buoyant again at high tide.
        // Only count the water column above the solid when it is flooded.
        const ledge = depth > 0 && !before && !wrapped && !b.overBrink ? this.terrain?.at(p.x, p.z) ?? 0 : 0
        const column = ledge > 0 ? Math.min(depth, previous - ledge) : depth
        const submerged = Math.max(0, Math.min(1, column / (2 * oldHalf)))
        const sphere = kind !== 'stone' && kind !== 'Crate' && kind !== 'Door' && kind !== 'Oil drum'
        const duck = kind === 'Rubber duck'
        const cap = duck || (floor && !before && sphere)
        // For a sphere of radius R, integrating horizontal discs to height h gives
        // πh²(R − h/3). Divide by 4πR³/3 and set u = h/(2R) to get u²(3 − 2u). At
        // a quarter of the diameter only 5/32 of the volume is under water.
        const fraction = cap ? submerged ** 2 * (3 - 2 * submerged) : submerged
        if (duck) {
          let slope = 0
          if (submerged && !before && !floor) {
            const dx = -Math.sin(b.angle) * radius
            const dz = Math.cos(b.angle) * radius
            const bow = poolBefore(p.x + dx, p.z + dz)
            const stern = poolBefore(p.x - dx, p.z - dz)
            slope = Math.atan2(bow - stern, 2 * radius)
          }
          trimDuck(b, s, fraction, STEP, slope)
        }
        v.y += (gravity * STEP * fraction * s.buoyancy * fluidDensity) / density * (material ? s.debrisLift : 1)
        if (fraction > 0) {
          const resistance = fraction * STEP * (4 + drag + (kind === 'Door' ? 13 : duck ? 11 : 0)) *
            (material ? material.drag * s.debrisDrag : 1)
          v.multiplyScalar(Math.exp(-resistance))
          // For light debris the same displaced mass of water slows vertical
          // motion more. Otherwise a thin leaf keeps relaunching on its own wake.
          if (material && density < fluidDensity) v.y *= Math.exp(-resistance * (fluidDensity / density - 1))
          if (before) {
            const response = 1 - Math.exp(-resistance)
            v.x += before.vx * response
            v.z += before.vz * response
            if (before.margin < radius) {
              v.x -= Math.sign(before.u) * (radius - before.margin) * STEP * 94
            }
          } else if (material && !floor) {
            // Share the same impact jet, eddies and whirlpool as the map.
            debrisCurrent ??= poolFlow(s, this.transit, this.time)
            const flow = debrisCurrent.velocity(p.x, p.z), response = 1 - Math.exp(-resistance)
            v.x += flow.vx * response
            v.z += flow.vz * response
          } else {
            const response = 1 - Math.exp(-resistance)
            if (floor) {
              v.x += response * floor.sample(p.x, p.z, 2) / water
              v.z += response * floor.sample(p.x, p.z, 3) / water
            }
            v.x += response * (vortex?.vx ?? 0)
            v.z += response * ((vortex?.vz ?? 0) + (s.current * riverFlow(s) * landedShare(s) * (1 - s.freeze / 100)) / 10.5)
          }
          if (material && s.debrisCatch) {
            // Look one radius ahead. Friction on the wet edge lets pieces
            // pile up, but a current pointing back out can pull them free.
            const speed = Math.hypot(v.x, v.z)
            const ahead = radius / Math.max(speed, .001)
            const x = p.x + v.x * ahead, z = p.z + v.z * ahead
            const shore = before ? before.margin < radius && before.u * v.x >= 0 :
              (!wrapped && (this.terrain?.at(x, z) ?? 0) > Math.max(0, previous - oldHalf)) ||
              (floor && floor.sample(x, z, 0) > previous - oldHalf)
            if (shore) {
              const keep = Math.exp(-STEP * s.debrisCatch * 1.2)
              v.x *= keep
              v.z *= keep
            }
          }
          if (b.drive && water > 0.5 * oldHalf) reboundChecker(s, b, depth, incoming, STEP)
        }
        if (material && fraction > 0) {
          // Elongated pieces turn broadside under a cross-current and
          // gradually align with the flow. A stranded piece stops turning.
          const speed = Math.hypot(v.x, v.z)
          const turn = material.mesh ? Math.sin(2 * (Math.atan2(v.z, v.x) - b.angle)) : .6
          b.angle += STEP * Math.min(2, speed * 2) * turn
        } else if (!b.drive && !duck && b !== stick) b.angle += STEP * (kind === 'stone' ? skipSpin(b.stone ?? s) : 0.6)
      }
      const half = b.drive || kind === 'Rubber duck' ? halfHeight(b, s) : oldHalf
      p.addScaledVector(v, STEP)
      if (lenses) {
        const strength=this.spheres.collide(b,s,density,oldX,oldY,oldZ,half,STEP,this.shed)
        if (strength) {
          const sensor=kind==='stone'?'senseStone':kind==='drop'?'senseDrops':'senseObjects'
          this.waterInput?.impact(s,sensor,strength,p.x,p.z,b)
          if (b===stick)this.hearth.quench(s.orbContact)
          if (kind==='Oil drum') b.heat=0
          if (kind==='drop') {
            const last=this.bodies.pop()!
            if(i<this.bodies.length) this.bodies[i]=last
            continue
          }
        }
      }
      if (b === stick && this.hearth.catchFire(s, oldY)) continue
      const terrain = !b.overBrink && !wrapped ? this.terrain : undefined
      const height = terrain?.at(p.x, p.z) ?? 0
      // Airborne spray needs no inverse crest solve until it can touch
      // something. Outside the pool the river also controls drop lifetime.
      const checkRiver =
        riverEnabled &&
        p.y > 4 &&
        !b.overBrink &&
        (kind !== 'drop' || fires || p.y < height || p.y <= riverCeiling(s, p.z) || outsidePool(p, s.basin))
      const river = checkRiver ? riverAt(s, p.x, p.z, kind === 'drop' ? 0 : radius) : undefined
      if (!river && before && before.d < 0.24 && v.z > 0) {
        b.overBrink = true
        if (b === stick) this.hearth.state = 'Airborne'
        // A body entrained in the surface leaves along the same flight
        // tangent as the falling sheet, then follows universal gravity.
        if (oldY < before.height + oldHalf)
          v.z = Math.max(
            v.z,
            ((1.48 + 0.75 * Math.sqrt(riverFlow(s) / 10.5)) *
              jetReach(s) *
              (1 - 0.48 * Math.sqrt(s.freeze / 100))) /
              fallTime(s),
          )
      }
      if (!river && space === 'Klein bottle') wrapKlein(p, v, basin)
      if (!river && space === 'Möbius strip') wrapEnd(p, v, basin)
      if (space === 'Saddle') {
        v.x -= STEP * s.warp * p.x * 0.5
        v.z += STEP * s.warp * p.z * 0.5
      }
      if (river) {
        if (kind !== 'drop') {
          const floor = river.bed + half
          if (p.y < floor && v.y < 0) {
            const [rebound] = surfaceResponse[s.bed]
            p.y = floor
            v.y *= -rebound * impactBounce * 0.55
            v.z += s.gravity * s.riverGrade * STEP
          }
        }
      } else if (
        kind === 'drop' &&
        ((barrelCount > 0 && s.barrelFlame > 0 && this.drumFires.drop(p, s, oldY, radius)) ||
          ((fire || this.hearth.state !== 'Ready') && this.quench.drop(s, p, oldY, radius)))
      ) {
        this.hit(p, 0.22, Math.max(0.18, radius * 2))
        p.y = -s.depth - 1
      } else if (
        !b.overBrink && terrain && p.y - half < height &&
        (height > 0 || (s.resortEnabled && !floor && kind !== 'drop' && insideResort(s, p.x, p.z)))
      ) {
        // Project onto the local bed and split the impulse into normal rebound
        // and tangential slip. A drop that wets a ledge leaves a decaying mark.
        if (kind === 'drop') {
          this.hit(p, 0.22, Math.max(0.18, radius * 2))
          p.y = -s.depth - 1
        } else {
          const normal = terrain.normal(p.x, p.z)
          // A rising bank can block the side of a body. Roll back that
          // horizontal step instead of snapping it onto a tall cliff.
          const rise = height - terrain.at(oldX, oldZ)
          const wall = oldY < height && rise > Math.max(half, Math.hypot(p.x - oldX, p.z - oldZ))
          if (wall) {
            normal.set(oldX - p.x, 0, oldZ - p.z).normalize()
            p.x = oldX
            p.z = oldZ
          }
          const speed = v.dot(normal)
          if (b === stick && !wall && speed > -0.3) this.hearth.state = 'Resting'
          if (speed < 0) {
            const [rebound, slip] = surfaceResponse[s.bed]
            v.addScaledVector(normal, -speed * (1 + rebound * impactBounce))
            v.multiplyScalar(slip)
            if (b.drive && !wall) b.drive.compression = Math.min(1, -speed / 5)
          }
          if (!wall && kind === 'Rubber duck') settleDuck(b, STEP)
          if (!wall) p.y = height + halfHeight(b, s)
        }
      }
      const funnel = field && p.y <= half + band ? whirlAt(s, field, p.x, p.z)?.height : undefined
      const surface =
        river?.height ??
        floor?.level(p.x, p.z) ??
        (funnel ?? 0) + (p.y <= half + band ? poolNow(p.x, p.z) : 0)
      const water = floor && !river ? floor.sample(p.x, p.z, 1)
        : !river && !b.overBrink && height > 0 ? Math.max(0, surface - height) : Infinity
      if (kind === 'Oil drum' && b.heat && p.y <= surface && water > 0.001) {
        if (s.barrelFlame > 0) this.drumFires.steam(new Vector3(p.x, surface + radius, p.z), b.heat)
        b.heat = 0
      }
      if (
        p.y > -poolDepth - 0.2 &&
        p.y - half <= surface &&
        (river || b.overBrink || height <= Math.max(0, surface)) &&
        (water >= 0.0001 || kind === 'drop') &&
        (b.age === STEP || (floor && kind === 'drop') || oldY - oldHalf >= (kind !== 'drop' ? previous :
          (vortex?.height ?? 0) + (oldY <= oldHalf + band ? poolBefore(oldX, oldZ) : 0))) &&
        (b !== stick || (this.hearth.state !== 'Floating' && v.y <= 0))
      ) {
        b.overBrink = false
        if (b === stick) this.hearth.immerse()
        if (kind === 'Rubber duck' && v.y < -0.15) rockDuck(b, -v.y)
        const horizontal = Math.hypot(v.x, v.z)
        if (this.waterInput && v.y < 0) {
          const sensor = kind === 'stone' ? 'senseStone' : kind === 'drop' ? 'senseDrops' : 'senseObjects'
          const energy =
            kind === 'stone'
              ? 0.045 * horizontal - 0.13 * v.y
              : -v.y * radius * (kind === 'drop' ? 2.2 : 0.72)
          this.waterInput.impact(s, sensor, energy, p.x, p.z, b)
        }
        const rock = b.stone ?? s
        if (floor && !river && kind !== 'drop' && v.y < -0.5)
          floor.push(p.x, p.z, radius, -v.y * (b.drive ? s.checkerRipple : s.wake))
        const lift = kind === 'stone' ? skipLift(rock, horizontal, fluidDensity) : 0
        if (kind === 'stone' && water > half && v.y < 0 && horizontal > 2 && -v.y < lift && b.skips < 16) {
          const turn = (skipTurn(rock, radius, horizontal) * Math.PI) / 180
          if (turn) {
            const x = v.x,
              cos = Math.cos(turn),
              sin = Math.sin(turn)
            v.x = x * cos - v.z * sin
            v.z = x * sin + v.z * cos
          }
          v.y = Math.min(lift, -v.y * 0.66 + s.tension * 0.002)
          v.multiplyScalar(Math.max(0.45, 0.92 - drag * 0.075))
          p.y = surface + half + 0.012
          this.skips = ++b.skips
          this.skipSpray(new Vector3(p.x, surface, p.z), v, s, river ? undefined : floor)
        } else {
          if (kind === 'drop' && rebound > 0 && -v.y * rebound > 0.18 && b.skips < 3) {
            // A dry grain loses normal energy at each impact and scatters
            // along the bed. Moisture suppresses saltation.
            const speed = -v.y * rebound
            v.set(
              0.57 * v.x + (this.random() - 0.5) * speed,
              speed,
              0.57 * v.z + (this.random() - 0.5) * speed,
            )
            p.y = surface + 0.002
            b.skips++
          }
          const response = b.drive ? s.checkerRipple : 1
          if (kind !== 'drop' && v.y < -0.5 && response)
            this.ring(p, Math.min(1.2, -v.y * radius * 0.55) * response)
          if (river) {
            if (kind === 'drop') this.riverWakes.hit(p, this.time, Math.max(0.026, -v.y * radius))
          } else if (v.y < 0 && response) {
            this.hit(p, Math.min(4, -v.y * radius * 1.4) * response, Math.max(0.12, radius * 1.4),
              kind === 'drop' ? undefined : 'solid')
            if (b.poured && !b.skips && !floor && !outsidePool(p, basin)) this.landPour(s, b, surface)
          }
        }
      }
      if (floor && !river && (b.overBrink || height <= 0) && p.y > -s.depth - 0.2) {
        if (kind === 'drop') {
          if (p.y <= surface) this.floorDrop(s, floor, b, surface)
        } else this.floorBounce(s, floor, b)
      }
      if (
        (kind === 'drop' && p.y <= surface) ||
        p.y < -poolDepth - 0.2 ||
        (!b.drive && b !== stick && b.age > (material ? s.debrisLife : 30)) ||
        (!river && outsidePool(p, basin) && !(lenses && this.spheres.inReach(p)))
      ) {
        if (b === stick) {
          this.hearth.reset()
          continue
        }
        const last = this.bodies.pop()!
        if (i < this.bodies.length) this.bodies[i] = last
        if (b === this.checker) this.checker = undefined
      }
    }
    if (this.hearth.moving) this.bodies.push(stick)
    collide(this.bodies, bounce, STEP, s)
    // A pair resolution can push the lower body through a shallow bed.
    if (floor) for (const b of this.bodies)
      if (b.kind !== 'drop' && b.p.y < halfHeight(b, s)) this.floorBounce(s, floor, b)
    if (this.hearth.moving) this.bodies.pop()
    this.waterInput?.sampleWater(s, STEP, this)
  }
}
