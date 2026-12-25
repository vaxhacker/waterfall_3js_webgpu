/**
 * Liquid Love: up to four liquids in one falls, and how they mix.
 * Its window is in liquid-mixer.ts.
 */
import { blendNames } from '../../../simulation/water/liquids/liquid-mix'
import { defineApp } from '../../apps/app-definition'
import { liquidKeys } from './liquid-programs'

export const liquidApp = defineApp({
  id: 'liquid',
  title: 'Liquid Love',
  group: 'Water',
  heading: 'Water',

  element: 'liquid-mixer',
  keys: liquidKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime'],
  unmixed: 'always',
  active: (s) => blendNames(s).join(' + '),

  words:
    'liquid mixer blend mixing water oil rainbow film iridescence slick prism storm petrol blue ratio marbling viscosity density fluidity refraction surface tension',
  glyph:
    'M12 21S2 15 2 8.7a5.3 5.3 0 0 1 10-2.5 5.3 5.3 0 0 1 10 2.5C22 15 12 21 12 21ZM3 11q3-3 9 0t9 0M8 8h.2',
  tags: ['water', 'liquid', 'mix'],
  use: 'Blend liquids and tune their viscosity, surface tension and sheen.',
  lore: 'Four bottles from the lab. The fifth ate through the shelf.',
})
