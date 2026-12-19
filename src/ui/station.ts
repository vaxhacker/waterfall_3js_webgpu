import { stationDefaults, stationRecipes } from '../sim/station'
import type { ParameterBankSpec } from './parameter-bank'

export const stationBank = {
  title: 'Power station',
  help: 'Select the Power station landscape and light the building. The recipes preserve your camera and sky settings.',
  base: { ...stationDefaults, region: 'Power station' },
  recipes: stationRecipes,
  fields: ['windows', 'windowCoverage', 'windowKelvin', 'windowVariation', 'windowSpill'],
  groups: [
    { title: 'Glass & interiors', fields: ['hallDepth', 'windowHaze', 'windowReflection', 'sashWidth'] },
    {
      title: 'Gates & chimneys',
      fields: ['gateLights', 'gateKelvin', 'stackBeacons', 'stackHeight', 'stationWear'],
    },
  ],
} as const satisfies ParameterBankSpec
