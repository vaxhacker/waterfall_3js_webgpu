import { hasGorge } from './basalt-gorge'
import { hasLakeCliff } from './lake-cliff'
import { slides, type SlideWorld } from './rock-slide'
import type { Settings } from './settings'

type World = SlideWorld & Pick<Settings, 'sideJets'>
/** How strong the shaders draw the small falls beside the main one. A lake
 * cliff and a gorge have no buttress they could spring from, and rock that the falls run
 * down takes the place of theirs. */
export const besideFalls = (s: World) => hasLakeCliff(s) || hasGorge(s) || slides(s) ? 0 : s.sideJets
/** The same for the water they throw on the ground. A river and the power
 * station keep them inside the main falls. */
export const sideSprings = (s: World) => s.riverEnabled || s.region === 'Power station' ? 0 : besideFalls(s)
