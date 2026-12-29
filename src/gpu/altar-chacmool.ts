import type { Point, Sculpture } from '@waterfallsim/studio/graphics/altar-sculpt'
import { chacMoolFigure, chacMoolFinishes } from '@waterfallsim/studio/graphics/terraces'

// Rest the figure directly on the capstone. Retain the dark recesses
// and bowl water, with the rest cut from one continuous piece of stone.
const seat = ([x, y, z]: Point): Point => [(x - 0.087) * 0.88, 1.555 + (y - 0.62) * 0.934, z * 0.93]

// Transform the original contour normals by the inverse scale. Keep
// the chiselled edges of the cuffs separate from the rounded limbs.
function normal(p?: Point): Point | undefined {
  if (!p) return
  const x = p[0] / 0.88,
    y = p[1] / 0.934,
    z = p[2] / 0.93
  const length = Math.hypot(x, y, z)
  if (length > 1e-6) return [x / length, y / length, z / length]
}

export function chacmool({ tri }: Sculpture) {
  const { rain, dark, jade, ochre } = chacMoolFinishes
  chacMoolFigure((a, b, c, material, shade, na, nb, nc) => {
    const value = typeof shade === 'number' ? shade : shade[0]
    const tone =
      material === rain
        ? 1.76
        : material === dark
          ? 0.18
          : material === jade
            ? 0.57
            : material === ochre
              ? 0.69
              : 0.8 * value
    tri(seat(a), seat(b), seat(c), tone, normal(na), normal(nb), normal(nc))
  }, 74)
}
