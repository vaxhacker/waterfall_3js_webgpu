import shader from './foot.wgsl'
import type { Grove, RedwoodPart } from './parts'
import { dice, type Land, type Redwood } from './sites'

/** Points along the middle of one root. */
const knots = 8
/** Patches of litter around one trunk, and the places in each where the ground is measured. */
const sectors = 16, across = 4, outward = 8
/** Metres between the places where the ground is measured. */
const cell = .2

interface Root { reach: number; tiles: number; row: readonly number[] }
/** A strip of bark or a stick. */
interface Shed { x: number; y: number; z: number; long: number; row: readonly number[] }
interface Shoot { x: number; y: number; z: number; tall: number; row: readonly number[] }
/** What lies and grows around a trunk. It takes a thousand looks at the ground. */
interface Ground { roots: readonly Root[]; shoots: readonly Shoot[]; beds: readonly Bed[]; shed: readonly Shed[] }
/** The foot of one tree. Its ground is worked out when it first comes in sight, and until then the ground it had before serves. */
interface Foot { tree: Redwood; index: number; floor: number; ground?: Ground; settled: boolean }
/** Heights measured in one look at the grove, when it has just come up and after that. */
const manyHeights = 12000, someHeights = 1600
interface Bed { x: number; y: number; z: number; reach: number; tail: readonly number[] }

/** How far a buttress stands out, 0 in a crease, and how strong it is: redFolds and redStrong in foot.wgsl. */
function buttress({ seed, folds }: Redwood, a: number) {
  const w = a + .2 * Math.sin(2 * a + seed * 17) + .13 * Math.sin(3 * a + seed * 41)
  return { lobe: Math.abs(Math.sin(.5 * folds * w + seed * 9)), strong: .76 + .28 * Math.sin(a + seed * 23) + .2 * Math.sin(2 * a + seed * 31) }
}
/** Metres from the axis to the wood at the ground, without the small ridges. */
function woodAt(tree: Redwood, a: number, flare: number) {
  const { lobe, strong } = buttress(tree, a)
  return tree.radius * (1 + flare * (.27 + (tree.column ? .4 * lobe ** .6 * (.62 + .38 * strong) : (.42 * lobe + .1 * lobe * lobe) * strong)))
}
/** Bearings where the buttresses stand out most. */
function crests(tree: Redwood) {
  const count = 180, out = Array.from({ length: count }, (_, i) => buttress(tree, 2 * Math.PI * i / count).lobe)
  return out.flatMap((v, i) => v >= out.at(i - 1)! && v > out[(i + 1) % count]! ? [2 * Math.PI * i / count] : [])
}
const between = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/** The ground around one tree without its smallest stones. Each place is measured once, when it is first asked for. */
class Plot {
  /** Places measured so far. */
  measured = 0
  private readonly half: number
  private readonly heights: Float32Array
  constructor(private readonly tree: Redwood, private readonly land: Land) {
    this.half = Math.ceil((1.7 * tree.radius + 5.4 * tree.radius ** .7) / cell)
    this.heights = new Float32Array((2 * this.half + 1) ** 2).fill(NaN)
  }
  private readonly corner = (across: number, along: number) => {
    const { half, heights, tree, land } = this, last = 2 * half, i = Math.max(0, Math.min(last, across)), j = Math.max(0, Math.min(last, along))
    const at = i + (last + 1) * j, known = heights[at]!
    if (!Number.isNaN(known)) return known
    this.measured++
    heights[at] = land(tree.x + (i - half) * cell, tree.z + (j - half) * cell)
    return heights[at]!
  }
  readonly at: Land = (x, z) => {
    const u = (x - this.tree.x) / cell + this.half, v = (z - this.tree.z) / cell + this.half, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j
    return (this.corner(i, j) * (1 - f) + this.corner(i + 1, j) * f) * (1 - g) + (this.corner(i, j + 1) * (1 - f) + this.corner(i + 1, j + 1) * f) * g
  }
}

/** Roots that carry the buttresses on over the ground. Each looks for its way: along
 * the slope rather than up it, over low rocks, down the face of a bank. It forks,
 * grows thin and goes under. */
