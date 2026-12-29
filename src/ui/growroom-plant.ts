import type { Settings } from '@waterfallsim/studio/scene/settings'
import { hempShapes } from '@waterfallsim/studio/graphics/hemp'
import { bractStamps, colaPlan, paintCola } from '@waterfallsim/studio/ui/growroom-cola'
import { clamp, css, mix, plantInk, smooth } from '@waterfallsim/studio/ui/growroom-ink'
import { add, fanBlades, paintBlade, sequence, turn, unit, type Brush, type Vec } from '@waterfallsim/studio/ui/growroom-leaf'

/** The outline of each form. Classic fans have no entry in the renderer's table. */
export const plantShape = (form: Settings['hempForm']) => form === 'Classic fans'
  ? { height: 1.5, scatter: 0.6, start: 0.16, reach: 0.3, branches: 9, crown: 0.62, width: 0.032, length: 0.33, flower: 0, radius: 0 }
  : hempShapes[form]

interface Stamp { image: OffscreenCanvas; /** The petiole's end inside the image, 0 to 1. */ foot: readonly [number, number]; size: number }

/** A picture and its shaded twin. Shade is a glaze, so nothing is drawn twice. */
function* stamps(size: number, foot: readonly [number, number], draw: (c: OffscreenCanvasRenderingContext2D) => Iterable<void>) {
  const image = new OffscreenCanvas(size, size), shaded = new OffscreenCanvas(size, size)
  const c = image.getContext('2d'), d = shaded.getContext('2d')
  if (c && d) {
    yield* draw(c)
    d.drawImage(image, 0, 0)
    d.globalCompositeOperation = 'source-atop'
    d.fillStyle = 'rgba(4,34,30,.52)'
    d.fillRect(0, 0, size, size)
  }
  const pair: readonly [Stamp, Stamp] = [{ image: shaded, foot, size }, { image, foot, size }]
  return (light: number) => pair[light > 0.55 ? 1 : 0]
}

// How a leaf hangs: along the midrib, the upper face, droop, leaflets, foot.
const poses = [
  { along: [0.18, 0.72, 0.66], face: [0, -0.62, 0.78], droop: 0.16, count: 7, foot: [0.46, 0.66] },
  { along: [0.9, 0.3, 0.3], face: [-0.24, 0.72, 0.64], droop: 0.44, count: 7, foot: [0.28, 0.5] },
  { along: [0.1, 0.95, 0.28], face: [0.05, -0.28, 0.95], droop: 0.05, count: 5, foot: [0.5, 0.86] },
] as const

export interface PlantLook {
  leaf: (pose: number, light: number) => Stamp
  cola: (light: number) => Stamp | undefined
  stem: (light: number) => string
}

/** Paint the few pictures that every plant in the bank is made from. */
export function* plantLook(s: Settings, pixels: number): Generator<void, PlantLook> {
  const ink = plantInk(s), shape = plantShape(s.hempForm)
  const width = clamp(shape.width / shape.length * 0.98 * s.hempWidth, 0.05, 0.2)
  const leaves: ((light: number) => Stamp)[] = []
  for (const { along, face, droop, count, foot } of poses) {
    const size = Math.ceil(pixels * 1.05), scale = size * 0.5
    leaves.push(yield* stamps(size, foot, function* (c) {
      const project = ([x, y]: Vec) => [size * foot[0] + x * scale, size * foot[1] - y * scale] as const
      for (const blade of fanBlades({ root: [0, 0, 0], along: unit(along), face: unit(face), size: 1, width, droop, count })) {
        paintBlade(c, blade, { tone: ink.leaf, detail: pixels > 60 ? 0.5 : 0.22, scale }, project)
        yield
      }
    }))
  }
  const fullness = s.hempFlower / 100
  let cola: PlantLook['cola'] = () => undefined
  if (shape.flower && s.hempFlower) {
    const radius = shape.radius / shape.flower * mix(0.55, 1.06, fullness)
    const plan = colaPlan({ height: 1, radius, fullness: fullness * 0.8, seed: 7, detail: 0 })
    const size = Math.ceil(pixels * 1.15), scale = size * mix(0.4, 0.74, fullness)
    cola = yield* stamps(size, [0.5, 0.9], c => paintCola(c, plan, ink, bractStamps(ink, Math.max(20, Math.round(pixels * 0.24))), scale,
      ([x, y, z]) => [size * 0.5 + x * scale, size * 0.9 - (y - z * 0.14) * scale]))
  }
  return { leaf: (pose, light) => leaves[pose % poses.length]!(light), cola, stem: light => css(ink.leaf(mix(0.2, 0.62, light))) }
}

