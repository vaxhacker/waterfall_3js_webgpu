/**
 * Droplets: the shape of one drop, its size and how it wobbles.
 * Its window is in droplets.ts.
 */
import { dropletKeys } from '../../../simulation/water/droplets/drop-programs'
import { defineApp } from '../../apps/app-definition'

export const dropletsApp = defineApp({
  id: 'droplets',
  title: 'Droplets',
  group: 'Water',
  heading: 'Water',

  element: 'droplet-studio',
  keys: dropletKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime'],
  unmixed: 'preview',
  active: (s) => (s.flow && s.spray ? 'Spray' : ''),

  words: 'spray drops water shape',
  glyph: 'M13 2C10 7 5 12 5 15a7 7 0 0 0 14 0c0-4-4-7-6-13ZM8 15q0 3 3 4',
  tags: ['water', 'shape', 'spray'],
  use: 'Drag the drop profile to change its taper, bend and waist.',
  lore: 'One drop held still under the glass at the falls.',
})
