import { blendFractions, blendVolume, fraction, shareOf } from '../../../simulation/water/liquids/liquid-mix'
import { liquids, withLiquid, type Liquid } from '../../../simulation/water/liquids/liquids'
import { applyAir } from '../../../simulation/core/environment'
import { riverFlow } from '../../../simulation/water/discharge'
import { worksFrame } from '../../../simulation/water/headworks/headworks'
import { worksRunning } from '../../../simulation/water/headworks/headworks-design'
import { draftFrame } from '../../../simulation/core/frames'
import type { Settings } from '../../../simulation/settings/settings'
import { airTime, jetSection } from '../../../simulation/water/falls/nappe'
import { syrupDrag, syrupDraw, syrupShare } from '../../../simulation/water/liquids/syrup'
import { capillaryLength } from '../../../simulation/water/tension/tension'

export type Pigment = readonly [number, number, number]

// The maple shader uses transmission at 560 nm, not the default RGB
// sample in the materials list. Keep this in step with common.wgsl.
export function pigment(name: Liquid, transmission: number): Pigment {
  if (name !== 'Maple syrup') return liquids[name].tint
  const t = transmission / 100
  return [.045 + 1.14 * t, .005 + .54 * t * t, .001 + .043 * t * t * t]
}

export function mapleGrade(t: number) {
  return t >= 75 ? 'Golden' : t >= 50 ? 'Amber' : t >= 25 ? 'Dark' : 'Very dark'
}

// The sight glass edits the final proportion. Invert the same stop-based
// transfer used by fraction() without altering the bias or a live route.
export function shareSetting(share: number, bias: number) {
  const w = Math.max(0, Math.min(share, 1))
  return Math.round(1000 * w / (w + (1 - w) * 2 ** bias)) / 10
}

export function pourModel(source: Settings, walker: boolean, time: number) {
  const reference = walker && !syrupShare(source)
  // A bench sample lets the syrup controls be inspected on an ordinary
  // water scene. It is never applied to the actual waterfall.
  const input = reference ? Object.assign(draftFrame(source), withLiquid('Maple syrup'),
    { liquidMix: 0, mixDoseC: 0, mixDoseD: 0 }) : source
  const w = fraction(input)
  const s = applyAir(draftFrame(input), time)
  const sticky = syrupShare(s)
  const oil = shareOf(input, 'Oil')
  const drag = syrupDrag(s)
  const flight = airTime(s)
  // The reservoir can release a different volume between control edits.
  // Keep one discharge for the whole profile and any later probe moves.
  const flow = riverFlow(s)
  const monitorGate = worksRunning(s) && !!worksFrame(s)
  const section = jetSection(s, 1, flow)
  const radius = syrupDraw(s, section.distance)
  const a = pigment(input.liquid, s.syrupTransmission)
  const b = pigment(input.liquidB, s.syrupTransmission)
  const c = pigment(input.liquidC, s.syrupTransmission)
  const d = pigment(input.liquidD, s.syrupTransmission)
  const shares = blendFractions(input)
  const volume = blendVolume(input)
  const materials = [input.liquid, input.liquidB, input.liquidC, input.liquidD] as const
  const distinct = new Set(materials.filter((_, i) => shares[i])).size > 1
  const sample = (k: 0 | 1 | 2) => a[k] * shares[0] + b[k] * shares[1] + c[k] * shares[2] + d[k] * shares[3]
  const ink: Pigment = [sample(0), sample(1), sample(2)]
  return {
    s, a, b, c, d, ink, w, shares, volume, materials, distinct, sticky, oil, flight, drag, radius, section, reference,
    flow, monitorGate,
    maple: shareOf(s, 'Maple syrup'),
    separated: distinct && s.mixPattern > 0,
    turns: s.syrupCoils * s.fallDirection / flight,
  }
}

export type PourModel = ReturnType<typeof pourModel>

export function releaseChanged(sample: PourModel) {
  return sample.monitorGate && riverFlow(sample.s) !== sample.flow
}

const unit = (n: number) => Math.min(1, Math.max(0, n))

// Scale the actual exit section into the small side view. Capillary length
// governs the rounded shoulders, while the arriving momentum spreads the
// impact. Log compression keeps water and molasses on the same glass.
export function pourProfile({ s, section }: PourModel) {
  const capillary = capillaryLength(s)
  const round = capillary / (.0027 + capillary)
  const momentum = s.density * section.unitFlow * section.speed
  const spread = momentum / (momentum + 23000)
  const body = unit(Math.log10(s.viscosity * 10) / Math.log10(200000))
  const fill = Math.sqrt(Math.max(0, section.depth))
  const power = fill / (fill + .42)
  const travel = section.speed / (section.speed + 10)
  const jet = 41 + power * 30 + 8 * body
  const waist = jet * (.55 + .26 * body + .28 * power - .19 * round)
  const bend = 1 - 1 / s.ior
  const transmission = Math.exp(-s.absorption * s.fallThickness * (.51 + 1.4 * power))
  return { round, spread, body, power, travel, jet, waist, bend, transmission }
}
