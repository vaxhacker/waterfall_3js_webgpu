import { defineDials } from './dials'
import { settingGroup } from './setting-group'

export const rockSpray = defineDials({
  rockSpray: [0, 'Rock spray', 0, 2, .01, '×',
    'Set the spray and mist thrown off a rock. At zero the water still breaks on ledges and boulders and runs down into the pool.'],
})
export const rockSpraySettings = settingGroup({ lock: 'Falls & river', dials: rockSpray, rolls: true })
