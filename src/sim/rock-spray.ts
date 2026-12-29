import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

export const rockSpray = defineDials({
  rockSpray: [0, 'Rock spray', 0, 2, .01, '×',
    'Break the main falls harder where they strike rock. Water bursts on the stone and throws up mist. At zero it only runs down over the rock of the banks, and passes by boulders unbroken.'],
})
export const rockSpraySettings = settingGroup({ lock: 'Falls & river', dials: rockSpray, rolls: true })
