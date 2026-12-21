import { Vector3 } from 'three'
import type { Settings } from './settings'

export const formDials = {
  orbRibbons: [
    0,
    'Ribbon count',
    0,
    32,
    1,
    '',
    'Turn the first N suspended spheres into open rings or twisted ribbons. Keep the other spheres and their material.',
  ],
  orbHalfTurns: [
    1,
    'Half twists',
    -6,
    6,
    1,
    '',
    'One half twist makes a Möbius band. Zero makes a hoop. Negative values reverse the twist.',
  ],
  orbBandWidth: [
    0.325,
    'Ribbon width',
    0.06,
    0.43,
    0.005,
    '',
    'Half width as a fraction of the outside radius. Increasing it also narrows the opening.',
  ],
  orbBandDepth: [
    0.27,
    'Ribbon thickness',
    0.06,
    1,
    0.01,
    '',
    'Thickness relative to width. A thin band has rolled edges. At one the section is circular and a twist becomes invisible.',
  ],
  orbBandTilt: [
    53,
    'Ribbon tilt',
    -180,
    180,
    0.5,
    '°',
    'Tip the plane of each hoop up from horizontal before turning the group.',
  ],
  orbBandYaw: [
    -19,
    'Ribbon heading',
    -180,
    180,
    0.5,
    '°',
    'Turn the tilted ribbon about the vertical axis. The opening follows this direction.',
  ],
  orbBandPhase: [
    26,
    'Twist position',
    -180,
    180,
    0.5,
    '°',
    'Rotate the cross section around the hoop. This moves the twist and changes which edge catches the light.',
  ],
  orbBandTurn: [
    0.019,
    'Ribbon rotation',
    -0.5,
    0.5,
    0.001,
    'Hz',
    'Spin ribbons about the vertical axis. The group orbit and the twist position remain independent.',
  ],
  orbBandRoll: [
    0.011,
    'Edge roll',
    -0.25,
    0.25,
    0.001,
    'Hz',
    'Roll the liquid over its edge. The half twists travel along the band without turning the whole hoop.',
  ],
  orbShimmer: [
    0,
    'Shimmer',
    0,
    1,
    0.01,
    '',
    'Break up highlights with fine moving capillary waves on the suspended liquid and its drops.',
  ],
  orbShimmerSize: [
    0.065,
    'Shimmer spacing',
    0.005,
    0.4,
    0.005,
    'm',
    'Set the distance between highlight ridges. Distant ridges blend into a soft luster.',
  ],
  orbShimmerHz: [
    0.75,
    'Shimmer speed',
    -5,
    5,
    0.01,
    'Hz',
    'Slide the fine surface waves forward or backward. Set to zero to hold their pattern.',
  ],
  orbLocal: [
    1,
    'Scene reflection',
    0,
    1,
    0.01,
    '',
    'Reflect the banks, falling water, nearby forms and their images in the pool. Clear forms also refract the scene seen from the water. Zero leaves the sky and lights.',
  ],
  orbDrip: [
    0,
    'Drip rate',
    0,
    24,
    0.05,
    '/s',
    'Supply fresh liquid at this many drops per second across the group. Zero stops the supply. Liquid caught from Pour can still drain.',
  ],
  orbDripSites: [
    3,
    'Drip points',
    1,
    8,
    1,
    '',
    'Distribute the flow between this many hanging beads. More points spread out the same total rate.',
  ],
  orbDripRadius: [
    0.065,
    'Drip radius',
    0.008,
    0.2,
    0.001,
    'm',
    'Set the radius at release. On tiny forms, each drop is limited to a fraction of its parent.',
  ],
  orbDripLength: [
    1,
    'Drip stretch',
    0,
    4,
    0.05,
    '',
    'Stretch the neck before a drop falls. The loss of contact happens at the visible bead.',
  ],
  orbDripVar: [
    0.25,
    'Drip size variation',
    0,
    0.95,
    0.01,
    '',
    'Vary bead size on each release using the repeatable sphere seed.',
  ],
  orbDripSpread: [
    0.65,
    'Drip spread',
    0,
    1,
    0.01,
    '',
    'Move bead attachment points out from the lowest point on each sphere or ribbon.',
  ],
  orbDripKick: [
    0.32,
    'Drip release speed',
    0,
    3,
    0.01,
    'm/s',
    'Set the initial downward velocity. Gravity and the motion of the parent carry the drop after release.',
  ],
} as const

const tau = 2 * Math.PI
const rad = Math.PI / 180

/** A thick strip swept on a circular centreline. For odd half turns the
 * closing section is reversed by half a revolution. The boundary of this
 * small volume is two-sided even though its mid-surface is a Möbius strip. */
export class RibbonProfile {
  width = 0
  thickness = 0
  major = 0
  twist = 0
  phase = 0
  tilt = 0
  yaw = 0
  ct = 1
  st = 0
  cy = 1
  sy = 0
  volumeFraction = 1

