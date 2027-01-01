import type { Draw, Mesh, RedwoodPart, Sight } from '@waterfallsim/studio/graphics/redwoods/parts'
import { inWood, trunkAt, type Redwood } from '@waterfallsim/studio/graphics/redwoods/sites'
import { drawings } from '@waterfallsim/studio/graphics/redwoods/passes'

/** Cells that a patch of bark may have along one side, without its skirt. */
const sides = [5, 8, 12, 16, 20] as const,
  cells = 20
/** Bark runs upright, so cells are taller than wide, the more so from afar. The same as redTall in trunk.wgsl. */
const tallness = (far: number) => Math.min(10, Math.max(2, 0.25 * far))
/** Pixels between two corners for previews, Low, High and Ultra. */
const apart = [14, 13, 5.5, 4.5] as const
/** Metres between two corners in the sun's depth map and in the small pictures all around. */
const still = { sun: 0.4, around: 0.9 } as const
/** Corners stand closer along the outline of a trunk, by the cosine at which it is seen. The same as redEdge in trunk.wgsl. */
const edging = (facing: number) => {
  const s = Math.min(1, Math.max(0, (facing - 0.12) / 0.5))
  return 0.42 + 1.78 * s * s * (3 - 2 * s)
}
/** Trunks that stand back in the haze need fewer corners. The same as redSparse in trunk.wgsl. */
const sparse = (far: number) => {
  const s = Math.min(1, Math.max(0, (far - 22) / 18))
  return 1 + 0.6 * s * s * (3 - 2 * s)
}
/** Loose slabs, strips and fibres: how far away they show, the size of one patch of them and how many it holds. */
const loose = [
  { reach: 26, wide: 2.4, count: 36 },
  { reach: 12, wide: 0.6, count: 5 },
  { reach: 2.6, wide: 0.3, count: 80 },
] as const

/** One patch of a trunk as it lies in `Patches.data`: its middle, the direction it
 * faces, how far it bulges and reaches, and its span. No setting of a look is in it. */
const X = 0,
  Y = 1,
  Z = 2,
  NX = 3,
  NY = 4,
  NZ = 5,
  BULGE = 6,
  REACH = 7,
  HALF = 8,
  SLACK = 9,
  A0 = 10,
  A1 = 11,
  H0 = 12,
  H1 = 13,
  WIDE = 14,
  TALL = 15,
  BY_BEARING = 16,
  BY_HEIGHT = 17,
  DEPTH = 18,
  MOUTH = 19,
  LEAN = 20,
  SIZE = 21
/** Patches that are kept before the list starts over. */
const most = 40000

/** The patches of one trunk, each divided the first time a look needs it finer. */
class Patches {
  data = new Float64Array(256 * SIZE)
  /** The first four are the quarters of the whole trunk. */
  private count = 0
  /** A ball around the whole trunk. */
  readonly ball: readonly [x: number, y: number, z: number, radius: number]
  /** Bearings and rows of the lattice that each kind of loose bark lies on. */
  private readonly rows: (Float64Array | undefined)[][] = loose.map(() => [])
  private readonly frame: readonly [number, number, number, number, number, number]
  /** How high the mouth of the burnt hollow reaches along the axis, and how far to either side in radians:
   * the limits of redFootGone in foot.wgsl, and a little more. */
  private readonly mouth: readonly [tall: number, wide: number]

