/**
 * Drop: the tool that lets a ball, a duck or a stick go, and its dials.
 * Its window is in objects.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { toolGlyphs } from '../../apps/tools/tool-glyphs'

export const dropApp = defineApp({
  id: 'drop',
  title: 'Drop',
  group: 'Tools',
  heading: 'Tools',

  element: 'object-controls',
  keys: [],
  needs: [{ settings: 'live' }, 'pins'],

  words: 'object ball duck stick toss release throw toys',
  glyph: toolGlyphs.Drop,
  tags: ['tool', 'water', 'objects'],
  use: 'Choose an object and adjust its release height, size and buoyancy.',
  lore: 'The rubber duck is the only member of staff licensed to go over the lip.',
})
