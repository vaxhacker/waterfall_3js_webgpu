import { type Ray, Vector3 } from 'three'
import { dripMoment } from '@waterfallsim/studio/scene/drips'
import { RibbonProfile } from '@waterfallsim/studio/scene/liquid-forms'
import type { Body } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { headerLength, sphereLimit, sphereStride, SuspendedField } from '@waterfallsim/studio/scene/suspended'

export interface OrbResponse {
  offset: Vector3
  velocity: Vector3
  normal: Vector3
  age: number
  wave: number
  /** Volume in units of 4π/3 m³. A radius r adds exactly r³. */
  volume: number
  drained: number
}

type Spray = (point: Vector3, velocity: Vector3, radius: number, tint?:number) => void

const base = (i: number) => headerLength + i * sphereStride
const displacementLimit = 3
const speedLimit = 14

function rest(): OrbResponse {
  return {
    offset: new Vector3(),
    velocity: new Vector3(),
    normal: new Vector3(0, 1, 0),
    age: 0,
    wave: 0,
    volume: 0,
    drained: 0,
  }
}

/** A checkpoint includes only disturbed lenses. Decode the entire set before
 * replacing any live simulation state, including the first few valid rows. */
export function readOrbImpacts(data: unknown) {
  const entries: (OrbResponse | undefined)[] = []
  if (data == null) return entries
  const invalid = () => Error('Invalid sphere impact')
  if (!Array.isArray(data) || data.length > sphereLimit) throw invalid()
  for (const row of data) {
    if (!Array.isArray(row) || row.length !== 14 || row.some((n) => !Number.isFinite(n))) throw invalid()
    const [i, age, wave, volume, drained] = row
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= sphereLimit ||
      entries[i] ||
      age < 0 ||
      age > 30 ||
      wave < 0 ||
      wave > 1 ||
      volume < 0 ||
      volume > 3 ||
      drained < 0 ||
      drained > 3
    )
      throw invalid()
    const offset = new Vector3().fromArray(row, 5)
    const velocity = new Vector3().fromArray(row, 8)
    const normal = new Vector3().fromArray(row, 11)
    if (
      offset.length() > displacementLimit + 1e-6 ||
      velocity.length() > speedLimit + 1e-6 ||
      Math.abs(normal.lengthSq() - 1) > 1e-4
    )
      throw invalid()
    entries[i] = { age, wave, volume, drained, offset, velocity, normal }
  }
  return entries
}

/** Contact with moving liquid lenses. The GPU and solver share the same
 * axes, pulse, travel and satellite orbits. The soft optical neck between
 * two touching drops is approximated by their two ellipsoids. */
export class SphereContacts {
  readonly responses: (OrbResponse | undefined)[] = []
  private readonly start = new SuspendedField()
  private readonly end = new SuspendedField()
  private readonly pointer = new SuspendedField()
  private readonly normal = new Vector3()
  private readonly contactNormal = new Vector3()
  private readonly interpolated = new RibbonProfile()
  dripPhase = 0
  private readonly motion = new Vector3()
  private hitTime = 0
  private lower = Infinity
  private upper = -Infinity
  private sprayBudget = 0

  snapshot() {
    const rows: number[][] = []
    this.responses.forEach((r, i) => {
      if (r)
        rows.push([
          i,
          r.age,
          r.wave,
          r.volume,
          r.drained,
          ...r.offset.toArray(),
          ...r.velocity.toArray(),
          ...r.normal.toArray(),
        ])
    })
    return rows.length ? rows : undefined
  }

  restore(saved: (OrbResponse | undefined)[] = [], dripPhase=0) {
    this.dripPhase=dripPhase
    this.responses.length = 0
    this.responses.push(...saved)
    this.end.count = 0
    this.start.count = 0
    this.lower = Infinity
    this.upper = -Infinity
  }

