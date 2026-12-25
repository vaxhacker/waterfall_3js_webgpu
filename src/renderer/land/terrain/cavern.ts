import { PIT } from '../../../simulation/fire/hearth'
import type { Settings } from '../../../simulation/settings/settings'

type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, material: number, shade: number) => void
const { sin, cos, PI } = Math

// A swept, double-walled tunnel. Shared rim vertices join its inner surface
// to the outside so there are no exposed scan edges when orbiting the falls.
export function cavern(s: Settings, tri: Triangle, preview: boolean) {
  const chamber = s.region === 'Cavern'
  const deep = s.shelter === 'Deep cave' || (chamber && s.shelter === 'Landscape')
  const ledge = deep || s.shelter === 'Rock shelter'
  if (!chamber && !ledge) return
  function surface(uCount: number, vCount: number, point: (u: number, v: number) => Point, light: number) {
    let last = Array.from({ length: uCount + 1 }, (_, i) => point(i / uCount, 0))
    for (let j = 1; j <= vCount; j++) {
      const row = last.map((_, i) => point(i / uCount, j / vCount))
      for (let i = 0; i < uCount; i++) {
        tri(last[i]!, row[i]!, last[i + 1]!, 6, light)
        tri(last[i + 1]!, row[i]!, row[i + 1]!, 6, light)
      }
      last = row
    }
  }
  if (chamber) {
    const cross = preview ? 54 : 104,
      spans = preview ? 42 : 82
    const vault = (u: number, v: number, outer: number): Point => {
      const a = PI * u
      const z = -4.4 + v * 14.1 + sin(a * 5.4) * 0.51 + cos(a * 13 + v * 8) * 0.11
      const bands =
        0.42 * cos(9 * a + 0.21 * z) + 0.19 * sin(a * 24 + z * 0.77) + 0.09 * cos(41 * a - 1.8 * z)
      const scallop =
        0.43 * sin(z * 1.47 + 4 * a) + 0.18 * cos(z * 2.62 - 11 * a) + 0.09 * sin(z * 4.3 + 29 * a)
      const stone = bands + scallop
      const span = 6.74 + 0.45 * sin(v * 7) + stone * 0.61 + outer * 2.5
      const h =
        9.25 * s.caveHeight + 1.24 + 0.49 * cos(8 * v) + stone + 0.23 * sin(13 * v + 6 * a) + outer * 2.5
      return [-0.52 + cos(a) * span + 0.21 * sin(z), -1.55 + sin(a) * h, z]
    }
    surface(cross, spans, (u, v) => vault(u, v, 0), 0.77)
    surface(cross, spans, (u, v) => vault(1 - u, v, 1), 0.86)
    surface(cross, 5, (u, v) => vault(1 - u, 0, v), 0.7)
    surface(cross, 5, (u, v) => vault(u, 1, v), 0.79)
  }
  if (!ledge) return
  // The hearth recess grows out of the left wall. A curved soffit and a
  // sloping upper face meet along a continuous, veined limestone edge.
  const { x, y, z } = PIT
  const alcove = (u: number, v: number): Point => {
    const along = 2 * v - 1
    const t = PI * (u - 0.5)
    const depth = Math.sqrt(Math.max(0, 1 - along * along))
    const span = deep ? 2.36 : 2.03
    const edge = span * depth * (1 + 0.036 * cos(18 * v) + 0.033 * sin(34 * v))
    const x0 = x - 2.94 + 0.14 * cos(9 * v)
    const stone = 0.09 * sin(21 * v + 4 * t) + 0.065 * cos(47 * v - 9 * t) + 0.034 * sin(67 * v + 3 * t)
    const overhang = 1.59 + edge + stone
    const height = 3.77 + 0.35 * (s.caveHeight - 1) + 0.18 * cos(7 * v) + stone
    const rise = sin(t) * (0.65 + 0.08 * cos(v * 33)) - 0.63 * Math.min(0, sin(t)) ** 2 * (1 - depth)
    const back = 1 - cos(t)
    return [
      x0 + cos(t) * overhang,
      y + height + rise + back * (sin(t) > 0.0 ? 2.65 : -1.75),
      z - 0.45 + along * (deep ? 2.26 : 1.96),
    ]
  }
  const n = preview ? 22 : 44
  surface(n, preview ? 30 : 64, (u, v) => alcove(1 - u, v), 0.74)
  // Cap both ends against the side wall rather than leaving an open mesh.
  for (const end of [0, 1]) {
    const center: Point = [x - 2.94, y + 3.28, z - 0.45 + (2 * end - 1) * (deep ? 2.26 : 1.96)]
    for (let i = 0; i < n; i++)
      tri(center, alcove((i + end) / n, end), alcove((i + 1 - end) / n, end), 6, 0.73)
  }
}
