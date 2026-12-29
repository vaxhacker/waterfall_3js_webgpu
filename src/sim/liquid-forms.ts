import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { Vector3 } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const shapeDials = defineDials({
  orbMorph: [100, 'Morph amount', 0, 100, 1, '%',
    'Open a ring or grow spikes from a smooth sphere. While looping this sets the furthest point reached.'],
  orbSpikes: [0, 'Spike length', 0, 100, 1, '%',
    'Grow three staggered rows of sharp points on the ribbons, or on all main spheres when Ribbon count is zero.'],
  orbSpikeCount: [12, 'Spikes per row', 5, 20, 1, '',
    'Choose the number of points around each row. Ribbon tilt and rotation aim the rows.'],
  orbMorphHz: [0, 'Morph speed', 0, 1, .01, 'Hz',
    'Cycle from a sphere to the chosen form and back. Zero holds the chosen shape.'],
})

// Leave shape selection to Spheres so old shuffle seeds keep their draw order.
export const sphereShapes = settingGroup({
  lock: 'Liquid',
  dials: shapeDials,
  words: 'spheres torus Möbius spikes',
})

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

const roundRing = .8

function sectionWidth(s: Settings, morph: number) {
  return morph >= roundRing ? s.orbBandWidth : 1 - (1 - s.orbBandWidth) * morph / roundRing
}

/** Fit the entire loop without zooming the sleeve on every pulse.
 * While the ring opens, spike length grows as the tube narrows. Their
 * product peaks either at the quadratic vertex or at the final shape. */
