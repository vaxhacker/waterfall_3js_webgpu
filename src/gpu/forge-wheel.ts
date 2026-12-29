import {
  box,
  brass,
  copper,
  face,
  radial,
  rod,
  tau,
  turn,
  type Point,
  type Surface,
} from '@waterfallsim/studio/graphics/waterfront-parts'

const axis = tau / 4
const casting = 28
const buckets = 24
const sides = [-1, 1] as const

// A closed drum behind the buckets retains the water. Both cheek plates
// have a raised lip. The blade tips keep the ordinary wheel's radius and
// pitch so its wake and discharge work at either sign of the drive.
export function forgeWheel(draw: Surface, preview: boolean) {
  const steps = preview ? buckets : 3 * buckets
  turn(
    draw,
    [0, 0, 0],
    [
      [-0.46, 1.331, casting],
      [-0.46, 1.387, casting],
      [0.46, 1.387, casting],
      [0.46, 1.331, casting],
      [-0.46, 1.331, casting],
    ],
    steps,
    axis,
  )
  turn(
    draw,
    [0, 0, 0],
    [
      [-1.04, 0, copper],
      [-1.04, 0.15, casting],
      [-0.57, 0.15, copper],
      [-0.57, 0.391, casting],
      [-0.53, 0.425, casting],
      [-0.314, 0.425, copper],
      [-0.27, 0.22, casting],
      [0.27, 0.22, copper],
      [0.314, 0.425, casting],
      [0.53, 0.425, casting],
      [0.57, 0.391, copper],
      [0.57, 0.15, casting],
      [1.05, 0.15, casting],
      [1.05, 0, casting],
    ],
    preview ? 16 : 32,
    axis,
  )
  for (const dir of sides) {
    const z = dir * 0.439
    turn(
      draw,
      [0, 0, z],
      [
        [-0.052, 1.306, copper],
        [-0.052, 1.64, casting],
        [-0.026, 1.665, casting],
        [0.037, 1.665, copper],
        [0.069, 1.637, casting],
        [0.069, 1.585, copper],
        [0.046, 1.569, casting],
        [0.046, 1.388, copper],
        [0.077, 1.371, casting],
        [0.077, 1.313, copper],
        [0.045, 1.286, casting],
        [-0.052, 1.306, casting],
      ],
      steps,
      dir * axis,
    )
    turn(
      draw,
      [0, 0, z],
      [
        [-0.052, 0.646, casting],
        [-0.052, 0.711, copper],
        [0.058, 0.711, casting],
        [0.077, 0.689, copper],
        [0.077, 0.646, casting],
        [-0.052, 0.646, casting],
      ],
      steps,
      dir * axis,
    )
    for (let i = 0; i < buckets; i++) {
      const a = (i * tau) / buckets
      box(draw, radial(a, 1.483, dir * 0.493), 0.105, 0.071, 0.013, casting, a)
      box(draw, radial(a, 1.483, dir * 0.517), 0.046, 0.046, 0.013, copper, a + tau / 8)
      if (i % 2) continue
      box(draw, radial(a, 0.858, z), 0.061, 0.489, 0.053, casting, a)
      box(draw, radial(a, 0.837, z + 0.056 * dir), 0.019, 0.461, 0.009, copper, a)
      for (const side of sides) {
        // A forked spoke carries the two adjacent cleats on the rim.
        const q = radial(a + side * 0.181, 1.323, z)
        const r = radial(a + side * 0.061, 0.865, z)
        rod(draw, r, q, 0.038, casting, 5)
        box(draw, r, 0.043, 0.043, 0.049, casting, a)
      }
      box(draw, radial(a, 0.39, z), 0.083, 0.088, 0.093, casting, a)
      box(draw, radial(a, 0.383, dir * 0.556), 0.037, 0.037, 0.02, brass, a + tau / 8)
      if (!preview) {
        for (const radius of [0.678, 1.34])
          box(draw, radial(a, radius, dir * 0.517), 0.028, 0.028, 0.016, brass, a + tau / 8)
      }
    }
  }
  for (let i = 0; i < buckets; i++) {
    const a = (i * tau) / buckets
    const point = (r: number, phase: number, side: number): Point => radial(a + phase, r, 0.401 * side)
    // Wrap the outer half back into a scoop and tie both ends into
    // the cheeks. The two-sided stone pass draws both faces of a vane.
    face(
      draw,
      point(1.346, -0.08, 1),
      point(1.62, -0.042, 1),
      point(1.62, -0.042, -1),
      point(1.346, -0.08, -1),
      casting,
    )
    face(
      draw,
      point(1.62, -0.042, 1),
      point(1.773, 0.034, 1),
      point(1.773, 0.034, -1),
      point(1.62, -0.042, -1),
      casting,
    )
    for (const side of sides) {
      box(draw, point(1.66, -0.019, side), 0.041, 0.132, 0.018, casting, a + 0.71)
    }
    box(draw, radial(a + 0.034, 1.754, 0), 0.043, 0.015, 0.414, copper, a + 0.54)
  }
}
