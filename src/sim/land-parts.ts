import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { hasLakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import { machinePresent } from '@waterfallsim/studio/scene/machines'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** What the shaders of some lands have and those of most go without. */
export type LandPart = 'lake' | 'objects' | 'gorge'
const objects: ReadonlySet<Settings['region']> = new Set(['Power station', 'Pyramids', 'Bamboo grove'])
/** The parts of the shaders that this land is drawn with and most land is not.
 * They take long to compile. Whatever decides here belongs to fieldKey, so a
 * mesh has one answer. */
export const landParts = (s: Settings): readonly LandPart[] => sceneBase(s) !== 'landscape' ? [] : [
  ...(hasLakeCliff(s) ? ['lake'] as const : []),
  ...(hasGorge(s) ? ['gorge'] as const : []),
  ...(s.altar || objects.has(s.region) ? ['objects'] as const : []),
]
/** Whether something is built or carved on the ground. It has stone of its own,
 * which most scenes go without. */
export const hasBuildings = (s: Settings) => !!(
  s.cityBasin || s.citySluice || s.cityTowers || s.cityWorks || s.citySigns || s.cityPipes ||
  s.outfallCount || s.barrelCount || s.resortEnabled || (!s.hallBypass && s.hallBays) || s.maskScale || s.signalTower || s.tideWheel ||
  s.skiff || s.jetty || s.palaceHeight || machinePresent(s))
