import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import type { formationKeys } from '@waterfallsim/studio/ui/cliffz-app'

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

export function limit(key: Handle, value: number) {
  const [, min, max, step] = controls[key]
  return Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2))
}

export function moved(key: Handle, start: Formation, dx: number, dy: number) {
  const axis = markers(start)[key]
  return limit(key, start[key] + (axis.dx ? dx / axis.dx : dy / axis.dy))
}
