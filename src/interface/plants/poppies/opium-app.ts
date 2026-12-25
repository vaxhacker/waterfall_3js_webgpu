/**
 * OPIUM: poppies on both banks, from bud to dry pod. Its window is in opium.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { opiumKeys } from './opium-settings'

export const opiumApp = defineApp({
  id: 'opium',
  title: 'OPIUM',
  group: 'World',
  heading: 'Scene',

  element: 'opium-studio',
  keys: opiumKeys,
  needs: ['settings', 'live', 'pins', 'running', 'watchVideo'],
  active: (s) => (s.poppies ? 'Poppies' : ''),

  words:
    'opium poppy poppies papaver flowers blossom bloom petals buds seed pods capsules meconopsis garden bank plants',
  glyph:
    'M12 22v-3M12 19C3 19 4 9 12 9S21 19 12 19ZM9 9V7h6v2M5 3.5 9 7M19 3.5 15 7M9.5 2 11 7M14.5 2 13 7M8.5 12q-1 2 .5 4',
  tags: ['nature', 'flowers', 'growth'],
  use: 'Plant poppies on both banks and take them from bud to dry pod.',
  lore: 'A paper seed packet left in the gauge house. Nobody remembers sowing it.',
})
