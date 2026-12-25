/**
 * HEADWORKS: the supply above the falls, its gate and the surge that follows.
 * Its window is in headworks.ts.
 */
import { headworksKeys } from '../../../simulation/water/headworks/headworks-design'
import { defineApp } from '../../apps/app-definition'

export const headworksApp = defineApp({
  id: 'headworks',
  title: 'HEADWORKS',
  group: 'Water',
  heading: 'Water',

  element: 'headworks-studio',
  keys: headworksKeys,
  needs: ['settings', 'live', 'pins', 'running', 'preview'],
  active: (s) => {
    if (!s.worksEnabled) return ''
    return s.fallDirection <= 0 ? 'Held' : 'Gate control'
  },

  words:
    'headworks dam gate sluice spillway reservoir head weir discharge flow hydrograph level basin pool water control drainage',
  glyph:
    'M2 4h20M4 4v11M20 4v11M12 2v6M7 8h10v5H7zM2 17q2-2 5 0t5 0t5 0t5 0M2 21q2-2 5 0t5 0t5 0t5 0',
  tags: ['water', 'river', 'flow'],
  use: 'Set the water supply, move the gate and follow the surge downstream.',
  lore: 'The night shift at Sluice No. 4 kept a pencil mark for every flood.',
})
