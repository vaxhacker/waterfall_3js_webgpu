import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { bankScale } from '@waterfallsim/studio/graphics/bank-space'
import { placed, sheet, tube, type Mesh, type Skin } from '@waterfallsim/studio/graphics/joinery'
import {
  box,
  brass,
  copper,
  enamel,
  footing,
  glass,
  iron,
  oak,
  stone,
  tau,
  type Point,
} from '@waterfallsim/studio/graphics/waterfront-parts'

// Heights in metres at 1x. The lamp keeps its place in the sky, and the
// tower below it is as long as the ground allows.
const deck = 10.05,
  shaftTop = 9.2,
  lamp = 11.65,
  plinth = 0.72,
  shortest = 3.7
/** The core inside the plinth ends this far over the foot. The heights of the land hold it. */
const core = 0.6

const ring = (r: number, y: number, sides: number): Point[] =>
  Array.from({ length: sides + 1 }, (_, i) => {
    const a = (tau * i) / sides + tau / 2
    return [r * Math.sin(a), y, r * Math.cos(a)]
  })
const odd = (n: number) => {
  const x = Math.sin(n * 91.7 + 5.3) * 43758.5453
  return x - Math.floor(x) - 0.5
}

/** Where the ground carries the tower: the height most of its footprint
 * reaches, the lowest place in it, and the lowest that the pier's outer edge
 * has to reach. `land` are the triangles built so far,
 * and those from `banks` on still have to move apart with the opening. */
function ground(s: Settings, land: Float32Array, banks: number) {
  const reach = 2.5 * s.signalTower
  // The roof of a cave or an arch carries no tower.
  const roof = s.region === 'Cavern' || s.region === 'Sea arch' ? 7.5 : Infinity
  const spots = [[0, 0]]
  for (const [r, n] of [
    [0.385, 7],
    [0.7, 13],
    [1, 16],
  ] as const)
    for (let i = 0; i < n; i++)
      spots.push([r * reach * Math.sin((tau * i) / n), r * reach * Math.cos((tau * i) / n)])
  const heights = spots.map(() => -s.depth)
  const near = s.towerZ - reach,
    far = s.towerZ + reach
  for (let i = 0; i < land.length; i += 24) {
    const za = land[i + 2]!,
      zb = land[i + 10]!,
      zc = land[i + 18]!
    if ((za > far && zb > far && zc > far) || (za < near && zb < near && zc < near) || land[i + 6]! >= 1)
      continue
    const az = za - s.towerZ,
      bz = zb - s.towerZ,
      cz = zc - s.towerZ
    const wide = (k: number) =>
      land[k]! * (i < banks ? 1 : bankScale(s.opening, s.bankStart, land[k + 2]!)) - s.towerX
    const ax = wide(i),
      bx = wide(i + 8),
      cx = wide(i + 16)
    if (Math.min(ax, bx, cx) > reach || Math.max(ax, bx, cx) < -reach) continue
    const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
    if (Math.abs(area) < 1e-8) continue
    for (const [k, [x, z]] of spots.entries()) {
      const u = ((x! - ax) * (cz - az) - (z! - az) * (cx - ax)) / area
      const v = ((bx - ax) * (z! - az) - (bz - az) * (x! - ax)) / area
      if (u < 0 || v < 0 || u + v > 1) continue
      const y = land[i + 1]! * (1 - u - v) + land[i + 9]! * u + land[i + 17]! * v
      if (y < roof) heights[k] = Math.max(heights[k]!, y)
    }
  }
  const sole = Math.min(...heights),
    under = heights.slice(0, 21).sort((a, b) => a - b)
  const foot = under[13]!
  // In the pool the pier rises from the bed and the foot stands at the water.
  return foot < 0.15 ? { foot: 0, low: -s.depth, sole: -s.depth } : { foot, low: under[0]!, sole }
}

type Finish = Parameters<Skin>[3]
/** Metal near the lamp: the fraction of its finish says how much light it gets. */
const lampLit =
  (draw: Skin): Skin =>
  (a, b, c, finish, na, nb, nc) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2]
    const u = c[0] - a[0],
      v = c[1] - a[1],
      w = c[2] - a[2]
    const flat: Point = [y * w - z * v, z * u - x * w, x * v - y * u]
    const k = Math.hypot(...flat) || 1
    const lit = (p: Point, n: Point = [flat[0] / k, flat[1] / k, flat[2] / k]) => {
      const d = [-p[0], lamp - p[1], -p[2]] as const,
        far = Math.hypot(...d)
      return Math.min(
        0.45,
        (0.42 * Math.max(0, 0.08 + 0.92 * ((n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / far))) /
          (0.3 + 0.5 * far * far),
      )
    }
    const f = finish as number
    draw(a, b, c, [f + lit(a, na), f + lit(b, nb), f + lit(c, nc)] as Finish, na, nb, nc)
  }

