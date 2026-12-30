import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { hasLakeCliff } from '@waterfallsim/studio/scene/coastal-water'
import { slides, type SlideWorld } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'

type World = SlideWorld & Pick<Settings, 'sideJets'>
/** How strong the shaders draw the small falls beside the main one. A lake
 * cliff and a gorge have no buttress they could spring from, and rock that the falls run
 * down takes the place of theirs. */
export const besideFalls = (s: World) => hasLakeCliff(s) || hasGorge(s) || slides(s) ? 0 : s.sideJets
/** The same for the water they throw on the ground. A river and the power
 * station keep them inside the main falls. */
export const sideSprings = (s: World) => s.riverEnabled || s.region === 'Power station' ? 0 : besideFalls(s)
