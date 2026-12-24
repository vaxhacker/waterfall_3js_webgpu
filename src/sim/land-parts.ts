import { hasLakeCliff } from './lake-cliff'
import type { Settings } from './settings'

/** What the shaders of some lands have and those of most go without. */
export type LandPart = 'lake' | 'objects'
const objects: ReadonlySet<Settings['region']> = new Set(['Power station', 'Pyramids', 'Bamboo grove'])
/** The parts of the shaders that this land is drawn with and most land is not.
 * They take long to compile. Whatever decides here belongs to fieldKey, so a
 * mesh has one answer. */
export const landParts = (s: Pick<Settings, 'region' | 'altar'>): readonly LandPart[] => [
  ...(hasLakeCliff(s) ? ['lake'] as const : []),
  ...(s.altar || objects.has(s.region) ? ['objects'] as const : []),
]
