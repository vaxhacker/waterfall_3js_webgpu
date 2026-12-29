import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { moteBatches } from '@waterfallsim/studio/scene/motes'
import { slideDrops } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Variant } from '@waterfallsim/studio/graphics/coverage'
import type { MistPlan, MistVolume } from '@waterfallsim/studio/graphics/mist'
import type { Rock } from '@waterfallsim/studio/graphics/pipelines'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import type { QualityLevel } from '@waterfallsim/studio/graphics/render-quality'

interface Particles {
  s: Settings
  sim: Simulation
  quality: QualityLevel
  flowing: boolean
  slide: boolean
  rock: Rock
  rocks: number
  immersion: number
  diveSamples: number
  depth: GPUTextureView
  mist: { volume: MistVolume; plan: MistPlan } | undefined
}

// The vertex shader dispatches on instance_index. The mirror can reduce
// the count but must keep the first ID of each population unchanged.
const firstInstance = {
  sprayBubbles: 32768,
  drips: 65536,
  jets: 65544,
  jetBubbles: 98312,
  diving: 131072,
}

const budgets = {
  Low: { spray: 2600, jets: 720, bubbles: 1600, splash: 600 },
  High: { spray: 8500, jets: 2450, bubbles: 4200, splash: 3600 },
  Ultra: { spray: 24000, jets: 7200, bubbles: 7500, splash: 8400 },
} as const

export function prepareParticles(assets: RenderAssets, particles: Particles) {
  const { pipelines: p } = assets
  const { s, sim, quality, flowing, slide, rock, rocks, immersion, diveSamples, depth, mist } = particles
  const budget = budgets[s.quality]
  const clouds = moteBatches(s, sim)
  const drips =
    flowing &&
    s.freeze < 100 &&
    s.maskScale > 0 &&
    s.maskDrips > 0 &&
    Math.round(s.maskFangs) > 0 &&
    s.wetness > 0 &&
    shareOf(s, 'Water') > 0
  const sprayCount = s.freeze < 100 && s.spray > 0 && flowing && !slide ? budget.spray : 0
  const jets = flowing && s.freeze < 100 ? Math.round((budget.jets * s.jetSpray) / 100) : 0
  const bubbles =
    immersion > 0 && s.freeze < 100 && !s.hardFloor
      ? Math.round(budget.bubbles * s.diveBubbles * 0.01 * shareOf(s, 'Water') * (diveSamples / 10))
      : 0
  const slideSpray = slide && flowing ? slideDrops(s, quality) : 0
  const drawMotes = (pass: GPURenderPassEncoder, variant: Variant, mirror: boolean) => {
    if (!clouds.length) return
    pass.setPipeline(variant(rock === 'courses' ? p.coursesMotes : p.motes))
    pass.setBindGroup(1, assets.airDepth(mirror ? undefined : depth))
    for (const { count, first } of clouds) pass.draw(6, count, 0, first)
  }
  const drawSpray = (pass: GPURenderPassEncoder, variant: Variant, mirror: boolean) => {
    const fraction = mirror ? 0.4 : 1
    const veil = mirror ? undefined : mist
    if (rock === 'parted' && sprayCount) {
      if (veil) veil.volume.veil(pass, veil.plan, depth)
      pass.setPipeline(variant(veil ? p.mistRockSplash : p.rockSplash))
      // Several small bursts need fewer drops each than one big one.
      pass.draw(6, rocks * Math.round((budget.splash * fraction) / (0.6 + 0.4 * rocks)))
    }
    if (slideSpray) {
      if (veil) veil.volume.veil(pass, veil.plan, depth)
      pass.setPipeline(variant(veil ? p.mistSlideSpray : p.slideSpray))
      pass.draw(6, Math.round(slideSpray * fraction))
    }
    if (!sprayCount && !drips && !jets && (mirror || !bubbles)) return
    if (veil) veil.volume.veil(pass, veil.plan, depth)
    else pass.setBindGroup(1, assets.airDepth(mirror ? undefined : depth))
    pass.setPipeline(variant(p.drops(rock, !!veil)))
    pass.setIndexBuffer(assets.sprite, 'uint16')
    if (sprayCount) pass.drawIndexed(6, Math.floor(fraction * sprayCount))
    if (!mirror && sprayCount && s.bubbleRadius > 0)
      pass.drawIndexed(6, sprayCount, 0, 0, firstInstance.sprayBubbles)
    // World-space bubbles use the same depth-tested transparent pass.
    if (!mirror && bubbles) pass.drawIndexed(6, bubbles, 0, 0, firstInstance.diving)
    if (drips) pass.drawIndexed(6, 8, 0, 0, firstInstance.drips)
    if (jets) {
      pass.drawIndexed(6, Math.ceil(fraction * jets), 0, 0, firstInstance.jets)
      if (!mirror && s.bubbleRadius > 0) pass.drawIndexed(6, jets, 0, 0, firstInstance.jetBubbles)
    }
  }
  return {
    drawSpray,
    drawMotes,
    active: !!(sprayCount || slideSpray || drips || jets || bubbles || clouds.length),
  }
}
