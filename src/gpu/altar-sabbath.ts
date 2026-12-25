import type { Point, Sculpture } from './altar-sculpt'

const shadow = 0.16,
  bone = 0.76
const tau = Math.PI * 2

// A single relief against the back of the block. Only the horns break
// the skyline. The sockets are blind cuts in the same stone.
export function sabbath({ tri, quad, tube, pier }: Sculpture) {
  pier(0, -0.17, 0.08, [
    [1.55, 0.41, 0.32, 0.52],
    [1.62, 0.39, 0.31, 0.71],
    [2.56, 0.28, 0.24, 0.68],
    [2.67, 0.25, 0.21, 0.72],
  ])

  // The face pitches forward from the poll. Broad frontals narrow to
  // paired ridges on the bridge, then flare again at the nasal opening.
  type Slice = [y: number, width: number, back: number, front: number, tone: number]
  const skull: Slice[] = [
    [1.857, 0.077, 0.23, 0.476, 0.57],
    [1.914, 0.117, 0.132, 0.544, 0.7],
    [2.003, 0.128, 0.063, 0.588, bone],
    [2.14, 0.135, 0.016, 0.541, 0.76],
    [2.251, 0.168, -0.08, 0.503, bone],
    [2.364, 0.255, -0.17, 0.476, 0.72],
    [2.478, 0.333, -0.238, 0.404, 0.75],
    [2.592, 0.373, -0.271, 0.39, 0.64],
    [2.724, 0.372, -0.29, 0.388, bone],
    [2.868, 0.294, -0.236, 0.36, bone],
    [2.951, 0.19, -0.191, 0.269, 0.78],
    [2.987, 0.079, -0.05, 0.138, 0.66],
  ]
  function contour([y, w, back, front]: Slice, a: number): Point {
    const c = Math.cos(a),
      x = Math.sin(a)
    const flutes = y > 2 && y < 2.55 && c > 0 ? 0.027 * Math.cos(10 * a) : 0
    return [w * x, y, back + ((front - back) * (1 + c)) / 2 + flutes]
  }
  for (const [i, row] of skull.entries()) {
    const prev = skull[i - 1]
    for (let j = 0; j < 24; j++) {
      const a = (j * tau) / 24,
        b = ((j + 1) * tau) / 24
      const c = contour(row, b),
        d = contour(row, a)
      const mid: Point = [0, row[0], (row[2] + row[3]) / 2]
      if (prev) quad(contour(prev, a), contour(prev, b), c, d, row[4])
      else tri(mid, c, d, row[4])
      if (i === skull.length - 1) tri(mid, d, c, row[4])
    }
  }

  // Follow the tangent of each swept horn with a shallow ribbed bevel.
  function horn(side: number) {
    const curve = (t: number) => {
      const x = 0.245 + 1.32 * t - 0.313 * t ** 5
      const y = 2.647 + 2.291 * t - 5.417 * t * t + 3.74 * t ** 3
      const z = -0.032 - 0.28 * Math.sin(Math.PI * t) + 0.18 * t
      const slope = Math.atan2(2.291 - 10.834 * t + 11.22 * t * t, 1.32 - 1.565 * t ** 4)
      const r = 0.239 * (1 - t ** 1.43) + 0.008
      return (a: number, height: number): Point => {
        const across = r * height * Math.sin(a),
          depth = 0.91 * r * height * Math.cos(a)
        return [side * (x - Math.sin(slope) * across), y + Math.cos(slope) * across, z + depth]
      }
    }
    const bands = 18,
      sides = 20
    let last = curve(0),
      old = 0.96
    const root: Point = [side * 0.168, 2.565, -0.025]
    for (let j = 0; j < sides; j++)
      tri(last((side * j * tau) / sides, old), last((side * (j + 1) * tau) / sides, old), root, 0.51)
    for (let i = 0; i < bands; i++) {
      for (const [phase, size, tone] of [
        [0.28, 1.015, 0.72],
        [1, 0.962, 0.64],
      ] as const) {
        const next = curve((i + phase) / bands)
        for (let j = 0; j < sides; j++) {
          const a = (side * tau * j) / sides,
            b = (side * tau * (j + 1)) / sides
          quad(last(a, old), next(a, size), next(b, size), last(b, old), tone)
        }
        last = next
        old = size
      }
    }
    const apex: Point = [side * 1.249, 3.292, 0.163]
    for (let j = 0; j < sides; j++)
      tri(last((side * j * tau) / sides, old), apex, last((side * (j + 1) * tau) / sides, old), 0.68)
  }

  for (const side of [-1, 1]) {
    horn(side)
    const at = (x: number, y: number, z: number): Point => [side * x, y, z]
    const lid = (a: number, r: number, depth: number): Point => {
      const u = r * Math.cos(a),
        v = r * Math.sin(a)
      return at(0.263 + 0.148 * u, 2.531 + 0.046 * u + 0.108 * v, 0.343 - 0.095 * u + depth)
    }
    for (let i = 0; i < 16; i++) {
      const a = (side * tau * i) / 16,
        b = (side * tau * (i + 1)) / 16
      quad(lid(a, 1.17, -0.062), lid(b, 1.17, -0.062), lid(b, 1, 0.033), lid(a, 1, 0.033), bone)
      quad(lid(a, 1, 0.033), lid(b, 1, 0.033), lid(b, 0.85, 0.03), lid(a, 0.85, 0.03), 0.73)
      quad(lid(a, 0.85, 0.03), lid(b, 0.85, 0.03), lid(b, 0.68, 0.009), lid(a, 0.68, 0.009), shadow)
      tri(lid(a, 0.68, 0.009), lid(b, 0.68, 0.009), lid(0, 0, 0.012), shadow)
    }
    tube([at(0.087, 2.553, 0.389), at(0.173, 2.618, 0.417), at(0.37, 2.717, 0.245)], [0.036, 0.059, 0.076], bone, 10)
    tube(
      [at(0.377, 2.543, 0.167), at(0.313, 2.368, 0.203), at(0.163, 2.228, 0.302), at(0.089, 1.936, 0.471)],
      [0.079, 0.052, 0.043, 0.036],
      0.74,
      9,
    )
    tube(
      [at(0.114, 2.491, 0.396), at(0.124, 2.362, 0.408), at(0.084, 2.144, 0.486), at(0.092, 1.984, 0.539)],
      [0.061, 0.05, 0.047, 0.03],
      bone,
      9,
    )
    tube([at(0.024, 2.196, 0.545), at(0.058, 2.023, 0.573), at(0.044, 1.979, 0.575)], [0.009, 0.037, 0.02], shadow, 8)
  }
}
