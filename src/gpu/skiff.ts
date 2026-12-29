import { placed, sheet, tube, type Skin } from '@waterfallsim/studio/graphics/joinery'
import { metal, stormLamp } from '@waterfallsim/studio/graphics/storm-lamp'
import { box, brass, ivory, sapphire, tau, type Point } from '@waterfallsim/studio/graphics/waterfront-parts'

// Wood with its grain along the boat, and wood with its grain across it.
const board = 22,
  bench = 23
const strakes = 7
const length = 3.52
const lap = 0.017
const inside = -0.013
const benchTop = 0.297

// The lines of a clinker dinghy, in metres at 1x. The bow points to -Z, the
// water stands at y 0. `t` runs from the stem to the transom, `g` from the
// keel to the gunwale.
const beam = (t: number) =>
  t < 0.56 ? 0.018 + 0.637 * (1 - (1 - t / 0.56) ** 2.1) : 0.655 - 0.225 * ((t - 0.56) / 0.44) ** 2
const sheer = (t: number) => 0.425 + 0.26 * (1 - t) ** 2.5 + 0.1 * t ** 4
const belly = (t: number) => -0.165 + 0.07 * (1 - t) ** 5 + 0.15 * Math.max(0, (t - 0.45) / 0.55) ** 2.2

function hull(t: number, g: number, side: number, out = 0): Point {
  const a = (g * tau) / 4
  const vee = 0.13 + 0.68 * (1 - t) ** 3 + 0.2 * t ** 3
  const x = (1 - vee) * Math.sin(a) ** 0.85 + vee * g ** 0.9
  const y = (1 - vee) * (1 - Math.cos(a) ** 0.85) + vee * g ** 1.1
  const low = belly(t),
    b = beam(t)
  const rake = (0.05 * (1 - g) + 0.36 * (1 - g) ** 3.2) * (1 - t) ** 2.6 - 0.13 * (1 - y) * t ** 4
  // Step out square to a straight chord of the frame. Close enough for a lap.
  const lean = Math.hypot(b, sheer(t) - low)
  const nx = (sheer(t) - low) * Math.sin(a) + 0.12,
    ny = -b * Math.cos(a)
  const k = out / Math.max(0.3 * lean, Math.hypot(nx, ny))
  return [
    side * Math.max(0.012, x * b + nx * k),
    low + y * (sheer(t) - low) + ny * k,
    length * t - 1.84 + rake,
  ]
}
/** How far up the frame a level stands, and the clear half width there. */
function girth(t: number, y: number, out = inside) {
  let lo = 0,
    hi = 1
  for (let i = 0; i < 18; i++) {
    const g = (lo + hi) / 2
    if (hull(t, g, 1, out)[1] < y) lo = g
    else hi = g
  }
  return hi
}
export const painterRing: Point = [0, 0.69, -1.87]
const width = (t: number, y: number) => hull(t, girth(t, y), 1, inside)[0]
const station = (z: number) => (z + 1.84) / length

function oar(draw: Skin, from: Point, to: Point) {
  const span = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const part = (knots: readonly (readonly [number, number | readonly [number, number]])[], finish: number) =>
    tube(
      draw,
      knots.map(([s]) => from.map((v, i) => v + ((to[i]! - v) * s) / span) as Point),
      knots.map(([, r]) => r),
      finish,
      8,
      [0, 1, 0],
    )
  part(
    [
      [0, 0],
      [0.003, 0.018],
      [0.13, 0.017],
      [0.135, 0.024],
      [1.2, 0.023],
      [1.64, 0.017],
      [1.75, [0.032, 0.015]],
      [1.88, [0.062, 0.011]],
      [2.06, [0.07, 0.009]],
    ],
    board + 0.3,
  )
  part(
    [
      [2.06, [0.07, 0.009]],
      [2.22, [0.071, 0.008]],
      [2.33, [0.06, 0.007]],
      [2.35, 0],
    ],
    ivory,
  )
  // The leather that turns in the rowlock.
  part(
    [
      [0.62, 0.023],
      [0.625, 0.028],
      [0.88, 0.028],
      [0.885, 0.023],
    ],
    board - 0.45,
  )
}

/** Close the end of a rail or a plank, where it is cut square to the keel. */
function cap(draw: Skin, [a, b, c, d]: readonly Point[], finish: number, aft: boolean) {
  const n: Point = [0, 0, aft ? 1 : -1]
  draw(a!, b!, c!, finish, n)
  draw(a!, c!, d!, finish, n)
}