/** Draw one whole plant in a box `high` pixels tall, back branches first. */
function paintPlant(c: Brush, x: number, y: number, height: number, leaf: number, seed: number, look: PlantLook, form: Settings['hempForm']) {
  const shape = plantShape(form), rand = sequence(seed), lean = (rand() - 0.5) * 0.12
  const tiers = Math.round(clamp(shape.branches + 4 + height / leaf * 0.7, 6, 13))
  const axis = (t: number): Vec => [height * (lean * t + 0.018 * Math.sin(t * 7 + seed)), height * t, 0]
  const place = (at: Vec) => [x + at[0], y - at[1] + at[2] * 0.16] as const
  interface Piece { z: number; draw: () => void }
  const pieces: Piece[] = []
  const put = (image: Stamp | undefined, at: Vec, size: number, angle: number, flip: boolean, z: number) => {
    if (image) pieces.push({ z, draw() {
      const [px, py] = place(at), scale = size / image.size, cos = Math.cos(angle) * scale, sin = Math.sin(angle) * scale
      c.setTransform(flip ? -cos : cos, flip ? -sin : sin, -sin, cos, px, py)
      c.drawImage(image.image, -image.foot[0] * image.size, -image.foot[1] * image.size)
    } })
  }
  const line = (from: Vec, middle: Vec, to: Vec, width: number, tone: number, z: number) => pieces.push({ z, draw() {
    c.resetTransform()
    c.beginPath()
    c.moveTo(...place(from))
    c.quadraticCurveTo(...place(middle), ...place(to))
    c.lineWidth = width
    c.strokeStyle = look.stem(tone)
    c.stroke()
  } })
  c.lineCap = 'round'
  const thick = Math.max(1, height * 0.017), low = Math.min(0.26, shape.start * 0.6)
  for (let i = 0; i < tiers; i++) {
    const t = mix(low, 0.95, i / (tiers - 1))
    // Pairs of shoots face each other and turn a quarter at every node.
    const spin = i * (turn / 4) + seed + rand() * 0.6
    const wide = height * shape.reach * mix(1.15, 0.16, smooth(0, 1, t ** (1 / shape.crown))) * mix(0.6, 1, smooth(low, low + 0.2, t))
    for (const side of [0, 1]) {
      const angle = spin + side * turn / 2 + (rand() - 0.5) * 0.5
      const away: Vec = [Math.cos(angle), 0, Math.sin(angle)]
      const reach = wide * (0.8 + rand() * 0.4), climb = mix(0.75, 1.3, t)
      const from = axis(t), along = (k: number, lift = 1) => add(from, [away[0], climb * lift, away[2] * 0.8], reach * k)
      const near = away[2] > -0.1, tone = near ? 0.8 : 0.3, z = away[2] * reach, flip = away[0] < 0
      line(from, along(0.55, 0.3), along(1), thick * mix(0.7, 0.35, t), tone * 0.8, z - 0.2)
      const size = leaf * 2 * mix(1.02, 0.52, t ** 1.4) * (0.82 + 0.36 * rand()), face = Math.abs(away[2]) > 0.72
      const tilt = () => (rand() - 0.5) * 0.7 + (flip ? -0.1 : 0.1)
      // The fan leaf of the node, then two smaller ones out along the shoot.
      if (t < 0.7) put(look.leaf(face ? 0 : 1, tone), add(from, [away[0], -0.1, away[2]], leaf * 0.45), size * 1.12, tilt() + (flip ? -0.25 : 0.25), flip, z - 0.1)
      put(look.leaf(face ? 0 : 1, tone), along(0.7, 0.6), size, tilt(), flip, z)
      put(look.leaf(face ? 1 : 0, tone), along(0.96, 0.92), size * 0.8, tilt(), rand() < 0.5, z + 0.1)
      const cola = look.cola(tone)
      if (cola && t > 0.26 && t < 0.84) put(cola, add(along(1), [0, -0.25, 0], height * shape.flower), height * shape.flower * mix(1.2, 1.5, t), away[0] * 0.2, flip, z + 0.3)
      else if (i % 2 === side) put(look.leaf(2, tone), along(1), size * 0.7, away[0] * 0.5, flip, z + 0.2)
    }
  }
  line([0, 0, 0], axis(0.5), axis(1), thick, 0.7, 0)
  for (const k of [-1, 1, 0]) put(look.leaf(2, 1), add(axis(0.94), [k * 0.02, 0, 0], height), leaf * 1.3, k * 0.6, k < 0, height + k * k)
  put(look.cola(1), add(axis(1), [0, -0.1, 0], height * shape.flower), height * shape.flower * 1.75, lean, false, height * 2)
  pieces.sort((a, b) => a.z - b.z)
  for (const piece of pieces) piece.draw()
}

export interface PlantPicture {
  image: OffscreenCanvas
  /** Pixels from the top edge to the soil, and along the stem. */
  foot: number
  stem: number
}
const kinds = 5
/** Five different plants of one look. The bank repeats them at every distance. */
export function* plantPictures(s: Settings, look: PlantLook, pixels: number): Generator<void, readonly PlantPicture[]> {
  const { reach, flower } = plantShape(s.hempForm)
  const leaf = 0.19 * s.hempLeaf ** 0.8, over = 1.06 + Math.max(flower * 1.4, leaf * 0.7)
  const high = Math.ceil(pixels * (over + 0.05)), wide = Math.ceil(pixels * 2 * (reach * 1.5 + leaf * 1.1))
  const pictures: PlantPicture[] = []
  for (let seed = 0; seed < kinds; seed++) {
    const image = new OffscreenCanvas(wide, high), c = image.getContext('2d')
    if (c) paintPlant(c, wide / 2, pixels * over, pixels, pixels * leaf, seed + 2, look, s.hempForm)
    pictures.push({ image, foot: pixels * over, stem: pixels })
    yield
  }
  return pictures
}
