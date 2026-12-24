/**
 * The boulders that somebody placed, as they stand in a scene. Where they stand
 * is part of its ground, see placed-rocks.ts. They use the stone of the
 * landscape, and water runs over those that the falls strike.
 */
import { rocksPlaced } from '../sim/placed-rocks'
import { PlacedStones } from './placed-rocks'
import type { SceneObject } from './scene-object'

export const placedRockObject = {
  id: 'placed rocks',
  grows: rocksPlaced,
  // The shapes take 0.8 MB, and wait for the next rock.
  keeps: () => true,

  create: ({ device }) => new PlacedStones(device),
  plant(stones, { rocks }) {
    if (!rocks) return false
    stones.place(rocks)
    return true
  },
  draw(stones, pass, { p, from, variant, flooded, parted }) {
    pass.setPipeline(variant(flooded ? p.floodPlacedStone : p.placedStone))
    stones.draw(pass)
    if (!parted || from === 'capture') return
    pass.setPipeline(variant(p.rockWater))
    stones.draw(pass)
  },
  drawSun: (stones, pass) => stones.draw(pass),
} satisfies SceneObject<PlacedStones>
