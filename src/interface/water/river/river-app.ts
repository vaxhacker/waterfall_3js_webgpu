/**
 * Upstream River: the channel that feeds the falls.
 * Its window is in upstream-river.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { riverKeys } from './river-settings'

export const riverApp = defineApp({
  id: 'river',
  title: 'Upstream River',
  group: 'Water',
  heading: 'Water',

  element: 'upstream-river',
  keys: riverKeys,
  needs: ['preview', 'settings', 'live', 'pins'],
  active: (s) => {
    if (!s.riverEnabled) return ''
    return s.riverLinked ? 'River channel' : 'Independent river'
  },

  words:
    'upstream river channel bend meander bank bed width depth slope rapids riffles silt sediment current discharge stream feed',
  glyph:
    'M9 2c-6 5 9 7 3 12-3 3-6 4-6 8M15 2c-5 5 9 8 3 13-3 3-5 4-5 7M2 8h3M20 6h2M3 16h2M20 19h2',
  tags: ['water', 'river', 'flow'],
  use: 'Drag the bend, banks and bed of the river that feeds the falls.',
  lore: 'Plate 27 of the company atlas, corrected in pencil after every spring.',
})
