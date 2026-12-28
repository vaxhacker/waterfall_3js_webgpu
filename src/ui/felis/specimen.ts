import { between, point, shift, sides, type Cat, type Point } from '../../sim/felis/pose'
import { eyeCenter, portrait } from './portrait'
import type { Plate } from './plate'
import { Skin, type Ring, type Study } from './skin'

export const targets = ['Body', 'Portrait', 'Right eye', 'Forepaw', 'Hock', 'Tail', 'Flank'] as const
export type Target = (typeof targets)[number]
export interface Camera {
  target: Target
  yaw: number
  pitch: number
  zoom: number
  pixel: boolean
}
export const home: Camera = { target: 'Body', yaw: 28, pitch: 9, zoom: 1, pixel: false }
const { sin, cos, PI } = Math
function camera(plate: Plate, cat: Cat, { target, yaw, pitch, zoom }: Camera) {
  const { head, legs, tail, rib } = cat
  const [center, size] = ({
    Body: [point(-8.5, 17), 84],
    Portrait: [shift(head, 1, 1.8), 19],
    'Right eye': [eyeCenter(head, 1), 4.2],
    Forepaw: [shift(legs[1]!.foot, .6, .65), 8],
    Hock: [legs[0]!.ankle, 14],
    Tail: [tail[12]!, 32],
    Flank: [between(rib, cat.hip, .5), 24],
  } as const)[target]
  const aspect = target === 'Body' ? 1.78 : 1.21
  plate.begin(center, yaw * PI / 180, pitch * PI / 180, zoom * Math.min(plate.width, plate.height * aspect) / size)
}

type Leg = Cat['legs'][number]
const down = point(.1, -1)
function toeAt(leg: Leg, i: number) {
  const u = (i - 1.5) / 1.5
  return shift(leg.foot, 1.58 - .43 * u * u, -.31 - .49 * leg.lift, (leg.front ? 1.1 : 1.01) * u * (1 + .08 * leg.load))
}