  constructor(
    readonly tree: Redwood,
    private readonly flare: number,
  ) {
    // Where bearings 0 and 90 degrees point, as redFrame in shape.wgsl.
    const {
        axis: [ax, ay, az],
        length,
        radius,
        bend,
      } = tree,
      upright = Math.abs(ay) >= 0.7,
      dot = upright ? ax : ay
    const x = (upright ? 1 : 0) - ax * dot,
      y = (upright ? 0 : 1) - ay * dot,
      z = -az * dot,
      norm = Math.hypot(x, y, z)
    const ux = x / norm,
      uy = y / norm,
      uz = z / norm
    this.frame = [ux, uy, uz, uy * az - uz * ay, uz * ax - ux * az, ux * ay - uy * ax]
    const start = -tree.deep,
      middle = trunkAt(tree, (start + length) / 2)
    this.ball = [
      middle.x,
      middle.y,
      middle.z,
      (length - start) / 2 + (1.4 + 1.05 * this.flare) * radius + 2 * Math.abs(bend),
    ]
    const { hollow, ground } = tree
    this.mouth = [
      1.36 * radius * (0.62 + 1.23 * hollow) + Math.max(0, ...ground) + 0.1,
      2 * (0.15 + 0.28 * hollow) + 0.32 * hollow + 0.04,
    ]
    this.restart()
  }
  /** Forget all but the quarters. */
  restart() {
    const { tree } = this
    this.count = 0
    for (let quarter = 0; quarter < 4; quarter++)
      this.add((quarter * Math.PI) / 2, ((quarter + 1) * Math.PI) / 2, -tree.deep, tree.length, 0)
  }
  get full() {
    return this.count > most
  }

  /** The two halves of a patch start here. */
  halves(patch: number, across: boolean) {
    const link = patch + (across ? BY_BEARING : BY_HEIGHT),
      known = this.data[link]!
    if (known) return known
    const { data } = this,
      a0 = data[patch + A0]!,
      a1 = data[patch + A1]!,
      h0 = data[patch + H0]!,
      h1 = data[patch + H1]!,
      depth = data[patch + DEPTH]! + 1
    const a = (a0 + a1) / 2,
      h = (h0 + h1) / 2
    const first = across ? this.add(a0, a, h0, h1, depth) : this.add(a0, a1, h0, h, depth)
    if (across) this.add(a, a1, h0, h1, depth)
    else this.add(a0, a1, h, h1, depth)
    this.data[link] = first
    return first
  }
  private add(a0: number, a1: number, h0: number, h1: number, depth: number) {
    const at = this.count++ * SIZE
    if (at + SIZE > this.data.length) {
      const larger = new Float64Array(2 * this.data.length)
      larger.set(this.data)
      this.data = larger
    }
    this.fill(this.data, at, a0, a1, h0, h1)
    this.data[at + BY_BEARING] = this.data[at + BY_HEIGHT] = 0
    this.data[at + DEPTH] = depth
    return at
  }
  private fill(data: Float64Array, at: number, a0: number, a1: number, h0: number, h1: number) {
    const {
        tree,
        flare,
        frame: [ux, uy, uz, vx, vy, vz],
      } = this,
      { radius } = tree
    const a = (a0 + a1) / 2,
      middle = trunkAt(tree, (h0 + h1) / 2),
      r = middle.radius,
      half = (a1 - a0) / 2
    const c = Math.cos(a),
      s = Math.sin(a),
      nx = ux * c + vx * s,
      ny = uy * c + vy * s,
      nz = uz * c + vz * s
    // How far the flare, the burls and the bark reach beyond the plain taper.
    const more = (h0 < 1.5 * radius ? 1.05 : h0 < 3 * radius ? 0.55 : 0.4) * flare * radius
    data[at + X] = middle.x + nx * r
    data[at + Y] = middle.y + ny * r
    data[at + Z] = middle.z + nz * r
    data[at + NX] = nx
    data[at + NY] = ny
    data[at + NZ] = nz
    data[at + BULGE] = r * (1 - Math.cos(half))
    data[at + REACH] = Math.hypot(Math.min(half, 1.6) * (r + more), (h1 - h0) / 2) + more
    data[at + HALF] = half
    // The skirt of a patch reaches up to a tenth of its size past its span.
    const [tall, wide] = this.mouth
    const burnt =
      tree.hollow > 0 &&
      tree.wood !== 'leader' &&
      h0 - 0.1 * (h1 - h0) < tall &&
      Math.cos(a - tree.scar) > Math.cos(Math.min(Math.PI, 1.2 * half + wide))
    data[at + MOUTH] = +burnt
    // The flare leans out further than the trunk above it.
    data[at + LEAN] = h0 < 3 * radius ? 0.15 : 0.06
    // A wide patch faces every way. Elsewhere ridges and folds may show a little past the edge of the trunk.
    data[at + SLACK] =
      half >= 1 ? 2 : Math.sin(Math.min(1.5, half + (h0 < 1.5 * radius ? 0.75 * flare : 0.42)))
    data[at + A0] = a0
    data[at + A1] = a1
    data[at + H0] = h0
    data[at + H1] = h1
    data[at + WIDE] = (a1 - a0) * (trunkAt(tree, h0).radius + (h0 < radius ? 0.35 * flare * radius : 0))
    data[at + TALL] = h1 - h0
  }
  /** One row of the lattice for loose bark, all the way around the trunk. */
  row(kind: number, y: number, around: number, wide: number) {
    const known = this.rows[kind]![y]
    if (known) return known
    const data = new Float64Array(around * SIZE),
      da = (2 * Math.PI) / around
    for (let x = 0; x < around; x++) this.fill(data, x * SIZE, x * da, (x + 1) * da, y * wide, (y + 1) * wide)
    this.rows[kind]![y] = data
    return data
  }
}

