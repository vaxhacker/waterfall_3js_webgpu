/**
 * Chant: one sung vowel and its resonance, held for a long time.
 * Its window is in chant-studio.ts.
 */
import { chantControls } from '../../../simulation/instruments/chant/chant-score'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const chantApp = defineApp({
  id: 'chant',
  title: 'Chant',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'chant-studio',
  keys: keysOf(chantControls),
  bus: 'Chant',
  monitor: 'Chant',
  needs: soundNeeds,

  words: 'chant vowel voice throat vocals singing monks meditation music',
  glyph: 'M8 10V7a4 4 0 0 1 8 0v3a4 4 0 0 1-8 0ZM5 10a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
  tags: ['audio', 'voice', 'drone'],
  use: 'Change the vowel and resonance of a sustained chant.',
  lore: 'The water tower learned one word and held it all winter.',
})
