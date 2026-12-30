import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const shapes = ['Horseshoe', 'Victoria', 'Multnomah', 'Latourell']
/** Why the main falls can't break on rock here, or nothing when they can.
 * The banks break the water in more scenes than these, see canStrikeRock. */
export function rockBlocked(s: Settings) {
  if (s.space !== 'Gorge' || s.pattern !== 'None') return 'This world has no gorge, so boulders have nowhere to stand.'
  if (s.region === 'Power station') return 'The power station takes the place of the falls here, so boulders can’t stand under them.'
  if (s.riverEnabled) return 'Upstream river is on, and its falls don’t break on boulders yet.'
  if (hasGorge(s)) return 'The falls of the Basalt gorge follow the rock of their own land and don’t break on boulders yet.'
  if (s.hardFloor) return 'Hard floor is on, and falls onto it don’t break on boulders yet.'
  if (slides(s)) return 'Slope is on under Waterfall Designer → Rock, and water that runs down rock doesn’t break on boulders yet.'
  if (s.fallDirection <= 0) return 'The water isn’t falling here, so it can’t break on boulders.'
  if (shapes.includes(s.waterfallShape)) return `${s.waterfallShape} falls take a path of their own that doesn’t break on boulders yet.`
  return ''
}

/** Rocks that no water could strike would only be decoration, so scenes
 * that can't use them keep them saved and leave them out. */
export const rocksPlaced = (s: Settings) => s.rocks !== '' && !rockBlocked(s)
