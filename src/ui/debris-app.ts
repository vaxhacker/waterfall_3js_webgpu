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
  needs: ['live', 'running', 'scene', 'readTransit', 'readTime', 'readDebris'],
  active: s => s.debrisRate ? s.debrisKind : '',
  words: 'floating debris materials logs branches leaves driftwood crates trash litter storm surge autumn flood current release map collision flotation drag',
  glyph: 'M2 16q2.5-2.5 5 0t5 0 5 0 5 0M2 20q2.5-2.5 5 0t5 0 5 0 5 0M4 9l12-5q4-1 5 5l-12 5M4 9c-2 2 2 7 5 5s-2-7-5-5Z',
  tags: ['water', 'debris', 'current'],
  use: 'Release driftwood, leaves or litter into the current. Position outlets on the chart and watch pieces collect on the banks.',
  lore: 'The river keeps a careful inventory of what the woods let go.',
})
