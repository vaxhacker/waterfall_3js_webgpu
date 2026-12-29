import type { Grove, Mesh, RedwoodPart } from '@waterfallsim/studio/graphics/redwoods/parts'
import { dice, type Land, type Redwood } from '@waterfallsim/studio/graphics/redwoods/sites'
import { drawings } from '@waterfallsim/studio/graphics/redwoods/passes'

/** Points along the middle of one root. */
const knots = 8
/** Patches of litter around one trunk, and the places in each where the ground is measured. */
const sectors = 16,
  across = 4,
  outward = 8
/** Metres between the places where the ground is measured. */
const cell = 0.2

type Row = readonly number[]
/** A ball around a thing, to tell whether it is in sight. */
interface Ball {
  x: number
  y: number
  z: number
  reach: number
}
/** What is drawn with any of several meshes keeps a row for each, since a look at the grove has no time to make them. */
interface Root extends Ball {
  length: number
  rows: readonly Row[]
}
interface Bed extends Ball {
  rows: readonly Row[]
}
/** A strip of bark or a stick. */
interface Shed extends Ball {
  rows: readonly Row[]
  lies: boolean
}
/** `rare` is the least of Ferns and sorrel at which it grows. */
interface Shoot extends Ball {
  mesh: Mesh
  row: Row
  rare: number
}
/** What lies and grows around a trunk, with the number of the tree in its rows. It takes a thousand looks at the ground. */
interface Ground {
  index: number
  roots: readonly Root[]
  shoots: readonly Shoot[]
  beds: readonly Bed[]
  shed: readonly Shed[]
  tallest: number
}
/** What follows the cells in RedCave and in RedSill. */
interface Cave {
  walls: Row
  sill: Row
}
/** The foot of one tree. Its cave and its ground are worked out when they first come in sight, and last as long as
 * `key`, all that they follow from. Until a new ground is settled, the one before serves. */
interface Foot {
  tree: Redwood
  index: number
  key: string
  cave?: Cave
  ground?: Ground
  settled: boolean
  far: number
  seen: boolean
}
const grids = (...sizes: [number, number][]) => sizes.map(grid => ({ grid }) as const)
const rootMeshes = grids([28, 72], [16, 36], [8, 14]),
  bedMeshes = grids([10, 14], [5, 7]),
  shedMeshes = grids([8, 12], [4, 5])
/** The same ground for a tree that has another number now. */
function renumbered(ground: Ground, index: number): Ground {
  if (ground.index === index) return ground
  const again = <T extends { rows: readonly Row[] }>(list: readonly T[]) =>
    list.map(one => ({ ...one, rows: one.rows.map(([, ...rest]) => [index, ...rest]) }))
  return { ...ground, index, roots: again(ground.roots), beds: again(ground.beds) }
}
/** Heights measured in one look at the grove. */
const someHeights = 1600

