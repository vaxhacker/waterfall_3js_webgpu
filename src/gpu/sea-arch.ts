import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bedrock, hash, strata, type Point, type Triangle } from '@waterfallsim/studio/graphics/bedrock'
import { bankScale } from '@waterfallsim/studio/graphics/bank-space'

export interface Boulder {
  x: number
  y: number
  rx: number
  ry: number
  tilt: number
}

/** A span of bedded rock with the outline of the boulders it replaces, so
 * every terrain seed keeps its own opening. `ground` is the bank it stands on. */
export function seaArch(
  s: Settings,
  span: Boulder[],
  tri: Triangle,
  preview: boolean,
  compact: boolean,
  ground: Float32Array,
) {
  // Both feet stand in the bank.
  for (const side of [-1, 1]) span.push({ x: -0.78 + 7 * side, y: 1, rx: 2, ry: 2, tilt: 0 })
  // Distance to the joined outline on a grid across the span.
  const pitch = 0.3,
    x0 = -12,
    y0 = -1.5,
    nx = 76,
    ny = 50
  const fill = (at: (x: number, y: number) => number) =>
    Float32Array.from({ length: nx * ny }, (_, k) =>
      at(x0 + (k % nx) * pitch, y0 + Math.floor(k / nx) * pitch),
    )
  const read = (cells: Float32Array) => (x: number, y: number) => {
    const u = Math.max(0, Math.min(nx - 1.01, (x - x0) / pitch)),
      v = Math.max(0, Math.min(ny - 1.01, (y - y0) / pitch))
    const i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j,
      k = i + nx * j
    return (
      (cells[k]! * (1 - a) + cells[k + 1]! * a) * (1 - b) +
      (cells[k + nx]! * (1 - a) + cells[k + nx + 1]! * a) * b
    )
  }
  const heap = read(
    fill((x, y) => {
      let d = Infinity
      for (const r of span) {
        const u = x - r.x,
          v = y - r.y,
          a = (u - r.tilt * v) / r.rx,
          b = (v + r.tilt * u) / r.ry
        const e = (Math.sqrt(Math.sqrt(a * a * a * a + b * b * b * b)) - 1) * Math.min(r.rx, r.ry)
        d = Math.min(d, e)
      }
      return d
    }),
  )
  // The boulders line a curve, with a solid core along it. Outside it and
  // inside it, rock reaches as far as the last boulder in that direction, so
  // the outline has no holes.
  const reach = fill((x, y) => {
    const u = (x + 0.78) / 6.8,
      v = Math.max(0, y - 1.35) / 8,
      q = Math.hypot(u, v),
      way = (q < 1 ? -0.25 : 0.25) / (Math.hypot(u / 6.8, v / 8) || 1)
    let d = Math.abs(q - 1) * 7.3 - 1.4
    for (let n = 0; n < 14; n++) d = Math.min(d, heap(x + (n * way * u) / 6.8, y + (n * way * v) / 8))
    return d
  })
  // Metres to the nearest change of sign. The boulders' own measure grows
  // several times too slowly beside a flat one.
  const metres = (from: Float32Array) => {
    const line: number[] = []
    from.forEach((d, k) => {
      const i = k % nx,
        j = Math.floor(k / nx),
        e = i + 1 < nx ? from[k + 1]! : d,
        f = j + 1 < ny ? from[k + nx]! : d
      if (d < 0 !== e < 0) line.push(i + d / (d - e), j)
      if (d < 0 !== f < 0) line.push(i, j + d / (d - f))
    })
    return from.map((d, k) => {
      let near = Infinity
      for (let n = 0; n < line.length; n += 2)
        near = Math.min(near, (line[n]! - (k % nx)) ** 2 + (line[n + 1]! - Math.floor(k / nx)) ** 2)
      return Math.sign(d) * pitch * Math.sqrt(near)
    })
  }
  // Keep only air, and then only rock, that a disc of radius .8 fits into. A
  // narrow notch would close to a speck of sky, and a thin tip looks like a blade.
  const disc = 0.8,
    air = metres(metres(reach).map(d => d - disc))
  const outline = read(metres(air.map(d => d + 2 * disc)).map(d => d - disc))
  // The banks are stretched once more with everything else on them.
  const spread = (z: number) => bankScale(s.opening, s.bankStart, z)
  // Hard beds stand out over soft ones, so each throws a shadow on the next.
  const seed = Math.round(s.terrainSeed) * 7919 + 5,
    shelf = strata(seed)
  // Each leg stands on one thick bed that spreads into the ground, 3 m high or
  // a metre higher than the bank before it. An undercut just above the bank
  // would make the leg seem to hang.
  const tops = new Float32Array(28).fill(3),
    front = spread(2)
  // One corner of each triangle is enough.
  for (let o = 0; o < ground.length; o += 24) {
    if (Math.abs(ground[o + 2]! - 2) > 0.8 || Math.abs(ground[o]!) > 12) continue
    const n = Math.round(ground[o]!) + 13
    for (let m = n - 1; m <= n + 1; m++) tops[m] = Math.max(tops[m]!, Math.min(4.6, ground[o + 1]! + 1))
  }
  const foot = (X: number, y: number) => {
    if (y > 9) return -1
    const at = Math.max(0, Math.min(26.9, X / front + 13)),
      n = Math.floor(at)
    return tops[n]! + (tops[n + 1]! - tops[n]!) * (at - n) + 0.132 * (X - (X < 0 ? -6.5 : 6.5)) - y
  }
  const base = (X: number, y: number) => Math.max(0, Math.min(1, 4 * foot(X, y)))
  const body = (X: number, y: number, z: number) => {
    const x = X / spread(z),
      u = (x + 0.78) / 6.8,
      v = Math.max(0, y - 1.35) / 8,
      q = Math.sqrt(u * u + v * v)
    const level = y - 0.132 * X - 0.06 * z,
      bed = Math.floor(level / 0.8),
      jut = hash(bed, 31, seed)
    // Towards the pool each bed breaks off further from the opening, in steps
    // of its own, so the thickness of the roof shows as a broken stair. The
    // feet stay whole, and go straight down where the boulders curved under.
    const stair = Math.max(0, Math.ceil((z + 0.5 + 1.2 * jut) / 1.2)) * (0.55 + 0.35 * hash(bed, 32, seed))
    const flat =
      outline(x, Math.max(1.3, y)) +
      0.05 +
      (q < 1 ? stair * Math.min(1, 5 - 5 * q, Math.max(0, y - 2) / 2.5) : 0)
    // The face stands as far forward as the boulders did, or stones of the bank
    // would poke through. At the outer edge a shelf would stick out as a blade.
    const proud = q < 1 ? 1 : Math.max(0, Math.min(1, -flat / 2))
    const below = foot(X, y),
      stand = Math.max(0, Math.min(1, 4 * below)),
      out = shelf.out(level) * (1 - stand) + 0.5 * stand
    const face = z - 1 - (0.45 + out + 0.15 * Math.max(0, below)) * proud,
      back = -2.35 - z
    const deep = Math.max(face, back)
    const p = Math.max(0, flat + 0.5),
      r = Math.max(0, deep + 0.5)
    return Math.sqrt(p * p + r * r) - 0.5 + Math.min(0, Math.max(flat, deep) + 0.5)
  }
  // A pale bed so low would light up the whole foot.
  const tone = (p: Point, shade: number) => Math.min(shade, 1.15 + 3 * Math.max(0, p[1] - 3))
  // Banks drawn together at the front keep their width at the back.
  const wide = Math.max(1, spread(2.6))
  // Where a leg stands out over the pool, its rock goes down to the floor.
  bedrock(
    (a, b, c, material, shade, ...normals) => {
      tri(a, b, c, material, [tone(a, shade[0]), tone(b, shade[1]), tone(c, shade[2])], ...normals)
    },
    body,
    [-11 * wide, -0.5, -3],
    [9.4 * wide, 12.6, 2.8],
    compact ? 0.3 : 0.22,
    preview ? 2 : 1,
    seed,
    1.5,
    0.1,
    0,
    0.75,
    0.25,
    ([x, y, z]) => [x / spread(z), y, z],
    base,
    -s.depth - 0.6,
  )
}