  advance(
    s: Settings,
    time: number,
    travel: number,
    previousTravel: number,
    dt: number,
    moving: boolean,
    emit: Spray,
  ) {
    if (s.orbCount < 0.5 || (!s.orbContact && !s.orbDrip)) {
      if (this.end.count || this.responses.length || this.dripPhase) this.restore()
      return false
    }
    if (!s.orbContact && this.responses.length)this.restore([],this.dripPhase)
    if (!moving && !this.responses.length && !s.orbDrip) return false
    this.sprayBudget = 24
    this.start.update(s, time - dt, true, this.responses, previousTravel)
    const old = this.start.data
    const rate = 2 * Math.PI * s.orbTether
    const damping = Math.exp(-dt * 2 * rate * s.orbSettle)
    const drain = -Math.expm1((-Math.LN2 * dt) / s.orbDrain)
    this.responses.length = Math.min(this.responses.length, this.start.count)
    for (let i = this.responses.length - 1; i >= 0; i--) {
      const hit = this.responses[i]
      if (!hit) continue
      // Velocity first, with exponential damping, remains stable across
      // the full tether frequency range at the shared fixed timestep.
      hit.velocity
        .addScaledVector(hit.offset, -rate * rate * dt)
        .multiplyScalar(damping)
        .clampLength(0, speedLimit)
      hit.offset.addScaledVector(hit.velocity, dt).clampLength(0, displacementLimit)
      hit.wave *= Math.exp(-dt * (1.5 + 2.4 * s.orbSettle))
      hit.age = Math.min(30, hit.age + dt)
      const lost = hit.volume * drain
      hit.volume -= lost
      hit.drained = Math.min(3, hit.drained + lost)
      const j = base(i)
      const drop = Math.min(0.06, Math.max(0.01, 0.056 * old[j + 7]!)) / Math.cbrt(Math.max(0.1, s.orbSplash))
      if (!s.orbSplash) hit.drained = 0
      else if (hit.drained >= drop ** 3 && this.sprayBudget > 0) {
        // Batch the run-off into resolved drops, with no second source of mass.
        const r = Math.min(0.18, Math.cbrt(hit.drained))
        hit.drained = Math.max(0, hit.drained - r ** 3)
        this.sprayBudget--
        const p = this.start.attach(i,0,0,new Vector3())
        p.y-=r+.01
        const v = hit.velocity.clone()
        v.y = Math.min(-0.13, v.y - 0.35)
        emit(p, v, r,old[j+5]!)
      }
      if (
        hit.wave < 0.0001 &&
        hit.offset.lengthSq() < 1e-9 &&
        hit.velocity.lengthSq() < 1e-9 &&
        hit.volume < 1e-8 &&
        hit.drained < drop ** 3
      )
        this.responses[i] = undefined
    }
    while (this.responses.length && !this.responses.at(-1)) this.responses.pop()
    this.end.update(s, time, true, this.responses, travel)
    const a = this.end.data
    if(s.orbDrip>0){
      const last = this.dripPhase
      const next = last + s.orbDrip * dt
      // Rates like 16 Hz land a few ulps shy of a release at 120 ticks/s.
      // Snap only the crossing so the visible neck and the contact agree.
      const nearest = Math.round(next)
      this.dripPhase = Math.abs(next - nearest) < 1e-10 ? nearest : next
      for (let event = Math.max(1, Math.floor(last)); event <= this.dripPhase + 1; event++) {
        const moment = dripMoment(s, event)
        if (moment <= last || moment > this.dripPhase) continue
        const p = new Vector3(), drop = this.end.hanging(s, event, moment, p)
        const j = base(this.end.host)
        // Follow the wet point through spin, pulse and morph. A change of
        // host at an overlap is a handoff, not a kick across the gap.
        const velocity = this.start.seat(s, event, new Vector3())
        if (this.start.host === this.end.host) velocity.subVectors(p, velocity)
        else velocity.set(a[j]! - old[j]!, a[j + 1]! - old[j + 1]!, a[j + 2]! - old[j + 2]!)
        velocity.multiplyScalar(1 / dt).clampLength(0, 8)
        // The neck was drawn out between the still surface and the falling
        // drop, so what is left of it falls more slowly.
        const [high, small, low, smallest] = drop.beads
        for (const [share, r] of [[1, drop.radius], [high, small], [low, smallest]] as const) {
          if (!r) continue
          const v = velocity.clone()
          v.y = Math.min(-share * s.orbDripKick, v.y - share * drop.speed)
          emit(new Vector3(p.x, p.y - share * drop.reach, p.z), v, r, a[j + 5]!)
        }
      }
    }
    if(!s.orbContact)return false
    this.lower = Infinity
    this.upper = -Infinity
    for (let i = 0; i < this.end.count; i++) {
      const k = base(i)
      this.lower = Math.min(this.lower, old[k + 1]! - old[k + 4]!, a[k + 1]! - a[k + 4]!)
      this.upper = Math.max(this.upper, old[k + 1]! + old[k + 4]!, a[k + 1]! + a[k + 4]!)
    }
    return true
  }

