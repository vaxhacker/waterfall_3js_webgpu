import { clamp, shade, tint } from '@waterfallsim/studio/scene/felis/coat'
import { between, point, shift, turn, type Cat, type Point } from '@waterfallsim/studio/scene/felis/pose'
import { pawPoint } from '@waterfallsim/studio/ui/felis/paws'
import { unit, type Skin, type SkinPoint } from '@waterfallsim/studio/ui/felis/skin'

type Leg = Cat['legs'][number]
type Section = { center: Point, radius: number, width: number, level: number }
const { cos, hypot, max, min, sin } = Math

function section(center: Point, radius: number, width: number, level: number): Section {
  return { center, radius, width, level }
}
function mix(a: Section, b: Section, t: number) {
  return section(between(a.center, b.center, t), a.radius + t * (b.radius - a.radius),
    a.width + t * (b.width - a.width), a.level + t * (b.level - a.level))
}

// Carry a rest-space distance up each limb. A bent wrist still has its own
// markings even as the paw swings past the belly or the opposite elbow.
function profile(leg: Leg, detailed: boolean, cradle: boolean) {
  const { joint, ankle, foot, socket, load, lift, front } = leg
  const wrist = front ? 3.76 : 7.15
  const arm = (t: number, r: number, w: number) =>
    section(between(joint, ankle, t), r, w, wrist + (1 - t) * (front ? 9.47 : 11.1))
  const hand = (t: number, r: number, w: number) =>
    section(between(ankle, foot, t), r, w, wrist + (1.15 - wrist) * t)
  const width = (front ? 1.54 : 1.4) + .17 * load - .09 * lift
  const curl = front ? clamp(leg.roll * .7) : 0
  const controls = [
    section(between(joint, socket, .49), 0, 0, wrist + 13),
    section(between(joint, socket, .21), 2.29, 1.76, wrist + 11.1),
    arm(0, front ? 2.23 : 2.49, front ? 1.78 : 1.82),
    arm(.24, front ? 1.98 : 2.26, front ? 1.68 : 1.65),
    arm(.58, front ? 1.48 + .19 * curl : 1.81, 1.36),
    arm(.81, front ? 1.18 + .22 * curl : 1.32, 1.15),
    // The carpus turns into the hand. The hock has a longer, more
    // pronounced rear edge and a narrow metatarsus below it.
    section(front ? shift(ankle, .12 * curl, -.27 * curl) : shift(ankle, -.42, .28), front ? 1.22 + .13 * curl : 1.39, 1.12, wrist),
    front ? section(shift(between(ankle, foot, .48), .36 * curl, 0), 1.09 + .12 * curl, 1.17, 2.51) : hand(.31, 1.05, 1.01),
    section(shift(between(ankle, foot, .76), .42 * curl, 0), 1.03 + .19 * curl, width * .83, wrist * .24 + 1.15 * .76),
  ]
  if (detailed) {
    // Bury the seam inside the pad and toe mesh in the sole study.
    controls.push(hand(.94, .84, width * .71), hand(1, 0, 0))
  } else {
    const toe = (x: number, y: number, r: number, w: number) =>
      section(pawPoint(leg, x, y + curl * .45), r, width * w, 1.15 - x)
    controls.push(toe(0, -.11, 1.03 + .17 * curl, .94), toe(.65, -.2, .96 + .16 * curl, 1),
      toe(1.48, -.35, .79 + .09 * curl, .95), toe(2.17, -.49, .6 + .10 * curl, .68),
      toe(2.45, -.64, .36, .38), toe(2.53, -.66, 0, 0))
  }
  if (cradle && front) {
    // A folded kitten has shorter, plumper forepaws relative to its wrists.
    for (const ring of controls) {
      ring.radius *= 1.29
      ring.width *= 1.15
    }
  }
  // Quadratic B-spline. The same material rings survive flexion, contact
  // and toe-off. Double end knots close the surface at both poles.
  const rings = [controls[0]!]
  for (let i = 0; i < controls.length; i++) {
    const b = controls[i]!, a = controls[i - 1] ?? b, c = controls[i + 1] ?? b
    const steps = i === 0 || i + 1 === controls.length ? 1 : 4
    for (let j = 1; j <= steps; j++) {
      const t = j / steps
      rings.push(mix(mix(a, b, (1 + t) / 2), mix(b, c, t / 2), t))
    }
  }
  return rings
}

export function limbPigment(s: Skin, leg: Leg, level: number, u: number, z: number) {
  const { front, side } = leg
  const { coat, length } = s.study
  const x = front ? 11 : -14
  const paw = clamp((3.45 - level) * .4)
  // Cap the coordinate below the bib so the white chest does not reappear
  // around the forearm. Point coats darken up the shins above the feet.
  const height = coat.marking === 'Bib' ? min(11.8, level) : coat.pattern === 'Point' ? .48 * level : level
  let color = s.color(point(x + .71 * u, max(.6, height), side * 2 + z))
  if (coat.marking === 'Bib' && !front) color = tint(color, 0xfff5ea, clamp((11.5 - level) * .66))
  if (coat.tone === 'Silver' && length > 1.35 && front)
    color = tint(color, 0xfeeace, clamp((level - 2.45) * .46) * clamp((5.56 - z - 2 * side) * .31))
  if (paw) color = tint(color, s.color(point(front ? 11 : -14.5, 1, side * 2)), paw)
  if ((coat.marking === 'Plain' || coat.marking === 'Socks') && (coat.pattern === 'Mackerel' || coat.pattern === 'Spotted')) {
    const bar = clamp(.61 + sin(2.34 * level - .39 * u + .24 * z - 1.08))
    const toes = coat.marking === 'Socks' ? 0 : front ? .79 : .12
    const amount = .49 * bar * clamp((level - 2.1) * .74) + .62 * toes * clamp((6.21 - level) * .24)
    color = tint(color, coat.ink, amount * clamp((13.2 - level) * .36))
  }
  return color
}

