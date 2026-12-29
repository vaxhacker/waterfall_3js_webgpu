import type { Settings } from '@waterfallsim/studio/scene/settings'
import { redwoodKey, redwoodsGrow } from '@waterfallsim/studio/scene/redwoods'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Trunk } from '@waterfallsim/studio/scene/trunks'
import { lakeLand } from '@waterfallsim/studio/graphics/lake-cliff'
import { crownWood, redwoodTop } from '@waterfallsim/studio/graphics/redwoods/tops'
import { farLand } from '@waterfallsim/studio/graphics/redwoods/shore'

export type Wood = 'tree' | 'stump' | 'leader'
/** One trunk or stump as it stands, or a second top. */
export interface Redwood {
  wood: Wood
  /** Where the axis leaves the ground. */
  x: number
  y: number
  z: number
  /** Direction of the axis. */
  axis: readonly [number, number, number]
  /** Radius above the root flare, and the length of wood that is there. */
  radius: number
  length: number
  /** Height the taper is drawn for. Broken wood is shorter than this. */
  height: number
  /** The far end is broken off. */
  broken: boolean
  /** Holds its girth far up, as a giant sequoia does. */
  column?: boolean
  seed: number
  /** Folds around the foot. */
  folds: number
  /** Bearing and size of the burnt hollow. No hollow at 0. */
  scar: number
  hollow: number
  /** Sideways bend of the axis in metres. */
  bend: number
  /** Ground around the foot, eight ways, measured from y. */
  ground: readonly number[]
  /** How far the wood goes on below y, so that no slope, no water and no branch shows its cut end. */
  deep: number
}

interface Spot {
  x: number
  z: number
  girth: number
  tall: number
  /** One of a family: the old stump, or a trunk that sprouted around it and stays there. */
  family?: 'stump' | 'sprout'
  /** It stands at the edge of the water with its back against the rock, not on the lowest ground around. Its
   * place is that of its side toward the falls, so that a thicker trunk grows away from them. */
  shore?: boolean
}
/** Giants around the falls, the most important first. Between them stays open:
 * the falls, the pool and every place the scenes look from. */
const framing: readonly Spot[] = [
  { x: 2.75, z: 1.6, girth: 1, tall: 1, shore: true },
  { x: -4.3, z: 1.5, girth: 0.94, tall: 0.95, shore: true },
  { x: -0.6, z: -36, girth: 0.6, tall: 0.42 },
  { x: 7.4, z: -27, girth: 0.72, tall: 0.5 },
  { x: 12.4, z: -6.2, girth: 1.06, tall: 1.06 },
  { x: -13.4, z: -4.6, girth: 0.9, tall: 0.97 },
  { x: -8, z: -47, girth: 0.84, tall: 0.6 },
  { x: 11.8, z: 10.4, girth: 0.82, tall: 0.9 },
  { x: -12.2, z: 9.8, girth: 0.96, tall: 1 },
  { x: 11.8, z: -17.5, girth: 0.8, tall: 0.9 },
  { x: -12.6, z: -17.5, girth: 0.88, tall: 0.98 },
  { x: 16.8, z: 2.6, girth: 0.92, tall: 0.94 },
]
/** Behind the lip the wood opens like a fan, with room for a trunk of this many metres. The scenes look
 * over the falls into it, and a trunk close by would close it with a strip of bark. */
const glade = ({ x, z }: Spot, room: number) =>
  z < -6 && z > -56 && Math.abs(x + 0.7) < 5 + 0.3 * (-3 - z) + room
/** Families in the gaps beside the giants, as the scenes look at the falls. */
const beside: readonly Spot[] = [
  { x: -20.5, z: -8, girth: 0.8, tall: 1 },
  { x: 19.7, z: -9.5, girth: 0.8, tall: 1 },
]
const golden = Math.PI * (3 - Math.sqrt(5))

/** Numbers from 0 to 1, the same for the same seed. */
export function dice(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    const word = Math.imul((state >>> ((state >>> 28) + 4)) ^ state, 277803737) >>> 0
    // ^ gives a signed number, so make it unsigned again.
    return (((word >>> 22) ^ word) >>> 0) / 4294967296
  }
}

const most = 24
/** Trunks that fill the wood behind and between the giants. */
const fillers = 64
/** Of these, the ones that come up close by are young. */
const saplings = 22

/** Girth and height of a tree between the giants, as shares of theirs, from two
 * rolls. Coast redwoods stand close, in every size. */
