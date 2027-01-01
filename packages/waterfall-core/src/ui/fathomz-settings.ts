/**
 * What FATHOMZ sets: the animals and the groups of its sliders, when a slider
 * would change nothing, and the ready-made looks.
 */
import { automated } from '@waterfallsim/studio/scene/moss-growth'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'

/** The animals, each with a stamp of its own. */
export const seaAnimals = { fish: 'Reef fish', rays: 'Mantas', jellies: 'Jellyfish' } as const satisfies Partial<Record<Parameter, string>>
export type SeaAnimal = keyof typeof seaAnimals
/** Each group of sliders with the names they have in this window. */
export const seaGroups = {
  Water: { swimDepth: 'Depth', schoolZ: 'Far or near', schoolSpread: 'Room to swim', clearWater: 'Clear water' },
  Swimming: { swimSpeed: 'Speed', finBeat: 'Fin beat', shoalTurn: 'Rounds' },
  Colors: { animalSize: 'Size', seaHue: 'Color', seaGlow: 'Glow' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>
export type SeaGroup = keyof typeof seaGroups

export const fathomzKeys: readonly Field[] = [
  ...Object.keys(seaAnimals) as SeaAnimal[], ...Object.values(seaGroups).flatMap((group) => Object.keys(group) as Parameter[]),
]

/** Automation can bring the animals up from zero, so it counts as released. */
export const seaReleased = (s: Settings) => (Object.keys(seaAnimals) as SeaAnimal[]).some((key) => !!s[key] || automated(s, key))
/** Why a slider would change nothing right now. Clear water works without animals. */
export function fathomzIdle(key: Field, s: Settings) {
  if (key in seaAnimals || key === 'clearWater') return
  if (!seaReleased(s)) return 'Release some animals first.'
  if ((key === 'finBeat' || key === 'shoalTurn') && !s.swimSpeed && !automated(s, 'swimSpeed')) return 'Raise Speed first.'
  // Only the light of a manta has the color of the settings.
  const tinted = (['fish', 'jellies', 'seaGlow'] as const).some((own) => !!s[own] || automated(s, own))
  if (key === 'seaHue' && !tinted) return 'Raise Glow first.'
}

/** The first animals. Nobody would see them in murky water. */
export const release = (s: Settings): Partial<Settings> => ({ fish: 16, rays: 1, jellies: 5, clearWater: Math.max(3.4, s.clearWater) })

type LookPatch = Partial<Settings>
const look = (patch: LookPatch): LookPatch => ({
  fish: 0, rays: 0, jellies: 0, swimDepth: .48, schoolZ: 3.9, schoolSpread: 1, clearWater: 3.6,
  swimSpeed: 1, finBeat: 1, shoalTurn: 1, animalSize: 1, seaHue: 182, seaGlow: .42, ...patch,
})

/** A look sets every slider of the window and nothing else. */
export const seaLooks: Readonly<Record<string, LookPatch>> = {
  'Feeding time': look({ fish: 64, schoolSpread: .8, swimSpeed: 1.5, finBeat: 1.4, animalSize: .7, seaHue: 195 }),
  'Goldfish bowl': look({ fish: 9, schoolSpread: .5, schoolZ: 5, swimSpeed: .8, animalSize: .8, seaHue: 28, seaGlow: .3 }),
  'Manta crossing': look({ rays: 4, fish: 6, schoolSpread: 1.4, swimSpeed: .7, swimDepth: .7, animalSize: 1.2, seaHue: 205, seaGlow: .35 }),
  'Jelly bloom': look({ jellies: 24, schoolSpread: 1.2, swimSpeed: .6, finBeat: .7, swimDepth: .6, animalSize: .9, seaHue: 300, seaGlow: 1.1 }),
  'Night shift': look({ fish: 20, jellies: 10, rays: 1, swimSpeed: .7, seaHue: 170, seaGlow: 2.4 }),
  'Nursery': look({ fish: 80, jellies: 6, schoolSpread: .6, swimDepth: .3, swimSpeed: 1.2, animalSize: .4, seaHue: 95, seaGlow: .5 }),
  'Old giants': look({ rays: 2, jellies: 3, schoolSpread: 1.6, swimSpeed: .4, finBeat: .5, swimDepth: 1, animalSize: 2, seaHue: 220, seaGlow: .6 }),
  'Everybody in': look({ fish: 48, rays: 3, jellies: 14, schoolSpread: 1.5, swimDepth: .7, animalSize: .8, seaHue: 150, seaGlow: .8 }),
}
