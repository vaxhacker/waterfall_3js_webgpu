/**
 * The icicles of the Basalt gorge in a hard winter: a fringe along the undercut
 * foot of the lower wall, and more of them under the dark recess and the slabs
 * of the high one. The curtains beside both falls grow on the stone itself, in
 * basalt-gorge.wgsl.
 */
import { gorgeForm, type Spot } from '@waterfallsim/studio/scene/basalt-gorge'
import { chance, type Icicle } from '@waterfallsim/studio/scene/ice-shape'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** The middle of both falls, on the drawn layout. */
const falls = -0.74

/** `age` is how far the winter has come, 0 to 1, and `detail` the share of the thin ones that is drawn. */
export function gorgeIcicles(s: Settings, age: number, detail = 1): Icicle[] {
  const icicles: Icicle[] = []
  if (!(s.iceSeeps > 0) || !(age > 0)) return icicles
  const form = gorgeForm(s)
  let count = 0
  /** Hang one from the stone, up to `longest` metres, where `wet` of 0 to 1 lets it grow. */
  const hang = (at: Spot, longest: number, thick: number, wet: number) => {
    const n = 20000 + count++, luck = (salt: number) => chance(n, salt)
    if (luck(1) > wet * (0.35 + 0.65 * s.iceSeeps) || luck(2) > 0.4 + 0.6 * detail) return
    const birth = 0.03 + 0.2 * luck(3), grown = smooth(0, 1, (age - birth) / 0.4)
    if (!(grown > 0)) return
    const big = luck(4) ** 2
    icicles.push({
      ...at, length: longest * (0.3 + 0.7 * big) * (0.7 + 0.3 * s.icicles / 1.5) * grown, radius: thick * (0.45 + 0.8 * big) * Math.sqrt(grown),
      drift: [0.01 * (luck(5) - 0.5), 0], bend: 1, flat: 1.1 + 0.4 * luck(6), turn: Math.PI * luck(7), seed: 1 + 97 * luck(8), thin: 0.25 * luck(9), growth: grown,
    })
  }
  /** Uneven groups along a wall, from 0 to 1. */
  const group = (x: number, size: number, salt: number) => {
    const at = x / size, i = Math.floor(at), here = chance(i + 400, salt), next = chance(i + 401, salt)
    return smooth(0.3, 0.65, here + (next - here) * smooth(0, 1, at - i))
  }
  for (let i = 0, x = -2.5; x < 0.95; i++, x += 0.0042) {
    const aside = Math.abs(x - falls)
    if (aside < 0.3) continue
    const y = 0.24 + 0.1 * chance(Math.floor(x * 7) + 90, 44) + 0.06 * chance(i, 42)
    // They hang from the brow over the hollow, where the wall stands out most.
    const brow = [0, 0.06, 0.12].map((up) => form.frontFace(x, y + up)).reduce((a, b) => b.z > a.z ? b : a)
    // On the corner of a block it would stand free in the air.
    const beside = [-0.05, -0.025, 0.025, 0.05].map((side) => form.frontFace(x + side, brow.y).z), back = Math.min(brow.z, ...beside)
    if (Math.max(brow.z, ...beside) - back > 0.13) continue
    hang({ ...brow, z: Math.min(brow.z, back + 0.03) }, y + 0.03, 0.0065, smooth(1.95, 0.9, aside) * (0.05 + 0.85 * group(x, 0.12, 41)))
  }
  for (let i = 0, x = -3.1; x < 1.7; i++, x += 0.015) {
    const aside = Math.abs(x - falls)
    for (const [k, edge] of [5.5, 4.6, 3.46, 2.7].entries()) {
      const y = edge + 0.16 * (chance(Math.floor(x * 5) + 90, 60 + k) - 0.5) + 0.06 * (chance(i, 60 + k) - 0.5), reach = 0.45 + 0.42 * (6.5 - y)
      if (aside < 0.14 + 0.02 * (6.5 - y) ** 2) continue
      const stone = form.wallFace(x, y)
      hang({ ...stone, z: stone.z - 0.02 }, 0.34, 0.011, smooth(reach, 0.4 * reach, aside) * (0.05 + 0.8 * group(x, 0.2, 45 + k)))
    }
  }
  return icicles
}
