import { leakyPipe } from '../sim/leaky-pipe-design'
import { defineApp } from './app-definition'

export const leakyPipeApp = defineApp({
  id: 'leakypipe',
  title: 'LEAKYPIPE',
  group: 'Sound',
  heading: 'Soundscape',
  element: 'leakypipe-studio',
  bus: 'LeakyPipe',
  voice: 'LeakyPipe',
  keys: Object.keys(leakyPipe.controls),
  opaque: true,
  console: true,
  needs: [],
  words: 'leaky pipe drip droplets plink splash tap faucet water plumbing bubbles',
  glyph: 'M2 7h7V4H6m3 0h3M2 12h12v2h6v-3a4 4 0 0 0-4-4H9m8 9c-1 2-2 2-2 4a2 2 0 0 0 4 0c0-2-1-2-2-4Z',
  tags: ['audio', 'water', 'drips'],
  use: 'Open the valve for an uneven drip, or set the rate to zero and tap out drops by hand.',
  lore: 'Maintenance came by on Tuesday. We asked them to leave it.',
})