/** How far a buttress stands out, 0 in a crease, and how strong it is: redFolds and redStrong in foot.wgsl. */
function buttress({ seed, folds }: Redwood, a: number) {
  const w = a + 0.2 * Math.sin(2 * a + seed * 17) + 0.13 * Math.sin(3 * a + seed * 41)
  return {
    lobe: Math.abs(Math.sin(0.5 * folds * w + seed * 9)),
    strong: 0.76 + 0.28 * Math.sin(a + seed * 23) + 0.2 * Math.sin(2 * a + seed * 31),
  }
}
/** The ground that a trunk stands in, metres above its foot: redGround in shape.wgsl. */
export function groundAt({ ground }: Redwood, a: number) {
  const s = 8 * (a / (2 * Math.PI) - Math.floor(a / (2 * Math.PI))),
    i = Math.floor(s),
    f = s - i,
    u = f * f * (3 - 2 * f)
  return ground[i % 8]! * (1 - u) + ground[(i + 1) % 8]! * u
}
/** Metres from the axis to the wood at some metres above that ground, without the small ridges. */
export function woodAt(tree: Redwood, a: number, flare: number, up = 0) {
  const { lobe, strong } = buttress(tree, a),
    fade = (far: number) => Math.exp(-Math.max(0, up) / tree.radius / far)
  return (
    tree.radius *
    (1 +
      flare *
        (tree.column
          ? 0.27 * fade(2.2) + 0.4 * lobe ** 0.6 * (0.62 + 0.38 * strong) * fade(1)
          : 0.24 * fade(2.3) +
            (0.29 * lobe * fade(0.72 + 0.8 * strong) + 0.27 * lobe ** 3 * fade(0.21)) * strong))
  )
}
/** Bearings where the buttresses stand out most. */
function crests(tree: Redwood) {
  const count = 180,
    out = Array.from({ length: count }, (_, i) => buttress(tree, (2 * Math.PI * i) / count).lobe)
  return out.flatMap((v, i) =>
    v >= out.at(i - 1)! && v > out[(i + 1) % count]! ? [(2 * Math.PI * i) / count] : [],
  )
}
const between = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/** The ground around one tree without its smallest stones. Each place is measured once, when it is first asked for. */
class Plot {
  /** Places measured so far. */
  measured = 0
  private readonly half: number
  private readonly heights: Float32Array
  constructor(
    private readonly tree: Redwood,
    private readonly land: Land,
  ) {
    this.half = Math.ceil((1.7 * tree.radius + 5.4 * tree.radius ** 0.7) / cell)
    this.heights = new Float32Array((2 * this.half + 1) ** 2).fill(NaN)
  }
  private readonly corner = (across: number, along: number) => {
    const { half, heights, tree, land } = this,
      last = 2 * half,
      i = Math.max(0, Math.min(last, across)),
      j = Math.max(0, Math.min(last, along))
    const at = i + (last + 1) * j,
      known = heights[at]!
    if (!Number.isNaN(known)) return known
    this.measured++
    heights[at] = land(tree.x + (i - half) * cell, tree.z + (j - half) * cell)
    return heights[at]!
  }
  readonly at: Land = (x, z) => {
    const u = (x - this.tree.x) / cell + this.half,
      v = (z - this.tree.z) / cell + this.half,
      i = Math.floor(u),
      j = Math.floor(v),
      f = u - i,
      g = v - j
    return (
      (this.corner(i, j) * (1 - f) + this.corner(i + 1, j) * f) * (1 - g) +
      (this.corner(i, j + 1) * (1 - f) + this.corner(i + 1, j + 1) * f) * g
    )
  }
}

/** Roots that carry the buttresses on over the ground. Each looks for its way: along
 * the slope rather than up it, over low rocks, down the face of a bank. It forks,
 * grows thin and goes under. */
