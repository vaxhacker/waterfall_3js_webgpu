import { iceThickness } from '../../../simulation/core/environment'
import { iceShown } from '../../../simulation/water/ice/ice-cone'
import { riverFlow } from '../../../simulation/water/discharge'
import type { Settings } from '../../../simulation/settings/settings'

/** The ice settings, in the order the Ice waterfall folder lists them. */
export const icicleKeys = [
  'freeze', 'airTemp', 'iceHours', 'iceGrowth', 'icicles', 'iceRidge', 'iceVeins', 'iceDrip',
  'iceGrain', 'iceFissure', 'iceScatter', 'iceGlaze', 'frost', 'translucency', 'iceColumn', 'iceCone', 'iceConeWidth', 'iceSeeps',
] as const satisfies readonly (keyof Settings)[]
export type IcicleKey = (typeof icicleKeys)[number]

export function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Why the falls hold more or less ice than was asked for. */
export function iceReason(asked: Settings, now: Settings, time: number, running: boolean) {
  if ((['freeze', 'airTemp', 'iceHours', 'iceGrowth'] as const).some(key => asked.routes[key]))
    return 'Moving with an LFO or sidechain'
  const hours = asked.iceHours + time * asked.iceGrowth
  const lapse = asked.iceGrowth && asked.airTemp ? running ? ', time lapse running' : ', time lapse paused' : ''
  if (!hours) return `No cold exposure${lapse}`
  // Exposure alone can freeze the falls again, however little was asked for.
  const least = Math.round(500 * iceThickness({ ...asked, freeze: 0 }, time))
  const spell = `${hours < 100 ? hours.toFixed(1) : Math.round(hours)} h at ${asked.airTemp} °C`
  if (least > asked.freeze) return `${spell} alone freezes ${least}%${lapse}`
  const change = Math.round(now.freeze) - Math.round(asked.freeze)
  return `${spell} ${change ? `${change > 0 ? 'added' : 'melted'} ${Math.abs(change)}%` : 'changes nothing'}${lapse}`
}

/** Half a percent is all a picture or a reading can show. A time lapse moves
 * the ice by far less on every frame. */
export function iceChanged(a?: Settings, b?: Settings) {
  if (a === b) return false
  if (!a || !b || a.routes !== b.routes || Math.round(riverFlow(a) * 4) !== Math.round(riverFlow(b) * 4) || a.lip !== b.lip) return true
  return icicleKeys.some(key => key === 'freeze'
    ? Math.round(iceShown(a).freeze * 2) !== Math.round(iceShown(b).freeze * 2) : a[key] !== b[key])
}
