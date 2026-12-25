/**
 * Gallium: liquid metal, and how sharply it reflects the scene.
 * Its window is in gallium.ts.
 */
import { shareOf } from '../../../simulation/water/liquids/liquid-mix'
import { galliumKeys } from '../../../simulation/water/liquids/material-studio'
import { defineApp } from '../../apps/app-definition'

export const galliumApp = defineApp({
  id: 'gallium',
  title: 'Gallium',
  group: 'Water',
  heading: 'Water',

  element: 'gallium-studio',
  keys: [...galliumKeys.filter((key) => key.startsWith('metal')), 'metalTension'],
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'preview'],
  active: (s) => (shareOf(s, 'Liquid metal') > 0 ? 'Liquid metal' : ''),

  words:
    'metal mercury molten liquid chrome silver specular gloss reflection mirror roughness surface tension beads necks drops',
  glyph: 'M12 2C10 6 4 10 4 15a8 7 0 0 0 16 0C20 10 14 6 12 2ZM8 15q0-2 2-4M10 19q5 2 7-2',
  tags: ['liquid', 'metal', 'reflection'],
  use: 'Shape the silver stream and adjust how sharply its surface reflects the scene.',
  lore: 'A mirror slipped out of its frame and made it to the river.',
})
