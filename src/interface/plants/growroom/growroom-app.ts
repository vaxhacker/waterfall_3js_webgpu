/**
 * Growroom: plants on both banks and vines up the scenery.
 * Its window is in growroom.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { growroomKeys } from './growroom-settings'

export const growroomApp = defineApp({
  id: 'growroom',
  title: 'Growroom',
  group: 'World',
  heading: 'Scene',

  element: 'growroom-studio',
  keys: growroomKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime'],
  active: (s) => {
    if (!s.foliage) return ''
    if (s.hemp) return s.hempForm
    return s.shrubs || s.grass || s.foreground ? 'Banks' : ''
  },

  words:
    'vegetation greenhouse foliage plants hemp fan leaf leaves grass shrubs forest garden cannabis bank trees weed',
  glyph:
    'M12 22v-5M12 17Q3 20 1 13q5 0 8 2Q3 10 4 5q6 4 7 9Q8 6 12 1q4 5 1 13 1-5 7-9 1 5-5 10 3-2 8-2-2 7-11 4Z',
  tags: ['nature', 'plants', 'growth'],
  use: 'Plant the banks, set the canopy and train vines up the scenery.',
  lore: 'A seed lodged in a drainpipe. By May the greenhouse had moved outside.',
})
