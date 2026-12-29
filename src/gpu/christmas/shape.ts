import type { XmasKind } from '@waterfallsim/studio/scene/christmas'

export type Point3 = readonly [x: number, y: number, z: number]
/** Random numbers from 0 to 1, always the same for one seed. */
export function dice(seed: number) {
  let a = Math.floor(seed * 4294967296) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Tree space: meters, the foot of the trunk at the origin, y up, axes as in the
 * scene. Everything on a tree is placed in it, and xmasPlace in shape.wgsl takes
 * it into the scene with the sway of the wind, so that all of it moves together. */
export interface Bough {
  /** Where it leaves the trunk. */
  root: Point3
  /** Radians, from +x toward +z. */
  azimuth: number
  /** Meters from the trunk to the tip, level. */
  length: number
  /** Slope at the trunk, and how far the weight pulls the tip down, in lengths. */
  rise: number
  drop: number
  /** How far the last third turns up again, in lengths. */
  lift: number
  /** How far the tip turns aside, in lengths. */
  sweep: number
  /** 0 for the lowest boughs, 1 for the topmost. */
  tier: number
  seed: number
}
export interface ChristmasTree {
  /** Its place in the list of the scene. */
  slot: number
  x: number
  y: number
  z: number
  /** Meters from the foot to the tip of the leader. */
  height: number
  /** Meters from the trunk to the outline at the widest. Some tips stand out farther. */
  radius: number
  /** Radius of the trunk at the foot. */
  trunk: number
  /** Height of the lowest boughs above the ground, where presents go. */
  skirt: number
  seed: number
  kind: XmasKind
  boughs: readonly Bough[]
  /** Height of the ground above the foot at a place in tree space. */
  ground: (x: number, z: number) => number
}

/** What tells the kinds apart. */
interface Habit {
  /** Widest radius against the height, and how straight the sides are, 1 for a plain
   * cone. That is where the foliage gets dense. The tips stand out by up to a quarter. */
  wide: number
  belly: number
  /** The lowest boughs, see Bough, and how steeply the topmost ones rise. */
  rise: number
  drop: number
  lift: number
  reach: number
  /** Whorls of a tree of 2.2 m, and boughs in one of them near the ground. */
  whorls: number
  ring: number
  /** Side twigs: radians from the way of the bough, length against what is left
   * of the bough, slope at the bough, and how far they bend down, in lengths. */
  spread: number
  side: number
  tilt: number
  hang: number
}
export const habits: Readonly<Record<XmasKind, Habit>> = {
  'Nordmann fir': {
    wide: 0.3,
    belly: 0.7,
    rise: 0.42,
    drop: 0.78,
    lift: 0.16,
    reach: 1.35,
    whorls: 9.4,
    ring: 7,
    spread: 0.92,
    side: 0.62,
    tilt: -0.2,
    hang: 0.02,
  },
  'Norway spruce': {
    wide: 0.285,
    belly: 0.8,
    rise: 0.34,
    drop: 0.84,
    lift: 0.28,
    reach: 1.3,
    whorls: 10.6,
    ring: 7,
    spread: 0.86,
    side: 0.52,
    tilt: -0.3,
    hang: 0.45,
  },
  'Blue spruce': {
    wide: 0.29,
    belly: 0.75,
    rise: 0.6,
    drop: 0.62,
    lift: 0.08,
    reach: 1.5,
    whorls: 10,
    ring: 7,
    spread: 0.8,
    side: 0.54,
    tilt: 0.06,
    hang: -0.16,
  },
  'Slender fir': {
    wide: 0.19,
    belly: 0.74,
    rise: 0.3,
    drop: 1.05,
    lift: 0.3,
    reach: 1.2,
    whorls: 13,
    ring: 6,
    spread: 0.8,
    side: 0.56,
    tilt: -0.25,
    hang: 0.14,
  },
}

/** Radius of the outline at a height from 0 at the foot to 1 at the tip, against its widest. */
export function outline(kind: XmasKind, h: number) {
  const t = Math.min(1, Math.max(0, h))
  return t >= 1 ? 0 : Math.max(0.012, (1 - t) ** habits[kind].belly * Math.min(1, 0.72 + 2.4 * t))
}

/** The topmost whorl. From there the leader goes on alone to the tip. */
const crown = 0.925
/** The boughs of a tree, from the ground up. Whorls of strong ones stand a year's
 * growth apart, and weaker ones fill the trunk between them. */
export function growBoughs(
  kind: XmasKind,
  height: number,
  width: number,
  seed: number,
  skirt: number,
): Bough[] {
  const { wide, rise, drop, lift, reach, whorls, ring } = habits[kind],
    roll = dice(seed),
    radius = wide * height * width
  const boughs: Bough[] = [],
    fuller = 2 * Math.PI * roll(),
    wave = 2 * Math.PI * roll()
  // The lowest boughs arch down to the skirt.
  const low = (skirt + 0.7 * Math.max(0, drop - rise - lift) * radius) / height,
    years = Math.round(whorls * (height / 2.2) ** 0.5)
  const heightOf = (year: number) => low + (crown - low) * (1 - (1 - year / years) ** 1.2)
  const grow = (up: number, azimuth: number, share: number) => {
    // The uppermost boughs are the youngest: they still reach for the light.
    const tier = Math.min(1, Math.max(0, (up - low) / (crown - low))),
      young = tier ** 2.2
    const slope = rise + (reach - rise) * young + 0.22 * (roll() - 0.5),
      pull = drop * (1 - 0.72 * young) * (0.8 + 0.4 * roll()),
      turned = lift * (1 - 0.5 * young)
    const uneven = Math.min(
      1.24,
      share *
        (1 - 0.2 * tier ** 8) *
        (1 + 0.05 * Math.sin(azimuth - fuller) + 0.05 * Math.sin(2 * azimuth + wave + 7 * up)),
    )
    // It is as long as the outline is wide where its tip ends up, and stays off the ground.
    let length = 0,
      weight = pull
    for (let i = 0; i < 5; i++) {
      length =
        0.5 * (length + radius * uneven * outline(kind, up + ((slope - weight + turned) * length) / height))
      weight = Math.min(pull, slope + turned + (height * up - skirt) / length)
    }
    boughs.push({
      root: [0, height * up, 0],
      azimuth,
      length,
      rise: slope,
      drop: weight,
      lift: turned,
      sweep: 0.36 * (roll() - 0.5),
      tier,
      seed: roll(),
    })
  }
  for (let year = 0; year <= years; year++) {
    const up = heightOf(year),
      many = Math.max(4, Math.round(ring * (1 - 0.38 * up))),
      turn = 2.39996 * year + 0.6 * roll()
    for (let i = 0; i < many; i++)
      grow(
        up + 0.012 * (roll() - 0.5),
        turn + (2 * Math.PI * (i + 0.4 * (roll() - 0.5))) / many,
        1.1 + 0.16 * roll(),
      )
    if (year === years) break
    const next = heightOf(year + 1),
      between = Math.round(2.6 * many)
    for (let i = 0; i < between; i++) {
      const part = (i * 0.618034 + 0.2 * roll()) % 1
      grow(
        up + (next - up) * (0.14 + 0.74 * part),
        turn + (2 * Math.PI * (i + 0.5 + 0.6 * (roll() - 0.5))) / between,
        0.66 + 0.48 * roll(),
      )
    }
  }
  return boughs
}

/** A point on the middle line of a bough, from 0 at the trunk to 1 at the tip. */
export function boughPoint(
  { root, azimuth, length, rise, drop, lift, sweep }: Bough,
  t: number,
): [number, number, number] {
  const r = t * length,
    up = length * (rise * t - drop * t * t + lift * Math.max(0, t - 0.6) ** 2 * 6.25),
    turn = azimuth + sweep * t
  return [root[0] + r * Math.cos(turn), root[1] + up, root[2] + r * Math.sin(turn)]
}

/** A side twig of a bough, long enough to carry something. */
export interface Twig {
  bough: Bough
  /** Where it leaves the bough, from 0 at the trunk to 1 at the tip. */
  t: number
  from: Point3
  /** Its way at the bough, of length 1. */
  along: Point3
  /** Meters, and how far its end hangs, in lengths. */
  length: number
  hang: number
  /** 0 to 1, its own. Open trees keep only the low ones, down to a third. */
  dice: number
}
/** A point on a twig, from 0 at the bough to 1 at the tip. */
export function twigPoint({ from, along, length, hang }: Twig, t: number): [number, number, number] {
  return [
    from[0] + along[0] * length * t,
    from[1] + length * (along[1] * t - hang * t * t),
    from[2] + along[2] * length * t,
  ]
}
/** Meters that a shoot grows in a year: from one fork of a twig to the next.
 * Large and wide trees grow longer ones, so that all have about as many. */
export function yearOf({ height, radius }: ChristmasTree) {
  return 0.044 * (height * Math.max(1.1, radius)) ** 0.6
}

function growTwigs(tree: ChristmasTree): Twig[] {
  const { spread, side, tilt, hang } = habits[tree.kind],
    year = yearOf(tree),
    twigs: Twig[] = []
  for (const bough of tree.boughs) {
    const roll = dice(bough.seed),
      { length } = bough
    for (
      let d = Math.min(0.3 * length, 0.5 * year + 0.08 * length) + 0.3 * year * roll();
      d < length - 0.5 * year;
      d += year * (0.74 + 0.3 * roll())
    )
      for (const hand of [-1, 1]) {
        const at = d + 0.3 * year * (roll() - 0.5),
          t = at / length,
          from = boughPoint(bough, t),
          ahead = boughPoint(bough, t + 0.02),
          f = [ahead[0] - from[0], ahead[1] - from[1], ahead[2] - from[2]] as const
        const size = Math.hypot(...f),
          level = Math.hypot(f[0], f[2])
        // Near the trunk there is too little light for long ones.
        const l = Math.max(
            Math.min(0.7 * year, 0.4 * length),
            side * (length - at) * Math.min(1, 0.5 + 1.7 * t) * (0.74 + 0.46 * roll()),
          ),
          open = spread + 0.4 * (roll() - 0.5)
        const go = Math.cos(open) / size,
          out = (hand * Math.sin(open)) / level,
          up = tilt + 0.6 * (roll() - 0.5)
        const x = f[0] * go - f[2] * out,
          z = f[2] * go + f[0] * out,
          bend = hang * (0.7 + 0.6 * roll()) * Math.min(1, l / (3 * year))
        // The lowest leave room for the presents.
        const y = Math.max(f[1] * go + up, (0.9 * tree.skirt - from[1]) / l + bend),
          long = Math.hypot(x, y, z)
        twigs.push({
          bough,
          t,
          from,
          along: [x / long, y / long, z / long],
          length: l,
          hang: bend,
          dice: roll(),
        })
      }
  }
  return twigs
}
/** What is worked out once for a tree, and holds for it wherever it is put. Only
 * what looks at the `ground` is worked out again for each place. */
function once<T>(make: (tree: ChristmasTree) => T, ground = false) {
  const known = new WeakMap<object, T>()
  return (tree: ChristmasTree) => {
    const key = ground ? tree : tree.boughs,
      made = known.get(key) ?? make(tree)
    known.set(key, made)
    return made
  }
}
/** The side twigs of all boughs. The needles grow on them, and hooks hang on them. */
export const twigsOf: (tree: ChristmasTree) => readonly Twig[] = once(growTwigs)

const rings = 56,
  sides = 48
/** How far the twigs reach in every direction, ring after ring from the foot up. */
const skinOf = once(tree => {
  const { height, radius, kind } = tree,
    reach = new Float32Array(rings * sides),
    skin = new Float32Array(rings * sides)
  const mark = ([x, y, z]: Point3) => {
    const ring = Math.floor((rings * y) / height),
      side = Math.floor(sides * (Math.atan2(z, x) / (2 * Math.PI) + 1)) % sides
    if (ring >= 0 && ring < rings)
      reach[ring * sides + side] = Math.max(reach[ring * sides + side]!, Math.hypot(x, z))
  }
  for (const bough of tree.boughs) for (const t of [0.7, 0.85, 1]) mark(boughPoint(bough, t))
  for (const twig of twigsOf(tree)) for (const t of [0.5, 1]) mark(twigPoint(twig, t))
  // What lies on the tree bridges the gaps between twigs, so the farthest count the most.
  const near = [0.14, 0.61, 1, 0.61, 0.14]
  for (let ring = 0; ring < rings; ring++) {
    const rough = radius * outline(kind, (ring + 0.5) / rings),
      few = 0.02 * rough ** 4
    for (let side = 0; side < sides; side++) {
      let sum = few * rough,
        weight = few
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          const r = reach[Math.min(rings - 1, Math.max(0, ring + i)) * sides + ((side + j + sides) % sides)]!,
            w = r * r * r * r * near[i + 2]! * near[j + 2]!
          sum += w * r
          weight += w
        }
      skin[ring * sides + side] = sum / weight
    }
  }
  return skin
})
/** Distance from the trunk to the skin of the foliage at a height in meters and
 * a bearing: out at the boughs and in between them. Lights, garlands and
 * everything else that lies on the tree goes by this. */
