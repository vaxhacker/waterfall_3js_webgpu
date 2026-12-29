import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

export const rockScanSettings = settingGroup({
  lock: 'Textures',
  words: 'cinematic rock texture geology mineral blend boulders',
  dials: defineDials({
    rockScan: [100, 'Rock scan strength', 0, 100, 1, '%',
      'Blend in the rock surface selected in Performance → Graphics → Cinematic. Zero keeps the original color. Displacement stays independent.'],
  }),
})
