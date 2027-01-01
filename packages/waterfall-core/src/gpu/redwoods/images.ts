/** The textures of the redwoods, which compute passes draw once. */
import type { RedwoodImage } from '@waterfallsim/studio/graphics/redwoods/parts'
import trunkBake from './trunk-bake.wgsl'
import crownBake from './crown-bake.wgsl'
import floorBake from './floor-bake.wgsl'

export const bark: RedwoodImage = {
  label: 'Redwood bark',
  shader: trunkBake,
  size: [
    [768, 1536],
    [1536, 3072],
  ],
  layers: 3,
  scratch: 'bakeBarkRough',
  draw: 'bakeBark',
  halve: 'bakePlain',
}
export const leaves: RedwoodImage = {
  label: 'Redwood sprays',
  shader: crownBake,
  size: [
    [256, 512],
    [512, 1024],
  ],
  layers: 7,
  draw: 'bakeSprays',
  halve: 'bakeCut',
}
export const floorLeaves: RedwoodImage = {
  label: 'Redwood floor',
  shader: floorBake,
  size: [
    [256, 512],
    [512, 1024],
  ],
  layers: 5,
  draw: 'bakeFloor',
  halve: 'bakePlain',
}

/** What the parts draw once, in the order of bindings 2, 3 and 4 in shape.wgsl. */
export const redwoodImages: readonly RedwoodImage[] = [bark, leaves, floorLeaves]
