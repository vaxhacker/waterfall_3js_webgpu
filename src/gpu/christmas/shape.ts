import { Vector3 } from 'three'
import type { XmasKind } from '../../sim/christmas'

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
  /** 0 for the lowest boughs, 1 for the topmost. */
  tier: number
  seed: number
}
export interface ChristmasTree {
  /** Its place in the list of the scene. */
  slot: number
  x: number; y: number; z: number
  /** Meters from the foot to the tip of the leader. */
  height: number
  /** Meters from the trunk to the outline at the widest. */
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
interface Habit { wide: number; belly: number; rise: number; drop: number; lift: number; whorls: number; ring: number }
export const habits: Readonly<Record<XmasKind, Habit>> = {
  'Nordmann fir': { wide: .33, belly: .8, rise: .3, drop: .34, lift: .1, whorls: 17, ring: 8 },
  'Norway spruce': { wide: .31, belly: .92, rise: .12, drop: .42, lift: .2, whorls: 21, ring: 8 },
  'Blue spruce': { wide: .32, belly: .86, rise: .36, drop: .28, lift: .06, whorls: 19, ring: 9 },
  'Slender fir': { wide: .21, belly: .84, rise: .2, drop: .5, lift: .14, whorls: 24, ring: 7 },
}

/** Radius of the outline at a height from 0 at the foot to 1 at the tip, against its widest. */
export function outline(kind: XmasKind, h: number) {
  const t = Math.min(1, Math.max(0, h))
  return t >= 1 ? 0 : Math.max(.012, (1 - t) ** habits[kind].belly * Math.min(1, .72 + 2.4 * t))
}

/** The boughs of a tree, from the ground up. */
export function growBoughs(kind: XmasKind, height: number, width: number, seed: number, skirt: number): Bough[] {
  const { wide, rise, drop, lift, whorls, ring } = habits[kind], roll = dice(seed), radius = wide * height * width
  const boughs: Bough[] = [], low = skirt / height
  for (let w = 0; w < whorls; w++) {
    // Whorls stand closer toward the top.
    const t = low + (.965 - low) * (1 - (1 - w / whorls) ** 1.18), turn = 2.39996 * w + 6.28 * roll(), many = Math.max(4, Math.round(ring * (1 - .42 * t)))
    for (let i = 0; i < 2 * many; i++) {
      // Every second one is weaker and fills the gap between two whorls.
      const filler = i % 2 === 1, up = t + (filler ? .5 * (.965 - low) / whorls : 0) + .008 * (roll() - .5)
      if (up > .975) continue
      const reach = radius * outline(kind, up) * (filler ? .74 + .16 * roll() : .92 + .16 * roll())
      const young = up ** 1.5
      boughs.push({
        root: [0, height * up, 0], azimuth: turn + Math.PI * (i + .5 * (roll() - .5)) / many, length: reach,
        rise: rise + young * .75 + .1 * (roll() - .5), drop: drop * (1 - .75 * young) * (.85 + .3 * roll()), lift, tier: (up - low) / (1 - low), seed: roll(),
      })
    }
  }
  return boughs
}

/** A point on the middle line of a bough, from 0 at the trunk to 1 at the tip. */
export function boughPoint({ root, azimuth, length, rise, drop, lift }: Bough, t: number): [number, number, number] {
  const r = t * length, up = length * (rise * t - drop * t * t + lift * Math.max(0, t - .6) ** 2 * 6.25)
  return [root[0] + r * Math.cos(azimuth), root[1] + up, root[2] + r * Math.sin(azimuth)]
}

/** Distance from the trunk to the skin of the foliage at a height in meters and
 * a bearing: out at the boughs and in between them. Lights, garlands and
 * everything else that lies on the tree goes by this. */
export function skinAt({ boughs, radius, height, kind }: ChristmasTree, y: number, azimuth: number) {
  let sum = 0, weight = 1e-4
  const rough = radius * outline(kind, y / height)
  sum += weight * rough
  for (const bough of boughs) {
    const [, by] = boughPoint(bough, .8), dy = (by - y) / (.05 * height)
    if (Math.abs(dy) > 2) continue
    const da = Math.atan2(Math.sin(bough.azimuth - azimuth), Math.cos(bough.azimuth - azimuth)) / .42
    if (Math.abs(da) > 2.2) continue
    const w = Math.exp(-dy * dy - da * da)
    sum += w * bough.length
    weight += w
  }
  return .94 * sum / weight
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
/** Hooks spread evenly over a tree, the best spread first: however many are
 * taken from the start of the list, they cover the whole tree. `seed` gives
 * another arrangement, so that two parts don't use the same ones. */
export function hooks(tree: ChristmasTree, seed: number, most: number): Hook[] {
  const roll = dice(tree.seed * .61 + seed), all: Hook[] = []
  for (const bough of tree.boughs) for (const t of [.97, .8, .62]) {
    const side = (roll() - .5) * .5 * bough.length * t * (t > .9 ? .3 : 1), [x, y, z] = boughPoint(bough, t)
    const cos = Math.cos(bough.azimuth), sin = Math.sin(bough.azimuth), at: Point3 = [x - side * sin, y - .012 * tree.height ** .5, z + side * cos]
    const r = Math.hypot(at[0], at[2]) || 1
    all.push({ at, out: [at[0] / r, 0, at[2] / r], bough, room: .055 * tree.height * (1.1 - .6 * bough.tier), dice: roll() })
  }
  // Farthest point first. Outer hooks go before those deep in the tree.
  const chosen: Hook[] = [], far = new Float32Array(all.length).fill(Infinity), a = new Vector3(), b = new Vector3()
  const outer = all.map(({ at, bough }) => .55 + .45 * Math.hypot(at[0], at[2]) / Math.max(.01, bough.length))
  let next = Math.floor(roll() * all.length)
  while (chosen.length < Math.min(most, all.length)) {
    const hook = all[next]!
    chosen.push(hook)
    far[next] = -1
    let best = -1
    for (const [i, { at }] of all.entries()) {
      if (far[i]! < 0) continue
      far[i] = Math.min(far[i]!, a.set(...at).distanceToSquared(b.set(...hook.at)))
      const worth = far[i]! * outer[i]! ** 4
      if (worth > best) { best = worth; next = i }
    }
    if (best < 0) break
  }
  return chosen
}
