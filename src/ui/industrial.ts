import { industrial, millRecipes } from '../sim/industrial'
import type { ParameterBankSpec } from './parameter-bank'
export const millBank: ParameterBankSpec = {
  title: 'industrial finish',
  help: 'Choose an industrial surface or apply a finish below. Each material has its own wet impact response.',
  recipes: millRecipes,
  base: industrial.defaults,
  fields: ['bed', 'millScale', 'millAngle', 'millJoint', 'millRelief', 'millRivets', 'millPitch'],
  groups: [
    {
      title: 'Weathering & polish',
      fields: ['millWear', 'millOxide', 'millStains', 'millGrain', 'millGloss', 'millWet', 'millVariation'],
    },
    { title: 'Machine paint', fields: ['millHue', 'millPaint', 'millWarning'] },
  ],
}
