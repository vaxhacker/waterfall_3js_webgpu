import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { FallsLook } from '@waterfallsim/studio/scene/real-falls'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { syrupShare } from '@waterfallsim/studio/scene/syrup'
import type { Variant } from '@waterfallsim/studio/graphics/coverage'
import { upperPoolVertices } from '@waterfallsim/studio/graphics/gorge-water'
import { photographic } from '@waterfallsim/studio/graphics/opening'
import type { OpeningDetails, Rock } from '@waterfallsim/studio/graphics/pipelines'
import { gridFormat, type RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import type { RockSlide } from '@waterfallsim/studio/graphics/rock-slide'

interface Curtain {
  s: Settings
  details: OpeningDetails | undefined
  slide: RockSlide | undefined
  rock: Rock
  rocks: number
  look: FallsLook
  stain: boolean
  boil: boolean
  glints: boolean
  single: boolean
}

/** All views use the same sheet and ice. A probe needs only the first
 * opaque layer. The cameras also draw translucent strands and rock water. */
export function prepareFalls(assets: RenderAssets, curtain: Curtain) {
  const { pipelines: p } = assets
  const { s, slide, rock, rocks, look, stain, boil, glints, single } = curtain
  const countPerLayer = single ? 1 : 5

  function bind(pass: GPURenderPassEncoder, variant: Variant, m: number, behind: GPUBindGroup) {
    pass.setPipeline(variant(p.falls('Curtain', rock, look, stain, boil, curtain.details)))
    pass.setBindGroup(1, behind)
    pass.setIndexBuffer(assets.grid(m), gridFormat(m))
  }

  // The basin holds still water even after the last parcel has fallen.
  function basin(pass: GPURenderPassEncoder, variant: Variant, behind?: GPUBindGroup) {
    pass.setPipeline(variant(p.upperPool))
    if (behind) pass.setBindGroup(1, behind)
    pass.draw(upperPoolVertices)
  }

  // Draw the far sheet first, then the water below it, then the near sheet.
  // Each drop owns three sheet instances, even with no glints.
  function opaqueSheets(pass: GPURenderPassEncoder, variant: Variant, m: number, count: number) {
    pass.drawIndexed(m * m * 6, count)
    if (rock !== 'courses') return
    basin(pass, variant)
    pass.setPipeline(variant(p.falls('Curtain', rock, look, stain, boil, curtain.details)))
    pass.drawIndexed(m * m * 6, count, 0, 0, 3)
  }

  function ice(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline) {
    pass.setPipeline(pipeline)
    pass.draw(12 * 18 * 6, single ? 108 : 184)
  }

  function probe(pass: GPURenderPassEncoder, base: Variant, m: number, fallback: GPUBindGroup) {
    if (slide) return slide.drawWater(pass, p.slideSheet(stain))
    bind(pass, base, m, fallback)
    opaqueSheets(pass, base, m, countPerLayer)
    if (s.freeze > 0 && rock !== 'courses') ice(pass, p.ice)
  }

  function draw(pass: GPURenderPassEncoder, variant: Variant, m: number, behind: GPUBindGroup) {
    if (slide) return slide.drawWater(pass, variant(p.slideSheet(stain)))
    bind(pass, variant, m, behind)
    // Write the river and the main jets to the depth buffer once.
    // Fine translucent strands test this surface, but must never
    // carve dark vertical slits through the foam or hide mist.
    const layered = shareOf(s, 'Water') > 0 && photographic(s)
    // Reuse the central ribbon of the second layer for the back of
    // the water volume. Draw it with depth writes so either bank can
    // see a continuous silhouette without another draw or grid.
    const closed = layered && s.jetBulk > 0
    // The shader clips the two foam skins of pure metal and syrup.
    // Do not submit their indices, especially on macro-size meshes.
    const layers = syrupShare(s) >= 1 || shareOf(s, 'Liquid metal') >= 1 ? 1 : 3
    const opaque = layered ? countPerLayer + Number(closed) : countPerLayer * layers
    opaqueSheets(pass, variant, m, opaque)
    if (layered && glints) {
      pass.setPipeline(variant(p.falls('Glisten', rock, look, stain, boil, curtain.details)))
      pass.drawIndexed(m * m * 6, countPerLayer * 3 - opaque, 0, 0, opaque)
      if (rock === 'courses') pass.drawIndexed(m * m * 6, 3 - opaque, 0, 0, 3 + opaque)
    }
    if (rock === 'parted') {
      pass.setPipeline(variant(p.rockSheet))
      pass.draw(15 * 10 * 6, rocks)
    }
    if (s.freeze > 0 && rock !== 'courses') ice(pass, variant(p.ice))
  }

  return { draw, probe, basin }
}
