import { blinkAt, point, shift, between } from '@waterfallsim/studio/scene/felis/pose'
import { drinkPose, type Drinking } from '@waterfallsim/studio/scene/felis/drink'
import { coats, tint } from '@waterfallsim/studio/scene/felis/coat'
import { Plate } from '@waterfallsim/studio/ui/felis/plate'
import { Skin, type Ring, type Study } from '@waterfallsim/studio/ui/felis/skin'
import { drawCat, home } from '@waterfallsim/studio/ui/felis/specimen'

// The tongue joins the face in world coordinates, sharing the depth
// buffer with the jaw and whiskers. The curled end grazes the surface.
export function lap(s: Skin, f: Drinking) {
  const { mouth, tip, column, extend, waterLevel } = f
  if (extend <= 0) return
  const root = shift(mouth, -.18, .31)
  const rings: Ring[] = []
  for (let i = 0; i <= 14; ++i) {
    const u = i / 14
    const p = between(root, tip, u)
    p.x += .39 * extend * Math.sin(Math.PI * u)
    const width = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - .76) / .24) ** 2))
    rings.push([p, .177 * extend * width, .65 * Math.sqrt(extend) * width])
  }
  s.loft(rings, 'path', (u, a) => tint(0x9a3644, 0xff9195,
    (.27 + .66 * u) * (1 - .21 * Math.cos(9 * a) ** 8)), 0, 20)
  if (column > 0 && tip.y > waterLevel) {
    const liquid: Ring[] = []
    for (let i = 0; i <= 10; ++i) {
      const u = i / 10, r = (.073 + (.25 - .14 * u) * (2 * u - 1) ** 2) * column
      liquid.push([point(tip.x + .56 * (1 - u) ** 1.5 * (1 - extend),
        waterLevel + (tip.y - waterLevel) * u, tip.z), r, r])
    }
    s.loft(liquid, 'y', (_, a) => tint(0x0d303b, 0xc5eef1, .09 + .88 * Math.cos(a + .32) ** 12), 0, 14)
  }
}

function appearance(f: Drinking): Study {
  const { cat } = f
  return {
    view: 'Coat', coat: coats[36]!, time: cat.time, wind: .08, length: .87, wet: 0, light: .8,
    claws: 0, close: Math.max(blinkAt(cat.time), f.squint), jaw: f.jaw, water: f.waterLevel, gaze: -.12, eyes: 0xabbd67,
  }
}

// The cameras move relative to the rig. World-space terrain uses the
// same travel distance and projection, including the stationary hold.
export function bankCamera(f: Drinking, close: boolean) {
  const { cat } = f
  const center = close ? point(22.4, 5.2, 1.4) : point(4.4 - .162 * cat.travel, 16.3 - .076 * cat.travel)
  const width = close ? 30 : 107
  return { center, width, yaw: close ? 24 : 8, pitch: close ? 5 : 8 }
}

export function drawDrink(plate: Plate, time: number, close = false, f = drinkPose(time), study = appearance(f),
  camera = bankCamera(f, close)) {
  const { cat } = f
  const { center, width, yaw, pitch } = camera
  drawCat(plate, cat, study, { ...home, yaw, pitch, frame: { center, width } })
  lap(new Skin(plate, study), f)
  return { ...f, center, width, yaw, pitch }
}

// Re-solve one instant from any direction without touching either movie.
// The guides mark the contact plane and stream height in the actor frame.
export function inspectDrink(time: number, yaw: number, pitch: number, view: Study['view'],
  focus: 'Body' | 'Mouth' | 'Forepaw' | 'Hind paw', width: number) {
  const plate = new Plate(width, width * 9 / 16)
  const f = drinkPose(time)
  const { cat, edge, waterLevel } = f
  const study = appearance(f)
  study.view = view
  const target = focus === 'Mouth' ? 'Body' : focus
  const frame = focus === 'Mouth' ? { center: shift(f.mouth, -1, 2.5), width: 24 }
    : focus === 'Body' ? { center: point(-6.4, 15.5), width: 94 + 46 * Math.abs(Math.sin(pitch * Math.PI / 180)) }
    : undefined
  const camera = { ...home, target, yaw, pitch, ...(frame && { frame }) } as const
  drawCat(plate, cat, study, camera)
  const s = new Skin(plate, study)
  if (view !== 'Rig') lap(s, f)
  if (target === 'Body') {
    for (let z = -10; z <= 10; z += 5) {
      s.stroke(point(-38, 0, z), point(Math.min(edge, 38), 0, z), 0x9dafa5, 1, .34)
      if (edge < 38) s.stroke(point(edge, waterLevel, z), point(38, waterLevel, z), 0x6bdce6, 1, .65)
    }
    if (edge < 38) s.stroke(point(edge, 0, -10), point(edge, 0, 10), 0xe5ca8e, 1.7, .9)
  }
  return plate.pixels
}
