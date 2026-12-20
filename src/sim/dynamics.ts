import { AirMotion } from './air-motion'
import { checkerState } from './checker'
import { fanField, fanSpeed } from './airjet'
import { syrupDrag } from './syrup'
import { DrumFires } from './drum-fires'
import { CascadeTransit } from './cascade'
import { whirlAt, whirlField } from './whirlpool'
import type { WaterInput } from './sidechain'
import { grainRestitution } from './sand'
import { riverAt, riverCeiling, RiverWakes } from './channel'
import { pourDrop, pourRate } from './pour'
import { riverFlow, riverVelocity } from './environment'
import { Vector3 } from 'three'
import type { Terrain } from './terrain'
import { defaults, type Settings } from './settings'
import { vents } from './thermal'
import { Hearth, PIT } from './hearth'
import { Quench } from './steam'
import { SkipSchedule } from './skipping'
import { skipLift, skipSpin, skipTurn, stoneAtRelease, type Stone } from './stone'

export const STEP = 1 / 120
export const MAX_BODIES = 4096
export const MAX_IMPACTS = 32
export const POOL = 24
export const LIP = 6.4

// Inverse-CDF sampling. Source factors keep skip mist finer than a poured jet.
export function dropletRadius(s: Settings, quantile: number) {
  return 0.001 * (s.dropMin + (s.dropMax - s.dropMin) * quantile ** s.dropBias)
}
export function fallTime(s: Settings) {
  return (
    (Math.sqrt((2 * LIP) / s.gravity) * (1 + Math.log10(1 + s.viscosity) * 0.12) * syrupDrag(s)) / s.fluidity
  )
}

export function fresnel(ior: number) {
  return ((ior - 1) / (ior + 1)) ** 2
}

export function waveSpeed(s: Settings) {
  return Math.sqrt(s.gravity * 1.15) * s.travel
}

export function solverSteps(s: Settings, n: number) {
  // 2-D five-point stencil. Leave room for the dispersive surface term.
  return Math.max(1, Math.ceil((waveSpeed(s) * STEP * n) / (s.basin * 0.6)))
}

export function envelope(time: number, s: Settings) {
  const u =
    ((time % (s.attack + s.hold + s.decay)) + (s.attack + s.hold + s.decay)) % (s.attack + s.hold + s.decay)
  const ramp = Math.min(1, u / s.attack, (s.attack + s.hold + s.decay - u) / s.decay)
  return 1 - (s.pulse / 100) * (1 - ramp * ramp * (3 - 2 * ramp))
}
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
  Ball: 750,
  'Oil drum': 425,
}
type Kind = 'drop' | keyof typeof solidDensity
export interface Body {
  kind: Kind
  p: Vector3
  v: Vector3
  radius: number
  age: number
  skips: number
  angle: number
  heat?: number
  overBrink?: boolean
  stone?: Stone
}
export interface Impact {
  x: number
  z: number
  strength: number
  radius: number
}

export function wrapKlein(p: Vector3, v: Vector3, span = POOL) {
  const center = (span - POOL) / 2
  const half = span / 2
  if (Math.abs(p.z - center) > half) {
    p.z -= Math.sign(p.z - center) * span
    p.x = -p.x
    v.x = -v.x
  }
  if (Math.abs(p.x) > half) p.x -= Math.sign(p.x) * span
}

function outsidePool(p: Vector3, span: number) {
  return Math.max(Math.abs(p.x), Math.abs(p.z - (span - POOL) * 0.5)) > span / 2
}

