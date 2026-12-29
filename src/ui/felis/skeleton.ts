// Original illustrative bone surfaces fitted to the moving joint centres.
// The rig and coated animal share the same pose and camera.
import { between, headPoint, point, shift, sides, type Cat, type Point } from '@waterfallsim/studio/scene/felis/pose'
import { shade } from '@waterfallsim/studio/scene/felis/coat'
import type { Ring, Skin } from '@waterfallsim/studio/ui/felis/skin'

const { sin, cos, PI } = Math
type Leg = Cat['legs'][number]
const ivory = 0xf4e4c3, bone = 0xe2cca8, shadeBone = 0xb59f80, cartilage = 0x9b8872

// The shaft bows, broadens asymmetrically at its ends and terminates in
// rounded articular surfaces. A pair of shafts can run between two joints.
function shaft(s: Skin, a: Point, b: Point, r: number, curve = 0, c = bone, lateral = 0) {
  const sections = [[-.05, 0], [-.024, 1.37], [.02, 1.62], [.1, 1.29], [.26, .83],
    [.5, .73], [.72, .82], [.89, 1.19], [.97, 1.5], [1.025, 1.31], [1.05, 0]] as const
  s.loft(sections.map(([t, w]) => {
    const f = 4 * t * (1 - t)
    return [shift(between(a, b, t), curve * f, 0, lateral * f), w * r, w * r * .92]
  }), 'path', c, 0, 9)
}

function arc(s: Skin, pts: Point[], r: number, c = bone) {
  s.loft(pts.map((p, i) => [p, r * (i === 0 || i === pts.length - 1 ? .66 : 1), r]), 'path', c, 0, 8)
}

function skull(s: Skin, head: Point) {
  const at = (x: number, y: number, z = 0) => shift(head, x, y, z)
  s.loft([
    [at(-4.5, .27), 0, 0], [at(-4.29, .41), 1.04, 1.27], [at(-3.32, .48), 1.91, 2.14],
    [at(-2, .6), 2.29, 2.59], [at(-.79, .68), 2.34, 2.49], [at(.35, .86), 2, 1.99],
    [at(1.51, 1.02), 1.36, 1.12], [at(2.4, .93), .91, .89],
    [at(3.58, .32), .55, .77], [at(4.48, -.4), .23, .58], [at(4.54, -.46), 0, 0],
  ], 'x', ivory, 0, 24)
  // The palate bridges the paired upper canines below the nasal opening.
  s.oval(at(3.48, -1.41), 1.58, .48, 1.58, bone, 0, 20)
  for (const side of sides) {
    const p = (x: number, y: number, z: number) => at(x, y, side * z)
    s.oval(p(-2.12, -1.34, 1.38), 1.13, .86, .9, bone)
    // Concave sockets. Leave a gap between the frontal and jugal processes.
    const rim = (a: number, d: number) => p(1.67 + d * 1.25 * cos(a), .55 + d * 1.47 * sin(a),
      2.34 - d * .89 * cos(a) + d * .28 * sin(a))
    for (let i = 0; i < 24; ++i) {
      const a = PI * i / 12, b = PI * (i + 1) / 12
      const inner = s.plate.project(p(1.12, .52, 1.49), 0x4e3d32)
      const atRim = (t: number) => s.plate.project(rim(t, 1), shade(shadeBone, .81 - .27 * sin(t)))
      s.plate.triangle(inner, atRim(a), atRim(b))
    }
    for (const [start, end] of [[-.64, 2.25], [3.08, PI * 2 - .6]] as const) {
      arc(s, Array.from({ length: 17 }, (_, i) => rim(start + (end - start) * i / 16, 1)), .175, ivory)
    }
    arc(s, [p(-2.4, -.97, 1.72), p(-1.58, -.57, 2.62), p(-.63, -.37, 3.07),
      p(.47, -.34, 3.21), p(1.63, -.93, 2.38), p(2.48, -1.03, 1.63)], .29, bone)
    s.loft([[p(1.7, -1.24, 1.44), .34, .31], [p(2.47, -1.06, 1.42), .79, .61],
      [p(3.38, -.68, 1.14), 1.03, .49], [p(4.28, -1.05, .99), .75, .39],
      [p(4.94, -1.55, .65), .22, .28]], 'x', ivory)
    s.loft([[p(-1.8, -.96, 1.76), 0, 0], [p(-1.27, -1.29, 2), .82, .37],
      [p(-.57, -1.49, 2.31), 1.26, .24], [p(.24, -1.84, 2.21), 1.21, .22],
      [p(.9, -2.33, 1.98), .74, .31], [p(2.3, -2.67, 1.43), .46, .38],
      [p(3.8, -2.63, .96), .43, .31], [p(4.64, -2.41, .42), .43, .42],
      [p(4.76, -2.35, .16), .27, .23]], 'x', bone)
    const tooth = (x: number, y: number, z: number, h: number, w: number) => {
      s.loft([[p(x - .1, y, z), w, w * .78], [p(x, y + h * .37, z), w * .8, w * .67],
        [p(x, y + h * .7, z), w * .46, w * .39], [p(x - w * .6, y + h, z), 0, 0]], 'y', 0xfff4dc, 0, 9)
    }
    tooth(4.22, -1.52, 1.19, -1.13, .24)
    tooth(4.6, -2.39, .83, .82, .18)
    for (let i = 0; i < 4; ++i) {
      tooth(1.91 + .43 * i, -1.56, 1.67 - .13 * i, -.69, .24)
      tooth(2.07 + .43 * i, -2.46, 1.62 - .12 * i, .52, .2)
    }
    for (let i = 0; i < 3; ++i) tooth(4.96, -1.56, .11 + .21 * i, -.49, .12)
  }
}

