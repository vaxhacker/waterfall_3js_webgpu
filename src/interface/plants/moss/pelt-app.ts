/**
 * PELT: moss and lichen on the stone.
 * Its window is in pelt.ts.
 */
import { lichenGrows, mossGrows } from '../../../simulation/plants/moss/moss'
import { defineApp } from '../../apps/app-definition'
import { peltKeys } from './pelt-settings'

export const peltApp = defineApp({
  id: 'pelt',
  title: 'PELT',
  group: 'World',
  heading: 'Scene',

  element: 'pelt-studio',
  keys: peltKeys,
  needs: ['settings', 'live', 'pins', 'running', 'watchVideo'],
  windowNeeds: [{ scene: 'sceneToken' }, 'origin'],
  active: (s) => [mossGrows(s) && 'Moss', lichenGrows(s) && 'Lichen'].filter(Boolean).join(' + '),
  opaque: true,

  words:
    'moss mosses lichen lichens cushion fern sphagnum peat beard crust colony spores overgrowth green stone bark bryophyte placement tideline spray zone ledges walls',
  glyph:
    'M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0M12 21.5V9M12 13q-4-.5-4.5-4.5 4 .3 4.5 4.5q.3-4.3 4.5-4.5-.4 4-4.5 4.5M12 17.5q-3-.3-3.5-3.3 3 .2 3.5 3.3 .3-3 3.5-3.3-.4 3-3.5 3.3',
  tags: ['nature', 'moss', 'growth'],
  use: 'Grow moss and lichen on the stone and look at them close by.',
  lore: 'The surveyor marked this rock in 1911. The mark is still under there.',
})
