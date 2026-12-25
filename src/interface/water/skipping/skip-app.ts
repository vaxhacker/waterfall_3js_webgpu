/**
 * Skip: the tool that skips a stone over the pool, and its dials.
 * Its window is in skipping.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { toolGlyphs } from '../../apps/tools/tool-glyphs'

export const skipApp = defineApp({
  id: 'skip',
  title: 'Skip',
  group: 'Tools',
  heading: 'Tools',

  element: 'skip-controls',
  keys: [],
  needs: [{ settings: 'live' }, 'pins'],

  words: 'stone rock spin english skim throw stones skipping pebble',
  glyph: toolGlyphs.Skip,
  tags: ['tool', 'water', 'stone'],
  use: 'Choose a stone and adjust its radius, spin and sideways curve.',
  lore: 'The river keeps the stones. The record book keeps the skips.',
})