// Resolve only solids, in a uniform spatial hash. Spray never enters the contact pairs.
export function collide(bodies: Body[], bounce: number) {
  const bins = new Map<number, Body[]>()
  const axis = new Vector3(),
    relative = new Vector3()
  for (const a of bodies) {
    if (a.kind === 'drop') continue
    const bucket = Math.floor(a.p.x / 1.2) + 64 * Math.floor(a.p.z / 1.2) + 4096 * Math.floor(a.p.y / 1.2)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const neighbors = bins.get(bucket + i + 64 * j + 4096 * k)
          if (!neighbors) continue
          for (const b of neighbors) {
            if (b.kind === 'drop') continue
            axis.subVectors(a.p, b.p)
            const d = axis.length(),
              overlap = a.radius + b.radius - d
            if (overlap <= 0) continue
            if (d < 1e-7) axis.set(1, 0, 0)
            else axis.divideScalar(d)
            const ma = solidDensity[a.kind] * a.radius ** 3,
              mb = solidDensity[b.kind] * b.radius ** 3
            const weight = mb / (ma + mb)
            a.p.addScaledVector(axis, overlap * weight)
            b.p.addScaledVector(axis, -overlap * (1 - weight))
            const closing = relative.subVectors(a.v, b.v).dot(axis)
            if (closing >= 0) continue
            const impulse = -(1 + bounce) * closing
            a.v.addScaledVector(axis, impulse * weight)
            b.v.addScaledVector(axis, -impulse * (1 - weight))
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
  private rainBudget = 0
  readonly bodies: Body[] = []
  readonly impacts: Impact[] = []
  readonly rings = new Float32Array(8 * 4)
  readonly riverWakes = new RiverWakes()
  private nextRing = 0
  private ring(p: Vector3, size: number) {
    if (p.y > 5) {
      this.riverWakes.hit(p, this.time, size)
      return
    }
    this.rings.set([p.x, p.z, this.time, size], 4 * this.nextRing)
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
  private skipSpray(p: Vector3, v: Vector3, s: Settings) {
    const speed = Math.hypot(v.x, v.z)
    const dx = v.x / speed,
      dz = v.z / speed
    const factor = Math.min(1.4, speed / 9)
    this.ring(p, 0.34 * factor * s.wake)
    if (p.y < 5) {
      this.hit(p, 1.44 * factor * s.wake, 0.135)
      for (let j = 1; j <= 4; j++) {
        this.hit(new Vector3(p.x - 0.092 * j * dx, 0, p.z - 0.092 * j * dz), s.wake * (0.67 - j * 0.1), 0.11)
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
  }
  terrain?: Terrain
  time = 0
  paused = false
  signalTime = 0
  readonly airMotion = new AirMotion()
  readonly transit = new CascadeTransit()
  riverTravel = 0
  skips = 0
  pourAt: Vector3 | null = null
  private budget = 0
  private outlet = 0
  private pourBudget = 0
  private seed = 32

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  clear() {
    this.bodies.length = this.impacts.length = 0
    this.skips = this.budget = this.pourBudget = this.time = this.signalTime = this.riverTravel = 0
    this.outlet = 0
    this.pourAt = null
    this.seed = 32
    this.riverWakes.clear()
    this.transit.clear()
    this.airMotion.clear()
    this.rings.fill(0)
    this.nextRing = 0
    this.drumFires.restore()
    this.hearth.reset()
    this.quench.restore()
    this.skipSchedule.restore()
    this.rainBudget = 0
  }

  private emit(kind: Kind, p: Vector3, v: Vector3, radius: number) {
    if (this.bodies.length >= MAX_BODIES) return
    this.bodies.push({ kind, p, v, radius, angle: 0, age: 0, skips: 0 })
  }

  private hit(p: Vector3, strength: number, radius: number) {
    if (this.impacts.length < MAX_IMPACTS) this.impacts.push({ x: p.x, z: p.z, strength, radius })
  }

  splash(p: Vector3, s: Settings, scale = 1, direction = new Vector3(), target?: Vector3) {
    this.drumFires.splash(p, s, scale)
    const pit = s.fire && Math.hypot(p.x - PIT.x, p.z - PIT.z) <= Math.max(0.66, s.flameRadius)
    if (pit) this.quench.water(s, scale)
    else if (this.hearth.state === 'Held' && this.hearth.tip.distanceToSquared(p) < 0.2 ** 2)
      this.hearth.quench(scale)
    // For a drag ending on a fire, aim the spray at the raised target.
    // Integrate the same linear crosswind drag as the individual drops.
    const y = Math.max(p.y, pit ? PIT.y : 0) + 0.04
    const flight =
      target && Math.sqrt((2 * (Math.max(0, target.y - y) + 0.75)) / s.gravity) + Math.sqrt(1.5 / s.gravity)
    const travel = flight && -Math.expm1(-0.19 * flight) / 0.19
    scale *= s.burstPower
    this.waterInput?.impact(s, 'senseSplash', scale * 0.92, p.x, p.z)
    if (s.burstWake > 0) {
      this.ring(p, scale * s.burstWake)
      if (p.y < 5) this.hit(p, 4 * scale * s.burstWake, 0.35 * scale * s.burstRadius)
    }
    const cohesion = 1 + s.tension / 400 + Math.log10(1 + s.viscosity) * 0.25
    const count = Math.min(
      MAX_BODIES - this.bodies.length,
      (820 * scale * s.spray * s.burstDrops) / 85 / cohesion,
    )
    for (let i = 0; i < count; i++) {
      const sector = this.random()
      const turn = s.burstJets
        ? ((i % s.burstJets) + 0.5 + (sector - 0.5) * s.burstNoise) / s.burstJets
        : sector
      const radial = this.random() ** 1.6
      const a = ((s.burstYaw + (turn - 0.5) * s.burstArc + s.burstSpin * radial) * Math.PI) / 180
      const r =
        ((0.12 + radial + (1 - radial) * s.burstRing) * s.burstReach * s.force * 0.4 * scale) / cohesion
      const v = new Vector3(
        Math.cos(a) * r,
        ((0.15 + this.random()) * s.force * 0.85 * scale * s.burstLift) / cohesion,
        Math.sin(a) * r,
      )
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
        dropletRadius(s, target ? this.random() : this.random() ** 2) * 1.07 * s.splashSize * cohesion,
      )
    }
  }

  beginPour(point: Vector3, s: Settings) {
    this.outlet = 0
    this.pourAt = point
    this.jet(s, 16)
  }
  private jet(s: Settings, count: number) {
    const source = this.pourAt?.clone() ?? new Vector3(s.pourX, 0, s.pourZ)
    const pit = s.fire && Math.hypot(source.x - PIT.x, source.z - PIT.z) < 0.75
    const river = riverAt(s, source.x, source.z)
    source.y =
      (river?.height ?? Math.max(source.y, pit ? PIT.y : 0, this.terrain?.at(source.x, source.z) ?? 0)) +
      s.pourHeight
    const sample = () => this.random()
    for (let i = 0; i < count && this.bodies.length < MAX_BODIES; i++) {
      this.outlet %= s.pourJets
      const { position, velocity } = pourDrop(s, this.time, this.outlet++, source, sample)
      // Stagger each drop within this tick to avoid visible stacks at high flow rates.
      position.addScaledVector(velocity, (STEP * i) / count)
      this.emit(
        'drop',
        position,
        velocity,
        Math.min(0.3, dropletRadius(s, Math.sqrt(sample())) * 3.6 * s.pourSize),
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

  float(p: Vector3, s: Settings = defaults, direction = new Vector3()) {
    if (s.ball === 'Stick') return this.hearth.release(s, p)
    if (this.bodies.length >= MAX_BODIES) return
    this.emit(
      s.ball,
      new Vector3(p.x, p.y + s.dropHeight, p.z),
      direction.clone().multiplyScalar(s.force * 0.55),
      s.radius,
    )
    if (s.ball === 'Oil drum') this.bodies.at(-1)!.heat = s.barrelFlame > 0 ? 1 : 0
  }

  advance(seconds: number, s: Settings) {
    if (this.paused) return 0
    const dt = Math.min(seconds, 0.1)
    // The modulation clock runs independently so an oscillator can accelerate out of slow motion.
    this.signalTime += dt
    this.budget += dt * s.timeScale
    let steps = 0
    while (this.budget + 1e-10 >= STEP) {
      this.budget -= STEP
      this.tick(s)
      steps++
    }
    return steps
  }

  tick(s: Settings) {
    this.airMotion.advance(s, STEP, this.quench.burn, this.hearth.heat, this.time)
    this.time += STEP
    if (s.checkerBall > 0 && s.checkerHeight > 0 && s.checkerRipple > 0) {
      const bounce = checkerState(s, this.time)
      const age = bounce.phase * bounce.period
      if (this.time >= bounce.period && age < STEP) {
        const contact = checkerState(s, this.time - age)
        const speed = Math.sqrt(2 * s.gravity * s.checkerHeight)
        this.hit(
          new Vector3(contact.x, 0, contact.z),
          speed * s.checkerBall * s.checkerRipple * 0.57,
          0.12 + 0.46 * s.checkerBall,
        )
      }
    }
    const stone = this.skipSchedule.tick(STEP, s, this.terrain)
    if (stone) {
      const { x, z, heading, speed } = stone
      this.skip(new Vector3(x, 0, z), new Vector3(Math.sin(heading), 0, -Math.cos(heading)), s, speed)
    }
    // Integrate the current so changing speed never rewinds the water.
    this.riverTravel += STEP * riverVelocity(s)
    this.transit.advance(s, STEP, riverFlow(s), fallTime(s))
    const drag = Math.log10(1 + s.viscosity) / s.fluidity
    this.quench.tick(STEP, s)
    this.drumFires.tick(STEP, s)
    if (this.hearth.tick(STEP, s, this.time, this.quench.burn)) this.hit(this.hearth.tip, 2.4, 0.25)
    this.quench.transfer(s)
    if (['Drizzle', 'Rain', 'Sideways rain', 'Hail'].includes(s.weather)) {
      const hail = s.weather === 'Hail'
      this.rainBudget +=
        STEP * s.rain * s.fallSpeed * Math.sqrt(s.gravity / 9.81) * (s.weather === 'Drizzle' ? 0.34 : 1.7)
      while (this.rainBudget >= 1) {
        this.rainBudget--
        const strike = new Vector3(this.random() * 10 - 5, 0, this.random() * 11 - 2)
        this.hit(strike, hail ? 1.3 : 0.27, (hail ? 0.16 : 0.095) * s.flakes)
        this.waterInput?.impact(s, 'senseRain', hail ? 0.63 : 0.21, strike.x, strike.z)
      }
    }
    if (s.temperature > s.boilingPoint)
      vents(this.ventData, s, this.time, this.terrain, STEP, (x, z, r, v) => {
        const origin = new Vector3(x, 0.012, z)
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
      })
    if (this.pourAt || s.pourLocked) {
      this.pourBudget += STEP * pourRate(s, this.time)
      const count = Math.floor(this.pourBudget)
      this.pourBudget -= count
      this.jet(s, count)
    }
    const fan = s.fanPower ? fanField(s, this.time) : undefined
    const field = s.whirlSpeed ? whirlField(s) : undefined
    const rebound = grainRestitution(s)
    const wrapped = s.space === 'Klein bottle' || s.space === 'Möbius strip'
    const fires = (s.barrelCount > 0 && s.barrelFlame > 0) || s.fire || this.hearth.state !== 'Ready'
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i]!
      const { p, v, radius, kind } = b
      const oldY = p.y
      const vortex = field && oldY < 1 ? whirlAt(s, field, p.x, p.z) : undefined
      b.age += STEP
      v.y -= s.gravity * STEP
      v.x += (s.wind - v.x) * STEP * (kind === 'drop' ? 0.19 : 0.012)
      if (fan && p.y > 0) {
        const delta = fanSpeed(s, fan, p.x, p.y, p.z) * STEP * (kind === 'drop' ? 0.54 : 0.044)
        v.x += delta * fan.x
        v.y += delta * fan.y
        v.z += delta * fan.z
      }
      if (s.space === 'Vortex') {
        v.x -= p.z * STEP * s.warp
        v.z += p.x * STEP * s.warp
      }
      // The CPU terrain raster contains the undeformed mesh. Within the
      // channel, buoyancy and bed contact must use the local water level.
      const before = kind !== 'drop' && oldY > 4 && !b.overBrink ? riverAt(s, p.x, p.z, radius) : undefined
      if (kind !== 'drop') {
        const density = solidDensity[kind]
        const half =
          kind === 'Oil drum'
            ? radius * 1.4375
            : kind === 'Door'
              ? radius * 0.093
              : kind === 'Crate'
                ? radius * 0.8
                : radius
        const fraction = Math.max(
          0,
          Math.min(1, (half + (before?.height ?? vortex?.height ?? 0) - p.y) / (2 * half)),
        )
        v.y += (s.gravity * STEP * fraction * s.buoyancy * s.density) / density
        if (fraction > 0) {
          const resistance = fraction * STEP * (4 + drag + (kind === 'Door' ? 13 : 0))
          v.multiplyScalar(Math.exp(-resistance))
          if (before) {
            const response = 1 - Math.exp(-resistance)
            v.x += before.vx * response
            v.z += before.vz * response
            if (before.margin < radius) {
              v.x -= Math.sign(before.u) * (radius - before.margin) * STEP * 94
            }
          } else if (vortex) {
            const response = 1 - Math.exp(-resistance)
            v.x += response * vortex.vx
            v.z += response * (vortex.vz + (s.current * riverFlow(s) * (1 - s.freeze / 100)) / 10.5)
          } else {
            v.z +=
              resistance *
              (0.12 * Math.sin(this.time * 3 + p.x) +
                (s.current * riverFlow(s) * (1 - s.freeze / 100)) / 10.5)
          }
          v.y += ((resistance * 0.32 * s.ripple) / 100) * Math.sin(this.time * 5 + p.z)
        }
        b.angle += STEP * (kind === 'stone' ? skipSpin(b.stone ?? s) : 0.6)
      }
      p.addScaledVector(v, STEP)
      const terrain = !b.overBrink && !wrapped ? this.terrain : undefined
      const height = terrain?.at(p.x, p.z) ?? 0
      // Airborne spray needs no inverse crest solve until it can touch
      // something. Outside the pool the river also controls drop lifetime.
      const checkRiver =
        s.riverEnabled &&
        p.y > 4 &&
        !b.overBrink &&
        (kind !== 'drop' || fires || p.y < height || p.y <= riverCeiling(s, p.z) || outsidePool(p, s.basin))
      const river = checkRiver ? riverAt(s, p.x, p.z, kind === 'drop' ? 0 : radius) : undefined
      if (!river && before && before.d < 0.24 && v.z > 0) {
        b.overBrink = true
        // A body entrained in the surface leaves along the same flight
        // tangent as the falling sheet, then follows universal gravity.
        if (oldY < before.height + radius)
          v.z = Math.max(v.z, ((1.48 + 0.75 * Math.sqrt(riverFlow(s) / 10.5)) * s.reach) / fallTime(s))
      }
      if (!river && s.space === 'Klein bottle') wrapKlein(p, v, s.basin)
      if (!river && s.space === 'Möbius strip' && Math.abs(p.z - (s.basin - POOL) * 0.5) > s.basin / 2)
        wrapKlein(p, v, s.basin)
      if (s.space === 'Saddle') {
        v.x -= STEP * s.warp * p.x * 0.5
        v.z += STEP * s.warp * p.z * 0.5
      }
      if (river) {
        if (kind !== 'drop') {
          const floor =
            river.bed +
            (kind === 'Oil drum' ? 1.4375 : kind === 'Door' ? 0.093 : kind === 'stone' ? 0.37 : 1) * radius
          if (p.y < floor && v.y < 0) {
            const [rebound] = surfaceResponse[s.bed]
            p.y = floor
            v.y *= -rebound * s.bounce * 0.55
            v.z += s.gravity * s.riverGrade * STEP
          }
        }
      } else if (
        kind === 'drop' &&
        ((s.barrelCount > 0 && s.barrelFlame > 0 && this.drumFires.drop(p, s, oldY, radius)) ||
          ((s.fire || this.hearth.state !== 'Ready') && this.quench.drop(s, p, oldY, radius)))
      ) {
        this.hit(p, 0.22, Math.max(0.18, radius * 2))
        p.y = -s.depth - 1
      } else if (!b.overBrink && terrain && height > 0 && p.y < height && oldY > 0) {
        // Project onto the local bed and split the impulse into normal rebound
        // and tangential slip. A drop that wets a ledge leaves a decaying mark.
        if (kind === 'drop') {
          this.hit(p, 0.22, Math.max(0.18, radius * 2))
          p.y = -s.depth - 1
        } else {
          const normal = terrain.normal(p.x, p.z)
          const speed = v.dot(normal)
          if (speed < 0) {
            const [rebound, slip] = surfaceResponse[s.bed]
            v.addScaledVector(normal, -speed * (1 + rebound * s.bounce))
            v.multiplyScalar(slip)
            p.y = Math.min(oldY + radius, height + radius)
          }
        }
      }
      const surface = river?.height ?? vortex?.height ?? 0
      if (kind === 'Oil drum' && b.heat && p.y <= surface) {
        if (s.barrelFlame > 0) this.drumFires.steam(new Vector3(p.x, surface + radius, p.z), b.heat)
        b.heat = 0
      }
      if (p.y > -s.depth - 0.2 && p.y <= surface && oldY > (before?.height ?? surface)) {
        b.overBrink = false
        const horizontal = Math.hypot(v.x, v.z)
        if (this.waterInput && v.y < 0) {
          const sensor = kind === 'stone' ? 'senseStone' : kind === 'drop' ? 'senseDrops' : 'senseObjects'
          const energy =
            kind === 'stone'
              ? 0.045 * horizontal - 0.13 * v.y
              : -v.y * radius * (kind === 'drop' ? 2.2 : 0.72)
          this.waterInput.impact(s, sensor, energy, p.x, p.z)
        }
        const rock = b.stone ?? s
        const lift = kind === 'stone' ? skipLift(rock, horizontal, s.density) : 0
        if (kind === 'stone' && horizontal > 2 && -v.y < lift && b.skips < 16) {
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
          p.y = surface + 0.012
          this.skips = ++b.skips
          this.skipSpray(p, v, s)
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
          if (kind !== 'drop' && v.y < -0.5) this.ring(p, Math.min(1.2, -v.y * radius * 0.55))
          if (river) {
            if (kind === 'drop') this.riverWakes.hit(p, this.time, Math.max(0.026, -v.y * radius))
          } else if (v.y < 0) this.hit(p, Math.min(4, -v.y * radius * 1.4), Math.max(0.12, radius * 1.4))
        }
      }
      if (
        (kind === 'drop' && p.y <= surface) ||
        p.y < -s.depth - 0.2 ||
        b.age > 30 ||
        (!river && outsidePool(p, s.basin))
      ) {
        const last = this.bodies.pop()!
        if (i < this.bodies.length) this.bodies[i] = last
      }
    }
    collide(this.bodies, s.bounce)
    this.waterInput?.sampleWater(s, STEP)
  }
}
