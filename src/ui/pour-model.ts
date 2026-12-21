import { fraction, shareOf } from '../sim/liquid-mix'
import { liquids, withLiquid, type Liquid } from '../sim/liquids'
import { applyAir } from '../sim/environment'
import { draftFrame, type Settings } from '../sim/settings'
import { fallTime, jetSection } from '../sim/nappe'
import { syrupDrag, syrupDraw, syrupShare } from '../sim/syrup'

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
  const input = reference ? Object.assign(draftFrame(source), withLiquid('Maple syrup'), { liquidMix: 0 }) : source
  const w = fraction(input)
  const s = applyAir(draftFrame(input), time)
  const sticky = syrupShare(s)
  const drag = syrupDrag(s)
  const flight = fallTime(s)
  const section = jetSection(s, 1)
  const radius = syrupDraw(s, section.distance)
  const a = pigment(input.liquid, s.syrupTransmission)
  const b = pigment(input.liquidB, s.syrupTransmission)
  return {
    s, a, b, w, sticky, flight, drag, radius, section, reference,
    maple: shareOf(s, 'Maple syrup'),
    separated: w > 0 && w < 1 && input.liquid !== input.liquidB && s.mixPattern > 0,
    turns: s.syrupCoils * s.fallDirection / flight,
  }
}

export type PourModel = ReturnType<typeof pourModel>
