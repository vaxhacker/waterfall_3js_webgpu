/**
 * Metal: industrial noise and its metallic texture.
 * Its window is in metal-studio.ts.
 */
import { metalDials } from '../../../simulation/instruments/metal/metal-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const metalApp = defineApp({
  id: 'metal',
  title: 'Metal',
  group: 'Sound',
  heading: 'Sound design',

  element: 'metal-studio',
  keys: ['audioNoise', ...keysOf(metalDials.controls)],
  bus: 'Metal',
  needs: soundNeeds,

  words: 'industrial noise steel impacts',
  glyph: 'M5 4h14l-4 5v6l4 5H5l4-5V9zM9 9h6m-6 6h6',
  tags: ['audio', 'metal', 'noise'],
  use: 'Layer industrial noise and tune the metallic texture.',
  lore: 'An empty foundry with one machine still running.',
})