export function spikeReach(s: Settings) {
  if (!s.orbSpikes) return 1
  const amount = s.orbMorph / 100
  const morph = Math.round(s.orbRibbons) ? amount : 0
  const shrink = (1 - s.orbBandWidth) * morph / roundRing
  const peak = s.orbMorphHz && shrink > .5 ? .25 / shrink : 0
  return 1 + Math.max(sectionWidth(s, morph), peak) * amount * s.orbSpikes / 100
}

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
  mix = 1
  reach = 1
  spikes = 0
  points = 0
  // The closed profile ends on the axis. Only sweep its exposed arc.
  arc = Math.PI

  update(s: Settings, t: number) {
    const cycle = s.orbMorphHz ? .5 + .5 * Math.cos(tau * s.orbMorphHz * t) : 1
    this.mix = cycle * s.orbMorph / 100
    const morph = Math.round(s.orbRibbons) ? this.mix : 0
    // Open the hole with a circular section. Only flatten and twist the
    // last part of the sweep, once the inside wall clears the axis.
    const major = (1 - s.orbBandWidth) * Math.min(1, morph / roundRing)
    const width = sectionWidth(s, morph)
    const flatten = Math.max(0, 5 * morph - 4)
    const depth = flatten === 1 ? s.orbBandDepth : 1 - flatten * (1 - s.orbBandDepth)
    this.spikes = this.mix * s.orbSpikes / 100
    this.points = Math.round(s.orbSpikeCount)
    this.reach = 1 + width * this.spikes
    this.major = major / this.reach
    this.width = width / this.reach
    this.thickness = this.width * depth
    this.arc = major < width ? Math.acos(-major / width) : Math.PI
    this.twist = flatten ? 0.5 * Math.round(s.orbHalfTurns) : 0
    this.phase = s.orbBandPhase * rad + tau * s.orbBandRoll * t
    this.tilt = s.orbBandTilt * rad
    this.yaw = s.orbBandYaw * rad + tau * s.orbBandTurn * t
    this.ct = Math.cos(this.tilt)
    this.st = Math.sin(this.tilt)
    this.cy = Math.cos(this.yaw)
    this.sy = Math.sin(this.yaw)
    // Integrate the part of the meridian at positive radius for a closed
    // spindle. Use the smooth core for captured mass, excluding the tips.
    const ratio = Math.min(1, major / width)
    this.volumeFraction = major >= width ? 1.5 * Math.PI * major * width * width * depth
      : width ** 3 * ((1 + .5 * ratio ** 2) * Math.sqrt(1 - ratio ** 2) + 1.5 * ratio * this.arc)
    return this
  }

  between(a: RibbonProfile, b: RibbonProfile, t: number) {
    this.width = a.width + t * (b.width - a.width)
    this.thickness = a.thickness + t * (b.thickness - a.thickness)
    this.major = a.major + t * (b.major - a.major)
    this.spikes = a.spikes + t * (b.spikes - a.spikes)
    this.points = b.points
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

  // Cone distance in longitude and meridian angle. Stagger the two
  // flanking rows by half a pitch. Keep the inside of the ring clear.
  private du = 0
  private dv = 0
  private spike(u: number, x: number, y: number) {
    this.du = this.dv = 0
    if (x <= 0 || !this.spikes) return 0
    const v = Math.atan2(y, x)
    const a = .5 * this.points * u + (Math.abs(v) > Math.PI / 6 ? Math.PI / 2 : 0)
    const h = Math.sin(a), k = Math.sin(3 * v)
    const d = Math.hypot(h, k)
    if (d >= 1) return 0
    const slope = -2 * this.spikes * (1 - d) / Math.max(1e-8, d)
    this.du = slope * h * Math.cos(a) * .5 * this.points
    this.dv = slope * k * Math.cos(3 * v) * 3
    return this.spikes * (1 - d) ** 2
  }

  /** Unit-space drawing, dripping and picking use the same coordinates. */
  position(u: number, v: number, out: Vector3) {
    const a = this.arc < Math.PI ? 0 : this.phase + u * this.twist
    const x = this.width * Math.cos(v),
      y = this.thickness * Math.sin(v)
    const across = x * Math.cos(a) - y * Math.sin(a), up = x * Math.sin(a) + y * Math.cos(a)
    const factor = 1 + this.spike(u, across, up)
    const r = this.major + across * factor
    if (r < 0) return this.rotate(0, Math.sign(up) * Math.sqrt(this.width ** 2 - this.major ** 2), 0, out)
    return this.rotate(r * Math.cos(u), up * factor, r * Math.sin(u), out)
  }

  /** Parameter of a spike row, accounting for twist and elliptical sections. */
  rowAngle(u: number, row: number) {
    const a = this.arc < Math.PI ? 0 : this.phase + this.twist * u
    const v = row * Math.PI / 3 - a
    return Math.atan2(this.width * Math.sin(v), this.thickness * Math.cos(v))
  }

  /** Exact minimum along the cross section, then a short search around
   * the lowest arc. Bias moves multiple separate streams along that arc. */
  private bottom(u: number, out?: Vector3) {
    const a = this.arc < Math.PI ? 0 : this.phase + this.twist * u
    const slope = -this.st * Math.sin(u)
    const x = this.width * (slope * Math.cos(a) + this.ct * Math.sin(a))
    const y = this.thickness * (-slope * Math.sin(a) + this.ct * Math.cos(a))
    if (this.spikes || this.arc < Math.PI) {
      const p = out ?? this.low
      this.position(u, Math.atan2(-y, -x), p)
      if (this.spikes) {
        // Compare the smooth support with the three possible tips.
        for (let row = -1; row <= 1; row++) {
          this.position(u, this.rowAngle(u, row), this.tip)
          if (this.tip.y < p.y) p.copy(this.tip)
        }
      }
      return p.y
    }
    if (out) this.position(u, Math.atan2(-y, -x), out)
    return slope * this.major - Math.hypot(x, y)
  }
  private readonly low = new Vector3()
  private readonly tip = new Vector3()
  underside(bias: number, out: Vector3) {
    let low = Infinity,
      best = 0
    const samples = this.spikes ? 4 * this.points : 32
    const step = tau / samples
    for (let i = 0; i < samples; i++) {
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
    const at = .5 * (lo + hi)
    this.bottom((this.spikes && this.bottom(at) > low ? best : at) + bias * 1.27, out)
    return out
  }

  /** A fed site stays on its own meridian while the shape breathes. Finding
   * the global minimum every frame would swap tips as they retract. */
  dripPoint(s: Settings, seat: number, seats: number, jitter: number, out: Vector3) {
    const tilt = Math.abs(this.st)
    // On a level hoop the entire rim can drain. On a steep one the streams
    // gather along the downhill arc. Give each site its own part of it.
    const half = s.orbDripSpread * (Math.PI - 1.9 * Math.min(1, 2 * tilt))
    const middle = this.st < 0 ? -Math.PI / 2 : Math.PI / 2
    const spacing = 2 * half / seats
    const slot = seat - (seats - 1) / 2
    if (s.orbSpikes) {
      // Use the chosen pattern even at the smooth end of a loop. The nearest
      // row to gravity is either the equator or the lower flanking row.
      const side = -Math.sign(this.ct)
      const pitch = tau / this.points
      const row = Math.abs(this.ct) < .5 ? 0 : side
      const offset = row ? .5 : 0
      const target = (middle + slot * spacing) / pitch
      if (spacing >= pitch || seats === 1) {
        const u = pitch * (Math.round(target - offset) + offset)
        return this.wetPoint(u, this.rowAngle(u, row), out)
      }
      // On an inclined form the staggered row can share the flow. Keep
      // to the lower half and respect narrow spread settings.
      if (spacing >= pitch / 2 && tilt > .5 && Math.abs(this.ct) > .3) {
        const k = Math.round(2 * middle / pitch - (seats - 1) / 2) + seat
        const u = k * pitch / 2
        return this.wetPoint(u, this.rowAngle(u, k % 2 ? side : 0), out)
      }
    }
    const u = middle + spacing * (slot + .7 * jitter)
    // Between the rows the cone heights and their slopes are zero. Give
    // crowded sites their own paths there. On a flattening band blend
    // towards gravity to stay on the lower face as the edge rolls.
    const guide = s.orbSpikes ? this.thickness / this.width : 0
    const spread = .38 * s.orbDripSpread * Math.max(0, 1 - this.major / this.width)
    const slope = -(this.st * Math.sin(u) + spread) * (1 - guide) - Math.cos(Math.PI / 6) * guide
    const down = this.ct * (1 - guide) + .5 * Math.sign(this.ct) * guide
    const a = this.arc < Math.PI ? 0 : this.phase + this.twist * u
    const x = this.width * (slope * Math.cos(a) + down * Math.sin(a))
    const y = this.thickness * (-slope * Math.sin(a) + down * Math.cos(a))
    return this.wetPoint(u, Math.atan2(-y, -x), out)
  }

  /** A thin twisted edge can curl under its own tip. If the neck enters
   * liquid, trace down to the exposed skin at the same horizontal point. */
  private wetPoint(u: number, v: number, point: Vector3) {
    this.position(u, v, point)
    if (!this.spikes || this.thickness === this.width) return point
    const { x, y, z } = point
    let lo = .01
    if (this.distance(x, y - lo, z) >= 0) return point
    let hi = lo * 2
    while (hi < 2 && this.distance(x, y - hi, z) < 0) {
      lo = hi
      hi *= 2
    }
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2
      if (this.distance(x, y - mid, z) < 0) lo = mid
      else hi = mid
    }
    point.y -= hi
    return point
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
    const spike = this.spike(u, offset, yy)
    const slope = this.dv * norm / Math.max(1e-12, offset * offset + yy * yy)
    const gu = (this.twist * (ga * second - gb * first) - this.du * norm) / Math.max(1e-9, radial)
    const gr = c * ga - s * gb + yy * slope
    const gy = ga * s + gb * c - offset * slope
    const length = Math.hypot(gr, gy, gu)
    if (normal) {
      const cu = Math.cos(u),
        su = Math.sin(u)
      this.rotate(gr * cu - gu * su, gy, gr * su + gu * cu, normal).normalize()
    }
    // The enclosing circular tube also bounds the distance through the
    // centre hole, where the meridian and its gradient are ill-conditioned.
    const tube = Math.hypot(offset, yy) - this.width * (1 + this.spikes)
    const gap = length > 1e-10 ? ((norm - 1 - spike) * norm) / length : -this.thickness
    return Math.max(tube, gap)
  }
}

export const maxFlyingBeads = 96

/** Decouple drips from the order of impact and weather random draws. */
export function beadNoise(seed: number, event: number) {
  let x = Math.imul(seed + 19, 0x6b49a13) ^ Math.imul(event + 1, 0x369dea0f)
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}