export function rootsOf(
  tree: Redwood,
  index: number,
  flare: number,
  land: Land,
  taken: (x: number, z: number) => boolean,
): Root[] {
  const { seed, radius, scar, hollow, column } = tree,
    random = dice(Math.round(seed * 1e6) + 31),
    list: Root[] = []
  /** How far the ground falls away on one side of a place, beyond what a root can lie over. */
  const overhang = ({ x, y, z }: { x: number; y: number; z: number }, way: number) => {
    const across = -0.3 * Math.sin(way),
      along = 0.3 * Math.cos(way)
    return Math.max(0, y - 0.25 - Math.min(land(x + across, z + along), land(x - across, z - along)))
  }
  const grow = (
    x: number,
    y: number,
    z: number,
    way: number,
    long: number,
    wide: number,
    forks: number,
    first = false,
  ) => {
    const points: number[][] = [],
      step = long / (knots - 1),
      widthAt = (s: number) => wide * (1 - 0.84 * s ** 0.8)
    let at = { x, y, z },
      heading = way,
      under = 0,
      open = knots
    for (let j = 0; j < knots; j++) {
      const s = j / (knots - 1)
      // Its last third goes under, below the lowest ground beside it but not down
      // a cliff: ledges are hollow, and it would hang out of them.
      const end = Math.max(0, s - 0.66) / 0.34,
        floor = end
          ? Math.max(
              at.y - 0.7,
              Math.min(
                at.y,
                ...[0, 1, 2, 3].map(k =>
                  land(at.x + 0.3 * Math.cos((k * Math.PI) / 2), at.z + 0.3 * Math.sin((k * Math.PI) / 2)),
                ),
              ),
            )
          : at.y
      points.push([
        at.x - tree.x,
        floor - tree.y - under - (0.22 + 1.1 * wide) * end,
        at.z - tree.z,
        widthAt(s),
      ])
      let best = Infinity,
        next = at,
        course = heading
      for (const turn of [-0.8, -0.4, 0, 0.4, 0.8]) {
        const to: number = heading + turn,
          look = land(at.x + Math.cos(to) * step, at.z + Math.sin(to) * step)
        // Down a bank it takes a shorter stride, so that it keeps to the face.
        const slope = (look - at.y) / step,
          stride = step / Math.hypot(1, slope)
        const spot = {
          x: at.x + Math.cos(to) * stride,
          y: at.y + slope * stride,
          z: at.z + Math.sin(to) * stride,
        }
        const cost =
          1.1 * Math.max(0, slope) +
          0.55 * Math.max(0, -slope) +
          0.3 * Math.abs(turn) +
          0.55 * between(to, way) +
          0.75 * random() +
          (taken(spot.x, spot.z) ? 9 : 0) +
          3 * overhang(spot, to)
        if (cost < best) [best, next, course] = [cost, spot, to]
      }
      heading = course
      next.y = land(next.x, next.z)
      const ahead = land(at.x + 0.6 * Math.cos(heading), at.z + 0.6 * Math.sin(heading))
      if (at.y - next.y > 0.85 * step || at.y - ahead > 1.5) {
        if (j < 2) return
        // At a cliff it goes under, and the rest of it lies back below its last
        // stride. Farther down or to the side it would look out of the rock.
        const [ex = 0, ey = 0, ez = 0] = points[j]!,
          [bx = 0, by = 0, bz = 0] = points[j - 1]!
        points[j]![1] = ey - 1.6 * wide
        open = j
        for (let k = j + 1; k < knots; k++) {
          const back = (0.9 * (k - j)) / (knots - 1 - j)
          points.push([
            ex + (bx - ex) * back,
            Math.min(ey, by) - 1.6 * wide - 0.5 * back,
            ez + (bz - ez) * back,
            widthAt(k / (knots - 1)),
          ])
        }
        break
      }
      // Into a steep bank or below a log it dives.
      if (best > 9 || next.y - at.y > 1.1 * step) {
        under += 0.6 * step
        next = { x: at.x + Math.cos(heading) * step, y: at.y, z: at.z + Math.sin(heading) * step }
      }
      at = next
    }
    const own = random(),
      tiles = Math.max(1, Math.round(4.2 * wide)),
      [a = [], b = []] = [points[0], points.at(-1)]
    const [mx = 0, my = 0, mz = 0] = [0, 1, 2].map(i => (a[i]! + b[i]!) / 2)
    list.push({
      x: tree.x + mx,
      y: tree.y + my,
      z: tree.z + mz,
      reach:
        Math.max(...points.map(([px = 0, py = 0, pz = 0]) => Math.hypot(px - mx, py - my, pz - mz))) +
        2 * wide,
      length: Math.hypot(x - tree.x, z - tree.z) + long,
      rows: rootMeshes.map(({ grid }) => [index, own, long, +first, ...points.flat(), ...grid, tiles, 0]),
    })
    if (!forks) return
    // It forks where it lies open.
    for (let i = 0; i < forks; i++) {
      const [px = 0, py = 0, pz = 0, width = 0] = points[1 + Math.floor(Math.min(3.4, open - 1) * random())]!,
        side = i ? -1 : 1
      if (random() < 0.78)
        grow(
          tree.x + px,
          tree.y + py,
          tree.z + pz,
          way + side * (0.5 + 0.5 * random()),
          long * (0.4 + 0.3 * random()),
          0.72 * width,
          forks - 1,
        )
    }
  }
  for (const a of crests(tree)) {
    const { strong } = buttress(tree, a),
      reach = random(),
      thick = random()
    if (hollow && between(a, scar) < 0.24 + 0.5 * hollow) continue
    // The first point lies inside the flare. Sequoias show little of their roots.
    const short = column ? 0.55 : 1,
      over = (far: number) => land(tree.x + Math.cos(a) * far, tree.z + Math.sin(a) * far) - tree.y
    let start = woodAt(tree, a, flare) - 0.3 * radius,
      hidden = false
    // On a rock against the foot it begins higher up, where the wood is narrower.
    for (let look = 0; look < 4 && !hidden; look++) {
      const wood = woodAt(tree, a, flare, over(start) - groundAt(tree, a))
      hidden = start <= wood - 0.15 * radius
      if (!hidden) start = wood - 0.3 * radius
    }
    // Its open end would show, or it would hang from a cliff that the trunk leans against.
    if (!hidden || over(start) > 0.55 * radius + 0.2) continue
    if (over(start + 0.5 * radius) > 0.55 * radius + 0.2) continue
    const x = tree.x + Math.cos(a) * start,
      z = tree.z + Math.sin(a) * start
    const long = short * radius ** 0.7 * (1.5 + 1.7 * reach) * strong
    // One that is thick for its length would bend like a sleeve.
    grow(
      x,
      land(x, z),
      z,
      a,
      long,
      Math.min(0.12 * long, radius ** 0.8 * (0.135 + 0.06 * thick) * Math.sqrt(flare * strong)),
      column ? 0 : radius > 0.9 ? 2 : 1,
      true,
    )
  }
  return list
}

