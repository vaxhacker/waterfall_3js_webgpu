import { bridgeKeys, gorgeSettings, ledgeKeys } from '@waterfallsim/studio/scene/gorge-settings'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const gorgeBank = {
  title: 'Basalt gorge',
  help: 'Choose a starting point to switch to Basalt gorge. Edit the crossing and the plants on the two walls.',
  base: { ...gorgeSettings.defaults, region: 'Basalt gorge' },
  recipes: [
    { name: 'Open arch', description: 'Four small openings on either side of the crown.', patch: {} },
    { name: 'High arch', description: 'A steeper crossing with narrow openings and low ferns.',
      patch: { bridgeRise: 120, bridgeRing: 85, bridgeBays: 6, bridgeSeat: 1.12, ledgeCover: 60, ledgeScale: .7 } },
    { name: 'Bare ravine', description: 'A clear view of the rock and water between the trees.',
      patch: { bridgeModel: 'None', ledgeCover: 0 } },
  ],
  fields: ['bridgeModel', ...bridgeKeys, ...ledgeKeys],
} as const satisfies ParameterBankSpec
