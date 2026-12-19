import { meridianDefaults } from '../sim/meridian-controls'
import type { ParameterBankSpec } from './parameter-bank'

export const meridianBank = {
  title: 'Meridian Isles',
  help: 'Add the island machinery to any landscape. Turn the Meridian dial until the pointer meets the diamond.',
  base: meridianDefaults,
  recipes: [
    {
      name: 'Harbour',
      description: 'Light a copper signal tower and moor a skiff beside the jetty.',
      patch: { signalTower: 1, jetty: 8.6, skiff: 1, jettyYaw: -12, jettyX: -0.88, signalPower: 1.4 },
    },
    {
      name: 'Mill',
      description: 'Set a wooden paddle wheel turning beside the falls.',
      patch: { tideWheel: 1.24, tideDrive: 3.8, verdigris: 0.71 },
    },
    {
      name: 'Star lock',
      description: 'Raise an orrery over the pool. Find the bearing that reveals its light.',
      patch: { orrery: 1.32, signalHue: 186, signalPower: 1.85, meridianDial: 275, tideDrive: 1.7 },
    },
    {
      name: 'Clear',
      description: 'Remove the island landmarks and reset their controls.',
      patch: {},
    },
  ],
  fields: ['signalTower', 'tideWheel', 'orrery', 'meridianDial', 'tideDrive', 'jetty', 'skiff'],
  groups: [
    { title: 'Jetty & orrery position', fields: ['jettyX', 'jettyZ', 'jettyYaw'] },
    { title: 'Signal & metal', fields: ['signalHue', 'signalPower', 'verdigris'] },
  ],
} as const satisfies ParameterBankSpec