/** Shoots come up in groups on a ring just outside the wood. */
function shootsOf(tree: Redwood, flare: number, land: Land): Shoot[] {
  const { seed, radius, scar, hollow } = tree,
    random = dice(Math.round(seed * 1e6) + 77),
    list: Shoot[] = []
  const groups = Math.round(3 + 2.6 * radius)
  for (let i = 0; i < groups; i++) {
    const middle = 2 * Math.PI * random(),
      count = 7 + Math.floor(17 * random() ** 1.3),
      wide = 0.1 + 0.22 * random(),
      size = random()
    for (let k = 0; k < count; k++) {
      const a = middle + wide * (random() - 0.5) * 2,
        far = woodAt(tree, a, flare) + 0.04 + 0.3 * random() ** 2
      const tall = (0.22 + 1.05 * size * random() + 0.25 * random()) * Math.min(1, 0.5 + 0.4 * radius),
        own = random(),
        lean = 0.1 + 0.45 * random()
      const x = tree.x + Math.cos(a) * far,
        z = tree.z + Math.sin(a) * far,
        y = land(x, z)
      const rare = random()
      if (y < 0.04 || (hollow && between(a, scar) < 0.12 + 0.38 * hollow)) continue
      const sprays = Math.round(5 + 9 * tall)
      list.push({
        x,
        y: y + tall / 2,
        z,
        reach: tall,
        rare,
        mesh: { quads: 3 + 2 * sprays },
        row: [x, y - 0.02, z, own, a + 1.2 * (random() - 0.5), tall, lean, sprays],
      })
    }
  }
  return list
}

/** Strips of bark and sticks that lie around the foot. Some of the bark leans against the wood. */
function shedOf(tree: Redwood, flare: number, land: Land): Shed[] {
  const { seed, radius, scar, hollow, y } = tree,
    random = dice(Math.round(seed * 1e6) + 113)
  if (radius < 0.5) return []
  return Array.from({ length: Math.round(9 + 9 * radius) }, () => {
    const a = 2 * Math.PI * random(),
      stick = random() < 0.42,
      long = stick ? 0.25 + 0.9 * random() ** 2 : 0.16 + 0.75 * random() ** 2,
      own = random()
    const leans = !stick && random() < 0.3,
      gap = leans ? 0.16 + 0.2 * random() : 0.1 + 1.2 * random() ** 1.4
    const way = leans ? a + Math.PI + 0.9 * (random() - 0.5) : 2 * Math.PI * random()
    const wide = stick ? 0.007 + 0.013 * random() : 0.022 + 0.055 * random(),
      bow = (stick ? 0.03 : 0.06) * random() * long
    const from = woodAt(tree, a, flare) + gap,
      x0 = tree.x + Math.cos(a) * from,
      z0 = tree.z + Math.sin(a) * from
    const flat = leans ? long * 0.55 : long,
      x1 = x0 + Math.cos(way) * flat,
      z1 = z0 + Math.sin(way) * flat
    const y0 = land(x0, z0) + 0.055,
      y1 = leans ? y0 + long * 0.8 : land(x1, z1) + 0.055
    return {
      x: x0,
      y: y0,
      z: z0,
      reach: long,
      rows: shedMeshes.map(({ grid }) => [x0, y0, z0, own, x1, y1, z1, wide, bow, +stick, ...grid]),
      lies:
        y0 > 0.02 &&
        Math.abs(y0 - y) < 1.8 &&
        Math.abs(y1 - y0) < 0.85 * long &&
        !(hollow && between(a, scar) < 0.15 + 0.4 * hollow),
    }
  }).filter(({ lies }) => lies)
}

