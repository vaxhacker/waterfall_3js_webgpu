import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { covers, type Footprint } from '@waterfallsim/studio/graphics/bank-space'
import type { Settings } from '@waterfallsim/studio/scene/settings'

type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, material: number, shade: number) => void

// Solid basalt is included in the shoreline raster. The open span uses the
// same dressed stone as the masonry arches and casts a shadow over the water.
export function placeTerrain(s: Settings, tri: Triangle, preview: boolean, piers?: readonly Footprint[]) {
  // The gorge has a wall and a bridge of its own.
  if (gorgeLand(s)) return
  const bridge = s.waterfallShape === 'Multnomah'
  if (!bridge && s.waterfallShape !== 'Latourell') return
  const cx = -0.72
  const { cos, sin, PI } = Math
  function quad(a: Point, b: Point, c: Point, d: Point, shade: number, kind = 0) {
    tri(a, b, c, kind, shade)
    tri(a, c, d, kind, shade)
  }
  // Jointed, gently splayed basalt. Vary the cap height and hexagon phase
  // down each row without advancing the forest's random seed.
  function column(x: number, z: number, height: number, radius: number, seed: number) {
    // Bound the whole leaning shaft, including the radial noise and
    // the sway of the rings. Leave intact columns under the central lip.
    if (piers) {
      const lean = 0.06 * (x - cx)
      const r = radius * 1.12
      if (piers.some(p => covers(p, x + lean / 2, z, r + 0.036 + Math.abs(lean) / 2, r + 0.052))) return
    }
    const steps = preview ? 3 : 9
    const ring = (j: number, k: number): Point => {
      const t = j / steps
      const theta = ((k % 6) * PI) / 3 + 0.18 * cos(seed)
      const r = radius * (1 + 0.07 * sin(seed + j * 5) + 0.05 * sin(theta * 2 + seed))
      return [
        x + r * cos(theta) + 0.036 * sin(seed + t * 5) + 0.06 * (x - cx) * t,
        -0.7 + t * (height + 0.7) + 0.034 * sin(theta + seed),
        z + r * sin(theta) + 0.052 * sin(t * 7 + seed),
      ]
    }
    for (let k = 0; k < 6; k++) {
      for (let j = 0; j < steps; j++) {
        quad(
          ring(j, k),
          ring(j + 1, k),
          ring(j + 1, k + 1),
          ring(j, k + 1),
          0.84 + 0.16 * cos(seed + j * 0.8),
        )
      }
      tri(ring(steps, k + 1), ring(steps, k), [x + 0.06 * (x - cx), height, z], 0, 1.12)
    }
  }
  for (let i = -18; i <= 18; i++) {
    const dx = i * 0.26
    const slit = Math.min(1, Math.max(0, Math.abs(dx) - 0.69))
    const r = sin(i * 52.8)
    const crest = 6.1 + 0.18 * r + slit * (1.16 + 0.98 * cos(i * 0.93))
    // Columns under the lip stand behind the water that leaves it at -3.26.
    // Further forward they come through the sheet as a slab of bare rock.
    const z = -3 + 0.23 * sin(dx * 3.7)
    column(cx + dx, bridge && slit < 0.1 ? Math.min(z, -3.34) : z, crest, 0.21, i * 11.4)
    if (!bridge) {
      const ledge = 0.44 + 0.23 * r + slit * (2.53 + 1.59 * cos(dx * 2.17))
      column(cx + dx, -2.58 + 0.13 * r, ledge, 0.22, i * 3.47)
    }
  }
  if (!bridge) return
  for (let i = -10; i <= 10; i++) {
    const dx = i * 0.32
    const shoulder = Math.min(1, Math.max(0, (Math.abs(dx) - 0.94) / 0.82))
    const h = 1.48 + shoulder * (1 + 0.48 * cos(i * 2))
    for (let j = 0; j < 3; j++) column(cx + dx, -2.67 + j * 0.48 + shoulder * 0.24, h, 0.36, i * 7 + j)
    if (shoulder > 0.45) column(cx + dx, -0.78, h + 0.13, 0.45, i)
  }

  // Extrude an arch ring, then add the deck, open spandrels and guardrails.
  function beam(x0: number, x1: number, y0: number, y1: number, z: number, depth: number, slope = 0) {
    const a: Point = [cx + x0, y0, z],
      b: Point = [cx + x1, y0 + slope, z]
    const c: Point = [cx + x1, y1 + slope, z],
      d: Point = [cx + x0, y1, z]
    const back = ([x, y]: Point): Point => [x, y, z - depth]
    quad(a, b, c, d, 1.46, 6)
    quad(back(d), back(c), back(b), back(a), 1.33, 6)
    for (const [p, q] of [
      [a, d],
      [d, c],
      [c, b],
      [b, a],
    ] as const)
      quad(p, q, back(q), back(p), 1.33, 6)
  }
  const arch = (x: number) => 2.24 - 0.26 * x * x
  for (let i = -20; i < 20; i++) {
    const x = i / 10
    beam(x, x + 0.1, arch(x), arch(x) + 0.14, -0.46, 0.38, arch(x + 0.1) - arch(x))
  }
  beam(-2.92, 2.92, 2.38, 2.48, -0.44, 0.42)
  for (const z of [-0.44, -0.81]) {
    beam(-2.92, 2.92, 2.67, 2.71, z, 0.05)
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.216
      beam(x - 0.019, x + 0.019, 2.48, 2.68, z, 0.05)
      if (i % 2 === 0 && Math.abs(i) < 10) beam(x - 0.036, x + 0.036, arch(x) + 0.09, 2.39, z - 0.03, 0.06)
    }
  }
}
