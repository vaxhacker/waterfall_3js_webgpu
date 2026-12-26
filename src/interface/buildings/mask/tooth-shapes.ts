import { faceAlone } from '../../../renderer/buildings/mask/face-mesh'
import { tooth } from '../../../renderer/buildings/mask/mask-bones'
import { carving } from '../../../renderer/buildings/mask/mask-loft'
import type { Settings } from '../../../simulation/settings/settings'

/** Half of the row, laid out flat, in the meters of the carving. */
export const rowHalf = 1.86
const steps = 9
const at = (x: number, y: number) => `${x.toFixed(3)} ${(-y).toFixed(3)}`

/** The upper teeth from the front, as if the row were laid out flat. They are
 * the shapes of the carving, so a crooked one is crooked here too. Up is minus. */
export function toothShapes(s: Settings) {
  const count = Math.round(s.maskFangs), own = Object.create(faceAlone(s), { maskWidth: { value: 1 }, maskCrane: { value: 1 } }) as Settings
  const point = carving(own)
  return Array.from({ length: count }, (_, i) => {
    const angle = ((2 * i + 1) / count - 1) * 1.172, middle = 1.402 * angle, center = 1.402 * Math.sin(angle)
    const surface = tooth(own, point, count, i), sides: [string[], string[]] = [[], []]
    let tip = 0
    for (let k = 0; k <= steps; k++) for (const side of [0, 1] as const) {
      const [x, y] = surface(k / steps)((side ? 1 : -1) * Math.PI / 2).p
      sides[side].push(at(middle + (x - center) / Math.max(.45, Math.cos(angle)), y))
      tip = Math.min(tip, y)
    }
    return { path: `M${sides[0].join('L')}L${sides[1].reverse().join('L')}Z`, middle, tip }
  })
}

/** One side of the lower jaw: a hooked fang and two short teeth behind it, up
 * from the edge at 0. Nothing without a jaw or at a length of 0, as on the face. */
export function lowerFangs({ maskJaw, maskTusks }: Settings) {
  const length = Math.min(1, 1.19 * maskJaw) * maskTusks
  if (!length) return ''
  return [0, 1, 2].map((i) => {
    const high = i ? .24 + length * (.52 - .06 * i) : .22 + 1.1 * length, x = 1.02 + .3 * i, w = i ? .12 : .16, hook = i ? .04 : .1 + .18 * length
    return `M${at(x - w, 0)}Q${at(x - w * .9, high * .6)} ${at(x - hook, high)}Q${at(x + w * .7, high * .7)} ${at(x + w, 0)}Z`
  }).join('')
}