/** An opening with a round head: a surround that stands out from the wall, and what fills it. */
function arch(
  draw: Skin,
  at: Point,
  yaw: number,
  half: number,
  spring: number,
  band: number,
  deep: number,
  sides: number,
  fill: (y: number) => number,
) {
  const wall = placed(draw, at, yaw)
  const curve = (r: number, z: number): Point[] => [
    [r, 0, z],
    ...Array.from(
      { length: sides + 1 },
      (_, i): Point => [
        r * Math.cos((tau * i) / (2 * sides)),
        spring + r * Math.sin((tau * i) / (2 * sides)),
        z,
      ],
    ),
    [-r, 0, z],
  ]
  const inner = curve(half, 0),
    back = curve(half, -0.07),
    outer = curve(half + band, 0),
    rim = curve(half + band, -deep)
  const quad = (a: Point, b: Point, c: Point, d: Point, finish: number) => {
    wall(a, b, c, finish)
    wall(a, c, d, finish)
  }
  for (let i = 1; i < inner.length; i++) {
    quad(outer[i - 1]!, outer[i]!, inner[i]!, inner[i - 1]!, trim)
    quad(rim[i - 1]!, rim[i]!, outer[i]!, outer[i - 1]!, trim)
    quad(inner[i - 1]!, inner[i]!, back[i]!, back[i - 1]!, trim)
  }
  // The head is filled as a fan, the part below it as one board.
  quad(back[0]!, back[1]!, back[sides + 1]!, back[sides + 2]!, fill(0))
  for (let i = 2; i < sides + 1; i++) wall(back[1]!, back[i]!, back[i + 1]!, fill(1))
}

// The fraction of the stone tells the shader which it is, see towerStone():
// dressed, rough from dark to light, or the wall from its foot to the gallery.
const trim = stone + 0.03
const rough = (tone: number) => stone + 0.12 + 0.1 * tone
const wallStone = (t: number) => stone + 0.2 + 0.25 * t

