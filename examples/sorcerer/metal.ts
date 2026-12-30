import { turned, type Part } from '@waterfallsim/studio/ui/hardware/lathe'
import { linear, type Finish } from '@waterfallsim/studio/ui/hardware/light'

const brass: Finish = { body: linear('#865129'), gloss: [0.91, 0.55, 0.22], rough: 0.18 }
const bright: Finish = { body: linear('#b88038'), gloss: [0.98, 0.78, 0.41], rough: 0.095 }
const bronze: Finish = { body: linear('#582d14'), gloss: [0.74, 0.38, 0.15], rough: 0.23 }
const ebony: Finish = { body: linear('#241c15'), gloss: [0.08, 0.064, 0.05], rough: 0.24 }
const enamel: Finish = { body: linear('#102e30'), gloss: [0.12, 0.16, 0.16], rough: 0.16 }

/** Scale units are CSS pixels on a 100 px plate. The lamp stays fixed while the index turns. */
const spindle: Part = {
  steps: [
    [10, 2],
    [22, 9],
    [31, 7],
    [34, 2],
  ],
  rings: [
    { to: 8, slope: -0.18, finish: bronze, spun: true },
    { to: 9.5, slope: 1.2, edge: true, finish: bright },
    { to: 11, slope: -1.2, finish: brass },
    { to: 17.5, slope: -0.16, edge: true, finish: enamel },
    { to: 18, slope: 1.5, finish: bronze },
    { to: 20, slope: -0.06, edge: true, finish: brass, spun: true },
    { to: 20.7, slope: -2, finish: ebony },
    { to: 21.4, slope: 1.2, finish: bright },
    { to: 23, slope: -0.6, finish: bright },
    { to: 24.5, slope: -1.3, finish: bronze },
    { to: 25.5, finish: ebony },
    { to: 30, slope: -0.46, edge: true, ribs: [36, 0.92], finish: brass },
    { to: 31, finish: bright, slope: -2.6 },
    { to: 33, finish: ebony, shade: 0.45 },
    { to: 34, finish: bright, slope: 0.42, edge: true },
    { to: 35, finish: bronze, slope: -1.6 },
  ],
}
let face: ReturnType<typeof turned> | undefined
export function brassFace() {
  face ??= turned(spindle, 100, 2)
  return { size: face.size, data: face.data.slice() }
}

/** Expand the first few hundred points of large RPG stat ranges for fine adjustments. */
export function position(value: number, min: number, max: number) {
  if (max <= min) return 0
  const n = Math.min(max, Math.max(min, value)) - min
  return max - min > 300 ? Math.log1p(n / 10) / Math.log1p((max - min) / 10) : n / (max - min)
}
export function setting(fraction: number, min: number, max: number) {
  const t = Math.min(1, Math.max(0, fraction))
  if (max <= min) return min
  return (
    min + Math.round(max - min > 300 ? 10 * Math.expm1(t * Math.log1p((max - min) / 10)) : (max - min) * t)
  )
}