const amongCoast = (near: boolean, one: number, two: number) =>
  near
    ? ([0.16 + 0.5 * one ** 1.7, 0.5 + 0.4 * two] as const)
    : ([0.34 + 0.62 * one, 0.7 + 0.3 * two] as const)
/** Sequoias stand apart: far off a few more giants, and between them only slim trees. */
const amongSequoias = (near: boolean, one: number, two: number) =>
  !near && one > 0.72
    ? ([0.55 + 0.4 * one, 0.85 + 0.15 * two] as const)
    : ([0.07 + 0.22 * one, 0.3 + 0.35 * two] as const)

/** Redwoods sprout from their roots. When the old tree is gone, its sprouts stand in a ring around the stump. */
function sprouts({ x, z }: Spot, random: () => number): Spot[] {
  const count = 4 + Math.floor(3 * random()),
    first = 2 * Math.PI * random()
  const ring = Array.from({ length: count }, (_, k): Spot => {
    const turn = first + ((k + 0.3 * (random() - 0.5)) * 2 * Math.PI) / count,
      away = 3.2 + 0.8 * random()
    return {
      x: x + Math.cos(turn) * away,
      z: z + Math.sin(turn) * away,
      girth: 0.45 + 0.4 * random(),
      tall: 0.78 + 0.22 * random(),
      family: 'sprout',
    }
  })
  return [{ x, z, girth: 0.8, tall: 1, family: 'stump' }, ...ring]
}

/** The order in which trunks come up at one place. No setting but the place
 * and the grove decides it, so a slider never moves a tree that stands. */
function spots(s: Settings) {
  const random = dice(9176 + 7919 * s.redwoodSeed)
  const mirrored = s.redwoodSeed % 2 ? -1 : 1,
    loose = s.redwoodSeed ? 2.4 : 0
  const jitter = (spot: Spot): Spot => ({
    x:
      mirrored * spot.x +
      loose * (spot.shore ? 0.4 * mirrored * Math.sign(spot.x) * random() : random() - 0.5) -
      (mirrored < 0 ? 1.2 : 0),
    z: spot.z + loose * (random() - 0.5),
    girth: spot.girth * (1 + 0.08 * loose * (random() - 0.5)),
    tall: spot.tall,
    ...(spot.shore && { shore: true }),
  })
  const list: Spot[] = []
  if (s.redwoodPlace === 'Framing the falls') list.push(...framing.map(jitter))
  if (s.redwoodPlace === 'Along the banks')
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? -1 : 1,
        row = Math.floor(i / 2)
      // The banks part toward the places that scenes look from.
      list.push(
        jitter({
          x: -0.6 + side * (7.4 + 1.5 * ((row * 0.618) % 1) + (row === 5 ? 4 : 0)),
          z: [1.2, 7.4, -9.4, 13.2, -15.4, 19.4, -21][row]! + (side < 0 ? 1.7 : 0),
          girth: 0.8 + 0.28 * ((row * 0.754 + 0.2 * side + 1) % 1),
          tall: 0.9 + 0.15 * ((row * 0.43) % 1),
        }),
      )
    }
  // The rest of the wood, wider apart the farther out it stands.
  const start = s.redwoodPlace === 'Far in the fog' ? 15 : 17
  for (let i = 0; list.length < most + fillers; i++) {
    if (list.length === most && s.redwoodPlace === 'Framing the falls')
      for (const old of beside) list.push(...sprouts(jitter(old), random))
    const far = start + 1.05 * i ** 0.78 + 3 * random(),
      turn = golden * i + 0.5 * random()
    const spot = {
      x: -0.7 + Math.sin(turn) * far,
      z: -Math.cos(turn) * far,
      girth: 0.62 + 0.42 * random(),
      tall: 0.82 + 0.24 * random(),
    }
    // The open water in front of the falls and the way the light comes in.
    if (
      spot.z > 4 &&
      Math.abs(spot.x) < (s.redwoodPlace === 'Far in the fog' ? 6 + 0.7 * Math.max(0, spot.z - 8) : 6)
    )
      continue
    const family = list.length >= most && random() < 0.1,
      room = family ? 2.2 : spot.girth
    if (s.redwoodPlace === 'Framing the falls' && glade(spot, 2 * room)) continue
    if (list.some(one => Math.hypot(one.x - spot.x, one.z - spot.z) < 3.4 * (one.girth + room))) continue
    if (family) list.push(...sprouts(spot, random))
    else list.push(spot)
  }
  return list
}

