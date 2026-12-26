import { hydraulicRecipes, nappe } from '../../../simulation/water/falls/nappe'
import type { ParameterBankSpec } from '../../settings/parameter-bank'

export const nappeBank: ParameterBankSpec = {
  title: 'falling water',
  help: 'Shape the clear core and frothy edges of a falling sheet. Choose a photo texture to see the surface detail.',
  recipes: hydraulicRecipes,
  base: nappe.defaults,
  fields: ['jetBulk','jetLaunch', 'jetTransport', 'jetFeed', 'jetAir'],
  groups: [
    {title:'Crest & edges', fields:['jetRibs','jetFold','jetTear']},
    {title:'Light in the sheet', fields:['jetGlint','jetScatter','jetGranules']},
    {title:'Airborne water', fields:['jetToe','jetDrag','jetTail','jetVeil','jetSun']},
  ]
}
