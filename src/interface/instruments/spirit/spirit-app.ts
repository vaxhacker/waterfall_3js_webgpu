/**
 * SP1R1TB0X: a radio that sweeps through static and voices.
 * Its window is in spirit.ts.
 */
import { spirit } from '../../../simulation/instruments/spirit/spirit-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const spiritApp = defineApp({
  id: 'spirit',
  title: 'SP1R1TB0X',
  group: 'Sound',
  heading: 'Sound design',

  element: 'spirit-studio',
  keys: keysOf(spirit.controls),
  bus: 'Spirit',
  voice: 'Spirit',
  needs: soundNeeds,

  words: 'radio static noise scanner spirit box ghost paranormal',
  glyph: 'M2 8h20v12H2zM5 8l12-6M7 11a3 3 0 1 0 0 6 3 3 0 1 0 0-6m6 1h6m-6 4h3',
  tags: ['audio', 'radio', 'noise'],
  use: 'Sweep through static and passing bands of radio noise.',
  lore: 'The dial has one extra station after midnight.',
})
