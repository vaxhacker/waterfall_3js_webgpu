import { stationArt, transitRecipes } from '../sim/transit-station'
import type { ParameterBankSpec } from './parameter-bank'

export const transitBank: ParameterBankSpec = {
  title: 'transit',
  recipes: transitRecipes,
  base: stationArt.defaults,
  help: 'Place fare gates along the gallery or run a trolley over the water. The stops follow the gallery width, bay length and platform height.',
  fields: ['transitCitadel', 'transitGates', 'transitInset', 'transitInverted', 'trolleyCars'],
  groups: [
    { title: 'Tracks', fields: ['trolleyX', 'trolleyY', 'trolleyZ', 'trolleyOverhead', 'trolleyTwin'] },
    { title: 'Timetable', fields: ['trolleyTravel', 'trolleyRate', 'transitRate'] },
    {
      title: 'Paint & lights',
      fields: ['trolleyHue', 'trolleyTint', 'trolleyLight', 'transitLight', 'transitHue'],
    },
  ],
}
