/**
 * Divine Moment of Truth: carrier tones and how far apart they are.
 * Its window is in carrier-studio.ts.
 */
import { carrierControls } from '../../../simulation/instruments/carrier/carrier'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const carrierApp = defineApp({
  id: 'carrier',
  title: 'Divine Moment of Truth',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'carrier-studio',
  keys: keysOf(carrierControls),
  bus: 'Carrier',
  needs: soundNeeds,

  words: 'carrier tone frequencies divine moment meditation hypnotic music',
  glyph: 'M2 13c5-21 4 21 10 0s6 21 10 0M3 6h3m12 12h3',
  tags: ['audio', 'drone', 'tone'],
  use: 'Shape the carrier tones and their spacing with the flower.',
  lore: 'A pressed flower in the logbook started vibrating at dawn.',
})
