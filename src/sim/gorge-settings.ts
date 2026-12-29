import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

/** These controls belong to the formation. The deck meets the same two banks
 * for every arch profile, including when a different camera visits it. */
export const gorgeDials = defineDials({
  bridgeRise: [100, 'Arch rise', 75, 125, 1, '%',
    'Lower the ends of the arch for a steeper curve. The crown and the walking surface stay put.'],
  bridgeRing: [100, 'Arch thickness', 70, 125, 1, '%',
    'Thicken the curved band below the deck. The inside edge stays at the same height.'],
  bridgeBays: [4, 'Side arches', 2, 6, 1, '',
    'Choose how many small openings sit above each end of the main arch.'],
  bridgeSeat: [1, 'Footing projection', 0.7, 1.3, 0.01, '×',
    'Extend the stone abutments under the arch. The rock cut follows the seats while the deck stays level.'],
  ledgeCover: [100, 'Ledge plants', 0, 100, 1, '%',
    'Thin the clumps of ferns, shrubs and grass on the rock face. The trees and moss stay in place.'],
  ledgeScale: [1, 'Ledge plant size', 0.4, 1.3, 0.01, '×',
    'Change the reach of the fronds and shoots without moving their roots.'],
})
export const bridgeKeys = ['bridgeRise', 'bridgeRing', 'bridgeBays', 'bridgeSeat'] as const
export const ledgeKeys = ['ledgeCover', 'ledgeScale'] as const
export const gorgeSettings = settingGroup({
  lock: 'Landscape',
  dials: gorgeDials,
  choices: {
    bridgeModel: ['Concrete arch', 'Footbridge', ['None', 'Concrete arch'],
      'Cross the Basalt gorge above the lower drop or leave the gap open.'],
  },
  ground: [...bridgeKeys, ...ledgeKeys],
  words: 'basalt gorge footbridge arch stone cliff ferns',
})
