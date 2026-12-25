/**
 * Pour: the tool that lets water run from a nozzle, and its dials.
 * Its window is in pour.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { toolGlyphs } from '../../apps/tools/tool-glyphs'

export const pourApp = defineApp({
  id: 'pour',
  title: 'Pour',
  group: 'Tools',
  heading: 'Tools',

  element: 'pour-controls',
  keys: [],
  needs: [{ settings: 'live' }, 'pins'],

  words: 'nozzle jet fountain stream hose',
  glyph: toolGlyphs.Pour,
  tags: ['tool', 'water', 'spray'],
  use: 'Shape a nozzle, aim the jets and choose a short or continuous pour.',
  lore: 'The fountain shop kept every nozzle it ever tried.',
})