  update(s: Settings, t: number) {
    this.width = s.orbBandWidth
    this.thickness = this.width * s.orbBandDepth
    this.major = 1 - this.width
    this.twist = 0.5 * Math.round(s.orbHalfTurns)
    this.phase = s.orbBandPhase * rad + tau * s.orbBandRoll * t
    this.tilt = s.orbBandTilt * rad
    this.yaw = s.orbBandYaw * rad + tau * s.orbBandTurn * t
    this.ct = Math.cos(this.tilt)
    this.st = Math.sin(this.tilt)
    this.cy = Math.cos(this.yaw)
    this.sy = Math.sin(this.yaw)
    // Pappus's theorem, divided by the volume of the bounding unit sphere.
    this.volumeFraction = 1.5 * Math.PI * this.major * this.width * this.thickness
    return this
  }

  between(a: RibbonProfile, b: RibbonProfile, t: number) {
    this.width = b.width
    this.thickness = b.thickness
    this.major = b.major
    this.twist = b.twist
    this.ct = b.ct
    this.st = b.st
    this.phase = a.phase + t * (b.phase - a.phase)
    this.yaw = a.yaw + t * (b.yaw - a.yaw)
    this.cy = Math.cos(this.yaw)
    this.sy = Math.sin(this.yaw)
  }

  private rotate(x: number, y: number, z: number, out: Vector3) {
    const d = y * this.st + z * this.ct
    return out.set(x * this.cy + d * this.sy, y * this.ct - z * this.st, d * this.cy - x * this.sy)
  }

  /** Unit-space drawing, dripping and picking use the same coordinates. */
  position(u: number, v: number, out: Vector3) {
    const a = this.phase + u * this.twist
    const x = this.width * Math.cos(v),
      y = this.thickness * Math.sin(v)
    const r = this.major + x * Math.cos(a) - y * Math.sin(a)
    return this.rotate(r * Math.cos(u), x * Math.sin(a) + y * Math.cos(a), r * Math.sin(u), out)
  }

  /** Exact minimum along the cross section, then a short search around
   * the lowest arc. Bias moves multiple separate streams along that arc. */
  private bottom(u: number, out?: Vector3) {
    const a = this.phase + this.twist * u
    const slope = -this.st * Math.sin(u)
    const x = this.width * (slope * Math.cos(a) + this.ct * Math.sin(a))
    const y = this.thickness * (-slope * Math.sin(a) + this.ct * Math.cos(a))
    if (out) this.position(u, Math.atan2(-y, -x), out)
    return slope * this.major - Math.hypot(x, y)
  }
  underside(bias: number, out: Vector3) {
    let low = Infinity,
      best = 0
    const step = tau / 32
    for (let i = 0; i < 32; i++) {
      const at = i * step,
        y = this.bottom(at)
      if (y < low) {
        low = y
        best = at
      }
    }
    let lo = best - step,
      hi = best + step
    for (let j = 0; j < 11; j++) {
      const a = (2 * lo + hi) / 3,
        b = (lo + 2 * hi) / 3
      if (this.bottom(a) < this.bottom(b)) hi = b
      else lo = a
    }
    this.bottom(0.5 * (lo + hi) + bias * 1.27, out)
    return out
  }

  /** Evaluate an implicit ellipse in the local meridian. The tangential
   * gradient is essential on a twisted strip. Omitting it makes particles
   * bounce as if the band were an untwisted torus. Returns signed clearance
   * in units of the outside radius. */
  distance(x: number, y: number, z: number, normal?: Vector3) {
    const xx = x * this.cy - z * this.sy
    const d = x * this.sy + z * this.cy
    const yy = y * this.ct + d * this.st
    const zz = d * this.ct - y * this.st
    const radial = Math.hypot(xx, zz)
    const offset = radial - this.major
    const u = Math.atan2(zz, xx)
    const a = this.phase + u * this.twist
    const c = Math.cos(a),
      s = Math.sin(a)
    const first = c * offset + s * yy,
      second = c * yy - s * offset
    const ga = first / (this.width * this.width),
      gb = second / (this.thickness * this.thickness)
    const norm = Math.sqrt(first * ga + second * gb)
    const gu = (this.twist * (ga * second - gb * first)) / Math.max(1e-9, radial)
    const gr = c * ga - s * gb
    const length = Math.hypot(ga, gb, gu)
    if (normal) {
      const cu = Math.cos(u),
        su = Math.sin(u)
      this.rotate(gr * cu - gu * su, ga * s + gb * c, gr * su + gu * cu, normal).normalize()
    }
    // The enclosing circular tube also bounds the distance through the
    // centre hole, where the meridian and its gradient are ill-conditioned.
    const tube = Math.hypot(offset, yy) - this.width
    return Math.max(tube, length > 1e-10 ? ((norm - 1) * norm) / length : -this.thickness)
  }
}

export const maxDripSites = 8
export const maxFlyingBeads = 128
export const dripSlots = 2 * maxDripSites + maxFlyingBeads

/** Decouple drips from the order of impact and weather random draws. */
export function beadNoise(seed: number, event: number) {
  let x = Math.imul(seed + 19, 0x6b49a13) ^ Math.imul(event + 1, 0x369dea0f)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}
