import { along, placed, tube, type Mesh, type Skin } from '@waterfallsim/studio/graphics/joinery'
import { metal, stormLamp } from '@waterfallsim/studio/graphics/storm-lamp'
import { box, face, footing, rope, tau, type Point } from '@waterfallsim/studio/graphics/waterfront-parts'

const deck = 17,
  pile = 21
const half = 0.79
// A fixed scatter from -0.5 to 0.5, so every pass and rebuild agrees.
const odd = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453
  return x - Math.floor(x) - 0.5
}

type Joint = readonly [z: number, skew: number]
/** The normals on top lean out to both joints. The shader finds the joint
 * from that lean and draws it by its share of the pixel, so it never breaks up. */
function board(draw: Skin, near: Joint, far: Joint, left: number, right: number, tone: number) {
  const top = 0.392,
    low = top - 0.046
  const at = (i: number, y = top): Point => {
    const x = i % 3 ? right : -left,
      [z, skew] = i < 2 ? far : near
    return [x, y, z + skew * x]
  }
  const lean = (i: number): Point => [0, 0.98893, i < 2 ? 0.14834 : -0.14834]
  for (let i = 0; i < 4; i++) face(draw, at(i, low), at((i + 1) % 4, low), at((i + 1) % 4), at(i), tone)
  face(draw, at(3, low), at(2, low), at(1, low), at(0, low), tone)
  draw(at(0), at(1), at(2), tone, lean(0), lean(1), lean(2))
  draw(at(0), at(2), at(3), tone, lean(0), lean(2), lean(3))
}

export function jetty(tri: Mesh, head: Point, yaw: number, length: number, bed: number, light: boolean) {
  const draw = placed((a, b, c, f, l, m, n) => tri(a, b, c, 5.125, f, l, m, n), head, yaw)
  const solid = placed((a, b, c, f, l, m, n) => tri(a, b, c, 4, f, l, m, n), head, yaw)
  // Sawn boards of unequal width and length, sharing slightly skewed joints.
  let near: Joint = [0, 0]
  for (let i = 0; near[0] < length; i++) {
    const z = near[0] + 0.19 + 0.09 * odd(i)
    const far: Joint = z > length - 0.1 ? [length, 0] : [z, 0.022 * odd(i + 280)]
    board(
      draw,
      near,
      far,
      0.925 + 0.07 * odd(i + 80),
      0.925 + 0.07 * odd(i + 160),
      deck + 0.85 * odd(i + 200),
    )
    near = far
  }
  const bays = Math.max(1, Math.round(length / 2.15))
  const stride = length / bays
  const sides = light ? 8 : 12
  for (const side of [-1, 1]) {
    box(draw, [0.62 * side, 0.25, length / 2], 0.05, 0.094, length / 2, pile - 0.2)
    // A driven trunk. It leans only above the deck.
    const trunk =
      (i: number) =>
      (y: number): Point => {
        const id = 2 * i + side,
          k = Math.max(0, y - 0.35)
        return [half * side + 0.05 * odd(id + 19) * k, y, i * stride + 0.05 * odd(id + 29) * k]
      }
    for (let i = 0; i <= bays; i++) {
      const id = 2 * i + side,
        at = trunk(i)
      const lit = i % 2 === 0
      tube(solid, [at(bed), at(0.32), at(0.321)], [0.104, 0.104, 0], footing, 8)
      const top = lit ? 1.95 + 0.06 * odd(id + 9) : 1.24 + 0.16 * odd(id + 9)
      const knots = [
        [bed, 0.122],
        [-0.1, 0.12],
        [0.35, 0.114],
        [0.8, 0.107],
        [top - 0.02, 0.1],
        [top, 0.082],
        [top + 0.012, 0],
      ] as const
      tube(
        draw,
        knots.map(([y]) => at(y)),
        knots.map(([, r]) => r),
        pile + 0.7 * odd(id + 49),
        sides,
      )
      // Three turns of the hand rope around the trunk.
      const lap = light ? [0.1, 0.128] : [0.1, 0.127, 0.127]
      const coil = Array.from({ length: 3 * lap.length + 1 }, (_, j) => j)
      tube(
        draw,
        coil.map(j => at(1 + (0.04 * j) / lap.length)),
        coil.map(j => lap[j % lap.length]!),
        rope,
        sides,
      )
      if (lit) {
        const bracket = placed(draw, at(1.84))
        tube(
          bracket,
          [
            [0.06 * side, -0.005, 0],
            [0.31 * side, 0, 0],
            [0.35 * side, 0.015, 0],
            [0.37 * side, 0.055, 0],
            [0.371 * side, 0.057, 0],
          ],
          [0.025, 0.023, 0.02, 0.012, 0],
          metal - 0.3,
          6,
        )
        tube(
          bracket,
          [
            [0.08 * side, -0.24, 0],
            [0.12 * side, -0.12, 0],
            [0.2 * side, -0.01, 0],
          ],
          [0.018, 0.018, 0.018],
          metal - 0.3,
          6,
        )
        // The handle hangs across the arm, turned a little.
        stormLamp(
          placed(bracket, [0.29 * side, 0.024, 0], tau / 4 + 0.6 * side + 0.3 * odd(id + 69), 1.85),
          light,
        )
      }
      if (i === bays) break
      const links = light ? 6 : 10
      const sag = 0.27 + 0.12 * odd(id + 59)
      const from = at(1.06),
        to = trunk(i + 1)(1.06)
      const line = Array.from({ length: links + 1 }, (_, j): Point => {
        const t = j / links,
          [x, y, z] = along(from, to, t)
        return [x, y - 4 * sag * t * (1 - t), z]
      })
      tube(
        draw,
        line,
        line.map(() => 0.021),
        rope,
        light ? 5 : 7,
        [0, 1, 0],
      )
    }
  }
  // A cap beam and crossed braces tie each pair of trunks together.
  for (let i = 0; i <= bays; i++) {
    const z = i * stride
    for (const side of [-1, 1]) {
      const face = z + 0.135 * side
      box(draw, [0, 0.21, face], 0.99 + 0.05 * odd(i + side), 0.062, 0.024, deck + 0.3 + 0.2 * odd(i + 5))
      box(
        draw,
        [0, -0.2, face + 0.04 * side],
        Math.hypot(half, 0.36),
        0.05,
        0.018,
        deck + 0.2,
        side * Math.atan2(0.36, half),
      )
    }
  }
}
