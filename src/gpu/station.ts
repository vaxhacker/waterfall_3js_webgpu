import type { Settings } from '../sim/settings'
type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, material: number, shade: number) => void

// The generating hall and towers sit behind the spillway, so the
// same mesh silhouettes against the sky, casts shadows and reflects.
export function station(s: Settings, tri: Triangle) {
  const yaw = -0.5
  function transform([x, y, z]: Point): Point {
    return [x * Math.cos(yaw) - z * Math.sin(yaw), y, z * Math.cos(yaw) + x * Math.sin(yaw) - 20]
  }
  function face(a: Point, b: Point, c: Point, d: Point, kind: number, shade: number) {
    tri(transform(a), transform(b), transform(c), kind, shade)
    tri(transform(a), transform(c), transform(d), kind, shade)
  }
  function block(x: number, z: number, halfX: number, halfZ: number, top: number, shade = 1) {
    const base: Point[] = [
      [x - halfX, 0, z + halfZ],
      [x + halfX, 0, z + halfZ],
      [x + halfX, 0, z - halfZ],
      [x - halfX, 0, z - halfZ],
    ]
    const roof = base.map(([u, , v]): Point => [u, top, v])
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(base[i]!, base[j]!, roof[j]!, roof[i]!, 4, shade)
    }
    face(roof[0]!, roof[1]!, roof[2]!, roof[3]!, 4, 0.4)
  }
  block(0, 0, 9, 5, 9.5)
  block(0, 0, 6, 4, 10.7)
  for (let i = -6; i <= 6; i++) block(i * 1.14, 5.07, 0.117, 0.18, 9.72, 0.65)
  for (const side of [-1, 1]) {
    block(side * 9.2, 0, 1.87, 5.05, 8.8, 0.9)
    for (const sign of [-1, 1]) {
      const x = side * 8.37,
        z = sign * 4.54
      block(x, z, 1.56, 1.63, 11.43)
      block(x, z, 1.39, 1.47, 11.84, 0.76)
      const h = 7.6 * s.stackHeight
      const profile = [
        [0, 1.12],
        [0.22, 1.12],
        [0.37, 0.95],
        [0.58, 0.95],
        [0.68, 0.84],
        [h - 0.41, 0.59],
        [h - 0.39, 0.65],
        [h - 0.16, 0.65],
        [h - 0.14, 0.58],
        [h, 0.58],
        [h, 0.47],
        [h - 0.72, 0.47],
      ] as const
      for (let i = 0; i < 40; i++) {
        const point = (j: number, k: number): Point => {
          const angle = (j * Math.PI) / 20
          const [height, radius] = profile[k]!
          return [x + radius * Math.cos(angle), 11.84 + height, z + radius * Math.sin(angle)]
        }
        for (let k = 0; k < profile.length - 1; k++) {
          face(point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k), 6, k === 10 ? 0.13 : 1)
        }
      }
    }
  }
}