/** Metres from the pool down to the floor of the wood. A city over the clouds has
 * no banks, so there the trees rise beside and behind it from land out of sight. */
export const floorBelow = (s: Settings) => (s.cityBasin > 0 ? 28 : 0)
/** The height of the land at any place, near the pool or out on the hills. */
export type Land = (x: number, z: number) => number
export function landHeight(s: Settings, terrain: Terrain, far: Land = farLand(s)): Land {
  const below = floorBelow(s)
  if (below) return () => -below
  return (x: number, z: number) => {
    const near = terrain.at(x, z)
    return near > -2.3 ? near : far(x, z)
  }
}

/** The same heights for thousands of questions: each point of a grid is worked
 * out when it is first needed, and between them the ground is even. */
export function surveyed(height: Land): Land {
  const step = 0.2,
    half = 384,
    across = 2 * half + 1,
    known = new Float32Array(across * across).fill(NaN)
  const at = (i: number, j: number) => {
    const k = i + across * j
    if (Number.isNaN(known[k]!)) known[k] = height((i - half) * step, (j - half) * step)
    return known[k]!
  }
  return (x, z) => {
    const u = x / step + half,
      v = z / step + half,
      i = Math.floor(u),
      j = Math.floor(v),
      s = u - i,
      t = v - j
    if (i < 0 || j < 0 || i >= across - 1 || j >= across - 1) return height(x, z)
    return (
      (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
    )
  }
}

/** Metres from the middle of a foot to its last toe, at the greatest girth and flare. */
const widestFoot = 8.2
const compass = Array.from(
  { length: 24 },
  (_, i) => [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)] as const,
)
const winds = compass.filter((_, i) => i % 3 === 0)

/** The ground that a foot spreads over, from the ground around it and never above `highest`. It rises by
 * .9 m at most from one side to the next, or beside a drop the foot would end in a bulge high over it.
 * Rock hides the rest. */
const footing = (ring: readonly number[], highest: number) =>
  ring.map((_, k) =>
    Math.min(highest, ...ring.map((h, j) => h + 0.9 * Math.min(Math.abs(k - j), 8 - Math.abs(k - j)))),
  )

/** Where the mouth of a burnt hollow opens: as near to the wanted bearing as there is even ground in front
 * of it, or the water itself for a foot that stands in it. Over a drop its floor would jut out. */
function mouthBearing(wanted: number, x: number, y: number, z: number, radius: number, land: Land) {
  const wading = Math.abs(y) < 0.5
  let best = 2.6,
    bearing: number | undefined
  for (let k = 0; k < 24; k++) {
    const turn = ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI) / 12
    if (0.7 * Math.abs(turn) > best) break
    const c = Math.cos(wanted + turn),
      s = Math.sin(wanted + turn)
    const front = [1.1, 1.5, 1.9].flatMap(far =>
      [-0.5, 0, 0.5].map(side => land(x + (c * far - s * side) * radius, z + (s * far + c * side) * radius)),
    )
    const lowest = Math.max(Math.min(...front), wading ? 0 : -Infinity)
    if (lowest < Math.max(y - 1.1, y > 0 && !wading ? 0.03 : -Infinity)) continue
    const cost =
      0.7 * Math.abs(turn) +
      1.6 * Math.max(0, y - 0.35 - lowest) +
      0.5 * Math.max(0, Math.max(...front) - y - 0.5)
    if (cost < best) [best, bearing] = [cost, wanted + turn]
  }
  return bearing
}

