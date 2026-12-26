/**
 * Riveria: a swimming pool or an industrial basin under the falls.
 * Its window is in resort-studio.ts.
 */
import { resortKeys } from '../../../simulation/buildings/resort/resort'
import { defineApp } from '../../apps/app-definition'

export const resortApp = defineApp({
  id: 'resort',
  title: 'Riveria',
  group: 'Water',
  heading: 'Water',

  element: 'resort-studio',
  keys: resortKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => (s.resortEnabled ? 'Swimming pool' : ''),

  words: 'swimming pools basin mosaic baths industrial',
  glyph:
    'M2 16q3-3 6 0t6 0t6 0M2 21q3-3 6 0t6 0t6 0M6 13V5a3 3 0 0 1 6 0m2 8V5a3 3 0 1 1 6 0M6 8h8M6 12h8',
  tags: ['water', 'pool', 'architecture'],
  use: 'Build a swimming pool or an industrial basin and finish the edges and tiles.',
  lore: 'Page seven of a pool catalog left in the sun since 1984.',
})
