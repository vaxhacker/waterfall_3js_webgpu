/**
 * Splash: the tool that throws a burst of water, and its dials.
 * Its window is in splash.ts.
 */
import { defineApp } from '../apps/app-definition'
import { toolGlyphs } from '../apps/tools/tool-glyphs'

export const splashApp = defineApp({
  id: 'splash',
  title: 'Splash',
  group: 'Tools',
  heading: 'Tools',

  element: 'splash-controls',
  keys: [],
  needs: [{ settings: 'live' }, 'pins'],

  words: 'burst toss spray wave throw',
  glyph: toolGlyphs.Splash,
  tags: ['tool', 'water', 'spray'],
  use: 'Set the arc, reach and lift of a burst before tossing water into the air.',
  lore: 'A field study of the puddle outside the staff entrance.',
})
