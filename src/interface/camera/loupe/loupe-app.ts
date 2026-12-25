/**
 * Loupe: the magnifying glass over the picture, and its dials.
 * Its window is in loupe.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { toolGlyphs } from '../../apps/tools/tool-glyphs'

export const loupeApp = defineApp({
  id: 'loupe',
  title: 'Loupe',
  group: 'Tools',
  heading: 'Tools',

  element: 'loupe-controls',
  keys: [],
  needs: [{ options: 'loupe' }],

  words: 'magnifying glass magnifier pixel pin zoom',
  glyph: toolGlyphs.loupe,
  tags: ['tool', 'camera', 'zoom'],
  use: 'Set the magnification and size of the inspection lens.',
  lore: 'The field naturalist used it to count rainbows in one drop.',
})
