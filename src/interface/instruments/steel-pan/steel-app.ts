/**
 * Steel pan: the attack and the ringing notes of a pan.
 * Its window is in steel-pan.ts.
 */
import { steelPan } from '../../../simulation/instruments/steel-pan/steel-pan-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const steelApp = defineApp({
  id: 'steel',
  title: 'Steel pan',
  group: 'Sound',
  heading: 'Instruments',

  element: 'steel-pan',
  keys: [...keysOf(steelPan.controls), 'audioSteelStrike', 'audioSteelNote'],
  bus: 'Steel',
  voice: 'Steel',
  needs: soundNeeds,

  words: 'pans drum mallet caribbean tropical music',
  glyph: 'M3 7q9 6 18 0v6q-9 9-18 0zM2 2l6 5m14-5-6 5M8 18l-2 4m10-4 2 4',
  tags: ['audio', 'percussion', 'melody'],
  use: 'Shape the bright attack and ringing notes of a steel pan.',
  lore: 'A dented oil drum turned up in the orchestra pit.',
})
