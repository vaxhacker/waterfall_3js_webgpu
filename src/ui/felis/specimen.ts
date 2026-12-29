import { tint } from '@waterfallsim/studio/scene/felis/coat'
import { paw, pawPoint, toeAt } from '@waterfallsim/studio/ui/felis/paws'
export { pawPoint, toeAt } from '@waterfallsim/studio/ui/felis/paws'
import { between, headPoint, point, shift, type Cat, type Point } from '@waterfallsim/studio/scene/felis/pose'
import { torso } from '@waterfallsim/studio/ui/felis/torso'
import { skeleton } from '@waterfallsim/studio/ui/felis/skeleton'
import { eyeCenter, portrait } from '@waterfallsim/studio/ui/felis/portrait'
import type { Plate } from '@waterfallsim/studio/ui/felis/plate'
import { Skin, type Ring, type Study } from '@waterfallsim/studio/ui/felis/skin'

export const targets = ['Body', 'Portrait', 'Right eye', 'Forepaw', 'Hock', 'Tail', 'Flank', 'Chest', 'Pelvis', 'Sole', 'Hind paw', 'Whiskers', 'Fur'] as const
export type Target = (typeof targets)[number]
export interface Camera {
  target: Target
  yaw: number
  pitch: number
  zoom: number
  pixel: boolean
  frame?: { center: Point, width: number }
}
export const home: Camera = { target: 'Body', yaw: 23, pitch: 6, zoom: 1, pixel: false }
const { sin, cos, PI } = Math
function camera(plate: Plate, cat: Cat, { target, yaw, pitch, zoom, frame }: Camera) {
  if (frame) {
    plate.begin(frame.center, yaw * PI / 180, pitch * PI / 180, plate.width / frame.width)
    return
  }
  const { head, legs, tail, rib } = cat
  // Keep a stable framing through a complete stride. A standing animal
  // carries its tail upright, and at high pitch length can span the short axis.
  const standing = cat.action === 'Stand'
  const low = cat.action === 'Fold' || cat.action === 'Reach'
  const raised = Math.max(0, cat.carry)
  const extra = Math.max(0, cat.tailRise - (standing ? 21 : 10 + 13 * raised))
  const rise = (standing ? 24.9 : 18.25 + 5.9 * raised) + .5 * extra
  const high = Math.abs(sin(yaw * PI / 180) * sin(pitch * PI / 180))
  const depth = Math.abs(cos(yaw * PI / 180) * sin(pitch * PI / 180))
  const height = Math.abs(cos(pitch * PI / 180))
  const vertical = ((standing ? 52 : 37 + 13 * raised) + extra) * height + (standing ? 58 : 76) * high + 18 * depth + 6
  const bodySize = Math.max(standing ? 74 + Math.max(0, -cat.carry) * 26 : 82, vertical * Math.min(1.78, plate.width / plate.height))
  const [center, size] = ({
    Body: [point(standing ? -1.4 : -6.75, low ? (cat.action === 'Fold' ? 10.2 : 15.7) : rise), bodySize],
    Portrait: [headPoint(cat, shift(head, 1, 1.45)), 21.5],
    'Right eye': [headPoint(cat, eyeCenter(head, 1)), 5],
    Forepaw: [pawPoint(legs[1]!, .6, .59), 6.9],
    Sole: [pawPoint(legs[1]!, .45, -.44), 5.62],
    'Hind paw': [pawPoint(legs[0]!, .42, .65), 6.64],
    Whiskers: [headPoint(cat, shift(head, 3.82, -1.44, 3.52)), 14.7],
    Fur: [shift(between(rib, cat.hip, .43), 0, .5, 5.17), 6.54],
    Hock: [legs[0]!.ankle, 14],
    Tail: [tail[12] ?? tail[1] ?? cat.hip, tail.length > 12 ? 52 : 21],
    Chest: [shift(rib, -3, -1), 26],
    Pelvis: [cat.hip, 19],
    Flank: [between(rib, cat.hip, .5), 24],
  } as const)[target]
  const aspect = target === 'Body' ? 1.78 : 1.21
  // At the frontal meridian the plantar normal follows the full roll
  // of the toes. Keep the sole facing the observer through recovery.
  const orbit = yaw * PI / 180
  const follow = target === 'Sole' ? legs[1]!.roll * sin(orbit) : 0
  plate.begin(center, orbit, pitch * PI / 180 - follow, zoom * Math.min(plate.width, plate.height * aspect) / size)
}

export function drawCat(plate: Plate, cat: Cat, study: Study, view: Camera) {
  camera(plate, cat, view)
  const s = new Skin(plate, study)
  const { head, tail, legs, travel } = cat
  if (cat.action !== 'Cradle' && view.pitch > 0 && (view.target === 'Body' || view.target === 'Hock')) {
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
      const brush = study.view === 'Coat' ? 1 + .62 * Math.max(0, study.length - 1.12) : 1
      const end = tail.length - 1
      const r = (i === end ? 0 : i === end - 1 ? .98 : 1.78 - .029 * i) * brush
      return [p, r, r]
    })
    // Close inspection still uses the same occluding bone and skin
    // surfaces. Embed the tail base so a grazing angle sees no open ring.
    if (tail.length > 1 && view.target !== 'Portrait' && view.target !== 'Right eye') {
      rings.unshift([between(cat.hip, tail[0]!, .62), 1.91, 1.91])
      const plume = study.coat.pattern === 'Point' ? Math.max(0, study.length - 1.22) : 0
      s.loft(rings, 'path', (u, a) => tint(s.color(point(-18 - u * 28 * ((tail.length - 1) / 22), 22, sin(a))),
        0xb1a9a3, plume * .94), .73 + .45 * plume, 16)
    }
    // Keep the toe mound and wrist on one surface at body scale.
    // Reserve separate cushions for the paw studies and underside.
    const detailed = view.target === 'Forepaw' || view.target === 'Sole' ||
      view.target === 'Hind paw' || view.target === 'Hock' || view.pitch < -22
    torso(s, cat, detailed)
    for (const leg of legs) paw(s, leg, detailed)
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
