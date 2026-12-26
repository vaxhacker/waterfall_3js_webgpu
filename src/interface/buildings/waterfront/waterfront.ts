import { waterfrontDefaults } from '../../../simulation/buildings/waterfront/waterfront'
import type { ParameterBankSpec } from '../../settings/parameter-bank'

export const waterfrontBank = {
  title: 'Waterfront',
  help: 'Place a lighthouse, waterwheel, jetty or skiff in the landscape.',
  base: waterfrontDefaults,
  recipes: [
    {
      name: 'Harbour',
      description: 'Light a copper signal tower and moor a skiff beside the jetty.',
      patch: { signalTower: 1, jetty: 8.6, skiff: 1, jettyYaw: -12, jettyX: -0.88, signalPower: 1.4 },
    },
    {
      name: 'Mill',
      description: 'Turn the wheel beside the falls and watch the paddles lift water from the pool.',
      patch: { tideWheel: 1, tideDrive: 3.8, tideSpray: 65, verdigris: 0.71 },
    },
    {
      name: 'Clear',
      description: 'Remove the waterfront objects and reset their controls.',
      patch: {},
    },
  ],
  fields: ['signalTower', 'tideWheel', 'tideDrive', 'jetty', 'skiff', 'skiffLamp'],
  groups: [
    { title: 'Tide mill', fields: ['tideX', 'tideZ', 'tideYaw', 'tideDraft', 'tideSpray'] },
    { title: 'Lighthouse position', fields: ['towerX', 'towerZ'] },
    { title: 'Jetty position', fields: ['jettyX', 'jettyZ', 'jettyYaw'] },
    { title: 'Signal & metal', fields: ['signalHue', 'signalPower', 'verdigris'] },
  ],
} as const satisfies ParameterBankSpec
