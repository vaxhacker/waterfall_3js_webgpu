import type { PatternShifts } from '@waterfallsim/studio/scene/pace-clocks'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { fireChroma } from '@waterfallsim/studio/scene/fire'
import type { Figure } from '@waterfallsim/studio/ui/live-plot'

/** Everything a live figure may read. */
export interface MathFrame {
  readonly s: Settings
  /** The values the sliders hold, before anything moves them. */
  readonly base: Settings
  /** Simulated seconds. */
  readonly t: number
  /** How far settings that moved have put the long waves apart, see SwellClock. */
  readonly swell?: readonly number[] | undefined
  /** The same for the gusts and other patterns, see PaceClocks. */
  readonly paces?: PatternShifts | undefined
  /** Flights of the falling water, as the falls have counted them. */
  readonly flights?: number | undefined
  /** How far settings that moved have put the drops from the pool apart, see `splashPace`. */
  readonly splash?: number | undefined
  /** The clock of the LFOs. */
  readonly signal: number
}
export type MathFigure = Figure<MathFrame>

export const show = (value: number, digits = 2, unit = '') =>
  (Number(value.toFixed(digits)) || 0).toFixed(digits) + (unit && ' ' + unit)
export const mod = (value: number, size: number) => ((value % size) + size) % size
export const steps = (count: number) => Array.from({ length: count }, (_, i) => i)

/** The color of something this hot, as bright as the screen allows. */
export function glow(kelvin: number, light = 1) {
  const parts = fireChroma(kelvin), most = Math.max(...parts)
  return `rgb(${parts.map((v) => Math.round(255 * light * (v / most) ** (1 / 2.2))).join(' ')})`
}
