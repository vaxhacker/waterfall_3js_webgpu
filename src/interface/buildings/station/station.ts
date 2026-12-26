import type { Settings } from '../../../simulation/settings/settings'
import { stationDefaults, stationRecipes, stationRoof } from '../../../simulation/buildings/station/station'
import type { ParameterBankSpec } from '../../settings/parameter-bank'

export const stationBank = {
  title: 'Power station',
  help: 'Select the Power station landscape and light the building. The recipes preserve your camera and sky settings.',
  base: { ...stationDefaults, region: 'Power station' },
  recipes: stationRecipes,
  fields: ['windows', 'windowCoverage', 'windowKelvin', 'windowVariation', 'windowSpill'],
  groups: [
    { title: 'Roof crew', fields: ['roofWorkers', 'roofInterval'], open: true },
    { title: 'Glass & interiors', fields: ['hallDepth', 'windowHaze', 'windowReflection', 'sashWidth'] },
    {
      title: 'Gates & chimneys',
      fields: ['gateLights', 'gateKelvin', 'stackBeacons', 'stackHeight', 'stationWear'],
    },
  ],
} as const satisfies ParameterBankSpec

const withoutCrew = { ...stationBank, groups: stationBank.groups.slice(1) }
export const stationControlsFor = (s: Settings) => stationRoof(s) ? stationBank : withoutCrew
