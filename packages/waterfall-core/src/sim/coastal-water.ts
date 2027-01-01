// Flow and waves need the shoreline rules without the cliff mesh and its dials.
import { machineExcavated } from '@waterfallsim/studio/scene/machine-presence'
import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const hasLakeCliff = (s: Pick<Settings, 'region'>) => s.region === 'Lake cliff'
/** False where a city or a machine has taken the land away. */
export const lakeLand = (s: Settings) => hasLakeCliff(s) && !(s.cityBasin > 0 || s.citySluice > 0 || machineExcavated(s))

/** A hard floor has its own water thickness, including dry cells. */
export const coastalWater = (s: Settings) => !s.hardFloor && lakeLand(s) && sceneBase(s) === 'landscape'
export const oceanAmplitude = (s: Settings) => s.oceanSwell && coastalWater(s) ? s.oceanSwell : 0
