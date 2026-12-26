/**
 * The ice that grows around the falls, as it stands in a scene: the hollow
 * column, the frozen spray at its foot and every icicle. How it grows is in
 * ice-cone.ts.
 */
import { hasIceCone } from '../../../simulation/water/ice/ice-cone'
import { IceConeDraw } from './ice-cone'
import iceConeShader from './ice-cone.wgsl'
import type { ObjectPasses, SceneObject } from '../../core/scene-object'
import snowLight from '../../air/weather/snow-light.wgsl'
import { instanceLayout } from '../../core/vertex-layouts'

const files = [snowLight, iceConeShader]
const icicles = {
  label: 'Icicle',
  files,
  vertex: 'icicleVS',
  fragment: 'icicleFS',
  sun: 'icicleSun',
  buffers: [instanceLayout],
} satisfies ObjectPasses
// The shaders of these two make their shapes from numbers alone.
const spray = {
  label: 'Frozen spray',
  files,
  vertex: 'iceGroundVS',
  fragment: 'iceGroundFS',
  sun: 'iceGroundSun',
  buffers: [],
} satisfies ObjectPasses
const column = {
  label: 'Ice column',
  files,
  vertex: 'iceShellVS',
  fragment: 'iceShellFS',
  sun: 'iceShellSun',
  buffers: [],
} satisfies ObjectPasses

export const iceConeObject = {
  id: 'ice cone',
  look: 'ice column',
  passes: [icicles, spray, column],
  grows: hasIceCone,
  // A thaw is short, and the next frost finds its meshes ready.
  keeps: () => true,

  create: ({ device, p }) => new IceConeDraw(device, p.objectFrame),
  plant(ice, { s, terrain, level, detail, miniature, fallTime }) {
    ice.update(s, terrain, level, miniature ? 0 : detail, fallTime)
    return ice.active
  },
  draw(ice, pass, { p, variant }) {
    ice.draw(
      pass,
      () => variant(p.object(icicles)),
      () => variant(p.object(spray)),
      () => variant(p.object(column)),
    )
  },
  drawSun(ice, pass, p) {
    ice.draw(
      pass,
      () => p.objectSun(icicles),
      () => p.objectSun(spray),
      () => p.objectSun(column),
    )
  },
} satisfies SceneObject<IceConeDraw>
