/**
 * Mangroves and the roots of palms, as they stand in a scene. Their meshes grow
 * in tree-roots.ts and tree-root-draw.ts, and their shaders are part of the
 * landscape.
 */
import { hasTreeRoots } from '../../../simulation/plants/tree-roots/tree-roots'
import type { SceneObject } from '../../core/scene-object'
import { TreeRootDraw } from './tree-root-draw'
import { geo } from '../../core/vertex-layouts'

export const treeRootObject = {
  id: 'tree roots',
  passes: {
    label: 'Tree root',
    vertex: 'treeVS',
    fragment: 'treeFS',
    sun: 'treeSun',
    buffers: [geo],
  },
  grows: hasTreeRoots,

  create: ({ upload }) => new TreeRootDraw(upload),
  plant(roots, { s, bedrock, area, palms, detail, miniature, finish }) {
    // They stay where they grow when someone places rocks.
    roots.update(s, bedrock, area, palms, detail && !miniature ? 1 : 0, finish)
    return roots.active
  },
  draw: (roots, pass) => roots.draw(pass),
  drawSun: (roots, pass) => roots.draw(pass),
} satisfies SceneObject<TreeRootDraw>