/** The wood of a scene, giants first. Trees come up in a fixed order. */
export function redwoodSites(s: Settings, terrain: Terrain): Redwood[] {
  const count = Math.round(s.redwoods)
  if (!count) return []
  const land = landHeight(s, terrain),
    aloft = floorBelow(s) > 0,
    sequoia = s.redwoodKind === 'Giant sequoia'
  const wood: Redwood[] = [],
    lake = lakeLand(s),
    taken: Spot[] = []
  /** Level ground on top of a lake cliff, far enough from its edge for a foot. */
  const firm = (x: number, z: number, room: number) => {
    const y = land(x, z)
    return (
      y > 0.08 &&
      compass.every(([cx, cz]) =>
        [0.7, 1].every(far => land(x + room * far * cx, z + room * far * cz) > y - 1.2),
      )
    )
  }
  /** A giant that would stand in the lake moves back onto the cliff, clear of the others. The first two
   * stand beside the lip there, a few steps aside if need be, and the rest leave the view over it open. */
  const ashore = (spot: Spot) => {
    const side = Math.sign(spot.x),
      near = spot.x + (spot.shore ? 0.62 * s.redwoodGirth * spot.girth * side : 0)
    for (let back = 0; back < 44; back++)
      for (const aside of spot.shore ? [0, 1.5, 3, 4.5] : [0]) {
        const at: Spot = { ...spot, x: near + aside * side, z: spot.z - back }
        if (
          firm(at.x, at.z, widestFoot * at.girth) &&
          !(back && !spot.shore && glade(at, 2 * at.girth)) &&
          taken.every(one => Math.hypot(one.x - at.x, one.z - at.z) > 3.4 * (one.girth + at.girth))
        )
          return at
      }
  }
  const stand = (spot: Spot, order: number, young: boolean): Redwood | undefined => {
    const random = dice(5381 + 6007 * order + 104729 * s.redwoodSeed)
    // Take the lowest dry ground near the spot, so that the foot is in sight
    // and not on top of a cliff. The step is fixed, so girth and height leave
    // every tree where it is, but for the near side of the ones at the water.
    const outward = Math.atan2(spot.z + 2, spot.x + 0.7)
    let x = spot.x,
      z = spot.z,
      best = Infinity
    const dry = (u: number, v: number) =>
      winds.filter(([cx, cz]) => land(u + 2.2 * cx, v + 2.2 * cz) > 0).length / 8
    for (let step = 0; spot.shore && !aloft && best > 40 && step < 9; step++) {
      const u = spot.x + (0.5 * step + 0.62 * s.redwoodGirth * spot.girth) * Math.sign(spot.x),
        v = spot.z
      if (dry(u, v) < 0.5 || (lake && winds.some(([cx, cz]) => land(u + 2.2 * cx, v + 2.2 * cz) < -1.7)))
        continue
      best = step
      x = u
      z = v
    }
    const shore = best < 40
    if (lake && !shore) {
      const at =
        order < most
          ? ashore(spot)
          : firm(x, z, spot.family ? 2.4 : widestFoot * spot.girth)
            ? spot
            : undefined
      if (!at) return
      best = 0
      x = at.x
      z = at.z
      taken.push(at)
    }
    for (let ring = 0; !shore && !lake && ring < (spot.family ? 1 : 5); ring++)
      for (let k = 0; k < (ring ? 9 : 1); k++) {
        const turn = outward + (k - 4) * 0.29,
          u = spot.x + 0.7 * ring * Math.cos(turn),
          v = spot.z + 0.7 * ring * Math.sin(turn)
        const h = land(u, v),
          cost = (h < 0.08 && !aloft ? 40 + 9 * (0.08 - h) : 0.55 * h) + 0.5 * ring
        if (cost < best) [best, x, z] = [cost, u, v]
      }
    if (best > 40) return
    const [thick, tall] = !young
      ? ([1, 1] as const)
      : (sequoia ? amongSequoias : amongCoast)(order < most + saplings, random(), random())
    // A stump and the trunks around it keep clear of each other at any girth.
    const widest = spot.family === 'stump' ? 2 : spot.family ? 1.1 : Infinity
    // Seeking dry ground can bring two giants closer together. Fit the
    // later trunk before measuring its roots and crown. Keep the minimum
    // sapling size so raising the count never erases a younger neighbour.
    let room = widest
    if (!spot.family && !spot.shore)
      for (const other of wood)
        room = Math.min(room, Math.hypot(x - other.x, z - other.z) - other.radius - 0.01)
    const radius = Math.max(0.14, Math.min(room, 0.5 * s.redwoodGirth * spot.girth * thick))
    const height = s.redwoodHeight * spot.tall * tall
    const around = (far: number, ways = compass) =>
        ways.map(([cx, cz]) => land(x + cx * radius * far, z + cz * radius * far)),
      ring = around(1.45, winds)
    // At the water its back is in the rock, and the foot starts from the lowest dry ground before it.
    const y = shore ? Math.max(0.1, Math.min(land(x, z), ...around(1.1))) : land(x, z)
    // A trunk rises straight from ground that is not. Its foot follows the slope.
    const level = Math.min(y, ring.reduce((sum, h) => sum + Math.max(h, y - 1.6), 0) / 8)
    const tilt = s.redwoodLean * (young ? 0.1 : 0.055) * (sequoia ? 0.5 : 1) * (0.4 + random()),
      way = 2 * Math.PI * random()
    // Lean toward the open sky over the water.
    const over = 0.035 * s.redwoodLean,
      dx = Math.sin(way) * tilt - over * Math.sign(x + 0.7),
      dz = Math.cos(way) * tilt
    const norm = Math.hypot(dx, 1, dz)
    const burnt = !young && (order < 2 ? true : random() < 0.4)
    // The hollow of the first giants opens toward the pool, where it is seen.
    const wanted = Math.atan2(6 - z, -0.7 - x) + (order < 2 ? 0.25 : 2.4 * (random() - 0.5))
    const scar = burnt && s.redwoodHollow ? mouthBearing(wanted, x, level, z, radius, land) : undefined
    // Down a bank the wood follows the ground, into the water too. Clefts between rocks are narrower than
    // any steps, so near water it goes down to the bed, and on a hill deeper than it seems.
    const onCliff = lake && !shore,
      giant = radius > 1,
      ways = giant ? compass : winds,
      near = around(1.15, ways)
    const sampled = Math.min(
      level,
      ...ring,
      ...near,
      ...around(0.75, ways),
      ...(onCliff ? [] : around(1.65, ways)),
    )
    const basin = Math.max(Math.abs(x), Math.abs(z)) < 128 * terrain.spacing + 2 * radius
    // The top of a lake cliff is even, and its wood ends in the rock before the face steps back below the cap.
    const even = onCliff && sampled > level - 2.5
    const lowest = even
      ? sampled
      : basin || (!aloft && level < 4)
        ? Math.min(sampled, -s.depth - 0.6)
        : level - 2 * (level - sampled)
    const slope =
      giant && basin
        ? ring.map((h, k) => Math.min(h, near.at(3 * k - 1)!, near[3 * k]!, near[3 * k + 1]!))
        : ring
    const top = redwoodTop(random(), young || order < 2)
    const tree: Redwood = {
      wood: 'tree',
      x,
      y: level,
      z,
      axis: [dx / norm, 1 / norm, dz / norm],
      radius,
      height,
      length: height * top.share,
      broken: top.broken,
      column: sequoia,
      seed: random(),
      folds: Math.max(3, Math.min(9, Math.round(3.4 + 1.5 * radius + 2 * random()))),
      scar: scar ?? wanted, // Drawn for a closed hollow too, or its slider would bend the tree.
      hollow: burnt
        ? (order === 1 ? 1 : 0.55 + 0.45 * random()) * (scar === undefined ? 0 : s.redwoodHollow)
        : 0,
      bend: s.redwoodLean * (young ? 0.9 : 0.55) * (0.3 + random()),
      // At the water the widest part of the toes lies on its surface, not over it.
      ground: footing(
        slope.map(h => h - level),
        shore ? -0.16 * radius : 1.7,
      ),
      deep: Math.max(even ? 0 : giant ? 3.6 : 3, level - lowest + 1.4),
    }
    if (spot.family !== 'stump') return tree
    return {
      ...tree,
      wood: 'stump',
      radius: Math.min(widest, 0.5 * s.redwoodGirth * spot.girth),
      height: s.redwoodHeight,
      length: 1.1 + 2.2 * random(),
      broken: true,
      bend: 0,
    }
  }
  const young = most + Math.round(fillers * Math.min(1, 0.15 + count / most))
  for (const [i, spot] of spots(s).entries()) {
    if (i >= young) break
    if (i >= count && i < most) continue
    // Over the clouds none stands before the city, or so far off that its foot shows.
    if (aloft && (spot.z > -2 || Math.hypot(spot.x, spot.z) > 27)) continue
    const tree = stand(spot, i, i >= most)
    if (tree) wood.push(tree)
  }
  // No new top grows on a stump.
  const standing = wood.filter(one => one.wood === 'tree')
  return [...wood, ...crownWood(s, standing, land)]
}

