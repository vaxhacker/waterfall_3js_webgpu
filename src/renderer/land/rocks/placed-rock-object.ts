/**
 * The boulders that somebody placed, as they stand in a scene. Where they stand
 * is part of its ground, see placed-rocks.ts. They use the stone of the
 * landscape, and water runs over those that the falls strike.
 */
import { rocksPlaced } from '../../../simulation/land/rocks/placed-rocks'
import { PlacedStones } from './placed-rocks'
import type { SceneObject } from '../../core/scene-object'

export const placedRockObject = {
  id: 'placed rocks',
  grows: rocksPlaced,
  // The shapes take 0.8 MB, and wait for the next rock.
  keeps: () => true,

  create: ({ device }) => new PlacedStones(device),
  plant(stones, { rocks }) {
    if (!rocks) return false
    stones.place(rocks.shapes, rocks.instances)
    return true
  },
  draw(stones, pass, { p, from, variant, flooded, parted, close }) {
    stones.draw(
      pass,
      variant(flooded ? p.floodPlacedStone : p.placedStone),
      from === 'capture' ? 0 : close,
    )
    if (parted && from !== 'capture') stones.draw(pass, variant(p.rockWater), close)
  },
  drawSun: (stones, pass, p) => stones.draw(pass, p.scanShadow),
} satisfies SceneObject<PlacedStones>
