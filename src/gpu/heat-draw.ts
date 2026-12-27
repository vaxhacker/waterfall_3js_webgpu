import type { Simulation } from '../sim/dynamics'
import type { Settings } from '../sim/settings'
import type { Variant } from './coverage'
import { lavaFireDraws } from './lava-fire'
import type { ScenePipelines } from './pipelines'
import type { QualityLevel } from './render-quality'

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
  // Only the opaque logs belong in depth before refraction. Rendering
  // translucent fire against the banks before the pool lets a patch of
  // distant water replace it wherever a gap opens between the logs.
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
  return { hearth, race, tap, flames, drawHeat }
}
