import { landOf } from '../gpu/deer-sites'
import type { ChristmasTree } from '../gpu/christmas/shape'
import { shapeKeys, treesOf, treeSpot } from '../gpu/christmas/sites'
import { readTrees, treeRange, writeTrees, type PlacedTree, type PlacedTrees } from '../sim/placed-trees'
import { authoredSettings, type Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Place } from './chosen'
import { Placing } from './placing'

/** The Christmas trees of a scene and their ground. */
export class Planting extends Placing<PlacedTree, ChristmasTree> {
  constructor(s: Settings, terrain: Terrain) {
    super(readTrees(s.xmasTrees), treesOf(s, terrain), landOf(authoredSettings(s), terrain), s.xmasTrees, treeRange)
  }
  // Seen from above, a tree turns clockwise.
  protected override headingOf({ turn }: PlacedTree) { return (360 - turn) % 360 }
  protected override turned(tree: PlacedTree, heading: number) { return { ...tree, turn: (360 - heading) % 360 } }
  protected override settle(wish: PlacedTree, _: number, others: readonly ChristmasTree[]) { return treeSpot(this.land, wish, others) }
  protected override write(trees: PlacedTrees) { return writeTrees(trees) }

  /** Another tree of this height, at a place or beside the chosen one. */
  add(height: number, beside: number, place?: Place) {
    const slot = this.free, near = this.at(beside)
    if (slot < 0) return
    const away = near && near.radius + .4 * height + .3
    const spot = place ?? (near ? { x: near.x + away! * Math.sign(near.x || 1), z: near.z + .4 * away! } : undefined)
    const trees = spot && this.stand(slot, { x: spot.x, z: spot.z, height, turn: 0 })
    return trees === undefined ? undefined : { slot, trees }
  }
}

const groundKeys = [...shapeKeys, 'opening', 'freeze', 'lip', 'fire', 'foliage', 'palms', 'pines', 'mangroves'] as const satisfies readonly (keyof Settings)[]
let last: { key: string, terrain: Terrain, planting: Planting } | undefined
/** The map, the window around it and the marks in the scene all ask for the same one. */
export function plantingOf(s: Settings, terrain: Terrain) {
  const key = groundKeys.map((key) => s[key]).join()
  if (last?.key !== key || last.terrain !== terrain) last = { key, terrain, planting: new Planting(s, terrain) }
  return last.planting
}