/** The ground under the litter around the trunk. */
function bedsOf({ x, y, z, radius }: Redwood, index: number, flare: number, land: Land): Bed[] {
  const wide = 0.45 + 0.32 * radius,
    near = 0.92 * radius,
    far = radius * (1 + 0.98 * flare) + 1.5 * wide
  return Array.from({ length: sectors }, (_, i): Bed => {
    const a0 = (2 * Math.PI * i) / sectors,
      a1 = (2 * Math.PI * (i + 1)) / sectors,
      middle = (a0 + a1) / 2,
      r = (near + far) / 2
    const ground = Array.from({ length: across * outward }, (_, k) => {
      const a = a0 + ((a1 - a0) * (k % across)) / (across - 1),
        d = near + ((far - near) * Math.floor(k / across)) / (outward - 1)
      return land(x + Math.cos(a) * d, z + Math.sin(a) * d) - y
    })
    return {
      x: x + Math.cos(middle) * r,
      y,
      z: z + Math.sin(middle) * r,
      reach: Math.hypot((far - near) / 2, 0.2 * far) + 1.1,
      rows: bedMeshes.map(({ grid }) => [index, wide, ...grid, a0, a1, near, far, ...ground]),
    }
  })
}

/** The room for a cave between the bark and the rock that the trunk stands on: how far its floor lies above
 * the ground at its mouth, which share of its depth is free, and the rock in it for redSillRock in foot.wgsl. */
function caveOf(tree: Redwood, flare: number, land: Land): Cave {
  const { x, y, z, radius, scar, hollow } = tree
  const mouth = groundAt(tree, scar),
    half = 1.15 * radius * (0.3 + 0.36 * hollow),
    front = woodAt(tree, scar, flare)
  // As redMouthTall and the walls of the cave in foot.wgsl.
  const tall = radius * (0.62 + 1.23 * hollow),
    full = radius * (0.6 + 0.95 * hollow)
  const rock = (deep: number, side: number) => {
    const far = front - deep
    return (
      land(
        x + Math.cos(scar) * far - Math.sin(scar) * side,
        z + Math.sin(scar) * far + Math.cos(scar) * side,
      ) - y
    )
  }
  // The trunk narrows above its toes, and its walls with it: higher up they lie farther in by this much, pockets and all.
  const lean = 0.22 * radius
  // Rock that stands higher than this across the middle ends the cave.
  const steps = 10,
    blocked = Array.from({ length: steps + 1 }, (_, d) =>
      Math.max(...[-0.4, 0, 0.4].map(k => rock(((full + lean) * d) / steps, half * k))),
    ).findIndex(high => high - mouth > 0.5 * tall)
  const share = blocked < 0 ? 1 : Math.max(0.3, (blocked - 1) / steps),
    deep = full * share
  // On either side the wall draws in as far as it must to pass before such rock, along the line that redCaveWall takes.
  const mean = (0.15 + 0.28 * hollow) * front,
    wide = Math.max(mean, radius * (0.3 + 0.36 * hollow))
  const sides = [-1, 1].map(
    hand =>
      [1, 0.75, 0.5, 0.25].find(free =>
        [0.2, 0.4, 0.6, 0.8, 1, 1.2].every(q => {
          const bulge = -0.5 * mean * (1 - free) + (wide - mean) * free,
            side = mean * Math.cos(q) + bulge * Math.sin(2 * q)
          // The mouth wanders, and the wall with it, and pockets go deeper yet.
          return [
            [0, 1],
            [0, 1.6],
            [lean, 1],
            [lean, 1.6],
          ].every(
            ([more = 0, much = 1]) =>
              rock((deep + more) * Math.sin(q), hand * (much * side + 0.3)) - mouth < 0.14 * tall,
          )
        }),
      ) ?? 0,
  )
  // Each number stands for the highest place around it.
  const rocks = Array.from({ length: 16 }, (_, k) =>
    Math.max(
      ...[-1, 0, 1].flatMap(v =>
        [-1, 0, 1].map(w =>
          rock((deep * Math.max(0, Math.floor(k / 4) + v / 3)) / 3, half * (((k % 4) + w / 3) / 1.5 - 1)),
        ),
      ),
    ),
  )
  const lowest = Math.min(...[-1, -0.5, 0, 0.5, 1].map(k => rock(0, half * k)))
  const sill =
    rocks.slice(0, 4).reduce((sum, high) => sum + Math.max(0, Math.min(0.36 * tall, high - mouth)), 0) / 4
  return {
    walls: [share, sides[0]!, sides[1]!, 0, 0],
    sill: [sill + 0.05, Math.max(-5, Math.min(-1, lowest - mouth - 0.3)), front, deep, half, ...rocks],
  }
}