function spine(s: Skin, cat: Cat) {
  const { hip, rib, head, tail } = cat
  const sacrum = shift(hip, -.56, 1.83), lumbar = shift(rib, -10.28, 3.35)
  const shoulder = shift(rib, 3.4, .47), atlas = headPoint(cat, shift(head, -3.54, -.39))
  const back = (i: number) => {
    if (i < 0) return between(tail[0]!, sacrum, 1 + i / 3)
    if (i <= 7) return shift(between(sacrum, lumbar, i / 7), 0, .57 * sin(PI * i / 7))
    if (i <= 20) return shift(between(lumbar, shoulder, (i - 7) / 13), 0, .26 * sin(PI * (i - 7) / 13))
    return shift(between(shoulder, atlas, (i - 20) / 7), 0, -.94 * sin(PI * (i - 20) / 7))
  }
  for (let i = -3; i < 27; ++i) {
    const a = back(i), b = back(i + 1), mid = between(a, b, .47)
    const neck = i >= 20, loin = i < 7
    const r = i < 0 ? .57 : neck ? .71 : loin ? .65 : .53
    shaft(s, a, b, r * .78, 0, ivory)
    s.oval(shift(mid, 0, .47), .68, .46, r * 1.32, bone, 0, 10)
    const height = i < 0 ? 1 : neck ? 1.13 : loin ? 1.64 : 1.42 + 1.71 * Math.exp(-(((i - 17) / 3) ** 2))
    const lean = i < 8 ? .28 : -.75
    s.loft([[shift(mid, 0, .43), .46, .36], [shift(mid, lean * .39, height * .6), .32, .18],
      [shift(mid, lean, height), .18, .12], [shift(mid, lean, height + .13), 0, 0]], 'y', ivory, 0, 7)
    for (const sign of sides) {
      const length = loin ? 1.6 : .98
      arc(s, [shift(mid, 0, .52), shift(mid, .12, .34, sign * .68),
        shift(mid, loin ? .56 : -.19, loin ? -.45 : .29, sign * length)], .19)
    }
  }
  const breast = (t: number) => shift(rib, 3.72 - 12.4 * t, -4.57 - 2.35 * sin(t * PI * .83))
  for (let i = 0; i < 8; ++i) shaft(s, breast(i / 8), breast((i + 1) / 8), .21)
  for (const side of sides) for (let i = 0; i < 13; ++i) {
    const root = shift(back(19.8 - i), 0, .1, side * .55)
    const end = breast((i + .18) / 9)
    const sweep = .56 + .16 * i, radius = 2.49 + 1.83 * sin((i + 1) * PI / 15)
    const ribCurve: Ring[] = []
    for (let j = 0; j <= 15; ++j) {
      const t = j / 15 * (1 - .085 * Math.max(0, i - 8)), theta = PI * t
      const v = .5 - .5 * cos(theta)
      const x = root.x - sweep * sin(theta * .88) - v * (.18 + i * .18)
      const y = root.y + (end.y - root.y) * v
      const z = root.z * (1 - t) + side * radius * sin(theta) ** .87
      const w = .132 + .067 * (1 - t) ** 3
      ribCurve.push([point(x, y, z), w, .11])
    }
    const last = ribCurve[15]![0]
    if (i < 12) ribCurve.push([between(last, end, .5), .11, .1], [end, .11, .08])
    s.loft(ribCurve, 'path', t => t > .85 ? cartilage : ivory, 0, 8)
  }
  for (let i = 1; i < tail.length; ++i) {
    const r = .46 - i * .016
    shaft(s, tail[i - 1]!, tail[i]!, r, 0, bone)
  }
  return sacrum
}