/** `hung` draws what hangs plumb from the hook while the boat rolls. */
export function skiff(draw: Skin, hung: Skin, light: boolean, lamp: number) {
  const n = light ? 12 : 26
  const stations = Array.from({ length: n + 1 }, (_, i) => i / n)
  for (const side of [-1, 1]) {
    // The laps run out flush where the planks meet the stem.
    const line = (g: number, out: number) =>
      stations.map(t => hull(t, g, side, out * Math.min(1, 0.25 + 8 * t)))
    for (let k = 0; k < strakes; k++) {
      // Each plank overlaps the one below. Its lower edge throws the shadow.
      const paint = k === strakes - 1 ? ivory : sapphire
      const low = line(k / strakes, k ? lap : 0)
      sheet(draw, [low, line((k + 1) / strakes, 0.002)], [paint - 0.4, paint + 0.4], -side)
      if (k) sheet(draw, [line(k / strakes, 0.002), low], [paint - 0.45, paint - 0.45], -side)
      const end = (g: number, out: number) => hull(1, g / strakes, side, out)
      cap(draw, [low.at(-1)!, end(k + 1, 0.002), end(k + 1, inside), end(k, inside)], board, true)
    }
    const rows = [0, 0.25, 0.5, 0.75, 1]
    sheet(
      draw,
      rows.map(f =>
        stations.map(t => {
          const g = girth(t, 0.09)
          return hull(t, g + (1 - g) * f, side, inside)
        }),
      ),
      rows.map(f => board - 0.35 + 0.25 * f),
      side,
    )
    // Gunwale: a rail inside and outside the top plank, capped flat. It
    // stops within the thickness of the transom.
    const rail = (
      [
        [-0.034, -0.032],
        [-0.034, 0.012],
        [0.032, 0.012],
        [0.032, -0.03],
        [-0.034, -0.032],
      ] as const
    ).map(([x, y]) =>
      stations.map((t): Point => {
        const p = hull(Math.min(t, 0.9945), 1, side)
        return [side * Math.max(0.002, side * p[0] + x), p[1] + y, p[2]]
      }),
    )
    for (let j = 1; j < rail.length; j++)
      sheet(draw, [rail[j - 1]!, rail[j]!], [board + 0.42, board + 0.42], side)
    for (const end of [0, n])
      cap(
        draw,
        rail.map(edge => edge[end]!),
        board + 0.42,
        end > 0,
      )
    const frames = light ? 7 : 15
    for (let i = 0; i < frames; i++) {
      const t = 0.1 + (0.83 * i) / (frames - 1),
        g = girth(t, 0.09)
      const rib = [0, 0.3, 0.65, 1].map(f => hull(t, g + (0.985 - g) * f, side, inside - 0.007))
      tube(
        draw,
        rib,
        rib.map(() => [0.012, 0.018] as const),
        board + 0.05,
        5,
      )
    }
    // The rowlock stands on a pad behind the middle seat.
    const [x, y, z] = hull(station(0.2), 1, side)
    box(draw, [x, y + 0.018, z], 0.027, 0.012, 0.1, board)
    const horns = Array.from({ length: 8 }, (_, i): Point => {
      const a = Math.PI * (1.08 + 0.84 * (1 - i / 7)) + (i === 0 ? 0.5 : i === 7 ? -0.5 : 0)
      return [x, y + 0.092 + 0.04 * Math.sin(a), z + 0.042 * Math.cos(a)]
    })
    tube(
      draw,
      horns,
      horns.map(() => 0.008),
      brass,
      6,
      [1, 0, 0],
    )
    tube(
      draw,
      [
        [x, y + 0.02, z],
        [x, y + 0.055, z],
      ],
      [0.013, 0.009],
      brass,
      6,
    )
  }
  // Transom: varnished above the painted bottom, and crowned along the top.
  const across = [-1, -0.5, 0, 0.5, 1]
  const wet = girth(1, 0.1, 0)
  const panel = (shift: number, levels: readonly number[]) =>
    levels.map(g =>
      across.map((u): Point => {
        const [x, y, z] = hull(1, Math.min(1, g), 1)
        return [x * u, y + (g > 1 ? 0.02 + 0.035 * (1 - u * u) : 0), z + shift]
      }),
    )
  const bottom = panel(0.004, [0, 0.2, wet]),
    aft = panel(0.004, [wet, 0.58, 0.79, 1, 1.01])
  const fore = panel(-0.024, [0, 0.2, wet, 0.58, 0.79, 1, 1.01])
  sheet(
    draw,
    bottom,
    bottom.map(() => sapphire + 0.2),
  )
  sheet(
    draw,
    aft,
    aft.map(() => bench + 0.35),
  )
  sheet(
    draw,
    fore,
    fore.map(() => bench - 0.1),
    -1,
  )
  sheet(draw, [aft.at(-1)!, fore.at(-1)!], [bench + 0.25, bench + 0.25])
  // Keel and stem run in one curve, up to a head above the rail.
  const spine = [0.971, 0.97, 0.8, 0.62, 0.44, 0.27, 0.12, 0].map((t): Point => {
    const [, y, z] = hull(t, 0, 1)
    return [0, y - 0.028, z]
  })
  for (const g of [0.05, 0.1, 0.17, 0.26, 0.38, 0.55, 0.75, 1]) {
    const [, y, z] = hull(0, g, 1)
    spine.push([0, y - 0.028 * (1 - g) ** 6, z - 0.012])
  }
  const [, top, nose] = spine.at(-1)!
  spine.push([0, top + 0.07, nose - 0.014], [0, top + 0.074, nose - 0.014])
  const cut = spine.map((_, i) =>
    i === 0 || i === spine.length - 1 ? 0 : i < 8 ? ([0.043, 0.016] as const) : ([0.036, 0.027] as const),
  )
  tube(draw, spine, cut, board + 0.2, 8, [1, 0, 0])
  // The bilge is closed above the water, under loose floor boards.
  sheet(
    draw,
    stations.map(t => [-1, 1].map(side => hull(t, girth(t, 0.095), side, inside))),
    stations.map(() => board - 0.45),
    -1,
  )
  for (let i = -2; i <= 2; i++) {
    const x = 0.155 * i
    const fits = Array.from({ length: 60 }, (_, j) => 0.1 + 0.0135 * j).filter(
      t => width(t, 0.115) > Math.abs(x) + 0.085,
    )
    const from = length * fits[0]! - 1.84,
      to = length * fits.at(-1)! - 1.84
    box(draw, [x, 0.114, (from + to) / 2], 0.069, 0.009, (to - from) / 2, board + 0.12 * Math.sin(i * 5))
  }
  // Seats are cut to the slope of the planking at each edge.
  const seat = (z: number, d: number, tone: number, y = benchTop) => {
    const edge = (at: number, up: number): Point[] => {
      const w = width(station(at), y - 0.012)
      return [
        [-w, up, at],
        [w, up, at],
      ]
    }
    const rows = [
      edge(z - d, y - 0.026),
      edge(z - d, y),
      edge(z + d, y),
      edge(z + d, y - 0.026),
      edge(z - d, y - 0.026),
    ]
    for (let i = 1; i < rows.length; i++)
      sheet(draw, [rows[i - 1]!, rows[i]!], [bench + tone, bench + tone], -1)
  }
  seat(-0.93, 0.115, 0.1)
  seat(-0.1, 0.125, 0.25)
  for (const [i, z] of [1.1, 1.215, 1.33, 1.445].entries()) seat(z, 0.052, 0.1 * Math.sin(i * 3))
  seat(0.62, 0.025, -0.1, 0.17)
  // Breasthook across the bow, level with the rail.
  const tip = [0.004, 0.04, 0.08, 0.11]
  sheet(
    draw,
    tip.map(t =>
      [-1, 1].map((side): Point => {
        const [x, y, z] = hull(t, 1, side)
        return [x, y + 0.008, z]
      }),
    ),
    tip.map(() => bench + 0.2),
    -1,
  )
  oar(draw, [0.15, 0.324, -0.32], [0.29, 0.66, 1.98])
  oar(draw, [-0.26, 0.328, 1.32], [-0.17, 0.325, -1.03])
  if (lamp > 0) {
    // A short iron in the breasthook holds the lantern over the bow seat.
    const [, y, z] = hull(0.075, 1, 1)
    const bends = light ? 4 : 7
    const hook = Array.from({ length: bends + 1 }, (_, i): Point => {
      const a = Math.min(3.6, (3.9 * i) / bends)
      return [0, i ? 0.4 + 0.12 * Math.sin(a) : 0, 0.12 - 0.12 * Math.cos(a)]
    })
    tube(
      placed(draw, [0, y, z], 0, lamp),
      hook,
      hook.map((_, i) => (i < bends ? 0.012 : 0)),
      metal + 0.3,
      light ? 5 : 7,
      [1, 0, 0],
    )
    stormLamp(placed(hung, [0, y + 0.385 * lamp, z + 0.236 * lamp], 0.5, lamp), light, true)
  }
}
