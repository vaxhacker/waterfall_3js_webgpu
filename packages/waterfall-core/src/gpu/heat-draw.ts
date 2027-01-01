import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Variant } from '@waterfallsim/studio/graphics/coverage'
import { lavaFireDraws } from '@waterfallsim/studio/graphics/lava-fire'
import type { ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'
import type { QualityLevel } from '@waterfallsim/studio/graphics/render-quality'

interface HeatSources {
  s: Settings
  sim: Simulation
  quality: QualityLevel
  flowing: boolean
  slide: boolean
  impactAge: number
  burning: boolean
  burningDrums: boolean
  solidCount: number
}

/** Keep the presence tests for the solid logs and forge channels next
 * to the matching draws for their translucent plumes and sparks. */
export function prepareHeat(p: ScenePipelines, sources: HeatSources) {
  const { s, sim, quality: q, flowing, slide, impactAge, burning, burningDrums, solidCount } = sources
  const hearth = s.fire || sim.hearth.state !== 'Ready'
  const race = s.oreForge > 0 && s.tideWheel > 0 && s.forgeRace > 0 && s.freeze < 100
  const tap = s.oreForge > 0 && s.forgeHeat > 0 && s.forgeTap > 0
  const flames =
    burning || s.oreForge > 0 || hearth || (burningDrums && s.barrelFlame > 0) || sim.drumFires.steaming
  // The tap is instance zero and the race is instance one, even when drawn alone.
  function drawPour(pass: GPURenderPassEncoder, variant: Variant) {
    if (!tap && !race) return
    pass.setPipeline(variant(p.forgePour))
    pass.draw(6 * 16 * 36, Number(tap) + Number(race), 0, tap ? 0 : 1)
  }

  function drawLogs(pass: GPURenderPassEncoder, variant: Variant) {
    if (!hearth) return
    pass.setPipeline(variant(p.logs))
    if (s.fire) pass.draw(16 * 12, 7, 0, 1)
    if (sim.hearth.state !== 'Ready') pass.draw(16 * 12, 1)
  }

  function drawBarrels(pass: GPURenderPassEncoder, variant: Variant) {
    if (s.barrelCount <= 0) return
    pass.setPipeline(variant(p.barrels))
    pass.draw(6, Math.round(s.barrelCount))
  }

  // The logs write depth in the scene pass. Keep their flames for the
  // overlay so the pool cannot overwrite fire in the gaps between logs.
  const drawHeat = (pass: GPURenderPassEncoder, variant: Variant) => {
    if (s.oreForge) {
      pass.setPipeline(variant(p.forgeSparks))
      if (s.forgeHeat > 0) {
        if (s.tideWheel && s.forgeSparks && impactAge < 1) pass.draw(6, Math.ceil(3.6 * s.forgeSparks))
        if (s.forgeBlast) pass.draw(6, Math.ceil(124 * s.forgeBlast), 0, 512)
        if (tap) pass.draw(6, Math.ceil(71 * s.forgeTap), 0, 1536)
      }
      if (race) pass.draw(6, Math.ceil(248 * s.forgeRace), 0, 1024)
    }
    if (hearth) {
      if ((s.fire && sim.quench.burn > 0) || sim.hearth.heat > 0.04) {
        pass.setPipeline(variant(p.flame))
        if (s.fire && sim.quench.burn > 0) pass.draw(6, 1)
        if (sim.hearth.heat > 0.04) pass.draw(6, 1, 0, 1)
      }
      pass.setPipeline(variant(p.plume))
      pass.draw(6, 384)
    }
    if (burningDrums && s.barrelFlame > 0) {
      pass.setPipeline(variant(p.litDrums))
      pass.draw(6, solidCount)
    }
    if (burning) {
      pass.setPipeline(variant(p.lavaFlame))
      for (const [count, first] of lavaFireDraws(s, flowing, q, slide)) pass.draw(6, count, 0, first)
    }
    if (sim.drumFires.steaming) {
      pass.setPipeline(variant(p.plume))
      pass.draw(6, 8 * 32, 0, 384)
    }
  }
  return { drawPour, drawLogs, drawBarrels, flames, drawHeat }
}
