import { clamp, shade, tint } from '@waterfallsim/studio/scene/felis/coat'
import { between, point, shift, turn, type Cat, type Point } from '@waterfallsim/studio/scene/felis/pose'
import { unit, type Ring, type Skin, type SkinPoint } from '@waterfallsim/studio/ui/felis/skin'

const { cos, sin, abs, max, min, exp } = Math
type Leg = Cat['legs'][number]
// Use a common local frame for the pads, toe bones and claws. During
// recovery the plantar surface rotates with the digits, away from the floor.
export function pawPoint(leg: Leg, x: number, y: number, z = 0) {
  const c = cos(leg.roll), s = sin(leg.roll)
  return shift(leg.foot, x * c + y * s, y * c - x * s, z)
}
export function toeAt(leg: Leg, i: number) {
  const u = (i - 1.5) / 1.5
  const x = 1.68 - .685 * u * u - .037 * u * leg.side
  return pawPoint(leg, x, -.272,
    (leg.front ? 1.17 : 1.03) * u * (1 + .105 * leg.load - .105 * leg.lift))
}

// Each cushion is a closed surface. The undulating perimeter is extruded
// along the sole normal, so the clefts remain visible in a grazing view.
function cushion(s: Skin, leg: Leg, origin: Point, x: number, y: number, z: number,
  length: number, width: number, radius: number, yaw: number, color: number, fur: number, heel = false) {
  const { plate, study } = s
  const level = plate.scale < 22 ? 1 : plate.scale < 72 ? 2 : 3
  const close = !fur && plate.scale > 70
  const around = close ? (heel ? 148 : 72) : (heel ? 24 : 12) * level
  const rings = close ? (heel ? 56 : 36) : (heel ? 9 : 7) * level
  const ca = cos(yaw), sa = sin(yaw), c = cos(leg.roll), r = sin(leg.roll)
  const align = (a: number, b: number, d: number) =>
    point(c * (a * ca - d * sa) + b * r, c * b - (a * ca - d * sa) * r, a * sa + d * ca)
  const centre = align(x, y, z), root = shift(origin, centre.x, centre.y, centre.z)
  const comb = align(.67, -.83, .42 * yaw)
  const shape = (a: number) => {
    const u = cos(a), v = sin(a)
    if (!heel) return 1 - (fur ? .055 : .102) * u
    // Broad heel, three rounded basal lobes, and a paired apical edge.
    const scallop = u < 0 ? .089 * cos(8 * a) * u ** 2 : -.066 * cos(7 * a) * u ** 3
    return 1 + scallop - .32 * u * v * v
  }
  const section = Array.from({ length: around }, (_, j) => {
    const a = turn * j / around, f = shape(a), h = (shape(a + .01) - shape(a - .01)) * 50 / f
    return { a: f * cos(a), b: f * sin(a), nx: (cos(a) + h * sin(a)) / length,
      nz: (sin(a) - h * cos(a)) / width }
  })
  let last: SkinPoint[] = []
  for (let i = 0; i <= rings; ++i) {
    const phi = Math.PI * (i / rings - .5), t = cos(phi), v = sin(phi)
    const row: SkinPoint[] = []
    for (const { a, b, nx, nz } of section) {
      const u = a * t, w = b * t
      const crease = heel ? exp(-((abs(w) - .39 + u * .09) ** 2) * 160) * clamp(-u * 1.65) : 0
      const d = align(length * u, radius * (v + .18 * crease), width * w)
      const p = shift(root, d.x, d.y, d.z)
      const normalWeight = heel ? t * t : 1
      const n = align(nx * t * normalWeight + u * (1 - normalWeight) / length,
        v / radius, nz * t * normalWeight + w * (1 - normalWeight) / width)
      const normal = unit(n.x, n.y, n.z)
      const projected = plate.project(p)
      let pigment = color
      if (!fur) {
        const mottling = sin(12 * u + 5 * w) * sin(17 * w + 1.7 * u)
        const pores = sin(153 * u + 46 * w + mottling) * sin(174 * w - 25 * u)
        const stipple = sin(64 * u + 3 * sin(8 * w)) * sin(41 * w - 31 * u)
        pigment = shade(color, .77 + .24 * abs(v) + .048 * mottling + .068 * pores + .037 * stipple - .25 * crease)
      }
      let lit = s.light(pigment, normal, projected)
      if (!fur && study.view === 'Coat') {
        const key = clamp(normal.x * .34 - normal.y * .67 + normal.z * .63)
        const highlight = max(0, plate.facing(normal) * .54 + key * .57) ** 29
        lit = shade(lit, .68 + .66 * key)
        lit = tint(lit, 0xffdac0, min(.43, .024 + .46 * highlight) * study.light)
      }
      projected.c = lit
      row.push({ p, n: normal, v: projected, color: lit })
    }
    if (i) for (let j = 0; j < around; ++j) {
      const k = (j + 1) % around
      s.patch(last[j]!, row[j]!, row[k]!, last[k]!, comb, fur)
    }
    last = row
  }
}

