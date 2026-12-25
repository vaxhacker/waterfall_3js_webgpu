/**
 * Didgeridoo: a long wind tone, shaped by mouth and breath.
 * Its window is in didgeridoo.ts.
 */
import { didgeridoo } from '../../../simulation/instruments/didgeridoo/didgeridoo-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const didgeridooApp = defineApp({
  id: 'didgeridoo',
  title: 'Didgeridoo',
  group: 'Sound',
  heading: 'Instruments',

  element: 'wind-drone',
  keys: [...keysOf(didgeridoo.controls), 'audioDidgeridooStrike'],
  bus: 'Didgeridoo',
  voice: 'Didgeridoo',
  needs: soundNeeds,

  words: 'drone wind mouth tube australian music',
  glyph: 'M19 2 8 10l-6 2 6 9 4-7 10-9zM8 10l4 4m3-8 3 3',
  tags: ['audio', 'drone', 'breath'],
  use: 'Shape a sustained wind tone with mouth position, breath and accents.',
  lore: 'The low pipe makes ripples in a cup of tea.',
})
