import { hasLakeCliff } from './lake-cliff'
import type { Settings } from './settings'

type World = Pick<Settings, 'region' | 'riverEnabled' | 'sideJets'>
/** How strong the shaders draw the small falls beside the main one. A lake
 * cliff has no buttress they could spring from. */
export const besideFalls = (s: World) => hasLakeCliff(s) ? 0 : s.sideJets
/** The same for the water they throw on the ground. A river and the power
 * station keep them inside the main falls. */
export const sideSprings = (s: World) => s.riverEnabled || s.region === 'Power station' ? 0 : besideFalls(s)
