import { controls, type Settings } from '../sim/settings'
import type { formationKeys } from './cliffz-app'

export type Formation = Pick<Settings, typeof formationKeys[number]>
export const handles = ['rockHeight', 'rockWidth', 'rockTilt', 'mineralHeight'] as const
export type Handle = typeof handles[number]

export const sectionWidth = 720
export const sectionHeight = 320

/** Distances in the section drawing. Each is linear over the full range of
 * the same slider. Rock width grows towards the water from the right bank. */
export function markers(s: Formation) {
  const ridge = 214 - s.rockHeight * 66
  return {
    rockHeight: { x: 116, y: ridge, dx: 0, dy: -66 },
    rockWidth: { x: 600 - s.rockWidth * 110, y: 203, dx: -110, dy: 0 },
    rockTilt: { x: 585 + s.rockTilt * 68, y: 5 + ridge * 0.65, dx: 68, dy: 0 },
    mineralHeight: { x: Math.min(258, 140 + s.rockWidth * 110), y: 270 - s.mineralHeight * 19, dx: 0, dy: -19 },
  }
}

export function limit(key: Grip, value: number) {
  const [, min, max, step] = controls[key]
  return Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2))
}

export function moved(key: Handle, start: Formation, dx: number, dy: number) {
  const axis = markers(start)[key]
  return limit(key, start[key] + (axis.dx ? dx / axis.dx : dy / axis.dy))
}

/** The lake has its own landscape generator and independent World controls.
 * Only the drawing uses normalized units. Every edit and label uses World units. */
export const lakeKeys = ['terrainSeed', 'cliffLedges', 'cliffBelly', 'cliffCap', 'cliffShore',
  'cliffCaves', 'cliffShallows', 'cliffSeeps', 'cliffTrees'] as const
const grips = { rockHeight: 'cliffLedges', rockWidth: 'cliffBelly', rockTilt: 'cliffCap', mineralHeight: 'mineralHeight' } as const
export type Grip = Handle | typeof grips[Handle]
export const field = (key: Handle, lake: boolean) => lake ? grips[key] : key

export function section(s: Settings, lake: boolean): Formation {
  if (!lake) return s
  return Object.assign(Object.create(s) as Formation, {
    rockHeight: .4 + .016 * s.cliffLedges,
    rockWidth: .6 + .85 * (s.cliffBelly + 100) / 200,
    rockTilt: s.cliffCap / .75 - 1,
    strata: .6 + .016 * s.cliffLedges,
    efflorescence: 0,
  })
}

export function moveGrip(key: Handle, start: Settings, lake: boolean, dx: number, dy: number) {
  if (!lake) return moved(key, start, dx, dy)
  const name = field(key, true), axis = markers(section(start, true))[key]
  const [, min, max] = controls[name], [, low, high] = controls[key]
  const delta = axis.dx ? dx / axis.dx : dy / axis.dy
  return limit(name, start[name] + delta * (max - min) / (high - low))
}
