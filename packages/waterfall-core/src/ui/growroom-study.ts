import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bractStamps, colaPlan, paintCola } from '@waterfallsim/studio/ui/growroom-cola'
import { clamp, css, mix, plantInk, smooth } from '@waterfallsim/studio/ui/growroom-ink'
import { add, fanBlades, paintBlade, sequence, turn, unit, type Brush, type Vec } from '@waterfallsim/studio/ui/growroom-leaf'
import { plantShape } from '@waterfallsim/studio/ui/growroom-plant'

/** The soil in the clay pot, as a share of the height of the study. */
const soil = 0.185

interface Limb { z: number; draw: () => void }

/** The size of a flower on the bench. Closed flowers are small, never absent at once. */
export function benchCola(s: Settings) {
  const { flower, radius } = plantShape(s.hempForm)
  if (!flower || !s.hempFlower) return
  const open = s.hempFlower / 100, ripe = smooth(0, 0.3, open)
  const height = (0.25 + flower * 1.05) * mix(0.34, 1, ripe) * mix(0.86, 1.06, open)
  return { height, radius: Math.min(0.17, height * radius / flower * 0.9) * mix(0.62, 1.04, open), fullness: open }
}

/** One potted plant close up: stem, fan leaves and the flower on top. */
export function* paintStudy(c: Brush, width: number, height: number, s: Settings) {
  const ink = plantInk(s), shape = plantShape(s.hempForm), cola = benchCola(s), rand = sequence(12)
  // The plant is one unit high. A narrow study keeps its widest leaves inside.
  const axis = width * 0.5, foot = height * (1 - soil), scale = Math.min(foot, width)
  const project = ([x, y, z]: Vec) => [axis + x * scale, foot - (y - z * 0.17) * scale] as const
  const crown = cola ? 0.94 - cola.height : 0.8
  const limbs: Limb[] = []
  const stem = (at: Vec, to: Vec, wide: number, z: number, light: number) => limbs.push({ z, draw() {
    const [x0, y0] = project(at), [x1, y1] = project(to), across = unit([y0 - y1, x1 - x0, 0])
    const half = wide * scale / 2, [dx, dy] = [across[0] * half, across[1] * half]
    const paint = (from: number, end: number, fill: string | CanvasGradient) => {
      c.beginPath()
      c.moveTo(x0 + dx * from, y0 + dy * from)
      c.lineTo(x1 + dx * from * 0.78, y1 + dy * from * 0.78)
      c.lineTo(x1 + dx * end * 0.78, y1 + dy * end * 0.78)
      c.lineTo(x0 + dx * end, y0 + dy * end)
      c.fillStyle = fill
      c.fill()
    }
    const round = c.createLinearGradient(x0 - dx, y0 - dy, x0 + dx, y0 + dy)
    round.addColorStop(0, css(ink.leaf(light * 0.72)))
    round.addColorStop(0.3, css(ink.leaf(Math.min(1, light * 1.1))))
    round.addColorStop(1, css(ink.leaf(light * 0.16)))
    paint(-1, 1, round)
    // Bast fibers run the length of the stalk. Their contrast is its own setting.
    for (let i = 0; i < 9; i++) {
      const k = -0.86 + i * 0.2, edge = 1 - Math.abs(k + 0.2) * 0.75
      paint(k, k + 0.075, `rgba(255,250,214,${(clamp(s.hempFiber * 0.42) * edge).toFixed(3)})`)
      paint(k + 0.1, k + 0.16, `rgba(16,44,20,${(clamp(s.hempFiber * 0.4) * edge).toFixed(3)})`)
    }
  } })
  const fan = (root: Vec, away: Vec, size: number, count: number, droop: number, z: number, tilt: number, shade = 1) => {
    const width = clamp(shape.width / shape.length * 0.98 * s.hempWidth, 0.045, 0.21)
    const along = unit([away[0], tilt, away[2]]), face = unit([-along[0] * along[1] * 0.8, 1 - along[1] ** 2 * 0.7, 0.72 - along[2] * along[1]])
    const blades = fanBlades({ root, along, face, size, width, droop, count })
    limbs.push({ z, draw() {
      for (const blade of blades) paintBlade(c, blade, { tone: light => ink.leaf(light * shade), detail: 1, scale }, project)
    } })
  }
  const spread = Math.sqrt(s.hempLeaf) * 0.88
  const nodes = [0.13, 0.27, 0.41, 0.56].filter(at => at < crown - 0.04)
  // Opposite pairs, a quarter turn apart. Their petioles lift the leaves clear.
  for (const [i, at] of nodes.entries()) for (const side of [0, 1]) {
    const angle = i * (turn / 4) + side * (turn / 2) + 0.36 + (rand() - 0.5) * 0.3
    const away: Vec = [Math.cos(angle), 0, Math.sin(angle)], near = away[2] > 0
    const size = spread * mix(0.4, 0.25, i / 3) * (near && Math.abs(away[0]) < 0.6 ? 0.78 : 1)
    const root: Vec = [0, at, 0], tip = add(root, [away[0], 0.52, away[2]], 0.13 * spread)
    stem(root, tip, 0.0095, away[2] * 0.1, near ? 0.62 : 0.32)
    fan(tip, away, size, i < 3 ? 7 : 5, 0.3 + 0.12 * rand(), away[2] * 0.2 + (near ? 0.02 : -0.02), mix(0.06, 0.42, i / 3), near ? 1 : 0.62)
  }
  stem([0, -0.012, 0], [0, crown + 0.05, 0], 0.027, 0, 0.6)
  if (!cola) {
    // A vegetative top: young leaves fold upward around the growing point.
    for (let i = 0; i < 6; i++) {
      const angle = i * 2.4 + 0.5, away: Vec = [Math.cos(angle), 0, Math.sin(angle)], young = i / 5
      fan([0, crown + 0.05 * young, 0], away, spread * mix(0.3, 0.15, young), young > 0.5 ? 5 : 7, 0.1, away[2] * 0.1 + 0.3 + young, mix(0.5, 1.8, young))
    }
  }
  limbs.sort((a, b) => a.z - b.z)
  for (const { draw } of limbs) {
    draw()
    yield
  }
  if (!cola) return
  const stamps = bractStamps(ink, Math.round(clamp(cola.radius * scale * 0.55, 24, 200)))
  const small = colaPlan({ height: cola.height * 0.42, radius: cola.radius * 0.6, fullness: cola.fullness * 0.9, seed: 21, detail: 0.35 })
  const lift = (plan: typeof small, at: Vec) => paintCola(c, plan, ink, stamps, scale, point => project(add(at, point)))
  for (const side of [-1, 1]) {
    const at: Vec = [side * (cola.radius * 0.72 + 0.045), crown - 0.02 - (side + 1) * 0.025, 0.02]
    stem([0, crown - 0.1, 0], add(at, [0, 0.02, 0]), 0.012, 0, 0.5)
    limbs.at(-1)!.draw()
    yield* lift(small, at)
  }
  yield* lift(colaPlan({ ...cola, seed: 11 }), [0, crown, 0])
}