export const foot: RedwoodPart = {
  ...drawings.foot,
  create() {
    let feet: Foot[] = [],
      dig: (tree: Redwood) => Cave,
      settle: (tree: Redwood, index: number) => { ground: Ground; measured: number },
      on: Land | undefined,
      ferns = 0
    /** The camera still has feet to settle, and they come first. */
    let waiting = false
    return {
      grow({ s, wood, giant, land, sequoia }: Grove) {
        const flare = s.redwoodFlare,
          last = new Map(feet.map(foot => [foot.tree.seed, foot])),
          still = on === land
        on = land
        ferns = s.redwoodFerns
        const near = (tree: Redwood) =>
          wood.filter(
            one =>
              one !== tree &&
              (one.wood === 'tree' || one.wood === 'stump') &&
              Math.hypot(one.x - tree.x, one.z - tree.z) < 9 + 2 * tree.radius,
          )
        const lying = giant ? [giant.x, giant.z, ...giant.along, giant.long, giant.radius] : []
        const keyOf = (tree: Redwood) =>
          [
            flare,
            ...lying,
            ...[tree, ...near(tree)].flatMap(({ x, y, z, radius, seed, folds, scar, hollow }) => [
              x,
              y,
              z,
              radius,
              seed,
              folds,
              scar,
              hollow,
            ]),
          ].join()
        const taken = (x: number, z: number) => {
          if (!giant) return false
          const {
              x: fx,
              z: fz,
              along: [ax, , az],
              long,
              radius,
            } = giant,
            flat = Math.hypot(ax, az) || 1
          const along = ((x - fx) * ax + (z - fz) * az) / flat,
            beside = ((x - fx) * az - (z - fz) * ax) / flat
          return along > -1 && along < long * flat + 1 && Math.abs(beside) < radius + 0.4
        }
        settle = (tree, index) => {
          const plot = new Plot(tree, land),
            { at } = plot
          // Roots leave the ground beside another trunk to that one.
          const beside = near(tree)
          const crowded = (x: number, z: number) =>
            taken(x, z) ||
            beside.some(one => Math.hypot(one.x - x, one.z - z) < one.radius * (1.1 + 0.3 * flare))
          const shoots = sequoia ? [] : shootsOf(tree, flare, at)
          const ground = {
            index,
            shoots,
            tallest: Math.max(0, ...shoots.map(({ reach }) => reach)),
            roots: flare && tree.radius > 0.35 ? rootsOf(tree, index, flare, at, crowded) : [],
            beds: bedsOf(tree, index, flare, at),
            shed: shedOf(tree, flare, at),
          }
          return { ground, measured: plot.measured }
        }
        dig = tree => caveOf(tree, flare, land)
        feet = wood.flatMap((tree, index): Foot[] => {
          if (tree.wood === 'leader') return []
          const key = keyOf(tree),
            old = last.get(tree.seed),
            same = still && old?.key === key
          return [
            {
              tree,
              index,
              key,
              settled: same && old.settled,
              far: 0,
              seen: false,
              ...(old?.ground && { ground: renumbered(old.ground, index) }),
              ...(same && old.cave && { cave: old.cave }),
            },
          ]
        })
      },
      aim({ view, eye, pixels, level, sees, patience, unfinished }, draw) {
        // Metres to a place, squared, but no nearer than arm's length.
        const apart = ({ x, y, z }: { x: number; y: number; z: number }) =>
          Math.max(0.16, (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2)
        for (const foot of feet)
          foot.far = Math.max(0.6, Math.sqrt(apart(foot.tree)) - 1.8 * foot.tree.radius)
        feet.sort((a, b) => a.far - b.far)
        // The pool shows the large roots alone.
        const least = view === 'camera' ? 40 : view === 'mirror' ? 160 : 100
        let heights = view === 'mirror' && waiting ? 0 : patience * someHeights
        if (view === 'camera') waiting = false
        for (const foot of feet) {
          const { tree, index, far } = foot,
            { x, y, z, radius } = tree,
            metre = pixels / far,
            size = metre * radius
          // The bark leaves out the mouth of a cave, so its walls are drawn at any distance.
          if (view !== 'sun' && tree.hollow && sees(x, y + 1.4 * radius, z, 3.2 * radius)) {
            foot.cave ??= dig(tree)
            const { cave } = foot
            const mesh =
              view === 'around' || size < 40
                ? ([16, 10] as const)
                : size < 220 || level < 2
                  ? ([36, 24] as const)
                  : ([72, 56] as const)
            draw('cave', { grid: mesh }, [index, ...mesh, ...cave.walls])
            const flat = size < 60 ? ([8, 10] as const) : ([20, 30] as const)
            draw('sill', { grid: flat }, [index, ...flat, ...cave.sill])
          }
          // The widest that anything on this ground reaches.
          const wide = 2 * radius + 4 * radius ** 0.7
          foot.seen = metre * wide >= least && sees(x, y, z, wide)
          if (!foot.seen) continue
          if (!foot.settled && heights > 0) {
            const { ground, measured } = settle(tree, index)
            foot.ground = ground
            foot.settled = true
            heights -= measured
            // One more look, since this ground has a shadow of its own.
            unfinished()
          }
          const { ground } = foot
          if (!foot.settled) {
            unfinished()
            if (view === 'camera') waiting = true
          }
          if (!ground) continue
          for (const root of ground.roots) {
            const shown = metre * root.length
            if (shown < least || !sees(root.x, root.y, root.z, root.reach)) continue
            const k = view !== 'sun' && level > 1 && shown > 900 ? 0 : view !== 'sun' && shown > 220 ? 1 : 2
            draw('root', rootMeshes[k]!, root.rows[k]!)
          }
          if (view !== 'camera' || metre < 16) continue
          for (const strip of ground.shed) {
            // Its length in pixels, squared.
            const shown = (pixels * strip.reach) ** 2 / apart(strip)
            if (shown < 12 ** 2 || !sees(strip.x, strip.y, strip.z, strip.reach)) continue
            const k = +(shown <= 120 ** 2)
            draw('shed', shedMeshes[k]!, strip.rows[k]!)
          }
          const k = +(metre <= 120)
          for (const bed of ground.beds)
            if (sees(bed.x, bed.y, bed.z, bed.reach)) draw('bed', bedMeshes[k]!, bed.rows[k]!)
        }
        if (view !== 'camera') return
        for (const { tree, ground, seen, far } of feet) {
          if (!seen || !ground || pixels * ground.tallest < 9 * Math.max(0.4, far - tree.radius - 0.5))
            continue
          for (const shoot of ground.shoots) {
            if (
              shoot.rare <= ferns &&
              (pixels * shoot.reach) ** 2 > 81 * apart(shoot) &&
              sees(shoot.x, shoot.y, shoot.z, shoot.reach)
            )
              draw('shoot', shoot.mesh, shoot.row)
          }
        }
      },
    }
  },
}