type Stand = Readonly<{ key: string; wood: readonly Redwood[] }>
const stands = new WeakMap<Terrain, readonly Stand[]>()
/** The same wood, found once for whoever asks. Two are kept, because a mix or a morph asks for both of its groves in every frame. */
export function redwoodStand(s: Settings, terrain: Terrain) {
  const key = s.redwoodKind + redwoodKey(s),
    kept = stands.get(terrain) ?? []
  if (kept[0]?.key === key) return kept[0].wood
  const stand = kept.find(one => one.key === key) ?? { key, wood: redwoodSites(s, terrain) }
  stands.set(terrain, [stand, ...kept.filter(one => one !== stand)].slice(0, 2))
  return stand.wood
}

/** How much wider than the plain taper the folds of a foot reach at a height. */
const spread = ({ radius }: Redwood, flare: number, h: number) =>
  1 + flare * (0.25 * Math.exp(-h / radius / 2.3) + 0.35 * Math.exp(-h / radius / 1.2))
/** Whether a place is inside the wood. */
export function inWood(tree: Redwood, flare: number, x: number, y: number, z: number) {
  const h = (y - tree.y) / tree.axis[1]
  if (h > tree.length || Math.hypot(tree.x - x, tree.z - z) > 12) return false
  const middle = trunkAt(tree, h)
  return Math.hypot(middle.x - x, middle.z - z) < middle.radius * spread(tree, flare, Math.max(0, h))
}

