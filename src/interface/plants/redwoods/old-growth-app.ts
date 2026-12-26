/**
 * OLD GROWTH: giant redwoods around the falls.
 * Its window is in old-growth.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { oldGrowthKeys } from './old-growth-settings'

export const oldGrowthApp = defineApp({
  id: 'oldgrowth',
  title: 'OLD GROWTH',
  group: 'World',
  heading: 'Scene',

  element: 'old-growth-studio',
  keys: oldGrowthKeys,
  needs: ['preview', 'settings', 'live', 'pins', 'running', 'watchVideo'],
  active: (s) => {
    if (!s.redwoods) return ''
    return s.redwoodKind === 'Giant sequoia' ? 'Sequoias' : 'Redwoods'
  },

  words:
    'old growth redwoods giant redwood sequoia sequoias big trees tall trees forest grove plants trunk bark log heartwood',
  glyph:
    'M9 22q1.5-3 1.5-9V2h3v11q0 6 1.5 9M4 22h16M10.5 6 6 8M13.5 5l4.5 2M10.5 10l-3.5 1.5M13.5 9l3.5 1.5',
  tags: ['nature', 'trees', 'wind'],
  use: 'Grow giant redwoods around the falls. Drag the top of the tree to set the height.',
  lore: 'The survey crew ran out of tape at the first branch.',
})