  /** The bounding spheroid is ONLY a broad phase. Search the continuous
   * meridian in the moving frame and bracket the first inbound surface.
   * This accepts a ray entering from the empty centre and a fast throw
   * whose endpoints are both outside the band. */
  private intersectRibbon(from:SuspendedField,to:SuspendedField,k:number,
    sx:number,sy:number,sz:number,fx:number,fy:number,fz:number,
    radius:number,half:number,stop:number) {
    const a=from.data,b=to.data
    const x0=a[k+3]!,y0=a[k+4]!, x1=b[k+3]!,y1=b[k+4]!
    const rx=Math.max(x0,x1)+radius,ry=Math.max(y0,y1)+half
    const x=sx/rx,y=sy/ry,z=sz/rx
    const dx=(fx-sx)/rx,dy=(fy-sy)/ry,dz=(fz-sz)/rx
    const speed=dx*dx+dy*dy+dz*dz
    const along=x*dx+y*dy+z*dz
    const c=x*x+y*y+z*z-1
    const d=along*along-speed*c
    if(d<0|| (c>0&&along>=0))return Infinity
    const disc=Math.sqrt(d)
    let t=c>0?c/(disc-along):0
    const end=speed>1e-12?Math.min(stop,(disc-along)/speed):stop
    if(t>end)return Infinity
    const before=from.profile,after=to.profile
    const reshape = Math.abs(after.major-before.major) + Math.abs(after.width-before.width) +
      Math.abs(after.thickness-before.thickness) + Math.abs(after.spikes-before.spikes)*after.width
    const moving=after.yaw!==before.yaw||after.phase!==before.phase||reshape>0
    const profile=moving?this.interpolated:after
    const length=Math.hypot(fx-sx,fy-sy,fz-sz)+Math.max(Math.abs(x1-x0),Math.abs(y1-y0))+
      Math.max(rx,ry)*(reshape+Math.abs(after.yaw-before.yaw)+Math.abs(after.phase-before.phase)*after.width)
    if(length<1e-12)return Infinity
    const measure=(u:number)=>{
      const ex=x0+(x1-x0)*u,ey=y0+(y1-y0)*u
      if(moving)profile.between(before,after,u)
      const n=this.contactNormal
      const gap=profile.distance((sx+(fx-sx)*u)/ex,(sy+(fy-sy)*u)/ey,(sz+(fz-sz)*u)/ex,n)
      n.set(n.x/ex,n.y/ey,n.z/ex)
      const magnitude=Math.max(n.length(),1e-12)
      n.multiplyScalar(1/magnitude)
      return gap/magnitude-Math.hypot(n.x*radius,n.y*half,n.z*radius)
    }
    const epsilon=Math.min(.00003,.004*after.thickness*Math.min(rx,ry))
    let gap=measure(t)
    if(t===0&&gap < -epsilon)return Infinity
    if(t===0&&gap<=epsilon&&measure(Math.min(end,epsilon/length))>=gap)return Infinity
    // Curvature grows on the inside of tight, highly twisted ribbons.
    let lowerBracket=t
    const safety=.66/Math.hypot(1,.48*after.width*after.twist/Math.max(1e-9,after.major))
    for(let step=0;step<112;step++){
      if(gap<=epsilon){
        if(gap<0 && t>0){
          let hi=t
          for(let j=0;j<16;j++){
            const mid=.5*(lowerBracket+hi)
            if(measure(mid)>0)lowerBracket=mid
            else hi=mid
          }
          t=hi
        }
        measure(t)
        this.normal.copy(this.contactNormal)
        return t
      }
      if(t>=end)break
      lowerBracket=t
      // In the valley between points, the distance to the smooth core
      // could carry us past the next cone. Limit a step near the shell.
      const spikes = Math.max(before.spikes, after.spikes)
      const stepSize = spikes ? Math.min(safety * gap, Math.max(gap * .16, Math.min(rx,ry) * after.width / after.points)) : safety * gap
      t=Math.min(end,t+Math.max(epsilon,stepSize)/length)
      gap=measure(t)
    }
    return Infinity
  }


