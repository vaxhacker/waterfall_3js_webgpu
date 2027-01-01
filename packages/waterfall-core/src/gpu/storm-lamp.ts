import { tube, type Skin } from '@waterfallsim/studio/graphics/joinery'
import { tau, type Point } from '@waterfallsim/studio/graphics/waterfront-parts'

export const flame = 24,
  globeGlass = 25
export const metal = 31

const lampHeight = 0.3

/** A storm lantern 30 cm tall. The origin is the top of the wire handle,
 * where it hangs. Its flame stands 0.198 below, as lampLight() expects. */
export function stormLamp(draw: Skin, light: boolean, afloat = false) {
  // The shader finds the nearest flame in the space this mark names.
  const tin = metal + (afloat ? 0.3 : 0)
  const sides = light ? 8 : 12
  const at = (y: number, x = 0, z = 0): Point => [x, y - lampHeight, z]
  const lathe = (knots: readonly (readonly [number, number])[], finish: number, n = sides) =>
    tube(
      draw,
      knots.map(([y]) => at(y)),
      knots.map(([, r]) => r),
      finish,
      n,
    )
  // Oil font, burner with its gallery, then the vented cap.
  lathe(
    [
      [0, 0],
      [0.001, 0.071],
      [0.006, 0.075],
      [0.032, 0.073],
      [0.045, 0.055],
      [0.051, 0.032],
      [0.066, 0.03],
      [0.067, 0.047],
      [0.073, 0.047],
      [0.074, 0],
    ],
    tin,
  )
  lathe(
    [
      [0.184, 0],
      [0.185, 0.043],
      [0.192, 0.043],
      [0.193, 0.031],
      [0.209, 0.029],
      [0.21, 0.05],
      [0.217, 0.048],
      [0.236, 0.026],
      [0.243, 0],
    ],
    tin,
  )
  lathe(
    [
      [0.074, 0.038],
      [0.09, 0.056],
      [0.118, 0.064],
      [0.15, 0.058],
      [0.184, 0.038],
    ],
    globeGlass,
    sides + 2,
  )
  lathe(
    [
      [0.074, 0.009],
      [0.084, 0.008],
      [0.085, 0],
    ],
    tin,
    6,
  )
  lathe(
    [
      [0.083, 0],
      [0.087, 0.006],
      [0.097, 0.009],
      [0.108, 0.006],
      [0.125, 0],
    ],
    flame,
    6,
  )
  for (const side of [-1, 1]) {
    // Two air tubes carry the cap and take the ends of the handle.
    const pipe = [
      [0.063, 0.022],
      [0.079, 0.05],
      [0.081, 0.175],
      [0.066, 0.205],
      [0.036, 0.213],
    ] as const
    tube(
      draw,
      pipe.map(([x, y]) => at(y, side * x)),
      pipe.map(() => 0.0065),
      tin,
      4,
    )
  }
  const bows = light ? 6 : 8
  const bail = Array.from({ length: bows + 1 }, (_, i) => {
    const a = (tau / 2) * (i / bows)
    return at(0.187 + 0.113 * Math.sin(a), 0.086 * Math.cos(a))
  })
  tube(
    draw,
    bail,
    bail.map(() => 0.0028),
    tin,
    3,
  )
  if (light) return
  // Four wires and a hoop guard the globe. Far away they glow with it.
  const guard = globeGlass + 0.3
  for (const turn of [0.6, 2.54, 3.74, 5.68]) {
    const wire = [
      [0.073, 0.048],
      [0.098, 0.068],
      [0.135, 0.069],
      [0.186, 0.044],
    ] as const
    tube(
      draw,
      wire.map(([y, r]) => at(y, r * Math.cos(turn), r * Math.sin(turn))),
      wire.map(() => 0.002),
      guard,
      3,
    )
  }
  const hoop = Array.from({ length: 13 }, (_, i) =>
    at(0.118, 0.0695 * Math.cos((tau * i) / 12), 0.0695 * Math.sin((tau * i) / 12)),
  )
  tube(
    draw,
    hoop,
    hoop.map(() => 0.002),
    guard,
    3,
    [0, 1, 0],
  )
}