function rootsOf(tree: Redwood, flare: number, land: Land, taken: (x: number, z: number) => boolean): Root[] {
  const { seed, radius, scar, hollow, column } = tree, random = dice(Math.round(seed * 1e6) + 31), list: Root[] = []
  const grow = (x: number, y: number, z: number, way: number, long: number, wide: number, forks: number) => {
    const points: number[][] = [], step = long / (knots - 1)
    let at = { x, y, z }, heading = way, under = 0
    for (let j = 0; j < knots; j++) {
      const s = j / (knots - 1)
      points.push([at.x - tree.x, at.y - tree.y - under - .30 * Math.max(0, s - .72) / .28, at.z - tree.z, wide * (1 - .84 * s ** .8)])
      let best = Infinity, next = at, course = heading
      for (const turn of [-.8, -.4, 0, .4, .8]) {
        const to: number = heading + turn, look = land(at.x + Math.cos(to) * step, at.z + Math.sin(to) * step)
        // Down a bank it takes a shorter stride, so that it keeps to the face.
        const slope = (look - at.y) / step, stride = step / Math.hypot(1, slope)
        const spot = { x: at.x + Math.cos(to) * stride, y: at.y + slope * stride, z: at.z + Math.sin(to) * stride }
        const cost = 1.1 * Math.max(0, slope) + .55 * Math.max(0, -slope) + .30 * Math.abs(turn) + .30 * between(to, way) + .75 * random()
          + (taken(spot.x, spot.z) ? 9 : 0)
        if (cost < best) [best, next, course] = [cost, spot, to]
      }
      heading = course
      next.y = land(next.x, next.z)
      // Into a steep bank, before an edge or below a log it dives.
      const edge = at.y - next.y > .85 * step
      if (edge && j < 2) return
      if (edge || best > 9 || next.y - at.y > 1.1 * step) {
        const on = edge ? .25 * step : step
        under += edge ? step : .6 * step
        next = { x: at.x + Math.cos(heading) * on, y: at.y, z: at.z + Math.sin(heading) * on }
      }
      at = next
    }
    list.push({ reach: Math.hypot(x - tree.x, z - tree.z) + long, tiles: Math.max(1, Math.round(4.2 * wide)), row: [random(), long, +(forks === 2), ...points.flat()] })
    if (!forks) return
    for (let i = 0; i < forks; i++) {
      const [px = 0, py = 0, pz = 0, width = 0] = points[1 + Math.floor(3.4 * random())]!, side = i ? -1 : 1
      if (random() < .78) grow(tree.x + px, tree.y + py, tree.z + pz, way + side * (.5 + .5 * random()), long * (.40 + .30 * random()), .72 * width, forks - 1)
    }
  }
  for (const a of crests(tree)) {
    const { strong } = buttress(tree, a), reach = random(), thick = random()
    if (hollow && between(a, scar) < .24 + .5 * hollow) continue
    // The first point lies inside the flare. Sequoias show little of their roots.
    const start = woodAt(tree, a, flare) - .30 * radius, short = column ? .55 : 1
    // None hangs from a cliff that the trunk leans against.
    if (land(tree.x + Math.cos(a) * (start + .5 * radius), tree.z + Math.sin(a) * (start + .5 * radius)) - tree.y > .55 * radius + .2) continue
    const x = tree.x + Math.cos(a) * start, z = tree.z + Math.sin(a) * start
    grow(x, land(x, z), z, a, short * radius ** .7 * (1.5 + 1.7 * reach) * strong,
      radius ** .8 * (.135 + .06 * thick) * Math.sqrt(flare * strong), radius > .9 ? 2 : 1)
  }
  return list
}

/** Shoots come up in groups on a ring just outside the wood. */
function shootsOf(tree: Redwood, much: number, flare: number, land: Land): Shoot[] {
  const { seed, radius, scar, hollow } = tree, random = dice(Math.round(seed * 1e6) + 77), list: Shoot[] = []
  const groups = Math.round(3 + 2.6 * radius)
  for (let i = 0; i < groups; i++) {
    const middle = 2 * Math.PI * random(), count = 4 + Math.floor(10 * random() ** 1.4), wide = .10 + .20 * random(), size = random()
    for (let k = 0; k < count; k++) {
      // Every shoot is rolled, also those left out, so that more of them never move the first.
      const a = middle + wide * (random() - .5) * 2, far = woodAt(tree, a, flare) + .04 + .30 * random() ** 2
      const tall = (.22 + 1.05 * size * random() + .25 * random()) * Math.min(1, .5 + .4 * radius), own = random(), lean = .10 + .45 * random()
      const x = tree.x + Math.cos(a) * far, z = tree.z + Math.sin(a) * far, y = land(x, z)
      if (random() > much || y < .04 || hollow && between(a, scar) < .12 + .38 * hollow) continue
      list.push({ x, y, z, tall, row: [x, y - .02, z, own, a + 1.2 * (random() - .5), tall, lean, Math.round(5 + 9 * tall)] })
    }
  }
  return list
}