export function lighthouse(
  s: Settings,
  tri: Mesh,
  light: boolean,
  land: Float32Array = new Float32Array(),
  banks = 0,
) {
  const size = s.signalTower
  const site = ground(s, land, banks)
  // Over high ground the whole tower rises, so the lamp never sits in the rock.
  const lift = Math.max(0, site.foot - (deck - shortest) * size)
  const at: Point = [s.towerX, lift, s.towerZ]
  const foot = (site.foot - lift) / size
  // The door looks across the pool.
  const face = Math.atan2(-0.7 - s.towerX, 15 - s.towerZ)
  const draw = placed((a, b, c, f, l, m, n) => tri(a, b, c, 5.125, f, l, m, n), at, face, size)
  const solid = placed((a, b, c, f, l, m, n) => tri(a, b, c, 4, f, l, m, n), at, face, size)
  const lit = lampLit(draw)
  const around = light ? 24 : 36
  const lathe = (skin: Skin, knots: readonly (readonly [number, number])[], finish: number, sides = around) =>
    tube(
      skin,
      knots.map(([y]): Point => [0, y, 0]),
      knots.map(([, r]) => r),
      finish,
      sides,
    )

  // The wall widens toward the foot in one curve.
  const base = foot + plinth,
    tall = shaftTop - base,
    wide = 1.12 + 0.075 * tall
  const radius = (y: number) => {
    const u = Math.max(0, (shaftTop - y) / tall)
    return 1.12 + (wide - 1.12) * (0.5 * u + 0.5 * u ** 4)
  }
  const rows = light ? 7 : 9
  const levels = Array.from({ length: rows + 1 }, (_, i) => base - 0.05 + ((tall + 0.05) * i) / rows)
  sheet(
    draw,
    levels.map(y => ring(radius(y), y, around)),
    levels.map(y => wallStone((y - base) / tall)),
  )
  lathe(
    draw,
    [
      [shaftTop - 0.02, 1.1],
      [shaftTop, 1.2],
      [shaftTop + 0.1, 1.22],
      [shaftTop + 0.12, 1.12],
    ],
    trim,
  )
  const cove = [0, 0.3, 0.6, 1].map((t): [number, number] => [shaftTop + 0.1 + 0.68 * t, 1.12 + 0.3 * t * t])
  sheet(
    draw,
    cove.map(([y, r]) => ring(r, y, around)),
    cove.map(() => wallStone(1)),
  )

  // A pier of large rough stones, laid from the lowest ground up to the plinth.
  // Twelve courses are enough. Where it goes far down, those from the second
  // one under the water on are higher, or all of them if it stands on dry land.
  const deep = foot - (site.sole - lift) / size
  const courses = Math.min(12, 2 + Math.ceil((deep + 0.3) / 0.46))
  const wet = Math.ceil((base + lift / size) / 0.46) + 1,
    even = wet > courses - 3 ? 0 : wet
  const high = Math.max(0.46, (plinth + deep + 0.2 - 0.46 * even) / (courses - even))
  const level = (j: number) => base - 0.46 * Math.min(j, even) - high * Math.max(0, j - even)
  // In the pool the core goes down to the bed. On land it ends inside the pier
  // and widens with the courses, so no joint under water opens into the dark.
  const bed = foot ? level(courses) : (-s.depth - 0.28 - lift) / size
  lathe(
    solid,
    [
      [bed, wide + (foot ? 0.05 * courses + 0.1 : 0.3)],
      [foot + core, wide + 0.1],
      [foot + core + 0.001, 0],
    ],
    footing,
    16,
  )
  for (let j = 0; j < courses; j++) {
    const top = level(j),
      many = 12
    for (let i = 0; i < many; i++) {
      const id = 31 * j + i,
        r = wide + 0.24 + 0.05 * j + 0.1 * odd(id)
      const a = (tau * (i + 0.5 * (j % 2) + 0.16 * odd(id + 400))) / many,
        b = (tau * (i + 1 + 0.5 * (j % 2) + 0.16 * odd(((i + 1) % many) + 31 * j + 400))) / many
      block(
        draw,
        a + 0.012,
        b - 0.012,
        level(j + 1) + 0.01,
        top + (j ? 0 : 0.03 * odd(id + 50)),
        r,
        rough(odd(id + 90)),
      )
    }
  }

  // Door, steps and a lamp over them.
  const sill = wide + 0.14
  arch(draw, [0, base, sill], 0, 0.36, 1.12, 0.17, 0.42, light ? 4 : 8, y => (y ? glass : oak))
  // The steps go down to the ground or to the water. High over either, a landing is enough.
  const drop = plinth + Math.min(foot - (site.low - lift) / size, foot + 0.3),
    steps = drop < 3 ? Math.ceil(drop / 0.19) : 4
  for (let i = 0; i < steps; i++) {
    const half = (0.19 * (steps - i) + 0.2) / 2
    box(
      draw,
      [0, base - 0.19 * i - half, sill + 0.19 + 0.075 * i],
      0.6,
      half,
      0.23 + 0.075 * i,
      rough(0.6 * odd(i + 7)),
    )
  }
  lathe(
    placed(draw, [0, base + 1.98, sill + 0.17]),
    [
      [-0.13, 0],
      [-0.1, 0.07],
      [0.1, 0.085],
      [0.12, 0],
    ],
    glass,
    8,
  )
  lathe(
    placed(draw, [0, base + 1.98, sill + 0.17]),
    [
      [0.1, 0.13],
      [0.18, 0.05],
      [0.24, 0.03],
      [0.25, 0],
    ],
    iron,
    8,
  )
  box(draw, [0, base + 2.21, sill + 0.02], 0.025, 0.025, 0.17, iron)
  // Windows climb with the stair behind the wall.
  for (let k = 0, y = base + 2.45; y < shaftTop - 0.95; k++, y += 1.12) {
    const a = -0.95 + 0.95 * k,
      r = radius(y) + 0.1
    arch(draw, [r * Math.sin(a), y, r * Math.cos(a)], a, 0.15, 0.46, 0.09, 0.16, light ? 3 : 5, () => glass)
  }

  // The gallery on its brackets.
  const edge = 1.96
  lathe(
    draw,
    [
      [deck - 0.12, 1.38],
      [deck - 0.119, edge - 0.05],
      [deck - 0.09, edge],
      [deck - 0.02, edge],
    ],
    copper,
  )
  lathe(
    lit,
    [
      [deck - 0.02, edge],
      [deck, edge - 0.03],
      [deck + 0.001, 1.1],
    ],
    enamel,
  )
  const brackets = light ? 10 : 14
  for (let i = 0; i < brackets; i++) {
    const spun = placed(draw, [0, 0, 0], (tau * (i + 0.5)) / brackets)
    const bow = [0, 0.35, 0.7, 1].map(
      (t): Point => [
        0,
        shaftTop - 0.42 + 1.12 * Math.sin((t * tau) / 4),
        1.1 + 0.74 * (1 - Math.cos((t * tau) / 4)),
      ],
    )
    tube(
      spun,
      bow,
      bow.map(() => [0.045, 0.06] as const),
      enamel,
      4,
    )
  }
  const posts = light ? 16 : 24
  for (let i = 0; i < posts; i++) {
    const a = (tau * i) / posts,
      x = 1.87 * Math.sin(a),
      z = 1.87 * Math.cos(a)
    tube(
      lit,
      [
        [x, deck, z],
        [x, deck + 0.94, z],
      ],
      [0.02, 0.02],
      iron,
      4,
    )
  }
  for (const [y, r] of [
    [0.34, 0.013],
    [0.64, 0.013],
    [0.95, 0.028],
  ] as const)
    tube(
      lit,
      ring(1.87, deck + y, 24),
      Array<number>(25).fill(r),
      y > 0.9 ? brass : iron,
      y > 0.9 ? 4 : 3,
      [0, 1, 0],
    )

  // The lantern: a low wall, twelve open frames and the lens on its stand.
  const room = 1.15,
    sillY = deck + 0.78,
    head = deck + 2.42,
    frames = 12
  sheet(
    draw,
    [deck, sillY].map(y => ring(room, y, around)),
    [wallStone(0), wallStone(0)],
  )
  lathe(
    lit,
    [
      [sillY - 0.02, room],
      [sillY, room + 0.06],
      [sillY + 0.05, room + 0.06],
      [sillY + 0.06, room - 0.08],
      [sillY + 0.061, 0],
    ],
    copper,
  )
  for (let i = 0; i < frames; i++) {
    const a = (tau * (i + 0.5)) / frames,
      next = a + tau / frames
    const p = (y: number, w = a): Point => [room * Math.sin(w), y, room * Math.cos(w)]
    box(lit as never, p((sillY + head) / 2), 0.035, (head - sillY) / 2, 0.045, enamel, 0, a)
    for (const t of [0.36, 0.7])
      tube(
        lit,
        [p(sillY + (head - sillY) * t), p(sillY + (head - sillY) * t, next)],
        [0.018, 0.018],
        enamel,
        4,
        [0, 1, 0],
      )
  }
  lathe(
    lit,
    [
      [sillY + 0.05, 0.3],
      [sillY + 0.2, 0.26],
      [sillY + 0.21, 0.5],
      [sillY + 0.25, 0.5],
    ],
    brass,
    16,
  )
  const prisms = light ? 9 : 13,
    lens: [number, number][] = []
  for (let i = 0; i < prisms; i++) {
    const y = (t: number) => lamp + 0.74 * (2 * t - 1),
      at = (i + 0.5) / prisms
    const r = 0.5 + 0.4 * Math.sqrt(1 - (2 * at - 1) ** 2)
    lens.push([y(i / prisms) + 0.004, r - 0.05], [y(at), r], [y((i + 1) / prisms) - 0.004, r - 0.035])
  }
  sheet(
    draw,
    lens.map(([y, r]) => ring(r, y, light ? 16 : 20)),
    lens.map(() => glass + 0.2),
  )

  // The roof: a gutter, a ribbed copper dome, the vent ball and the vane.
  lathe(
    lit,
    [
      [head, 0],
      [head + 0.001, room + 0.02],
    ],
    copper,
  )
  lathe(
    draw,
    [
      [head, room + 0.02],
      [head + 0.06, 1.38],
      [head + 0.12, 1.42],
      [head + 0.2, 1.42],
      [head + 0.24, 1.32],
    ],
    copper,
  )
  const eaves = head + 0.24
  const curve = (t: number): [number, number] => [
    eaves + 1.12 * Math.sin((t * tau) / 4),
    0.17 + 1.14 * Math.cos((t * tau) / 4),
  ]
  const tiers = Array.from({ length: (light ? 5 : 6) + 1 }, (_, i) => curve(i / (light ? 5 : 6)))
  sheet(
    draw,
    tiers.map(([y, r]) => ring(r, y, around)),
    tiers.map(() => copper),
  )
  for (let i = 0; i < frames; i++) {
    const a = (tau * (i + 0.5)) / frames
    const rib = tiers.map(([y, r]): Point => [(r + 0.01) * Math.sin(a), y, (r + 0.01) * Math.cos(a)])
    tube(
      draw,
      rib,
      rib.map(() => 0.028),
      copper,
      4,
    )
  }
  const top = eaves + 1.12
  lathe(
    draw,
    [
      [top - 0.02, 0.24],
      [top + 0.16, 0.22],
      [top + 0.17, 0.33],
      [top + 0.22, 0.33],
      [top + 0.23, 0.12],
    ],
    copper,
    16,
  )
  const ball = Array.from({ length: 7 }, (_, i): [number, number] => [
    top + 0.5 - 0.29 * Math.cos((tau * i) / 12),
    i % 6 ? 0.29 * Math.sin((tau * i) / 12) : 0,
  ])
  lathe(draw, ball, brass, 14)
  lathe(
    draw,
    [
      [top + 0.76, 0.035],
      [15.6, 0.022],
      [15.72, 0],
    ],
    brass,
    6,
  )
  const vane = placed(draw, [0, 15.22, 0], 0.5)
  tube(
    vane,
    [
      [-0.62, 0, 0],
      [0.5, 0, 0],
      [0.501, 0, 0],
      [0.74, 0, 0],
    ],
    [0.024, 0.024, 0.09, 0],
    brass,
    4,
  )
  box(vane as never, [-0.56, 0, 0], 0.2, 0.13, 0.012, brass)
}

