/**
 * Aviary: bird calls, which birds and how often.
 * Its window is in aviary.ts.
 */
import { aviaryKeys } from '../../../simulation/instruments/aviary/aviary'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const birdsApp = defineApp({
  id: 'birds',
  title: 'Aviary',
  group: 'Sound',
  heading: 'Soundscape',

  element: 'aviary-studio',
  keys: aviaryKeys,
  bus: 'Birds',
  needs: soundNeeds,

  words: 'chirps macaw calls parrots',
  glyph: 'M3 16q5 0 8-7 2-6 7-3l4 2-4 1q0 10-11 10H3l4-3m7-4-4 3m6-8h.1',
  tags: ['audio', 'nature', 'birds'],
  use: 'Bring bird calls into the soundscape and vary their activity.',
  lore: 'The aviary has an answering service run by a macaw.',
})
