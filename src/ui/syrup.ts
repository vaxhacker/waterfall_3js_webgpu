import { syrup, syrupRecipes } from '../sim/syrup'
import type { ParameterBankSpec } from './parameter-bank'
export const syrupBank: ParameterBankSpec = {
  title: 'syrup',
  recipes: syrupRecipes,
  base: { ...syrup.defaults, liquidMix: 0 },
  help: 'Recipes pour a single liquid. Compare the four maple colours at the same temperature, or warm the bath to speed up the pour.',
  fields: [
    'syrupTransmission',
    'temperature',
    'syrupHeat',
    'syrupResistance',
    'viscosity',
    'fluidity',
    'syrupPull',
    'syrupWidth',
  ],
  groups: [
    { title: 'Folds & beads', fields: ['syrupCreep', 'syrupBead', 'syrupFold', 'syrupCoils', 'syrupRise'] },
    {
      title: 'Gloss & bubbles',
      fields: [
        'syrupGloss',
        'syrupLight',
        'syrupAir',
        'syrupBubble',
        'syrupScatter',
        'syrupPearls',
        'syrupLens',
        'syrupSpray',
        'ior',
        'absorption',
        'fallThickness',
        'crestRefract',
        'crestClarity',
      ],
    },
  ],
}
