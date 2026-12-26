/**
 * BAD MATH: irregular electronic percussion from patterns that interact.
 * Its window is in tekher.ts.
 */
import { tekher } from '../../../simulation/instruments/tekher/tekher-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const tekherApp = defineApp({
  id: 'tekher',
  title: 'BAD MATH',
  group: 'Sound',
  heading: 'Rhythm',

  element: 'tekher-studio',
  keys: keysOf(tekher.controls),
  bus: 'Tekher',
  voice: 'Tekher',
  needs: soundNeeds,

  words: 'idm glitch patch percussion fm tekher awtekher11 drums beat beats electronic music',
  glyph: 'M3 5h6v5H3zM15 14h6v5h-6zM6 10v7h9m-6-10h9v7M12 2v3M3 20h3',
  tags: ['audio', 'rhythm', 'glitch'],
  use: 'Build irregular electronic percussion from interacting patterns.',
  lore: 'A faulty adding machine kept tapping long after closing time.',
})
