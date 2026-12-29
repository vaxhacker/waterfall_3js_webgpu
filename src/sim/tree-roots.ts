import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { palmGrove } from '@waterfallsim/studio/scene/palms'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const treeRoots = defineDials({
  mangroves: [
    0,
    'Mangroves',
    0,
    8,
    1,
    '',
    'Grow mangroves in the shallows at the edge of the pool. Places too deep or too steep for their roots stay empty.',
  ],
  palmRoots: [
    0,
    'Palm roots',
    0,
    2,
    0.01,
    '×',
    'Grow a mat of roots around the foot of each palm. Near the bank they run over the edge and into the water.',
  ],
  rootHeight: [
    0.85,
    'Mangrove root height',
    0.3,
    1.6,
    0.01,
    'm',
    'Set how far above the water the arching mangrove roots leave the trunk.',
  ],
  rootSpread: [
    1,
    'Root spread',
    0.5,
    1.8,
    0.01,
    '×',
    'Widen or narrow the circle of roots around mangroves and palms.',
  ],
  rootDensity: [
    1,
    'Root density',
    0.3,
    2,
    0.01,
    '×',
    'Grow fewer or more roots on each mangrove and palm.',
  ],
  rootReach: [
    1,
    'Reach into water',
    0,
    2.5,
    0.01,
    'm',
    'Set how far mangroves stand out from the bank and how far palm roots run past the edge of the water.',
  ],
})
export const treeRootSettings = settingGroup({ lock: 'Plants', dials: treeRoots })

export const hasMangroves = (s: Settings) => s.mangroves >= 0.5 && !s.hardFloor
/** Palms that get roots of their own. The grove draws its own feet. */
export const rootedPalms = (s: Settings) => s.palmRoots > 0 && !palmGrove(s) ? Math.min(16, Math.round(s.palms)) : 0
export const hasTreeRoots = (s: Settings) => hasMangroves(s) || rootedPalms(s) > 0
