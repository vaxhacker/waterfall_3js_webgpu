import { mixtureProperties } from '../../../simulation/water/liquids/liquid-mix'
import { jetSection, LIP } from '../../../simulation/water/falls/nappe'
import { draftFrame } from '../../../simulation/core/frames'
import type { Settings } from '../../../simulation/settings/settings'
import type { PourModel } from './pour-model'

// Horizontal distance varies with normalized flight time. The vertical
// distance varies with its square, so a probe halfway down is at t≈0.707.
export function probeAt(model: PourModel, drop: number) {
  const depth = Math.max(0, Math.min(drop, LIP))
  const u = Math.sqrt(depth / LIP)
  const section = jetSection(model.s, u, model.flow)
  return {
    ...section,
    drop: depth,
    time: u * model.flight,
    reach: u * section.distance,
  }
}

// Sample from the pre-blend frame. Only the authored B coordinate is
// swept. Both doses stay fixed. The dashed reference removes bias and the
// extra viscosity term to show how those two controls bend the response.
export function resistanceCurve(source: Settings, steps = 64) {
  const trial = draftFrame(source)
  return Array.from({ length: steps + 1 }, (_, i) => {
    trial.liquidMix = 100 * i / steps
    trial.mixBias = source.mixBias
    trial.mixDrag = source.mixDrag
    const viscosity = mixtureProperties(trial).viscosity
    trial.mixBias = trial.mixDrag = 0
    const reference = mixtureProperties(trial).viscosity
    return { share: trial.liquidMix, viscosity, reference }
  })
}

// Plot length and height on separate axes. The core and entrained air
// envelope have one compressed display scale. Read exact h at the probe.
export function fallProfile(model: PourModel) {
  const span = Math.max(1, Math.ceil(model.section.distance * 2.2) / 2)
  const end = model.section.distance / span
  const paths = { left: '', right: '', airLeft: '', airRight: '', centre: '' }
  const samples = 36
  for (let i = 0; i <= samples; i++) {
    const u = i / samples
    const { depth, voidFraction } = jetSection(model.s, u, model.flow)
    const x = 100 * u * end
    const y = 100 * u * u
    const norm = Math.hypot(2 * u, end)
    const side = (w: number) => `${(x - w * 2 * u / norm).toFixed(2)},${(y + w * end / norm).toFixed(2)} `
    const width = (h: number) => 1.2 + 2.1 * Math.log1p(h * 8)
    const core = width(depth)
    const air = width(depth / (1 - voidFraction))
    paths.left += side(core)
    paths.right = side(-core) + paths.right
    paths.airLeft += side(air)
    paths.airRight = side(-air) + paths.airRight
    paths.centre += side(0)
  }
  return {
    span, end,
    core: `M${paths.left}${paths.right}Z`,
    envelope: `M${paths.airLeft}${paths.airRight}Z`,
    line: 'M' + paths.centre,
  }
}