/** The lamp over the door lights the steps, the rocks and the water around it,
 * and no grass grows up through the pier. Christmas trees light the scene the
 * same way: `rows` are treeLamps in common.wgsl, two for each of seven. */
export function towerLight(s: Settings, rows: readonly number[], terrain: Terrain) {
  const size = s.signalTower
  let free = 0
  while (free < rows.length && rows[free + 3]!) free += 8
  if (!size || free + 16 > rows.length) return rows
  const foot = terrain.at(s.towerX, s.towerZ) - core * size
  const base = foot + plinth * size
  const wide = (1.12 + 0.075 * (shaftTop - plinth - Math.min(foot / size, deck - shortest))) * size
  const face = Math.atan2(-0.7 - s.towerX, 15 - s.towerZ),
    out = wide + 0.35 * size
  const hue = [0, 2 / 3, 1 / 3].map(k =>
    Math.min(1, Math.max(0, Math.abs(((s.signalHue / 360 + k) % 1) * 6 - 3) - 1)),
  )
  const lamp = hue.map(c => (0.046 + 0.954 * c ** 1.65) * s.signalPower * 0.28)
  const all = [...rows]
  all.splice(
    free,
    16,
    s.towerX + out * Math.sin(face),
    base + 1.4 * size,
    s.towerZ + out * Math.cos(face),
    0.6 * size,
    ...lamp,
    0.12 * size,
    s.towerX,
    foot,
    s.towerZ,
    0.01,
    0,
    0,
    0,
    (wide + 0.3 * size) / 1.15,
  )
  return all
}