/** Strips of bark and sticks that lie around the foot. Some of the bark leans against the wood. */
function shedOf(tree: Redwood, flare: number, land: Land): Shed[] {
  const { seed, radius, scar, hollow, y } = tree, random = dice(Math.round(seed * 1e6) + 113)
  if (radius < .5) return []
  return Array.from({ length: Math.round(9 + 9 * radius) }, () => {
    const a = 2 * Math.PI * random(), stick = random() < .42, long = stick ? .25 + .9 * random() ** 2 : .16 + .75 * random() ** 2, own = random()
    const leans = !stick && random() < .3, gap = leans ? .16 + .2 * random() : .1 + 1.2 * random() ** 1.4
    const way = leans ? a + Math.PI + .9 * (random() - .5) : 2 * Math.PI * random()
    const wide = stick ? .007 + .013 * random() : .022 + .055 * random(), bow = (stick ? .03 : .06) * random() * long
    const from = woodAt(tree, a, flare) + gap, x0 = tree.x + Math.cos(a) * from, z0 = tree.z + Math.sin(a) * from
    const flat = leans ? long * .55 : long, x1 = x0 + Math.cos(way) * flat, z1 = z0 + Math.sin(way) * flat
    const y0 = land(x0, z0) + .055, y1 = leans ? y0 + long * .8 : land(x1, z1) + .055
    return { x: x0, y: y0, z: z0, long, row: [x0, y0, z0, own, x1, y1, z1, wide, bow, +stick],
      lies: y0 > .02 && Math.abs(y0 - y) < 1.8 && Math.abs(y1 - y0) < .85 * long && !(hollow && between(a, scar) < .15 + .4 * hollow) }
  }).filter(({ lies }) => lies)
}

/** The ground under the litter around the trunk. */
function bedsOf({ x, y, z, radius }: Redwood, flare: number, land: Land): Bed[] {
  const wide = .45 + .32 * radius, near = .92 * radius, far = radius * (1 + .98 * flare) + 1.5 * wide
  return Array.from({ length: sectors }, (_, i): Bed => {
    const a0 = 2 * Math.PI * i / sectors, a1 = 2 * Math.PI * (i + 1) / sectors, middle = (a0 + a1) / 2, r = (near + far) / 2
    const ground = Array.from({ length: across * outward }, (_, k) => {
      const a = a0 + (a1 - a0) * (k % across) / (across - 1), d = near + (far - near) * Math.floor(k / across) / (outward - 1)
      return land(x + Math.cos(a) * d, z + Math.sin(a) * d) - y
    })
    return { x: x + Math.cos(middle) * r, y, z: z + Math.sin(middle) * r, reach: Math.hypot((far - near) / 2, .2 * far) + .3, tail: [a0, a1, near, far, ...ground] }
  })
}

/** How far the floor of the cave lies above the ground at its mouth: over the highest rock in it. */
function floorOf({ x, y, z, radius, scar, hollow, ground }: Redwood, land: Land) {
  // The same ground that redGround in shape.wgsl reads.
  const s = 8 * (scar / (2 * Math.PI) - Math.floor(scar / (2 * Math.PI))), i = Math.floor(s), f = s - i, u = f * f * (3 - 2 * f)
  const mouth = y + ground[i % 8]! * (1 - u) + ground[(i + 1) % 8]! * u, half = radius * (.30 + .36 * hollow)
  let top = mouth
  for (let d = 0; d < 6; d++) for (let k = -2; k <= 2; k++) {
    const far = radius * (-.2 + .28 * d), side = half * k / 2
    top = Math.max(top, land(x + Math.cos(scar) * far - Math.sin(scar) * side, z + Math.sin(scar) * far + Math.cos(scar) * side))
  }
  return Math.min(top - mouth + .05, .55 * radius * (.62 + 1.23 * hollow))
}

