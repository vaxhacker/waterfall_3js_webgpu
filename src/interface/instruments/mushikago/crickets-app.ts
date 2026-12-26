/**
 * Mushikago: crickets at night and the rhythm of their song.
 * Its window is in mushikago.ts.
 */
import { mushikagoKeys } from '../../../simulation/instruments/mushikago/mushikago'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const cricketsApp = defineApp({
  id: 'crickets',
  title: 'Mushikago',
  group: 'Sound',
  heading: 'Soundscape',

  element: 'mushikago-studio',
  keys: mushikagoKeys,
  bus: 'Crickets',
  needs: soundNeeds,

  words: 'insects field calls nocturnal japanese night',
  glyph: 'M4 18 8 8l8 9-5-3H5m7 0 6-6 4 3m-4-3 2-5M6 4l13 13m-8-2-2 5',
  tags: ['audio', 'nature', 'insects'],
  use: 'Build a night chorus of cricket calls and vary its rhythm.',
  lore: 'A little reed cage hangs in the open window of the station.',
})
