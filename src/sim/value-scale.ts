import { logarithmicDial } from '@waterfallsim/sdk/parameters/dials'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'

/** How a value lies along the travel of a dial, from zero to one. */
export interface ValueScale {
  min: number
  max: number
  step: number
  to(value: number): number
  from(position: number): number
  round(value: number): number
}
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** `log` spreads a wide positive range evenly by ratio. `signed` opens up
 * the slow end around zero for a rate that can run either way. */
export function valueScale(min: number, max: number, step: number, kind: 'linear' | 'log' | 'signed' = 'linear'): ValueScale {
  const digits = Math.min(12, String(step).includes('e-') ? Number(String(step).split('e-')[1]) : String(step).split('.')[1]?.length ?? 0)
  const bend = Math.max(Math.abs(min), Math.abs(max)) / 200
  const reach = Math.asinh(200)
  const to = kind === 'log' ? (v: number) => Math.log(v / min) / Math.log(max / min)
    : kind === 'signed' ? (v: number) => .5 + .5 * Math.asinh(v / bend) / reach
    : (v: number) => (v - min) / (max - min)
  const from = kind === 'log' ? (p: number) => min * (max / min) ** p
    : kind === 'signed' ? (p: number) => Math.sinh((2 * p - 1) * reach) * bend
    : (p: number) => min + p * (max - min)
  return {
    min, max, step,
    to: v => clamp(to(clamp(v, min, max)), 0, 1),
    from: p => clamp(from(clamp(p, 0, 1)), min, max),
    round: v => clamp(Number(v.toFixed(digits)), min, max),
  }
}

const rates = new Set<Parameter>(['orreryRate', 'orreryDay', 'orrerySpin', 'orbitSpeed', 'moonSpeed', 'rotation', 'cloudSpeed'])
const scales = new Map<Parameter, ValueScale>()
/** The scale of a setting on a round dial. */
export function settingScale(key: Parameter) {
  let scale = scales.get(key)
  if (!scale) {
    const [, min, max, step] = controls[key]
    scale = valueScale(min, max, step, logarithmicDial(key) ? 'log' : rates.has(key) ? 'signed' : 'linear')
    scales.set(key, scale)
  }
  return scale
}
