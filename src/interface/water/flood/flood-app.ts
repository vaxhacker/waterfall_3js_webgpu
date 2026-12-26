/**
 * Flood Memory: the pool rises in slow floods, and the wet rock dries after them.
 * Its window is in flood-studio.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { floodKeys } from './flood-cycle'

export const floodApp = defineApp({
  id: 'flood',
  title: 'Flood Memory',
  group: 'Water',
  heading: 'Water',

  element: 'flood-studio',
  keys: floodKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo', 'preview'],
  windowNeeds: ['rig', 'terrain'],
  opaque: true,
  active: (s) => (s.floodEnabled && !s.hardFloor ? 'Flood cycle' : ''),

  words:
    'flood memory pool rise high water tide mark wet rock stain moss drying drawdown soak surge shore waterline',
  glyph:
    'M2 8h20M5 8V4M19 8V4M2 13q2.5-2 5 0t5 0t5 0t5 0M2 18q2.5-2 5 0t5 0t5 0t5 0M12 2v4M10 4l2-2 2 2',
  tags: ['water', 'pool', 'rock'],
  use: 'Raise the pool in slow floods, then watch the wet rock dry and the moss come up.',
  lore: 'Every stone here knows how high it got.',
})