function limb(s: Skin, leg: Leg, pelvis: Point, toeAt: (leg: Leg, i: number) => Point) {
  const { side, front, blade, socket, joint, ankle, foot } = leg
  const lateral = (p: Point, x: number, y: number, z: number) => shift(p, x, y, side * z)
  if (front) {
    const plate = (t: number, x: number, z: number) => lateral(between(socket, blade, t), x, 0, z)
    // Thin, fan-shaped scapula with a raised spine and projecting acromion.
    s.loft([[plate(0, 0, 0), .61, .48], [plate(.21, 0, .22), .79, .29],
      [plate(.49, -.32, .49), 1.69, .19], [plate(.78, -.37, .43), 2.39, .2],
      [plate(.95, -.18, .16), 2.13, .16], [plate(1.08, .05, -.03), 1.47, .14],
      [plate(1.14, .34, -.13), .24, .09]], 'y', bone)
    arc(s, [plate(.02, -.88, .65), plate(.24, -.61, .79), plate(.63, -.22, .88),
      plate(1.08, .16, .01)], .23, ivory)
    arc(s, [plate(.22, -.6, .78), plate(.28, -1.52, .72)], .17)
  } else {
    const p = (x: number, y: number, z: number) => lateral(socket, x, y, z)
    s.loft([[socket, .7, .59], [p(.94, .78, -.36), 1, .51],
      [p(1.82, 1.49, -.72), 1.28, .41], [p(3.16, 1.91, -.54), 1.49, .35],
      [p(4.18, 2.04, -.23), 1.09, .29], [p(4.66, 2.01, -.13), 0, 0]], 'x', bone)
    arc(s, [pelvis, p(1.88, 1.54, -1.29), p(2.73, 1.82, -.46)], .67)
    arc(s, [socket, p(-1.81, .35, -.24), p(-3.44, .23, -.56),
      p(-4.15, -.42, -.77), p(-3.69, -1.25, -1.35), p(-1.51, -1.26, -1.92), socket], .39)
    arc(s, [p(-3.86, -.82, -.79), p(-2.81, -1.57, -1.88), p(-1.45, -1.51, -3.05)], .4)
    s.oval(lateral(joint, .73, .42, 0), .34, .59, .39, ivory)
  }
  shaft(s, socket, joint, front ? .52 : .56, front ? .29 : .18, ivory)
  for (const z of [-.39, .39]) s.oval(lateral(joint, 0, .09, z), .63, .61, .43, bone, 0, 10)
  if (front) {
    shaft(s, shift(joint, .26, -.32), ankle, .38, .25, ivory, side * .17)
    shaft(s, lateral(joint, -.76, .97, .13), lateral(ankle, -.22, .03, .3), .256, -.27, bone)
    s.oval(shift(joint, -.64, .35), .43, .88, .46, bone, 0, 10)
  } else {
    shaft(s, joint, ankle, .44, .28, ivory)
    shaft(s, lateral(joint, -.31, -.37, .49), lateral(ankle, -.27, 0, .42), .158, -.22)
    shaft(s, shift(ankle, -.95, 1.17), shift(ankle, -.11, -.45), .39, 0, bone)
  }
  for (let i = 0; i < 4; ++i) {
    const f = (i - 1.5) / 1.5
    const wrist = shift(ankle, -.03, -.25, f * .51)
    const knuckle = shift(foot, .19, .14, f * .83)
    const toe = toeAt(leg, i)
    s.oval(wrist, .46, .4, .24, bone, 0, 8)
    shaft(s, wrist, knuckle, front ? .16 : .19, 0, ivory, f * .12)
    const mid = shift(toe, -.28, .16)
    shaft(s, knuckle, mid, .173)
    shaft(s, mid, shift(toe, .21, -.17), .14, 0, ivory)
    arc(s, [shift(toe, .2, -.11), shift(toe, .43, .07), shift(toe, .67, -.18)], .094, ivory)
  }
  if (front) shaft(s, lateral(ankle, .14, -.14, -.58), lateral(ankle, .54, -1.42, -.91), .16)
}

export function skeleton(s: Skin, cat: Cat, toeAt: (leg: Leg, i: number) => Point) {
  const pelvis = spine(s, cat)
  for (const leg of cat.legs) limb(s, leg, pelvis, toeAt)
  s.plate.headFrame = cat
  skull(s, cat.head)
  s.plate.headFrame = undefined
}
