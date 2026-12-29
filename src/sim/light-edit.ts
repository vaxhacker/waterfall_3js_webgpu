import { lampCircuit } from '@waterfallsim/studio/scene/ballast'
import { lampControls, type fixtures, type LampKey } from '@waterfallsim/studio/scene/lighting'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export type Lamp = (typeof fixtures)[number]
export type LightPad = 'source' | 'height' | 'bearing' | 'tilt'
export type LightPatch = Partial<Record<LampKey, number>>
const radians = Math.PI / 180

function snap(key: LampKey, n: number) {
  const [, min, max, step] = lampControls[key]
  const ticks = Math.round(n / step)
  return Math.min(max, Math.max(min, ticks / (1 / step))) || 0
}

/** Plan coordinates are world X and Z in metres. Height uses an upward
 * Y axis. The two angle dials share a centre but have different zeroes. */
export function placeLight(id: Lamp, pad: LightPad, x: number, y: number): LightPatch {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return {}
  if (pad === 'source') return {
    [`${id}X`]: snap(`${id}X`, x),
    [`${id}Z`]: snap(`${id}Z`, y),
  }
  if (pad === 'height') return { [`${id}Y`]: snap(`${id}Y`, -y) }
  if (Math.hypot(x, y) < 4) return {}
  if (pad === 'bearing') return { [`${id}Azimuth`]: snap(`${id}Azimuth`, Math.atan2(x, -y) / radians) }
  if (x < 0 && Math.abs(y) < 4) return {}
  return { [`${id}Tilt`]: snap(`${id}Tilt`, Math.atan2(-y, Math.max(0, x)) / radians) }
}

export function nudgeLight(s: Settings, id: Lamp, pad: LightPad, key: string, shift: boolean): LightPatch | undefined {
  const vertical = key === 'ArrowUp' || key === 'ArrowDown'
  const part = pad === 'source' ? (vertical ? 'Z' : 'X') :
    pad === 'height' ? 'Y' : pad === 'bearing' ? 'Azimuth' : 'Tilt'
  const field = `${id}${part}` as const
  const [, min, max, step] = lampControls[field]
  if (key === 'Home' || key === 'End') return { [field]: key === 'Home' ? min : max }
  if (!vertical && key !== 'ArrowLeft' && key !== 'ArrowRight') return
  const direction = key === 'ArrowUp' || key === 'ArrowRight' ? 1 : -1
  const amount = direction * (part === 'Z' ? -step : step) * (shift ? 10 : 1)
  return { [field]: snap(field, s[field] + amount) }
}

/** A static example from clock zero, independent of pause, scrubbing and
 * the frame clock. Only the scene renderer can know the instantaneous level. */
export function lampExample(s: Settings, id: Lamp, reduced: boolean) {
  const seconds = s.tubeFaultTime
  if (reduced || !s.tubeMotion || !s[`${id}Ballast`]) {
    return { seconds, levels: [1, 1], starting: false }
  }
  const levels: number[] = []
  let starting = false
  for (let i = 0; i <= 96; i++) {
    const restartTurns = i / 96
    const c = lampCircuit(s, id, { restartTurns, ballastTurns: restartTurns * seconds * s.tubeRate }, reduced)
    levels.push(c.level)
    if (c.starting > 0) starting = true
  }
  return { seconds, levels, starting }
}
