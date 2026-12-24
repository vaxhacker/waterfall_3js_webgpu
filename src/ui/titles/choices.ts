import { places, type Place } from './layout'
import { styleIds, type StyleId } from './style-list'

const storageKey = 'cascade.legend.v1'

export const sizes = { Small: 0.76, Medium: 1, Large: 1.32 } as const
export type TitleSize = keyof typeof sizes
/** Seconds that a name rests. 0 stays on. */
export const holds = [4, 8, 15, 0] as const
export type Hold = (typeof holds)[number]
/** What a tour shows: its own name when it starts, or a name at every stop. */
export const tourNames = ['Only its name', 'Every scene'] as const
export type TourNames = (typeof tourNames)[number]

/** Which names are shown, and how. It belongs to this device and is no part of a scene. */
export interface TitleChoices {
  readonly on: boolean
  readonly style: StyleId
  /** Undefined is where the style belongs. */
  readonly place: Place | undefined
  readonly size: TitleSize
  readonly hold: Hold
  readonly tours: TourNames
  /** Scenes that show no name of their own. */
  readonly silent: readonly string[]
}
export const firstChoices: TitleChoices = {
  on: false, style: 'kingdom', place: undefined, size: 'Medium', hold: 8, tours: 'Only its name', silent: [],
}

const one = <T>(list: readonly T[], value: unknown, otherwise: T) => list.find(item => item === value) ?? otherwise

/** Another version may have written this. Take what makes sense. */
export function readChoices(): TitleChoices {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (!saved || typeof saved !== 'object') return firstChoices
    const { on, style, place, size, hold, tours, silent } = saved as Partial<Record<keyof TitleChoices, unknown>>
    return {
      on: on === true, style: one(styleIds, style, firstChoices.style), place: one<Place | undefined>(places, place, undefined),
      size: one(Object.keys(sizes) as TitleSize[], size, firstChoices.size), hold: one<Hold>(holds, hold, firstChoices.hold),
      tours: one<TourNames>(tourNames, tours, firstChoices.tours),
      silent: Array.isArray(silent) ? [...new Set(silent.filter(name => typeof name === 'string'))] : firstChoices.silent,
    }
  } catch {
    return firstChoices
  }
}
export function writeChoices(choices: TitleChoices) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(choices))
  } catch {
    // Private windows and full disks refuse. It still works until reload.
  }
}
