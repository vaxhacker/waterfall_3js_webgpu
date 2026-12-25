/**
 * The far wall of ice, as it stands in a scene, with the sea in front of it,
 * its falls and the mist at its foot. How it is made is in ice-front.ts.
 */
import { hasIceFront } from '../../../simulation/water/ice/ice-front'
import { IceFrontDraw } from './ice-front'
import iceFrontShader from './ice-front.wgsl'
import type { ObjectPasses, SceneObject } from '../../core/scene-object'

// The shaders make every shape from numbers alone.
const shared = { label: 'Ice front', files: [iceFrontShader], buffers: [] }

const ice = { ...shared, vertex: 'frontIceVS', fragment: 'frontIceFS' } satisfies ObjectPasses
const sea = { ...shared, vertex: 'frontSeaVS', fragment: 'frontSeaFS' } satisfies ObjectPasses
const bergs = { ...shared, vertex: 'frontBergVS', fragment: 'frontBergFS' } satisfies ObjectPasses
const falls = {
  ...shared,
  vertex: 'frontFallVS',
  fragment: 'frontFallFS',
  clear: true,
} satisfies ObjectPasses
const mist = {
  ...shared,
  vertex: 'frontMistVS',
  fragment: 'frontMistFS',
  clear: true,
} satisfies ObjectPasses

export const iceFrontObject = {
  id: 'ice front',
  look: 'ice front',
  far: true,
  passes: [ice, sea, bergs, falls, mist],
  grows: hasIceFront,
  // An LFO can take the wall down and up again.
  keeps: () => true,

  create: ({ device, p }) => new IceFrontDraw(device, p.objectFrame),
  plant(front, { s, sun, time, detail, miniature }) {
    front.update(s, [sun.x, sun.y, sun.z], time, miniature ? 0 : detail)
    return front.active
  },
  draw(front, pass, { p, variant, from }) {
    front.drawSolid(
      pass,
      () => variant(p.object(ice)),
      () => variant(p.object(bergs)),
      // The sea has no place in the mirror of the pool.
      from === 'mirror' ? undefined : () => variant(p.object(sea)),
    )
  },
  drawClear(front, pass, { p, variant }) {
    front.drawWater(
      pass,
      () => variant(p.object(falls)),
      () => variant(p.object(mist)),
    )
  },
} satisfies SceneObject<IceFrontDraw>