function paw(s: Skin, leg: Leg) {
  const { foot, front, side, load } = leg
  const pad = 0x9e635d, horn = 0xf5e4c9
  const coat = s.color(point(front ? 11 : -14.5, 1, side * 2))
  const width = (front ? 1.39 : 1.25) + load * .1
  s.oval(foot, 1.42, .95, width, coat, .075, 18, down)
  // A single broad pad with a narrowed leading lobe and three heel lobes.
  s.loft([
    [shift(foot, -.93, -.68), .02, .06],
    [shift(foot, -.81, -.75), .25, width * .52],
    [shift(foot, -.58, -.81), .34, width * .67],
    [shift(foot, -.23, -.85), .3, width * .64],
    [shift(foot, .09, -.81), .34, width * .47],
    [shift(foot, .42, -.75), .31, width * .33],
    [shift(foot, .56, -.73), .13, .16],
    [shift(foot, .62, -.7), 0, 0],
  ], 'x', pad, 0, 22)
  for (let i = 0; i < 4; ++i) {
    const toe = toeAt(leg, i)
    s.oval(toe, .81, .7, .461, coat, .065, 14, down)
    s.oval(shift(toe, .13, -.57), .45, .27, .31, pad, 0, 10)
    if (s.study.claws) {
      const curve: Ring[] = []
      for (let j = 0; j <= 7; ++j) {
        const t = j / 7, a = (1 - s.study.claws) * 1.94 - 1.38 * t + .33
        const r = (1 - t) * .142
        const root = shift(toe, .34, .05)
        curve.push([shift(root, .97 * t * cos(a * .6), .8 * t * sin(a * .6), side * .17 * (1 - s.study.claws)), r, r * .62])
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

function limb(s: Skin, leg: Leg) {
  const { front, side, blade, socket, joint, ankle, foot } = leg
  const top = front ? blade : shift(socket, 0, 4)
  const tonal = (u: number, a: number) =>
    s.color(point((front ? 11 : -14) + cos(a), 26 - u * 25, side * 2.8 + sin(a)))
  const mass = front ? 2.99 : 4.03
  const cap = between(top, joint, .43)
  const x = front ? 10 : -13
  const capPaint = (_u: number, _a: number, p: Point) =>
    s.color(point(x + p.x - cap.x, 20 + p.y - cap.y, p.z - cap.z + 3 * side))
  s.oval(cap, mass, front ? 4.88 : 5.79, front ? 2.04 : 2.55, capPaint, .41, 38, down)
  s.loft([
    [top, .1, .12], [between(top, socket, .24), mass * .51, 1.12],
    [between(top, socket, .67), mass * .75, 1.68],
    [socket, mass * .87, 1.94], [between(socket, joint, .43), mass * .82, 1.95],
    [between(socket, joint, .72), mass * .72, 1.82], [between(socket, joint, .86), 1.92, 1.54],
    [joint, 1.8, 1.44], [between(joint, ankle, .16), 1.73, 1.36],
    [between(joint, ankle, .59), 1.28, 1.08], [between(joint, ankle, .88), 1.06, .96],
    [ankle, 1.02, .94], [between(ankle, foot, .17), .99, .95], [between(ankle, foot, .5), 1.05, .98],
    [foot, 1.18, 1.17], [shift(foot, 0, -.6), .34, .42],
  ], 'path', tonal, .24, 20, down)
  if (!front) s.oval(shift(ankle, -.69, .29), .72, .92, .77, tonal, .17, 12, down)
  paw(s, leg)
}

function rig(s: Skin, cat: Cat) {
  const { rib, hip, head, tail, legs } = cat
  const bone = (a: Point, b: Point, c: number, width = .39) => {
    s.loft([[a, width, width], [between(a, b, .32), width * .58, width * .58],
      [between(a, b, .86), width * .8, width * .8], [b, width, width]], 'path', c, 0, 9)
    s.oval(a, width, width, width, c, 0, 8)
  }
  const iv = 0xf7d7a6, spine = shift(rib, -.6, 4.7), pelvis = shift(hip, 0, 2.5)
  for (const [a, b, count] of [[pelvis, spine, 20], [spine, head, 7]] as const) {
    for (let i = 0; i < count; ++i) bone(between(a, b, i / count), between(a, b, (i + .91) / count), iv, .55)
  }
  for (let i = 0; i < 3; ++i) bone(between(pelvis, tail[0]!, i / 3), between(pelvis, tail[0]!, (i + 1) / 3), iv, .64)
  bone(shift(spine, 1, -9.8), shift(spine, -8, -9.6), iv, .31)
  for (let i = 1; i < tail.length; ++i) bone(tail[i - 1]!, tail[i]!, iv, .46 - i * .014)
  s.oval(head, 3.93, 3.14, 3.25, 0xd0bda1)
  s.oval(shift(head, 3, -1.61), 2.3, 1.03, 1.81, iv)
  for (const side of sides) {
    s.oval(eyeCenter(head, side), 1, 1, 1, 0x435764)
    for (let i = 0; i < 13; ++i) {
      const root = shift(spine, 2 - i * 1.02, 0)
      let a = root
      for (let j = 1; j <= 8; ++j) {
        const t = j / 8 * (1 - .046 * Math.max(0, i - 7))
        const b = shift(root, -2 * t, -9.8 * t, side * (4.45 - i * .06) * sin(t * PI))
        s.stroke(a, b, 0xb69c7f, Math.max(1, .16 * s.plate.scale))
        a = b
      }
    }
  }
  for (const leg of legs) {
    const { blade, socket, front, ankle, joint, foot, side } = leg
    const c = side > 0 ? 0x9be9d2 : 0x7198ad
    if (front) {
      const a = s.plate.project(shift(blade, -1.84, -.56), c)
      const b = s.plate.project(shift(blade, 1.34, .09), c)
      s.plate.triangle(a, b, s.plate.project(socket, 0x437e7d))
    }
    bone(front ? blade : pelvis, socket, c, .69)
    bone(socket, joint, c, .51)
    bone(joint, ankle, c, .43)
    bone(ankle, foot, c)
    for (let i = 0; i < 4; ++i) bone(foot, shift(toeAt(leg, i), .47, -.36), c, .18)
    s.oval(shift(foot, .5, -1.05), 1.67, .13, 1.32, leg.planted ? 0xf7b456 : 0x6a8797)
  }
}

export function drawCat(plate: Plate, cat: Cat, study: Study, view: Camera) {
  camera(plate, cat, view)
  const s = new Skin(plate, study)
  const { hip, rib, breath, head, tail, legs, travel } = cat
  if (view.pitch > 0 && (view.target === 'Body' || view.target === 'Hock')) {
    plate.shadow(point(0, 0), 29, 13, .6)
    for (const l of legs) plate.shadow(point(l.foot.x + .4, 0, l.foot.z), 3.6, 2.55, .85 - l.lift * .7)
    for (let i = -14; i <= 14; ++i) {
      const x = i * 5 - travel % 5
      s.stroke(point(x, 0, -6), point(x, 0, 6), 0x45575b, 1, .48)
    }
  }
  if (study.view === 'Rig') rig(s, cat)
  else {
    const rings: Ring[] = tail.map((p, i) => {
      const r = i === 22 ? 0 : i === 21 ? .73 : 1.66 - .032 * i
      return [p, r, r]
    })
    s.loft(rings, 'path', (u, a) => s.color(point(-18 - u * 28, 22, sin(a))), .73, 16)
    const mid = between(hip, rib, .5)
    const body: Ring[] = [
      [shift(hip, -5.9, .1), 0, 0], [shift(hip, -5, .2), 3.3, 3.4],
      [shift(hip, -2.6, -.2), 5.1, 4.85], [shift(hip, 0, -.53), 5.73, 5.31],
      [shift(hip, 3.3, -.76), 5.88, 5.06], [shift(hip, 6.7, -.91), 5.65, 4.73],
      [shift(mid, 0, -.98), 5.97, 4.88], [shift(rib, -6.5, -.93), 6.36, 5.3],
      [shift(rib, -3.25, -.77), 6.7 + breath, 5.67 + breath], [shift(rib, 0, -.6), 6.65 + breath, 5.42 + breath],
      [shift(rib, 3, -.39), 6.41, 5.1], [shift(rib, 5.47, .07), 5.44, 4.19],
      [between(rib, head, .56), 4.31, 3.99], [between(rib, head, .74), 3.87, 3.66],
      [between(rib, head, .9), 3.18, 3.16], [head, .4, .4],
    ]
    // Resolve each mackerel stripe across several rings in material space.
    const surface: Ring[] = []
    const rest = [-18.9, -18, -15.6, -13, -9.7, -6.3, -3, .5, 3.75, 7, 10, 12.47, 14.6, 17, 19.2, 20.6]
    const steps = 7
    for (let i = 1; i < body.length; ++i) {
      const [a, r, w] = body[i - 1]!, [b, t, d] = body[i]!
      for (let k = 0; k < steps; ++k) {
        const f = k / steps
        surface.push([between(a, b, f), r + (t - r) * f, w + (d - w) * f])
      }
    }
    surface.push(body[body.length - 1]!)
    s.loft(surface, 'x', (u, a) => {
      const position = u * (rest.length - 1), i = Math.min(Math.floor(position), rest.length - 2)
      const x = rest[i]! + (rest[i + 1]! - rest[i]!) * (position - i)
      return s.color(point(x, 20 + cos(a) * 6.3, 5 * sin(a)))
    }, .77, 36)
    for (const leg of legs) limb(s, leg)
    portrait(s, head)
  }
  s.finish()
  plate.finish(view.pixel)
}