export function skinAt(tree: ChristmasTree, y: number, azimuth: number) {
  const skin = skinOf(tree),
    v = Math.min(rings - 1, Math.max(0, (rings * y) / tree.height - 0.5)),
    u = ((((azimuth / (2 * Math.PI)) % 1) + 1) % 1) * sides - 0.5
  const ring = Math.min(rings - 2, Math.floor(v)),
    side = Math.floor(u),
    s = u - side,
    t = v - ring
  const at = (i: number, j: number) => skin[(ring + i) * sides + ((side + j + sides) % sides)]!
  return (at(0, 0) * (1 - s) + at(0, 1) * s) * (1 - t) + (at(1, 0) * (1 - s) + at(1, 1) * s) * t
}

/** A place under a bough where something can hang. */
export interface Hook {
  /** Where the loop goes over the twig, in tree space. */
  at: Point3
  /** Level direction away from the trunk. */
  out: Point3
  bough: Bough
  /** Meters of free air below it before the next bough. */
  room: number
  /** 0 to 1, its own. */
  dice: number
}
/** Free air below a place, by a rough picture of the tree in small boxes. */
function airOf(tree: ChristmasTree) {
  const { height, radius } = tree,
    wide = 36,
    tall = 72,
    full = new Uint8Array(wide * wide * tall),
    span = 1.2 * radius
  const box = (value: number) =>
    Math.min(wide - 1, Math.max(0, Math.floor(wide * (0.5 + (0.5 * value) / span))))
  const mark = ([x, y, z]: Point3) => {
    full[(box(z) * wide + box(x)) * tall + Math.min(tall - 1, Math.max(0, Math.floor((tall * y) / height)))] =
      1
  }
  for (const bough of tree.boughs) for (let i = 1; i <= 24; i++) mark(boughPoint(bough, i / 24))
  for (const twig of twigsOf(tree)) for (let i = 1; i <= 6; i++) mark(twigPoint(twig, i / 6))
  return ([x, y, z]: Point3) => {
    const column = (box(z) * wide + box(x)) * tall,
      top = Math.floor((tall * y) / height) - 1
    let level = Math.min(tall - 1, top)
    while (level >= 0 && !full[column + level]) level--
    return Math.max(0, y - Math.max(tree.ground(x, z), ((level + 1) * height) / tall))
  }
}
/** Every place where a loop can go over a twig that no tree is without: near the
 * ends of the side twigs, and at the tips of the boughs. */