/** Rows to draw, which come out with the nearest first. */
class Queue {
  private keys = new Float64Array(1024)
  private count = 0
  private readonly rows: { mesh: Mesh; row: number[] }[] = []
  add(far: number, mesh: Mesh, row: number[]) {
    if (this.count === this.keys.length) {
      const larger = new Float64Array(2 * this.count)
      larger.set(this.keys)
      this.keys = larger
    }
    // The place in the list rides in the low digits of the distance, so that plain numbers can be sorted.
    this.keys[this.count] = Math.floor(far * 1024) * 65536 + this.count
    this.rows[this.count++] = { mesh, row }
  }
  draw(pass: string, draw: Draw) {
    for (const key of this.keys.subarray(0, this.count).sort()) {
      const { mesh, row } = this.rows[key % 65536]!
      draw(pass, mesh, row)
    }
    this.count = this.rows.length = 0
  }
}

/** One grid for every pair of sides, by the numbers of cells that fit across and along. */
const grids = Array.from({ length: cells + 1 }, (_, across) =>
  Array.from({ length: cells + 1 }, (_, along) => {
    const columns = sides.find(n => n >= across) ?? cells,
      rows = sides.find(n => n >= along) ?? cells
    return { mesh: { grid: [columns + 2, rows + 2] } as const, count: columns + 32 * rows }
  }),
)
const tatters = loose.map(({ count }) => ({ quads: 3 * count }))

