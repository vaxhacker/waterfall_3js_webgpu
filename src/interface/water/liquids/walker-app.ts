/**
 * Walker House: syrup in thick strands that fold as they land.
 * Its window is in walker-house.ts.
 */
import { syrupShare } from '../../../simulation/water/liquids/syrup'
import { defineApp } from '../../apps/app-definition'
import { walkerKeys } from './liquid-programs'

export const walkerApp = defineApp({
  id: 'walker',
  title: 'Walker House',
  group: 'Water',
  heading: 'Water',

  element: 'walker-house',
  keys: walkerKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime'],
  unmixed: 'always',
  active: (s) => (syrupShare(s) > 0 ? 'Syrup' : ''),

  words:
    'syrup syrups maple honey molasses treacle pouring thermal drag transmission bubbles coils',
  glyph: 'M7 2h10l-2 5H9ZM9 7q0 4-3 7m9-7q0 4 3 7M12 8v8m-3-2c-9 3 15 4 6 0M6 17c-11 6 23 6 12 0',
  tags: ['liquid', 'syrup', 'flow'],
  use: 'Draw out thick strands of syrup and change how they fold as they land.',
  lore: 'The old sugar house measured winter by the length of a thread.',
})