/** Asks whether the foot of a trunk is this near to a place on the ground. */
export function trunkGround(s: Settings, terrain: Terrain): (x: number, z: number, near: number) => boolean {
  if (!redwoodsGrow(s)) return () => false
  const feet = redwoodStand(s, terrain.bare ?? terrain)
    .filter(({ wood }) => wood !== 'leader')
    .map(tree => ({ x: tree.x, z: tree.z, reach: tree.radius * spread(tree, s.redwoodFlare, 0) }))
  return (x, z, near) => feet.some(foot => Math.hypot(foot.x - x, foot.z - z) < foot.reach + near)
}

/** The trunks around an eye, as wide as their folds and burls reach at its height. */
export function trunksNear(s: Settings, terrain: Terrain, eye: { x: number; y: number; z: number }): Trunk[] {
  const near: Trunk[] = []
  for (const tree of redwoodStand(s, terrain)) {
    const { x, y, z, axis, radius, length, wood } = tree
    if (wood === 'leader' || Math.hypot(x - eye.x, z - eye.z) > 10 + 2 * radius) continue
    const h = Math.max(0, eye.y - y) / axis[1],
      middle = trunkAt(tree, h)
    // Over a stump there is room again.
    const above = Math.max(0, Math.min(1, (length - h) / 0.8 + 1.5))
    if (above)
      near.push({
        x: middle.x,
        z: middle.z,
        radius: above * (middle.radius * spread(tree, s.redwoodFlare, h) + 0.5),
      })
  }
  return near
}
/** Let the camera ask this land for the trunks in its way. */
export function wooded(terrain: Terrain) {
  terrain.trunks = (s, eye) => trunksNear(s, terrain, eye)
  return terrain
}

/** Radius at a height, as a share of the radius above the flare. The same curve
 * as redTaper in trunk.wgsl. A sequoia is still .8 as thick at 55 m as at 18 m,
 * as the National Park Service measured on the General Sherman. */
export function taper({ height, column }: Pick<Redwood, 'height' | 'column'>, h: number) {
  const s = Math.max(0, Math.min(1, h / height))
  return column ? Math.max(0.0004, 1 - s ** 3) ** 0.7 : Math.max(0.0004, 1 - s) ** 0.78
}

/** The middle of a trunk and its radius above the flare, at rest. The same
 * line as redAxis in shape.wgsl. */
export function trunkAt(tree: Redwood, h: number) {
  const {
    x,
    y,
    z,
    axis: [ax, ay, az],
    bend,
    height,
    seed,
    radius,
  } = tree
  const norm = Math.hypot(1 - ax * ax, ax * ay, ax * az) || 1
  const side = [(1 - ax * ax) / norm, (-ax * ay) / norm, (-ax * az) / norm] as const
  const other = [
    side[1] * az - side[2] * ay,
    side[2] * ax - side[0] * az,
    side[0] * ay - side[1] * ax,
  ] as const
  const s = Math.max(0, h) / height
  const u = bend * (Math.sin(2.4 * s + seed * 5) - Math.sin(seed * 5)),
    v = bend * (Math.sin(1.7 * s + seed * 11) - Math.sin(seed * 11))
  return {
    x: x + ax * h + side[0] * u + other[0] * v,
    y: y + ay * h + side[1] * u + other[1] * v,
    z: z + az * h + side[2] * u + other[2] * v,
    radius: radius * taper(tree, h),
  }
}