export const foot: RedwoodPart = {
  shader,
  passes: {
    cave: { vertex: 'redCaveVS', fragment: 'redCaveFS', rows: 1 },
    sill: { vertex: 'redSillVS', fragment: 'redSillFS', rows: 1 },
    root: { vertex: 'redRootVS', fragment: 'redRootFS', sun: 'redRootSun', rows: 10 },
    bed: { vertex: 'redBedVS', fragment: 'redBedFS', rows: 10, cut: true },
    shed: { vertex: 'redShedVS', fragment: 'redShedFS', rows: 3, cut: true },
    shoot: { vertex: 'redShootVS', fragment: 'redShootFS', rows: 2, cut: true },
  },
  create() {
    let feet: Foot[] = [], settle: (tree: Redwood) => { ground: Ground; measured: number }, first = true
    return {
      grow({ s, wood, giant, land, sequoia }: Grove) {
        const flare = s.redwoodFlare, last = new Map(feet.map(({ tree, ground }) => [tree.seed, ground]))
        const taken = (x: number, z: number) => {
          if (!giant) return false
          const { x: fx, z: fz, along: [ax, , az], long, radius } = giant, flat = Math.hypot(ax, az) || 1
          const along = ((x - fx) * ax + (z - fz) * az) / flat, beside = ((x - fx) * az - (z - fz) * ax) / flat
          return along > -1 && along < long * flat + 1 && Math.abs(beside) < radius + .4
        }
        settle = (tree) => {
          const plot = new Plot(tree, land), { at } = plot
          // Roots leave the ground beside another trunk to that one.
          const beside = wood.filter((one) => one !== tree && (one.wood === 'tree' || one.wood === 'stump') && Math.hypot(one.x - tree.x, one.z - tree.z) < 9 + 2 * tree.radius)
          const crowded = (x: number, z: number) => taken(x, z) || beside.some((one) => Math.hypot(one.x - x, one.z - z) < one.radius * (1.1 + .3 * flare))
          const ground = {
            roots: flare && tree.radius > .35 ? rootsOf(tree, flare, at, crowded) : [],
            shoots: sequoia || !s.redwoodFerns ? [] : shootsOf(tree, s.redwoodFerns, flare, at),
            beds: bedsOf(tree, flare, at), shed: shedOf(tree, flare, at),
          }
          return { ground, measured: plot.measured }
        }
        first = !feet.length
        feet = wood.flatMap((tree, index): Foot[] => {
          if (tree.wood === 'log' || tree.wood === 'leader') return []
          const ground = last.get(tree.seed)
          return [{ tree, index, floor: tree.hollow && floorOf(tree, land), settled: false, ...ground && { ground } }]
        })
      },
      aim({ view, eye, pixels, level, sees, unfinished }, draw) {
        const near = feet.map((foot) => ({ foot, far: Math.max(.6, Math.hypot(foot.tree.x - eye.x, foot.tree.y - eye.y, foot.tree.z - eye.z) - 1.8 * foot.tree.radius) }))
          .sort((a, b) => a.far - b.far)
        // The pool shows the large roots alone.
        const least = view === 'camera' ? 40 : view === 'mirror' ? 160 : 100
        let heights = view === 'mirror' ? 0 : first ? manyHeights : someHeights
        for (const { foot, far } of near) {
          const { tree, index, floor } = foot, { x, y, z, radius } = tree, metre = pixels / far, size = metre * radius
          // The bark leaves out the mouth of a cave, so its walls are drawn at any distance.
          if (view !== 'sun' && tree.hollow && sees(x, y + 1.4 * radius, z, 3.2 * radius)) {
            const mesh = view === 'around' || size < 40 ? [16, 10] as const : size < 220 || level < 2 ? [36, 24] as const : [72, 56] as const
            draw('cave', { grid: mesh }, [index, ...mesh, 0])
            const flat = size < 60 ? [8, 10] as const : [20, 30] as const
            draw('sill', { grid: flat }, [index, ...flat, floor])
          }
          // The widest that anything on this ground reaches.
          const wide = 2 * radius + 4 * radius ** .7
          if (metre * wide < least || !sees(x, y, z, wide)) continue
          if (!foot.settled && heights > 0) {
            const { ground, measured } = settle(tree)
            foot.ground = ground
            foot.settled = true
            heights -= measured
          }
          const { ground } = foot
          if (!foot.settled) unfinished()
          if (!ground) continue
          for (const { reach, tiles, row } of ground.roots) {
            const shown = metre * reach
            if (shown < least || !sees(x, y, z, reach)) continue
            const mesh = view === 'sun' ? [8, 14] as const : level > 1 && shown > 900 ? [28, 72] as const : shown > 220 ? [16, 36] as const : [8, 14] as const
            draw('root', { grid: mesh }, [index, ...row, ...mesh, tiles, 0])
          }
          if (view !== 'camera' || metre < 16) continue
          for (const { x, y, z, long, row } of ground.shed) {
            const shown = pixels * long / Math.max(.4, Math.hypot(x - eye.x, y - eye.y, z - eye.z))
            if (shown < 12 || !sees(x, y, z, long)) continue
            const mesh = shown > 120 ? [8, 12] as const : [4, 5] as const
            draw('shed', { grid: mesh }, [...row, ...mesh])
          }
          for (const bed of ground.beds) {
            if (!sees(bed.x, bed.y, bed.z, bed.reach + .8)) continue
            const mesh = metre > 120 ? [10, 14] as const : [5, 7] as const
            draw('bed', { grid: mesh }, [index, .45 + .32 * radius, ...mesh, ...bed.tail])
          }
        }
        if (view !== 'camera') return
        first = false
        for (const { foot: { ground } } of near) for (const { x, y, z, tall, row } of ground?.shoots ?? []) {
          const shown = pixels * tall / Math.max(.4, Math.hypot(x - eye.x, y - eye.y, z - eye.z))
          if (shown > 9 && sees(x, y + tall / 2, z, tall)) draw('shoot', { quads: 3 + 2 * row[7]! }, row)
        }
      },
    }
  },
}
