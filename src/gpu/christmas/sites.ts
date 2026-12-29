import { readTrees, type PlacedTree } from '@waterfallsim/studio/scene/placed-trees'
import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { landOf, type Land } from '@waterfallsim/studio/graphics/deer-sites'
import { growBoughs, habits, type ChristmasTree } from '@waterfallsim/studio/graphics/christmas/shape'

/** The settings that change the trunk and the boughs, and so everything on them. */
export const shapeKeys = ['xmasTrees', 'xmasKind', 'xmasWidth'] as const satisfies readonly (keyof Settings)[]

/** A place in the list gives a tree boughs of its own. */
export const treeSeed = (slot: number) => (0.29 + 0.618034 * slot) % 1

/** Metres over the highest water for a new or moved tree. */
export const treeClearance = 0.06

/** Whether a trunk can stand somewhere: on land, out of the falls, clear of
 * anything solid, on ground that is not too steep. */
function carries(
  { ground, splash, clear }: Land,
  x: number,
  z: number,
  height: number,
  others: readonly Pick<ChristmasTree, 'x' | 'z' | 'height'>[],
  floor: number,
) {
  const foot = 0.05 * height + 0.12,
    y = ground(x, z)
  if (y < floor) return false
  if (x > splash.left - foot && x < splash.right + foot && z < splash.front + 2 * foot) return false
  if (others.some(tree => Math.hypot(tree.x - x, tree.z - z) < 0.6 * (0.05 * tree.height + foot) + 0.25))
    return false
  const around = [0, 1, 2, 3, 4, 5].map(i =>
    ground(x + foot * Math.cos(i * 1.0472), z + foot * Math.sin(i * 1.0472)),
  )
  return Math.max(...around) - Math.min(...around) < 1.5 * foot && clear(x, z, foot)
}
/** The nearest place that carries a tree. A step up or down counts half.
 * Existing trees keep their ground when the water rises. New ones need a dry bank. */
export function treeSpot(
  land: Land,
  { x, z, height }: PlacedTree,
  others: readonly Pick<ChristmasTree, 'x' | 'z' | 'height'>[],
  reach = 8,
  floor = 0.03,
) {
  const level = land.ground(x, z)
  let best: { x: number; z: number } | undefined,
    least = Infinity
  for (let r = 0; r <= Math.min(reach, least); r += Math.max(0.1, 0.08 * r)) {
    const count = Math.max(1, Math.ceil((2 * Math.PI * r) / Math.max(0.2, 0.14 * r)))
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * (i + r)) / count,
        nx = x + r * Math.cos(a),
        nz = z + r * Math.sin(a),
        far = r + 0.5 * Math.abs(land.ground(nx, nz) - level)
      if (far < least && carries(land, nx, nz, height, others, Math.max(0.03, floor))) {
        best = { x: nx, z: nz }
        least = far
      }
    }
  }
  return best
}

/** A tree with its boughs, at a place of its own. */
export function growTree(
  s: Settings,
  slot: number,
  { height, turn }: Pick<PlacedTree, 'height' | 'turn'>,
  x: number,
  y: number,
  z: number,
  ground: (x: number, z: number) => number,
): ChristmasTree {
  const { xmasKind: kind, xmasWidth: width } = s,
    seed = treeSeed(slot),
    skirt = 0.085 * height + 0.1
  const boughs = growBoughs(kind, height, width, seed, skirt).map(bough => ({
    ...bough,
    azimuth: bough.azimuth + (turn * Math.PI) / 180,
  }))
  return {
    slot,
    x,
    y,
    z,
    height,
    radius: habits[kind].wide * height * width,
    trunk: 0.011 * height + 0.012,
    skirt,
    seed,
    kind,
    boughs,
    ground,
  }
}

/** Where one tree of a scene stands. */
export interface Stand {
  slot: number
  placed: PlacedTree
  x: number
  y: number
  z: number
  ground: ChristmasTree['ground']
}
/** The places of all trees of a scene on their ground. One that finds none is left out. */
export function standsOf(s: Settings, terrain: Terrain): Stand[] {
  const land = landOf(authoredSettings(s), terrain),
    stands: Stand[] = []
  for (const [slot, placed] of readTrees(s.xmasTrees).entries()) {
    const spot =
      placed &&
      treeSpot(
        land,
        placed,
        stands.map(({ x, z, placed: { height } }) => ({ x, z, height })),
      )
    if (!spot) continue
    const y = land.ground(spot.x, spot.z)
    stands.push({ slot, placed, ...spot, y, ground: (x, z) => land.ground(spot.x + x, spot.z + z) - y })
  }
  return stands
}
/** The trees of a scene on their ground. */
export const treesOf = (s: Settings, terrain: Terrain) =>
  standsOf(s, terrain).map(({ slot, placed, x, y, z, ground }) => growTree(s, slot, placed, x, y, z, ground))