/** One stone of the pier between two angles. Its face stands out from worn edges. */
function block(draw: Skin, a: number, b: number, low: number, high: number, r: number, finish: number) {
  const at = (w: number, y: number, d: number): Point => [d * Math.sin(w), y, d * Math.cos(w)]
  const da = 0.05 / r,
    dy = 0.06,
    mid = (a + b) / 2
  const rim = [
    at(a, low, r - 0.09),
    at(mid, low, r - 0.09),
    at(b, low, r - 0.09),
    at(b, high, r - 0.09),
    at(mid, high, r - 0.09),
    at(a, high, r - 0.09),
  ]
  const out = [
    at(a + da, low + dy, r),
    at(mid, low + dy, r + 0.02),
    at(b - da, low + dy, r),
    at(b - da, high - dy, r),
    at(mid, high - dy, r + 0.02),
    at(a + da, high - dy, r),
  ]
  const quad = (p: Point, q: Point, u: Point, v: Point) => {
    draw(p, q, u, finish)
    draw(p, u, v, finish)
  }
  for (let i = 0; i < 6; i++) quad(rim[i]!, rim[(i + 1) % 6]!, out[(i + 1) % 6]!, out[i]!)
  quad(out[0]!, out[1]!, out[4]!, out[5]!)
  quad(out[1]!, out[2]!, out[3]!, out[4]!)
  // The upper bed shows where the next course steps back.
  quad(rim[5]!, rim[4]!, at(mid, high, r - 0.5), at(a, high, r - 0.5))
  quad(rim[4]!, rim[3]!, at(b, high, r - 0.5), at(mid, high, r - 0.5))
}
