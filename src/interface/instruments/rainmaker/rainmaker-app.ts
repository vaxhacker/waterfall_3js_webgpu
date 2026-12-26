/**
 * Rainmaker: a rain stick that you tip.
 * Its window is in rainmaker.ts.
 */
import { rainmaker } from '../../../simulation/instruments/rainmaker/rainmaker-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const rainmakerApp = defineApp({
  id: 'rainmaker',
  title: 'Rainmaker',
  group: 'Sound',
  heading: 'Instruments',

  element: 'rainmaker-studio',
  keys: keysOf(rainmaker.controls),
  bus: 'Rainmaker',
  voice: 'Rainmaker',
  needs: soundNeeds,

  words: 'rainstick beads rattle shaker music',
  glyph: 'M15 2 2 15l7 7L22 9zM5 12l7 7M12 5l7 7m-7-1h.1m1.9 3h.1m-5-1h.1',
  tags: ['audio', 'percussion', 'rain'],
  use: 'Tip the rain stick and listen to a cascade of small impacts.',
  lore: 'One hollow branch, a handful of seeds and a pocket-sized storm.',
})