  /** Swept ellipsoid in the moving frame. Transform both endpoints, so
   * even a small bead can catch a projectile that would skip over it in
   * one tick. Only entering roots count. A pierced film has a free exit. */
  private trace(
    from: SuspendedField,
    to: SuspendedField,
    x: number,
    y: number,
    z: number,
    p: Vector3,
    r = 0,
    h = 0,
  ) {
    const a = from.data,
      b = to.data
    let id = -1
    let closest = 1.00000001
    for (let i = 0; i < to.count; i++) {
      const k = base(i)
      const rx = a[k + 3]! + r,
        ry = a[k + 4]! + h
      const ex = b[k + 3]! + r,
        ey = b[k + 4]! + h
      const sx = x - a[k]!,
        fx = p.x - b[k]!
      if ((sx > rx && fx > ex) || (sx < -rx && fx < -ex)) continue
      const sz = z - a[k + 2]!,
        fz = p.z - b[k + 2]!
      if ((sz > rx && fz > ex) || (sz < -rx && fz < -ex)) continue
      const sy = y - a[k + 1]!,
        fy = p.y - b[k + 1]!
      if ((sy > ry && fy > ey) || (sy < -ry && fy < -ey)) continue
      if(i<to.ribbons){
        const t=this.intersectRibbon(from,to,k,sx,sy,sz,fx,fy,fz,r,h,closest)
        if(t<closest){closest=t;id=i}
        continue
      }
      const u = sx / rx,
        v = sy / ry,
        w = sz / rx
      const dx = fx / ex - u,
        dy = fy / ey - v,
        dz = fz / ex - w
      const along = u * dx + v * dy + w * dz
      const c = u * u + v * v + w * w - 1
      if (along >= 0 || c < -1e-5) continue
      const disc = along * along - (dx * dx + dy * dy + dz * dz) * c
      if (disc < 0) continue
      const t = Math.max(0, c) / (-along + Math.sqrt(disc))
      if (t >= closest) continue
      closest = t
      id = i
      const radial = rx + (ex - rx) * t
      this.normal
        .set((u + dx * t) / radial, (v + dy * t) / (ry + (ey - ry) * t), (w + dz * t) / radial)
        .normalize()
    }
    this.hitTime = closest
    return id
  }

  pick(ray: Ray, s: Settings, time: number, travel: number) {
    if (s.orbCount < 0.5 || !s.orbContact) return null
    const view = this.pointer
    view.update(s, time, true, this.responses, travel)
    const { x, y, z } = ray.origin
    const id = this.trace(view, view, x, y, z, ray.at(200, new Vector3()))
    return id < 0 ? null : ray.at(200 * this.hitTime, new Vector3())
  }

  // Keep an upstream throw alive while it crosses a dry bank above the
  // pool bounds. Never relax the lifetime or depth limits.
  inReach(p: Vector3) {
    if (p.y < this.lower - 1 || p.y > this.upper + 20) return false
    const a = this.end.data
    for (let i = 0; i < this.end.count; i++) {
      const k = base(i)
      if (Math.max(Math.abs(p.x - a[k]!), Math.abs(p.z - a[k + 2]!)) <= a[k + 3]! + 3) return true
    }
    return false
  }

  /** Positive root on the upper face for overhead tools. */
  top(s: Settings, time: number, travel: number, x: number, z: number) {
    if (s.orbCount < 0.5 || !s.orbContact) return -Infinity
    this.pointer.update(s, time, true, this.responses, travel)
    const a = this.pointer.data
    if(this.pointer.ribbons){
      const hit=this.trace(this.pointer,this.pointer,x,150,z,new Vector3(x,-10,z))
      return hit<0?-Infinity:150-160*this.hitTime
    }
    let y = -Infinity
    for (let i = 0; i < this.pointer.count; i++) {
      const k = base(i)
      const gap = 1 - ((x - a[k]!) ** 2 + (z - a[k + 2]!) ** 2) / a[k + 3]! ** 2
      if (gap >= 0) y = Math.max(y, a[k + 1]! + a[k + 4]! * Math.sqrt(gap))
    }
    return y
  }

  // The splash tool can strike a surface directly, between physics ticks.
  splash(p: Vector3, s: Settings, time: number, travel: number, amount: number) {
    if (s.orbCount < 0.5 || !s.orbContact) return false
    this.pointer.update(s, time, true, this.responses, travel)
    const a = this.pointer.data
    for (let i = 0; i < this.pointer.count; i++) {
      const k = base(i)
      const x = p.x - a[k]!,
        y = p.y - a[k + 1]!,
        z = p.z - a[k + 2]!
      const rx = a[k + 3]!,
        ry = a[k + 4]!
      if(i<this.pointer.ribbons){
        if(Math.abs(this.pointer.profile.distance(x/rx,y/ry,z/rx,this.normal))>.018)continue
        this.normal.set(this.normal.x/rx,this.normal.y/ry,this.normal.z/rx).normalize()
      }else{
        if (Math.abs(Math.sqrt((x * x + z * z) / (rx * rx) + (y * y) / (ry * ry)) - 1) > 0.065) continue
        this.normal.set(x / rx ** 2, y / ry ** 2, z / rx ** 2).normalize()
      }
      this.kick(i, s, amount * 0.75, (amount * 0.86) / Math.max(0.4, a[k + 7]!))
      return true
    }
    return false
  }

