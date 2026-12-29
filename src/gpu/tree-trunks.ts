import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { findGround, growPalm, palmRoots, type Palm } from '@waterfallsim/studio/graphics/palm-sites'
import { rootedPatches } from '@waterfallsim/studio/graphics/planting'
import { mangroveSites } from '@waterfallsim/studio/graphics/tree-roots'

/** A trunk near the ground, with the room it takes to every side, in meters. */
export interface TreeTrunk {
  readonly x: number
  readonly z: number
  readonly near: number /** A pine that shows. Its boughs hang nearly to the ground. */
  readonly pine?: boolean
  readonly palm?: Palm
}
const palms = 16
const known = new WeakMap<Terrain, { scene: Settings; trunks: readonly TreeTrunk[] }>()

/** Where the trees of a scene stand: palms, pines and mangroves. Nothing that
 * only changes how they look moves these. */
export function treeTrunks(s: Settings, ground: Terrain): readonly TreeTrunk[] {
  // Only palms step aside for the rock of a slope. All others keep their places on the land without it.
  const terrain = ground.bare ?? ground
  const scene = authoredSettings(s),
    last = known.get(ground)
  if (last?.scene === scene) return last.trunks
  const trunks: TreeTrunk[] = [],
    roots = new Float32Array(4 * 32),
    pines = scene.foliage && scene.pines > 0 && scene.palms < palms
  if (scene.palms >= 1 || pines) rootedPatches(scene, terrain, roots)
  if (scene.palms >= 1)
    for (const [i, stand] of findGround(scene, ground, palmRoots(scene, ground, roots)).entries())
      if (stand) {
        const {
          x,
          z,
          toward: [across, along],
        } = stand
        // As high as a deer stands, a trunk has leaned this far at most.
        trunks.push(
          { x, z, near: 0.25, palm: growPalm(scene, i, stand) },
          { x: x + 0.3 * across, z: z + 0.3 * along, near: 0.25 },
        )
      }
  if (pines)
    for (let i = 0; i < palms; i++)
      if (roots[4 * i + 1]! > -50)
        trunks.push({
          x: roots[4 * i]!,
          z: roots[4 * i + 2]!,
          near: 0.25,
          pine: i >= scene.palms && i < scene.palms + scene.pines,
        })
  if (scene.mangroves >= 1)
    for (const { x, z } of mangroveSites(scene, terrain).slice(0, Math.round(scene.mangroves)))
      trunks.push({ x, z, near: 0.4 })
  known.set(ground, { scene, trunks })
  return trunks
}
