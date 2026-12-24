import { defineDials } from './dials'
import { settingGroup } from './setting-group'

export const rockSpray = defineDials({
  rockSpray: [0, 'Rock spray', 0, 2, .01, '×',
    'Break the main falls where they strike rock. Water bursts on the stone, runs down over it and throws up mist. At zero the falls pass by the rocks unbroken.'],
})
export const rockSpraySettings = settingGroup({ lock: 'Falls & river', dials: rockSpray, rolls: true })