export const trunk: RedwoodPart = {
  ...drawings.trunk,
  create() {
    let trunks: Patches[] = [],
      flare = 0
    const bark = new Queue(),
      mouth = new Queue(),
      torn = new Queue()
    return {
      grow({ wood, s }) {
        flare = s.redwoodFlare
        trunks = wood.map(tree => new Patches(tree, Math.max(1, flare)))
      },
      aim({ view, eye: { x: ex, y: ey, z: ez }, pixels, level, sees }: Sight, draw) {
        const fixed = view === 'sun' || view === 'around' ? still[view] : 0
        // Low and the mirror make do with fewer corners and with plain bark, which the sign tells the shader.
        const plain = level < 2 || view !== 'camera',
          each = fixed ? 0 : apart[plain ? Math.min(1, level) : level]! / pixels
        for (const [i, patches] of trunks.entries()) {
          const { tree, ball } = patches
          if (!sees(...ball)) continue
          // An eye that is led around a trunk may pass through it for a moment, and then looks out as if it were not there.
          if (view === 'camera' && inWood(tree, flare, ex, ey, ez)) continue
          if (patches.full) patches.restart()
          const visit = (patch: number) => {
            const { data } = patches
            const x = data[patch + X]!,
              y = data[patch + Y]!,
              z = data[patch + Z]!,
              dx = ex - x,
              dy = ey - y,
              dz = ez - z
            const away = Math.sqrt(dx * dx + dy * dy + dz * dz),
              toward = data[patch + NX]! * dx + data[patch + NY]! * dy + data[patch + NZ]! * dz
            const slack = data[patch + SLACK]!,
              reach = data[patch + REACH]!
            // The far side of the trunk.
            if (!fixed && slack <= 1 && toward <= -slack * away - data[patch + BULGE]!) return
            if (!sees(x, y, z, reach)) return
            const far = Math.max(0.3, away - reach)
            // The least cosine at which any of it can be seen.
            const facing = Math.max(
              0,
              Math.abs(toward) / Math.max(0.01, away) - data[patch + HALF]! - data[patch + LEAN]!,
            )
            const cell = fixed || each * far * sparse(far) * edging(facing)
            const wide = data[patch + WIDE]!,
              tall = data[patch + TALL]! / (fixed ? 4 : tallness(far)),
              size = Math.max(wide, tall)
            if (size > cells * cell && data[patch + DEPTH]! < 16) {
              const first = patches.halves(patch, wide > tall)
              visit(first)
              visit(first + SIZE)
              return
            }
            const { mesh, count } =
              grids[Math.min(cells, Math.ceil(wide / cell))]![Math.min(cells, Math.ceil(tall / cell))]!
            const queue = data[patch + MOUTH] ? mouth : bark
            queue.add(far, mesh, [
              i,
              data[patch + H0]!,
              data[patch + H1]!,
              fixed,
              data[patch + A0]!,
              data[patch + A1]!,
              count,
              plain ? -each : each,
            ])
          }
          for (let quarter = 0; quarter < 4; quarter++) visit(quarter * SIZE)
          if (view !== 'camera' || level < 2 || tree.wood !== 'tree') continue
          // The slabs, strips and fibres that have come loose. Their patches stay where
          // they are, however the bark is divided.
          const { radius, length } = tree,
            beside = Math.sqrt((ex - tree.x) ** 2 + (ez - tree.z) ** 2) - 2 * radius
          const middle = (ey - tree.y) / Math.max(0.2, tree.axis[1])
          for (const [kind, { reach: shown, wide }] of loose.entries()) {
            // The bark of a sequoia crumbles, it does not peel.
            if (beside > shown || (tree.column && kind < 2)) continue
            const around = Math.max(4, Math.round((2 * Math.PI * radius) / wide)),
              da = (2 * Math.PI) / around
            const top = Math.min(Math.floor(length / wide), (middle + shown) / wide)
            for (let y = Math.max(0, Math.floor((middle - shown) / wide)); y <= top; y++) {
              const row = patches.row(kind, y, around, wide)
              for (let at = 0; at < row.length; at += SIZE) {
                const px = row[at + X]!,
                  py = row[at + Y]!,
                  pz = row[at + Z]!,
                  dx = ex - px,
                  dy = ey - py,
                  dz = ez - pz,
                  reach = row[at + REACH]!
                const away = Math.sqrt(dx * dx + dy * dy + dz * dz),
                  far = Math.max(0.3, away - reach)
                if (far >= shown) continue
                const slack = row[at + SLACK]!
                if (
                  slack <= 1 &&
                  row[at + NX]! * dx + row[at + NY]! * dy + row[at + NZ]! * dz <=
                    -slack * away - row[at + BULGE]!
                )
                  continue
                if (sees(px, py, pz, reach))
                  torn.add(far, tatters[kind]!, [
                    i,
                    row[at + A0]!,
                    row[at + H0]!,
                    1 + ((131 * y + (7 * at) / SIZE + 53 * kind) % 997),
                    da,
                    wide,
                    1 / pixels,
                    kind,
                  ])
              }
            }
          }
        }
        bark.draw('bark', draw)
        mouth.draw('mouth', draw)
        torn.draw('loose', draw)
      },
    }
  },
}