const placesOf = once(tree => {
  const air = airOf(tree),
    year = yearOf(tree),
    all: Hook[] = []
  const add = (bough: Bough, at: Point3, own: number) => {
    const r = Math.hypot(at[0], at[2])
    // Deep inside nobody sees it, and at the very top there is only the topper.
    if (r < 0.45 * bough.length || at[1] > 0.93 * tree.height) return
    all.push({ at, out: [at[0] / r, 0, at[2] / r], bough, room: air(at), dice: own })
  }
  for (const bough of tree.boughs) {
    const roll = dice(bough.seed * 0.7 + 0.1)
    add(bough, boughPoint(bough, 1 - (0.4 * year) / bough.length), roll())
  }
  for (const twig of twigsOf(tree))
    if (twig.dice < 0.3 && twig.length > year) {
      const own = (twig.dice * 37.7) % 1
      add(twig.bough, twigPoint(twig, 1 - ((0.3 + 0.5 * own) * year) / twig.length), own)
    }
  return all
}, true)
/** Hooks spread evenly over a tree, the best spread first: however many are
 * taken from the start of the list, they cover the whole tree. `seed` gives
 * another arrangement, so that two parts don't use the same ones. */
export function hooks(tree: ChristmasTree, seed: number, most: number): Hook[] {
  const all = placesOf(tree),
    roll = dice(tree.seed * 0.61 + seed),
    chosen: Hook[] = []
  // Farthest point first. Outer hooks with air below go before others.
  const worth = all.map(
    ({ at, bough, room }) =>
      (0.4 + (0.6 * Math.hypot(at[0], at[2])) / Math.max(0.01, bough.length)) ** 4 *
      Math.min(1, 0.15 + room / (0.045 * tree.height)) *
      (0.8 + 0.4 * roll()),
  )
  const far = new Float32Array(all.length).fill(Infinity)
  let next = Math.floor(roll() * all.length)
  while (chosen.length < Math.min(most, all.length)) {
    const hook = all[next]!,
      [x, y, z] = hook.at
    chosen.push(hook)
    far[next] = -1
    let best = -1
    for (let i = 0; i < all.length; i++) {
      if (far[i]! < 0) continue
      const { at } = all[i]!,
        d = (at[0] - x) ** 2 + (at[1] - y) ** 2 + (at[2] - z) ** 2
      if (d < far[i]!) far[i] = d
      const value = far[i]! * worth[i]!
      if (value > best) {
        best = value
        next = i
      }
    }
    if (best < 0) break
  }
  return chosen
}
