import { iceThickness } from '../sim/environment'
import { riverFlow } from '../sim/discharge'
import type { Settings } from '../sim/settings'

/** The ice settings, in the order the Ice waterfall folder lists them. */
export const icicleKeys = [
  'freeze', 'airTemp', 'iceHours', 'iceGrowth', 'icicles', 'iceRidge', 'iceVeins', 'iceDrip',
  'iceGrain', 'iceFissure', 'iceScatter', 'iceGlaze', 'frost', 'translucency',
] as const satisfies readonly (keyof Settings)[]

const fract = (x: number) => x - Math.floor(x)
const sat = (x: number) => Math.min(1, Math.max(0, x))
export function smooth(a: number, b: number, x: number) {
  const t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** The same hash the ice shader uses, so each taper keeps its character. */
function hash(x: number) {
  const p = [fract(x * .1031), fract(x * .103), fract(x * .0973)] as const
  const d = p[0] * (p[1] + 33.33) + p[1] * (p[2] + 33.33) + p[2] * (p[0] + 33.33)
  return fract((p[0] + p[1] + 2 * d) * (p[2] + d))
}
export function noise(x: number) {
  const i = Math.floor(x), t = smooth(0, 1, x - i)
  return hash(i + 41) * (1 - t) + hash(i + 42) * t
}

/** 1 where water still runs, 0 where the curtain is ice. The banks close
 * first and the middle last, as in the falls shader. Gaps also change with
 * height in metres, so a channel can close below and stay open above. */
export function openWater(across: number, freeze: number, height = 0) {
  const ice = freeze / 100
  if (ice <= .01) return 1
  const bank = smooth(.18, .51, Math.abs(across))
  const row = height * .84, low = Math.floor(row), column = across * 37
  const gap = noise(column + low * 57) * (1 - row + low) + noise(column + (low + 1) * 57) * (row - low)
  const line = .59 + .29 * (1 - bank) + .38 * (noise(across * 11.7 + 5) - .5) + .24 * (gap - .5)
  return smooth(ice - .2, ice + .21, line) * (1 - smooth(.83, 1, ice))
}

/** What the falls are doing, in two words. */
export function iceState(s: Settings) {
  if (s.freeze > 99.5) return 'Frozen solid'
  if (riverFlow(s) <= 0) return 'No water'
  for (let i = 0; i < 54; i++) if (openWater((i + .5) / 54 - .5, s.freeze) > .12) return 'Running water'
  return 'Channels closed'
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
    ? Math.round(a.freeze * 2) !== Math.round(b.freeze * 2) : a[key] !== b[key])
}
