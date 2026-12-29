import type { Matrix4, Vector3 } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { BranchDraw } from '@waterfallsim/studio/graphics/branch-draw'
import type { ChristmasTrees } from '@waterfallsim/studio/graphics/christmas/trees'
import { ordinary, type Variant } from '@waterfallsim/studio/graphics/coverage'
import type { HorseHerd } from '@waterfallsim/studio/graphics/horse-herd'
import type { DeerHerd } from '@waterfallsim/studio/graphics/deer-herd'
import type { IceFrontDraw } from '@waterfallsim/studio/graphics/ice-front'
import type { PalmGrove } from '@waterfallsim/studio/graphics/palm-grove'
import type { ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'
import type { PoppyBed } from '@waterfallsim/studio/graphics/poppy-bed'
import type { RedwoodGrove } from '@waterfallsim/studio/graphics/redwoods/grove'
import type { QualityLevel } from '@waterfallsim/studio/graphics/render-quality'

/** The shadow map, probe and both cameras must agree on which meshes are ready. */
export interface Scenery {
  grove: PalmGrove | undefined
  poppies: PoppyBed | undefined
  vines: BranchDraw | undefined
  horses: HorseHerd | undefined
  deer: DeerHerd | undefined
  redwoods: RedwoodGrove | undefined
  christmas: ChristmasTrees | undefined
}

interface View {
  s: Settings
  eye: Vector3
  quality: QualityLevel
  grain: number
  miniature: boolean
  wait: boolean
  iceFront: IceFrontDraw | undefined
  panorama: GPUBindGroup
}

const treeScale = [0.6, 1, 1.3] as const
const leafScale = [0.6, 1, 1.4] as const

function deerLevel(height: number) {
  if (height > 850) return 0
  if (height > 280) return 1
  if (height > 90) return 2
  return 3
}

export function prepareScenery(p: ScenePipelines, scenery: Scenery, frame: View) {
  const { grove, poppies, vines, horses, deer, redwoods, christmas } = scenery
  const { s, eye, quality, grain, miniature, wait, iceFront, panorama } = frame

  function ice(pass: GPURenderPassEncoder, variant: Variant, mirror: boolean) {
    iceFront?.drawSolid(
      pass,
      () => variant(p.frontIce),
      () => variant(p.frontBerg),
      mirror ? undefined : () => variant(p.frontSea),
    )
  }

  // Opaque depth rejects hidden sky fragments. Transparent props still
  // need the sky behind them, so draw it before touching the water.
  function sky(pass: GPURenderPassEncoder, variant: Variant) {
    pass.setPipeline(variant(p.sky))
    pass.setBindGroup(1, panorama)
    pass.draw(3)
  }

  // The six probe faces use the same coarse meshes. Leave the two
  // camera selections intact as the probe rotates.
  function probe(pass: GPURenderPassEncoder, variant: Variant) {
    ice(pass, ordinary, false)
    if (poppies) {
      pass.setPipeline(p.poppies)
      poppies.draw(pass, 'all', false, 0)
    }
    if (grove) {
      pass.setPipeline(p.grove)
      grove.draw(pass, 'all')
    }
    if (vines) {
      pass.setPipeline(p.vines)
      vines.draw(pass, 'all')
    }
    if (horses) horses.draw(pass, p.horses)
    if (deer) deer.draw(pass, { body: p.deer, head: p.deerHead }, wait, () => 3)
    redwoods?.draw(pass, 'around', key => p.redwood(key))
    christmas?.all('around', 0)
    christmas?.draw(pass, 'around', key => p.xmas(key))
    sky(pass, variant)
  }

  function draw(
    pass: GPURenderPassEncoder,
    variant: Variant,
    view: 'camera' | 'mirror',
    vp: Matrix4,
    perMeter: number,
    plantPixels: number,
  ) {
    const mirror = view === 'mirror'
    const trees = plantPixels * treeScale[quality]
    if (grove) {
      const finest = miniature || !quality ? 0 : mirror ? 1 : 2
      grove.aim(view, s, vp, eye, trees, finest)
      pass.setPipeline(variant(p.grove))
      grove.draw(pass, view)
    }
    if (poppies) {
      const finest = miniature ? 1 : mirror ? quality : quality ? 3 : 2
      poppies.aim(view, s, vp, eye, plantPixels * leafScale[quality], finest)
      pass.setPipeline(variant(p.poppies))
      poppies.draw(pass, view, s.poppyDew > 0)
    }
    if (vines) {
      vines.aim(view, s, vp, eye, perMeter * leafScale[quality], miniature || !quality || mirror ? 2 : 3)
      if (!mirror) {
        pass.setPipeline(variant(p.vineLee))
        vines.shade(pass, view)
      }
      pass.setPipeline(variant(p.vines))
      vines.draw(pass, view)
    }
    if (horses) horses.draw(pass, variant(p.horses))
    if (deer) {
      const limit = miniature || !quality || mirror ? 1 : 0
      const skin = {
        body: variant(p.deer),
        head: variant(p.deerHead),
        hair: variant(p.deerHair),
        ...(mirror ? {} : { fur: variant(p.deerFur) }),
        ground: variant(p.deerGround),
      }
      deer.draw(pass, skin, wait, ({ x, y, z, size }) => {
        const distance = Math.max(0.3, Math.hypot(x - eye.x, y + 0.7 - eye.y, z - eye.z))
        return Math.max(limit, deerLevel((size * perMeter) / distance))
      })
    }
    if (redwoods) {
      redwoods.aim(view, s, vp, eye, plantPixels, mirror ? Math.min(1, grain) : grain)
      redwoods.draw(pass, view, key => variant(p.redwood(key)))
    }
    christmas?.aim(view, s, vp, eye, trees, grain)
    christmas?.draw(pass, view, key => variant(p.xmas(key)))
    ice(pass, variant, mirror)
    sky(pass, variant)
    iceFront?.drawWater(
      pass,
      () => variant(p.frontFall),
      () => variant(p.frontMist),
    )
    christmas?.draw(pass, view, key => variant(p.xmas(key)), true)
  }

  return { probe, draw }
}