  private kick(i: number, s: Settings, pulse: number, speed: number) {
    this.responses[i] ??= rest()
    const hit = this.responses[i]
    hit.velocity
      .addScaledVector(this.normal, -Math.min(8, speed) * s.orbPush * s.orbContact)
      .clampLength(0, speedLimit)
    // A trickle of tiny contacts should not erase a passing large wave.
    const scale = pulse * s.orbContact
    if (scale >= hit.wave * 0.28 || hit.age > 0.18) {
      hit.normal.copy(this.normal)
      hit.age = 0
    }
    hit.wave = Math.min(1, hit.wave * 0.91 + scale)
    return hit
  }

  /** Returns normalized contact energy for the same followers used by
   * pool impacts. A contacting drop is removed by the caller. */
  collide(
    b: Body,
    s: Settings,
    density: number,
    x: number,
    y: number,
    z: number,
    half: number,
    dt: number,
    emit: Spray,
  ) {
    const { p, v, radius: r } = b
    const drop = b.kind === 'drop'
    const h = drop ? r : half
    if ((y - h > this.upper && p.y - h > this.upper) || (y + h < this.lower && p.y + h < this.lower)) return 0
    const i = this.trace(this.start, this.end, x, y, z, p, r, h)
    if (i < 0) return 0
    const a = this.start.data,
      c = this.end.data,
      k = base(i)
    const n = this.normal
    const motion = this.motion
      .set(c[k]! - a[k]!, c[k + 1]! - a[k + 1]!, c[k + 2]! - a[k + 2]!)
      .multiplyScalar(1 / dt)
      .clampLength(0, 25)
    const speed = Math.max(0.04, motion.dot(n) - v.dot(n))
    const radius = c[k + 7]!
    const ratio = density / s.density
    const mass = ratio * r * r * h
    const transfer = mass / (mass + radius ** 3 * (i<this.end.ribbons?this.end.profile.volumeFraction:1))
    const viscosity = Math.log10(1 + s.viscosity)
    const threshold =
      s.orbPierce * Math.sqrt((0.46 + (0.54 * s.orbTension * s.tension) / 72) / Math.max(0.15, ratio * 0.5))
    const pierce = !drop && (speed > threshold || transfer > 0.86)
    const restitution = (s.orbRebound * s.bounce) / (1 + 0.24 * viscosity)
    const loss = drop
      ? 1
      : pierce
        ? Math.min(0.72, (0.55 * threshold) / speed) * (1 - transfer)
        : 1 + restitution
    const strength = Math.min(1, Math.sqrt(transfer) * speed * (drop ? 0.34 : 0.6))
    const hit = this.kick(i, s, strength, speed * transfer * loss)
    const t = this.hitTime
    if (drop) {
      // Only the added volume drains. The orbiting base mass is permanent.
      const captured = Math.min(r ** 3 * s.orbCapture * s.orbContact, Math.max(0, 3 - hit.volume))
      hit.volume += captured
      hit.drained = Math.min(3, hit.drained + Math.max(0, r ** 3 - captured))
    } else {
      // Bounce in the moving frame, then integrate the rest of this step.
      const impulse = speed * loss * s.orbContact
      v.addScaledVector(n, impulse)
      p.addScaledVector(n, impulse * dt * (1 - t) + (pierce ? 0 : 0.00008))
      if (speed > 0.9 && s.orbSplash && this.sprayBudget > 0) {
        const count = Math.min(this.sprayBudget, Math.ceil(s.orbSplash * strength * 5))
        this.sprayBudget -= count
        const tangent = new Vector3()
          .crossVectors(n, Math.abs(n.y) < 0.95 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0))
          .normalize()
        const binormal = new Vector3().crossVectors(n, tangent)
        const center = new Vector3(x + (p.x - x) * t, y + (p.y - y) * t, z + (p.z - z) * t)
        const flow = Math.min(speed * 0.33, 5)
        for (let j = 0; j < count; j++) {
          const angle = j * 2.39996 + b.age * 3.7
          const ejection = motion
            .clone()
            .addScaledVector(n, flow * (0.76 - (0.31 * j) / count))
            .addScaledVector(tangent, Math.cos(angle) * flow)
            .addScaledVector(binormal, Math.sin(angle) * flow)
          emit(
            center.clone().addScaledVector(n, 0.018),
            ejection,
            Math.min(0.03, r * 0.18) * (1 - (0.58 * j) / count),
            c[k+5]!,
          )
        }
      }
    }
    return Math.max(0.001, strength * s.orbContact)
  }
}