// Attenuate fill on the leg behind a crossing. Only an edge closer to
// the camera can shade a vertex. A soft falloff follows the whole bend.
function overlap(s: Skin, other: Leg) {
  const path = [other.socket, other.joint, other.ankle, other.foot, pawPoint(other, 1.67, -.28)]
    .map(p => s.plate.project(p))
  const scale = s.plate.scale
  return (v: Point) => {
    let amount = 0
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1]!, b = path[j]!
      const x = b.x - a.x, y = b.y - a.y
      const t = clamp(((v.x - a.x) * x + (v.y - a.y) * y) / max(.01, x * x + y * y))
      const depth = a.z + t * (b.z - a.z) - v.z
      if (depth <= 0) continue
      const gap = hypot(v.x - a.x - t * x, v.y - a.y - t * y) / scale
      const edge = j === 1 ? 2.41 : j === 2 ? 2.07 - .88 * t : 1.15
      amount = max(amount, clamp((edge + 2 - gap) * .47) * clamp(depth / (scale * 1.63)))
    }
    return amount
  }
}

// The sleeve below each elbow or stifle has its own topology. It can pass
// in front of another leg without a smooth union filling the space between.
export function limb(s: Skin, cat: Cat, index: number, detailed: boolean) {
  // Opposite side is two slots away in [hind, fore] pairs.
  const leg = cat.legs[index]!, other = cat.legs[index ^ 2]!
  const rings = profile(leg, detailed, cat.action === 'Cradle')
  const shadow = overlap(s, other)
  const segments = s.plate.width < 540 ? 12 : 24
  const far = clamp(-s.plate.facing(point(0, 0, leg.side)))
  let last: SkinPoint[] = []
  for (let i = 0; i < rings.length; i++) {
    const { center, radius, width, level } = rings[i]!
    // Take the tangent over half a spline span on either side so the
    // inside of a flexed carpus does not pinch into a sharp crease.
    const a = rings[max(0, i - 2)]!, b = rings[min(rings.length - 1, i + 2)]!
    const dx = b.center.x - a.center.x, dy = b.center.y - a.center.y, dz = b.center.z - a.center.z
    const along = unit(dx, dy, dz), up = unit(-dy, dx, 0)
    const out = unit(-along.z * up.y, along.z * up.x, along.x * up.y - along.y * up.x)
    const span = max(.0001, hypot(dx, dy, dz))
    const row: SkinPoint[] = []
    for (let j = 0; j < segments; j++) {
      const angle = turn * j / segments, h = cos(angle), k = sin(angle)
      // Three shallow grooves in one continuous toe bed. The outside toes
      // end earlier than the central pair and the loaded sole flattens.
      const z = k * width
      const tips = detailed ? 0 : clamp((.67 - level) * 1.22)
      const groove = tips * max(0, cos(z * 8.6)) ** 4
      const u = h * radius * (1 - .095 * groove)
      const p = shift(center, up.x * u + out.x * z, up.y * u + out.y * z, out.z * z)
      p.x -= along.x * .26 * z * z * tips
      p.y = max(.08, p.y - along.y * .26 * z * z * tips)
      p.z = leg.side * max(.08, leg.side * p.z)
      const slope = ((a.radius - b.radius) * h * h + (a.width - b.width) * k * k) / span
      const n = unit(up.x * h + out.x * k + along.x * slope, up.y * h + out.y * k + along.y * slope,
        out.z * k + along.z * slope)
      const v = s.plate.project(p)
      const pigmentLevel = cat.action === 'Fold' && !leg.front ? level * .68 : level
      const lit = s.light(limbPigment(s, leg, pigmentLevel, u, z), n, v)
      const inner = clamp(-leg.side * k) * clamp((14 - level) * .24)
      const shadeLeg = (1 - .26 * far * clamp((14.1 - level) * .38)) * (1 - .17 * inner) * (.79 + .21 * clamp(p.y)) *
        (1 - .36 * shadow(v)) * (1 - .17 * groove)
      v.c = s.study.view === 'Coat' || s.study.view === 'Clay' ? shade(lit, shadeLeg) : lit
      row.push({ p, n, v, color: v.c })
    }
    if (i) for (let j = 0; j < segments; j++) {
      const k = (j + 1) % segments
      s.patch(last[j]!, row[j]!, row[k]!, last[k]!, along, .24 + .1 * clamp(level * .18))
    }
    last = row
  }
}
