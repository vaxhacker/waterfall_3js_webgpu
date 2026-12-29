import type { Point, Sculpture } from '@waterfallsim/studio/graphics/altar-sculpt'

// A massive crescent, cut right through the stone. Keep a blunt arris
// around the inside edge so it catches grazing light against the falls.
export function coven({ quad, lathe }: Sculpture) {
  const profile = (t: number) => {
    const a = t * 2.193
    const b = t * 1.483
    const outer = Math.sin(a) * 1.023,
      bottom = 2.559 - Math.cos(a) * 1.026
    const inner = Math.sin(b) * 0.791,
      top = 3.253 - Math.cos(b) * 0.682
    const depth = 0.395 - 0.28 * t * t
    const at = (u: number, z: number): Point => [
      outer + (inner - outer) * u,
      bottom + (top - bottom) * u,
      depth * z - 0.086,
    ]
    return [
      at(0, 0.83),
      at(0.091, 1),
      at(0.9, 1),
      at(1, 0.77),
      at(1, -0.77),
      at(0.9, -1),
      at(0.091, -1),
      at(0, -0.83),
    ]
  }
  const material = [0.93, 0.77, 0.88, 0.57, 0.79, 0.68, 0.79, 0.71]
  let prev = profile(-1)
  for (let i = 1; i <= 80; i++) {
    const next = profile(i / 40 - 1)
    for (const [j, a] of prev.entries()) {
      const k = (j + 1) % prev.length
      const b = next[j],
        c = next[k],
        d = prev[k]
      if (b && c && d) quad(a, b, c, d, material[j] ?? 0.7)
    }
    prev = next
  }
  for (const sign of [-1, 1]) {
    const [a, b, c, d, e, f, g, h] = profile(sign)
    if (a && b && c && d && e && f && g && h) {
      const end = (u: Point, v: Point, w: Point, x: Point) =>
        sign > 0 ? quad(u, v, w, x, 0.8) : quad(x, w, v, u, 0.8)
      end(a, b, g, h)
      end(b, c, f, g)
      end(c, d, e, f)
    }
  }
  // A shallow cup cut into the cradle. Its lip follows the inner arc.
  lathe(
    0,
    -0.086,
    [
      [2.528, 0.231, 0.61],
      [2.669, 0.367, 0.65],
      [2.711, 0.38, 0.88],
      [2.724, 0.339, 0.83],
      [2.681, 0.316, 0.49],
      [2.62, 0.24, 0.41],
    ],
    48,
  )
}
