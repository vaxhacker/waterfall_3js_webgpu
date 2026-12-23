import { controls, type Parameter, type Settings } from '../sim/settings'
import { clamp, mix } from './ice-brush'

/** The ice shelf holds four faders at a time. */
export const shelves = [
  { name: 'Look', keys: ['translucency', 'iceFissure', 'iceScatter', 'iceGlaze'] },
  { name: 'Cold air', keys: ['airTemp', 'iceHours', 'iceGrowth'] },
  { name: 'Detail', keys: ['iceVeins', 'iceDrip', 'iceGrain', 'frost'] },
] as const satisfies readonly { name: string; keys: readonly Parameter[] }[]

/** Where everything is on the face. The drawing and the controls on top of
 * it read the same numbers, so a drawn grip is always under its slider. */
export function iceLayout(width: number, height: number) {
  const phone = width <= 520
  const roof = phone ? 72 : 84, foot = height - (phone ? 189 : 204), sea = foot - (phone ? 47 : 57)
  const span = sea - roof
  return {
    width, height, phone, roof, foot, sea, span,
    scale: width / 640,
    rail: { from: width * .334, to: width * (phone ? .96 : .953), y: phone ? 50 : 55 },
    /** The tip travels from the lip down to the edge of the shelf. */
    stem: { x: width * .326, from: roof, to: foot - 8 },
    /** Half the distance between the two radius grips. */
    belly: { x: width * .706, y: roof + Math.max(88, span * .36), from: phone ? 15 : 20, to: phone ? 52 : 74 },
    fader: { top: foot + (phone ? 54 : 58), bottom: height - (phone ? 69 : 73), value: height - (phone ? 37 : 39) },
    columns: (phone ? [.146, .359, .646, .861] : [.137, .359, .642, .863]).map(at => at * width),
  }
}
export type IceLayout = ReturnType<typeof iceLayout>

export function fraction(key: Parameter, value: number) {
  const [, min, max] = controls[key]
  return clamp((value - min) / (max - min))
}
export const tipOf = ({ stem }: IceLayout, s: Settings) => mix(stem.from, stem.to, fraction('icicles', s.icicles))
export const halfOf = ({ belly }: IceLayout, s: Settings) => mix(belly.from, belly.to, fraction('iceRidge', s.iceRidge))
export const faderOf = ({ fader }: IceLayout, key: Parameter, s: Settings) => mix(fader.bottom, fader.top, fraction(key, s[key]))
