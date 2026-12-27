import { debrisSettings } from '../sim/debris-design'
import { defineApp } from './app-definition'

export const debrisApp = defineApp({
  id: 'debris',
  title: 'DEBRIS',
  group: 'Water',
  heading: 'Water',
  element: 'debris-studio',
  keys: Object.keys(debrisSettings.defaults),
  opaque: true,
  needs: ['live', 'running', 'scene', 'readTransit', 'readTerrain', 'readTime', 'readDebris'],
  active: s => s.debrisRate ? s.debrisKind : '',
  words: 'floating debris materials logs branches leaves driftwood crates trash litter storm surge autumn flood current release map collision flotation drag',
  glyph: 'M2 16q2.5-2.5 5 0t5 0 5 0 5 0M2 20q2.5-2.5 5 0t5 0 5 0 5 0M4 9l12-5q4-1 5 5l-12 5M4 9c-2 2 2 7 5 5s-2-7-5-5Z',
  tags: ['water', 'debris', 'current'],
  use: 'Place outlets on the chart. Watch driftwood, leaves or litter wash onto the banks.',
  lore: 'The river keeps a careful inventory of what the woods let go.',
})
