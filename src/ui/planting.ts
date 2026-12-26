import { siteKey, landOf } from '../gpu/deer-sites'
import type { ChristmasTree } from '../gpu/christmas/shape'
import { growTree, shapeKeys, treesOf, treeSpot, treeClearance } from '../gpu/christmas/sites'
import { readTrees, writeTrees, type PlacedTree, type PlacedTrees } from '../sim/placed-trees'
import { authoredSettings, type Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { Placing } from './placing'
import type { Site } from './sites'

/** The Christmas trees of a scene and their ground. */
export class Planting extends Placing<PlacedTree, ChristmasTree> {
  protected override readonly wet = 'Only water here'
  constructor(private readonly s: Settings, terrain: Terrain) {
    super(readTrees(s.xmasTrees), treesOf(s, terrain), landOf(authoredSettings(s), terrain), s.xmasTrees)
  }
  // Seen from above, a tree turns clockwise.
  protected override headingOf({ turn }: PlacedTree) { return (360 - turn) % 360 }
  protected override turned(tree: PlacedTree, heading: number) { return { ...tree, turn: (360 - heading) % 360 } }
  protected override saved(wish: PlacedTree) { return readTrees(writeTrees([wish]))[0]! }
  protected override get floor() { return this.water + treeClearance }
  protected override stand(wish: PlacedTree, slot: number, others: readonly ChristmasTree[], reach: number) {
    const spot = treeSpot(this.land, wish, others, reach, this.floor)
    if (!spot) return
    const { ground } = this.land, y = ground(spot.x, spot.z)
    return growTree(this.s, slot, wish, spot.x, y, spot.z, (dx, dz) => ground(spot.x + dx, spot.z + dz) - y)
  }
  /** No taller than the place allows, so that it hides neither the falls nor its own tip. */
  protected override suited(tree: PlacedTree, { height = tree.height }: Site) { return [{ ...tree, height: Math.min(tree.height, height) }] }
  protected override write(trees: PlacedTrees) { return writeTrees(trees) }
}

const groundKeys = [...shapeKeys, 'opening'] as const satisfies readonly (keyof Settings)[]
let last: { key: string, terrain: Terrain, planting: Planting } | undefined
/** The map and the window around it both ask for the same one. */
export function plantingOf(s: Settings, terrain: Terrain) {
  const key = [siteKey(s, terrain), ...groundKeys.map((key) => s[key])].join()
  if (last?.key !== key || last.terrain !== terrain) last = { key, terrain, planting: new Planting(s, terrain) }
  return last.planting
}
