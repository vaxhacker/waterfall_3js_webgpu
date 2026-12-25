/**
 * Caldera: lava, its cooling crust and the glow in the cracks.
 * Its window is in caldera.ts.
 */
import { shareOf } from '../../../simulation/water/liquids/liquid-mix'
import { calderaFireKeys, calderaKeys } from '../../../simulation/water/liquids/material-studio'
import { defineApp } from '../../apps/app-definition'

export const calderaApp = defineApp({
  id: 'caldera',
  title: 'Caldera',
  group: 'Water',
  heading: 'Water',

  element: 'caldera-studio',
  keys: [
    ...calderaKeys.filter((key) => key !== 'viscosity' && key !== 'fluidity'),
    ...calderaFireKeys,
    'magmaViscosity',
  ],
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'preview'],
  active: (s) => (shareOf(s, 'Magma') > 0 ? 'Magma' : ''),

  words:
    'magma lava molten rock eruption hot basalt heat cooling front crust plates fissures fracture volcanic fire volcano',
  glyph: 'M2 21l7-13h6l7 13H2zm5 0 4-9 2 6 1-4 3 7M12 5V2M6 4l2 2m8 0 2-2',
  tags: ['liquid', 'magma', 'heat'],
  use: 'Adjust the lava flow, cooling crust and glowing cracks.',
  lore: 'The thermometer came back from the crater as a bead of glass.',
})
