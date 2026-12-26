/** WATERWAY connects the river, entrance and destination. */
import { defineApp } from '../../apps/app-definition'

export const waterwayApp = defineApp({
  id: 'waterway',
  title: 'WATERWAY',
  group: 'Water',
  heading: 'Water',
  element: 'waterway-studio',
  keys: ['waterwaySource', 'waterwayEntry'],
  opaque: true,
  needs: ['settings', 'watchVideo'],
  active: (s) => (s.riverEnabled || s.waterwayEntry !== 'Match' ? 'Waterway' : ''),
  words:
    'upstream river entrance source canal arch gate tunnel liminal gallery pool Riveria destination mix route',
  glyph:
    'M2 16q3-3 5 0t5 0 5 0 5 0M2 20q3-3 5 0t5 0 5 0 5 0M3 13V9a9 7 0 0 1 18 0v4M7 13V9a5 4 0 0 1 10 0v4',
  tags: ['water', 'river', 'architecture'],
  use: 'Pick a river, entrance and destination. Match the parts or mix them by hand.',
  lore: 'A book of canal crossings with a different route on every page.',
})
