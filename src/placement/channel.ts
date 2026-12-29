import { bankPoint, riverAt, riverPoint, riverYaw } from '@waterfallsim/studio/scene/channel'
import { beforeCrest, riverShoulder } from '@waterfallsim/studio/scene/river-line'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { type Bounds, floorAt, type Occupant, type Point, rotatedBounds } from '@waterfallsim/studio/placement/world'

/** Project once per search or gesture, including a whole map mask. */
function banks(s: Settings, rocks: Float32Array) {
  const out = []
  for (let i = 0; i < rocks.length; i += 5) {
    let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity, top = -Infinity
    const a = rocks[i + 2]!, b = rocks[i + 3]!
    for (const x of [rocks[i]!, rocks[i + 1]!]) for (const z of [a, (a + b) / 2, b]) {
      const point = bankPoint(s, x, z, rocks[i + 4]!)
      left = Math.min(left, point.x); right = Math.max(right, point.x)
      back = Math.min(back, point.z); front = Math.max(front, point.z)
      top = Math.max(top, point.y)
    }
    // Include the coping at the brink and the grooves cut in its sill.
    out.push({ left, right, back, front: front + .17, top: top + .05 })
  }
  return out
}

/** A group turns with the channel. Check its world-space span against the
 * same obstacles as ground placement, then sample the shaped bed and banks.
 * The head of the river can extend well beyond the pool height grid. */
export function channelSites(s: Settings, terrain: Terrain | undefined, bounds: Bounds,
  turn = 1, objects: readonly Occupant[] = []) {
  let rocks: ReturnType<typeof banks> | undefined
  return (along: number, across: number) => {
    const point = riverPoint(s, along, across)
    const box = rotatedBounds(bounds, turn ? riverYaw(s, along) * turn : 0)
    let floor = floorAt(terrain, point.x, point.z, box, true, objects)
    if (terrain?.channelSolid && s.riverEnabled && floor !== Infinity) {
      if (terrain.channelRocks) {
        rocks ??= banks(s, terrain.channelRocks)
        for (const rock of rocks) {
          if (point.x + box.wide >= rock.left && point.x - box.wide <= rock.right &&
              point.z + box.deep >= rock.back && point.z - box.deep <= rock.front) floor = Math.max(floor, rock.top)
        }
      }
      for (const dx of [-box.wide, 0, box.wide]) for (const dz of [-box.deep, 0, box.deep]) {
        const x = point.x + dx, z = point.z + dz
        const cut = riverAt(s, x, z, Infinity)
        // Downstream of the crest there is no raised bed. The source, on
        // the other hand, rises above the water even on the centre line.
        if (!cut && z > point.z) continue
        const ground = !cut || cut.margin < 0 || cut.d > s.riverLength - 2.3
          ? riverShoulder(s, x, beforeCrest(s, x, z)) : cut.bed
        floor = Math.max(floor, ground)
      }
    }
    return { point, box, floor, minimum: Math.max(0, Math.ceil((floor + box.high - point.y) * 100) / 100) }
  }
}

/** Minimum world height visible over a sloping reach. Project each
 * intervening water level back to the target along the viewing ray. */
export function channelHorizon(s: Settings, point: Point, eye: Point & { y: number }) {
  const dx = eye.x - point.x, dz = eye.z - point.z
  const steps = Math.min(100, Math.ceil(Math.hypot(dx, dz) * 4))
  let horizon = -Infinity
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    const surface = riverAt(s, point.x + dx * t, point.z + dz * t)
    if (surface) horizon = Math.max(horizon, (surface.height - eye.y * t) / (1 - t))
  }
  return horizon
}
