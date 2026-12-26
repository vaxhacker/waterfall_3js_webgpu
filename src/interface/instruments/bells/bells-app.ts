/**
 * Belfry: the hammer and the ringing tone of the bells.
 * Its window is in bells-studio.ts.
 */
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const bellsApp = defineApp({
  id: 'bells',
  title: 'Belfry',
  group: 'Sound',
  heading: 'Instruments',

  element: 'bells-studio',
  keys: ['audioBells', 'audioHammer', 'audioBellWidth'],
  bus: 'Bells',
  needs: soundNeeds,

  words: 'chime hammer campanology church tower music',
  glyph: 'M4 17h16q-3-4-3-9a5 5 0 0 0-10 0q0 5-3 9Zm6 3q2 3 4 0M12 2v1',
  tags: ['audio', 'percussion', 'bells'],
  use: 'Set the hammer strikes and the ringing tone of the bells.',
  lore: 'The bell tower kept its voice after the town went underwater.',
})
