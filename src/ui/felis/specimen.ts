import { clamp, shade, tint } from '../../sim/felis/coat'
import { between, headPoint, point, shift, type Cat } from '../../sim/felis/pose'
import { torso } from './torso'
import { skeleton } from './skeleton'
import { eyeCenter, portrait } from './portrait'
import type { Plate } from './plate'
import { Skin, type Ring, type Study } from './skin'

export const targets = ['Body', 'Portrait', 'Right eye', 'Forepaw', 'Hock', 'Tail', 'Flank', 'Chest', 'Pelvis'] as const
export type Target = (typeof targets)[number]
export interface Camera {
  target: Target
  yaw: number
  pitch: number
  zoom: number
  pixel: boolean
}
export const home: Camera = { target: 'Body', yaw: 23, pitch: 6, zoom: 1, pixel: false }
const { sin, cos, PI } = Math
function camera(plate: Plate, cat: Cat, { target, yaw, pitch, zoom }: Camera) {
  const { head, legs, tail, rib } = cat
  // Keep a stable framing through a complete stride. A standing animal
  // carries its tail upright, and at high pitch length can span the short axis.
  const standing = cat.action === 'Stand'
  const raised = Math.max(0, cat.carry)
  const extra = Math.max(0, cat.tailRise - (standing ? 21 : 10 + 13 * raised))
  const rise = (standing ? 24.9 : 18.25 + 5.9 * raised) + .5 * extra
  const high = Math.abs(sin(yaw * PI / 180) * sin(pitch * PI / 180))
  const depth = Math.abs(cos(yaw * PI / 180) * sin(pitch * PI / 180))
  const height = Math.abs(cos(pitch * PI / 180))
  const vertical = ((standing ? 52 : 37 + 13 * raised) + extra) * height + (standing ? 58 : 76) * high + 18 * depth + 6
  const bodySize = Math.max(standing ? 74 + Math.max(0, -cat.carry) * 26 : 82, vertical * Math.min(1.78, plate.width / plate.height))
  const [center, size] = ({
    Body: [point(standing ? -1.4 : -6.75, rise), bodySize],
    Portrait: [headPoint(cat, shift(head, 1, 1.45)), 21.5],
    'Right eye': [headPoint(cat, eyeCenter(head, 1)), 5],
    Forepaw: [shift(legs[1]!.foot, .6, .65), 8],
    Hock: [legs[0]!.ankle, 14],
    Tail: [tail[12]!, 32],
    Chest: [shift(rib, -3, -1), 26],
    Pelvis: [cat.hip, 19],
    Flank: [between(rib, cat.hip, .5), 24],
  } as const)[target]
  const aspect = target === 'Body' ? 1.78 : 1.21
  plate.begin(center, yaw * PI / 180, pitch * PI / 180, zoom * Math.min(plate.width, plate.height * aspect) / size)
}

type Leg = Cat['legs'][number]
const down = point(.1, -1)
// Use a common local frame for the pads, toe bones and claws. During
// recovery the plantar surface rotates with the digits, away from the floor.
export function pawPoint(leg: Leg, x: number, y: number, z = 0) {
  const c = cos(leg.roll), s = sin(leg.roll)
  return shift(leg.foot, x * c + y * s, y * c - x * s, z)
}
export function toeAt(leg: Leg, i: number) {
  const u = (i - 1.5) / 1.5
  const x = 1.67 - .44 * u * u
  return pawPoint(leg, x, -.272,
    (leg.front ? 1.15 : 1.04) * u * (1 + .08 * leg.load - .09 * leg.lift))
}