// The claw curls from the last phalanx. When sheathed it lies inside
// the tuft, emerging forward first and then turning toward the substrate.
function claw(s: Skin, leg: Leg, toe: Point, yaw: number, size: number) {
  const extension = s.study.claws
  if (!extension) return
  const curve: Ring[] = []
  for (let j = 0; j <= 12; ++j) {
    const t = j / 12, a = leg.roll - (1 - extension) * 1.29
    const x = (.43 + 1.54 * t - .71 * t ** 3) * size
    const y = (.028 + .22 * t - 1.03 * t * t) * size
    const width = (.167 - .16 * t ** 1.61) * size
    curve.push([shift(toe, x * cos(a) + y * sin(a), y * cos(a) - x * sin(a), yaw * t), width, width * .62])
  }
  s.loft(curve, 'path', (u, a) => tint(0x9e7560, 0xfff4d6, clamp(.29 + .54 * u + .22 * cos(a))), 0, 12)
}

export function paw(s: Skin, leg: Leg, detailed = true) {
  if (!detailed && !s.study.claws) return
  const { foot, front, side, load, lift } = leg
  const { coat } = s.study
  if (!detailed) {
    for (let i = 0; i < 4; ++i) {
      const f = (i - 1.5) / 1.5
      claw(s, leg, toeAt(leg, i), .39 * f, 1 - .06 * abs(f))
    }
    return
  }
  const raw = s.color(point(front ? 11 : -14.5, 1, side * 2))
  const far = clamp(-s.plate.facing(point(0, 0, side)))
  const shaded = coat.pattern === 'Solid' && coat.tone === 'Silver'
  const color = shade(raw, (.95 - .2 * far) * (shaded && side > 0 ? .63 : 1))
  const dark = shaded || coat.marking === 'Plain' && (coat.pattern === 'Point' || (raw >> 16) < 145)
  const pad = dark ? 0x50393d : 0xee9995
  const width = (front ? 1.45 : 1.29) + load * .12 - lift * .08
  const local = (x: number, y: number) => pawPoint(leg, x, y)
  // Raised knuckles share a low metacarpal bed. The toe dome compresses
  // under load, and the interdigital fringe grows out over the pads.
  cushion(s, leg, foot, .13, .115, 0, 1.44, width, .911, 0, color, .29)
  s.loft([[between(leg.ankle, foot, .24), 1.03, width * .68],
    [between(leg.ankle, foot, .52), 1.13, width * .82],
    [local(.24, .49), 1.01, width * .89], [local(.84, .27), .91, width * .92],
    [local(1.35, .19), .72, width * .8], [local(1.76, -.06), .46, width * .64],
    [local(1.92, -.14), .13, .28]], 'path', color, .38, 24)
  cushion(s, leg, foot, -.11, -.79, 0, .802, width * .64, .36, 0, pad, 0, true)
  for (let i = 0; i < 4; ++i) {
    const f = (i - 1.5) / 1.5, angle = -f * (.26 + .09 * load)
    const toe = shift(toeAt(leg, i), 0, 0, .147 * f * s.study.claws)
    const tone = shade(color, 1 + .045 * sin(i * 4 + side))
    const padColor = coat.pattern === 'Tortie' && (i + Number(side < 0)) % 3 ? 0x543d41 : pad
    const w = (front ? .54 : .498) + .037 * load
    cushion(s, leg, toe, -.014, .051 - .06 * abs(f), 0, .866, w, .883 - .048 * load - .053 * abs(f), angle, tone, .269)
    cushion(s, leg, toe, .063, -.598, 0, .52 - .029 * abs(f), w * .67,
      .28 - .029 * lift, angle, shade(padColor, 1.04 - .076 * abs(f)), 0)
    claw(s, leg, toe, .39 * f, 1 - .06 * abs(f))
  }
  if (front) {
    const wrist = between(leg.ankle, foot, .16)
    const axis = unit(leg.ankle.x - foot.x, leg.ankle.y - foot.y, leg.ankle.z - foot.z)
    const carpal = shift(wrist, -1.15 * axis.y, 1.15 * axis.x)
    s.oval(carpal, .29, .4, .44, shade(pad, .86), 0, 18)
    const thumb = shift(wrist, .34, .03, -side * 1.08)
    s.oval(thumb, .47, .6, .43, color, .19, 16)
    s.oval(shift(thumb, .11, -.18, -side * .335), .24, .29, .16, pad)
    claw(s, leg, thumb, -.22 * side, .63)
  }
}
