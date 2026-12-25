/**
 * Patterns that grow on wet stone: their settings, and the scene signals that
 * are read back from them. The growth itself runs in renderer/water/patterns/wet-patterns.ts.
 */
import { defineDials } from '../../settings/dials'
import type { Settings } from '../../settings/settings'

export const wetPatterns = defineDials({
  patternMix: [0, 'Wet patterns', 0, 100, 0.1, '%',
    'Grow a Gray–Scott reaction–diffusion pattern on damp stone. Zero turns off the field and its scene signals.'],
  patternSeed: [43, 'Pattern seed', 1, 999, 1, '',
    'Changing this number restarts the pattern. For a drum accent without restarting growth, map Seed pulse.'],
  patternRate: [1, 'Pattern growth', 0, 2, 0.01, '×',
    'Advance the field with the water clock. Set zero to hold its shape while changing the colors or light.'],
  patternScale: [2.6, 'Pattern cell size', 0.8, 14, 0.1, 'cm',
    'Set the width of a simulation cell on the rock. A spot spans several cells. Change size without restarting growth.'],
  patternFeed: [0.0367, 'Pattern feed', 0.012, 0.078, 0.0001, '',
    'Supply fresh substrate to the reaction. Small moves near 0.0367 can turn pairs of dots into long channels.'],
  patternKill: [0.0618, 'Pattern loss', 0.039, 0.073, 0.0001, '',
    'Remove the activator. A high loss can clear the rock. Reduce loss and use Reset pattern or Seed pulse to restart.'],
  patternDiffuse: [1, 'Substrate diffusion', 0.35, 1, 0.001, '',
    'Spread fresh substrate to the edges. Try twice the activator diffusion for dividing cells.'],
  patternSpread: [0.5, 'Activator diffusion', 0.14, 0.75, 0.001, '',
    'Spread the colored reaction to nearby cells. Slow diffusion tends to leave finer detail.'],
  patternPulse: [0, 'Seed pulse', 0, 100, 0.1, '%',
    'Add activator at scattered pores in the rock. Send a drum, input band or Impact trigger here to start fresh growth.'],
  patternWet: [12, 'Moisture threshold', 0, 100, 0.1, '%',
    'Confine growth to wetter surfaces. Rain, splash and the waterline contribute. At zero the rock must still be damp.'],
  patternHeight: [7.5, 'Pattern height', 0.1, 16, 0.1, 'm',
    'Fade the pattern above this height from the pool. Try a low strip around the waterline.'],
  patternStone: [100, 'Rock coverage', 0, 100, 0.1, '%',
    'Mask the pattern on natural stone, including scanned boulders. Plants stay clear.'],
  patternMasonry: [65, 'Masonry coverage', 0, 100, 0.1, '%',
    'Mask the pattern on monuments and spillway walls. Keep station lights and glass clear.'],
  patternHue: [172, 'Pattern hue', 0, 360, 1, '°',
    'Set the pigment at the center of each growing patch.'],
  patternRim: [36, 'Pattern rim hue', 0, 360, 1, '°',
    'Tint the growing front. Try a contrasting hue for thin bright rims.'],
  patternContour: [32, 'Pattern contours', 0, 100, 0.1, '%',
    'Move from filled spots and channels to nested outlines that follow the activator concentration.'],
  patternRelief: [58, 'Pattern relief', 0, 100, 0.1, '%',
    'Catch the light on raised cells. Zero keeps the underlying rock normal. Changes shading only.'],
  patternGlow: [0.82, 'Pattern glow', 0, 5, 0.01, '×',
    'Light the wet film from within. At zero the pigment follows the light and shadow on the rock.'],
})

/** One measurement belongs to one simulation and one generation of cells.
 * Crossings survive until a physics tick consumes them, even if the two
 * clocks run at different rates. Ignore a delayed measurement after reset. */
export class PatternPickup {
  revision = 0
  coverage = 0
  private occupied = 0
  private strike = 0

  clear() {
    this.revision++
    this.silence()
  }

  copy(from: PatternPickup) {
    this.revision = from.revision
    this.coverage = from.coverage
    this.occupied = from.occupied
    this.strike = from.strike
  }

  silence() {
    this.coverage = this.occupied = this.strike = 0
  }

  measure(revision: number, coverage: number, high: number, low: number) {
    if (revision !== this.revision) return
    this.coverage = Math.min(1, Math.max(0, coverage))
    if (high & ~this.occupied) this.strike = 1
    this.occupied = (this.occupied | high) & ~low
  }

  takeStrike() {
    const hit = this.strike
    this.strike = 0
    return hit
  }
}

export function visiblePatterns(s: Settings) {
  return s.patternMix > 0 && s.wetness > 0 && (s.patternStone > 0 || s.patternMasonry > 0)
}

export function patternSide(q: number, miniature: boolean) {
  return miniature ? 64 : q === 0 ? 96 : 192
}

// In the order of the block `wetPatterns` in renderer/core/globals.ts.
const off = Array<number>(12).fill(0)
export function patternUniforms(s: Settings, side: number) {
  if (!side || !visiblePatterns(s)) return off
  return [
    s.patternMix / 100, 100 / (side * s.patternScale), s.patternWet / 100, s.patternHeight,
    s.patternStone / 100, s.patternMasonry / 100, s.patternContour / 100, s.patternGlow,
    s.patternHue * Math.PI / 180, s.patternRim * Math.PI / 180, 1 / side, Math.min(0.005, s.patternScale * 0.003) * s.patternRelief / 100,
  ]
}