function paw(s: Skin, leg: Leg) {
  const { foot, front, side, load } = leg
  const pad = 0xbb7770, horn = 0xf5e4c9
  const raw = s.color(point(front ? 11 : -14.5, 1, side * 2))
  const far = clamp(-s.plate.facing(point(0, 0, side)))
  const coat = shade(s.study.coat.marking === 'Plain' ? tint(raw, s.study.coat.base, .35) : raw, .95 - .2 * far)
  const local = (x: number, y: number) => pawPoint(leg, x, y)
  const width = (front ? 1.39 : 1.25) + load * .1
  s.oval(local(0, .052), 1.51, 1.07, width, coat, .2, 24, down)
  // A furred instep connects the wrist to the toe knuckles. Rotate the
  // taper with the paw, including in close-ups of a folded wrist.
  s.loft([[between(leg.ankle, foot, .63), 1.04, width * .78],
    [local(.22, .19), 1.01, width * .94], [local(.94, .04), .84, width * .93],
    [local(1.68, -.17), .44, width * .62]], 'path', coat, .24, 16)
  // A broad continuous heel tapering to a narrower leading lobe.
  s.loft([
    [local(-.93, -.68), .02, .06],
    [local(-.81, -.75), .25, width * .52],
    [local(-.58, -.81), .34, width * .67],
    [local(-.23, -.85), .3, width * .64],
    [local(.09, -.81), .34, width * .47],
    [local(.42, -.75), .31, width * .33],
    [local(.56, -.73), .13, .16],
    [local(.62, -.7), 0, 0],
  ], 'x', pad, 0, 22)
  for (let i = 0; i < 4; ++i) {
    const toe = toeAt(leg, i)
    s.oval(toe, .93, .765, .525, coat, .185, 20, down)
    s.oval(shift(toe, .14 * cos(leg.roll) - .575 * sin(leg.roll), -.575 * cos(leg.roll) - .14 * sin(leg.roll)), .47, .303, .34, pad, 0, 22)
    if (s.study.claws) {
      const curve: Ring[] = []
      for (let j = 0; j <= 7; ++j) {
        const t = j / 7, a = (1 - s.study.claws) * 1.94 - 1.38 * t + .33
        const r = (1 - t) * .142
        const root = shift(toe, .34 * cos(leg.roll), .05 - .34 * sin(leg.roll))
        curve.push([shift(root, .97 * t * cos(a * .6 - leg.roll), .8 * t * sin(a * .6 - leg.roll), side * .17 * (1 - s.study.claws)), r, r * .62])
      }
      s.loft(curve, 'path', horn, 0, 7)
    }
  }
  if (front) {
    const wrist = between(leg.ankle, foot, .31)
    s.oval(shift(wrist, -.76, .4), .33, .43, .56, pad)
    s.oval(shift(wrist, .28, .1, -side * .83), .46, .57, .39, coat, .09, 12)
  }
}

export function drawCat(plate: Plate, cat: Cat, study: Study, view: Camera) {
  camera(plate, cat, view)
  const s = new Skin(plate, study)
  const { head, tail, legs, travel } = cat
  if (view.pitch > 0 && (view.target === 'Body' || view.target === 'Hock')) {
    plate.shadow(point(0, 0), 31, 21, .66)
    for (const l of legs) {
      plate.shadow(point(l.foot.x + .4, 0, l.foot.z), 4.91, 5.44, .74 - l.lift * .61)
      plate.shadow(point(l.foot.x + .61, 0, l.foot.z), 2.71, 2.76, .95 - l.lift * .93)
    }
    if (study.view !== 'Coat') for (let i = -14; i <= 14; ++i) {
      const x = i * 5 - travel % 5
      s.stroke(point(x, 0, -6), point(x, 0, 6), 0x45575b, 1, .48)
    }
  }
  if (study.view === 'Rig') {
    skeleton(s, cat, toeAt)
    for (const leg of legs) {
      if (leg.planted) s.oval(shift(leg.foot, .5, -1.09), 1.62, .054, 1.24, 0xe7ad58, 0, 12)
    }
  } else {
    const rings: Ring[] = tail.map((p, i) => {
      const r = i === 22 ? 0 : i === 21 ? .98 : 1.78 - .029 * i
      return [p, r, r]
    })
    if (view.target !== 'Portrait' && view.target !== 'Right eye') {
      s.loft(rings, 'path', (u, a) => s.color(point(-18 - u * 28, 22, sin(a))), .73, 16)
    }
    torso(s, cat)
    for (const leg of legs) paw(s, leg)
    const face = new Skin(plate, study)
    plate.headFrame = cat
    portrait(face, head)
    face.finish()
    plate.headFrame = undefined
  }
  s.finish()
  if (study.view === 'Rig' || study.view === 'Clay' || study.view === 'Coat') {
    plate.contactShade(study.view === 'Rig' ? .56 : .29)
  }
  plate.finish(view.pixel)
}
