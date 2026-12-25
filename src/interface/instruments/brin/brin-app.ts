/**
 * Brïn Éo: felt piano, bowed tones and glass, overlapping slowly.
 * Its window is in brin-studio.ts.
 */
import { brin } from '../../../simulation/instruments/brin/brin-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const brinApp = defineApp({
  id: 'brin',
  title: 'Brïn Éo',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'brin-studio',
  keys: keysOf(brin.controls),
  bus: 'Brin',
  voice: 'Brin',
  needs: soundNeeds,

  words:
    'ambient generative overlapping sustained drone scales harmonic drift glass bows piano felt meditation relaxing calm sleep music',
  glyph: 'M3 17a9 9 0 0 1 18 0M7 17a5 5 0 0 1 10 0M3 20h18M13 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
  tags: ['audio', 'ambient', 'melody'],
  use: 'Layer slowly overlapping notes of felt piano, bowed tones and glass.',
  lore: 'The conservatory opens for a single concert lasting all afternoon.',
})
