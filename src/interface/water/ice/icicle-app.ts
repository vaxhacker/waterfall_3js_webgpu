/**
 * Icicle: the falls freeze from the banks inward.
 * Its window is in icicle-studio.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { icicleKeys } from './ice-forms'

export const icicleApp = defineApp({
  id: 'icicle',
  title: 'Icicle',
  group: 'Water',
  heading: 'Water',

  element: 'icicle-studio',
  keys: icicleKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'preview'],
  aged: true,
  opaque: true,
  active: (s) => (s.freeze > 0 ? 'Ice' : ''),

  words: 'icicle ice frozen waterfall freeze winter cold frost thaw melt glacier snow',
  glyph: 'M2 4h20M4 4l2 9 2-9M9 4l3 17 3-17M16 4l2 7 2-7',
  tags: ['water', 'ice', 'winter'],
  use: 'Freeze the falls from the banks inward, then lengthen and thicken the icicles.',
  lore: 'The key to the ice house has hung from the same icicle since March.',
})
