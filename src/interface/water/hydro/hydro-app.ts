/**
 * Hydrodynamics: the current of the pool and the whirlpool in it. Its window is
 * in hydro.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { hydroKeys, stillPool } from './hydro-settings'

export const hydroApp = defineApp({
  id: 'hydro',
  title: 'Hydrodynamics',
  group: 'Water',
  heading: 'Water',
  element: 'hydro-studio',
  keys: hydroKeys,
  opaque: true,
  needs: ['settings', 'live', 'pins', 'running', 'readTransit'],
  windowNeeds: [{ scene: 'sceneToken' }],
  active: (s) => (s.whirlSpeed && !stillPool(s) ? 'Whirlpool' : ''),
  words:
    'hydrodynamics current stream flow field streamlines whirlpool whirl vortex eddy eddies maelstrom drain swirl spiral funnel circulation turbulence tide chart',
  glyph: 'M12 12.5a1.5 1.5 0 1 0-1.5-1.5 4 4 0 1 0 4-3.5 6.5 6.5 0 1 0 5 6M2 5q4-3 8 0M14 21q4 2 8-1',
  tags: ['water', 'current', 'whirlpool'],
  use: 'Steer the current in the pool and spin a whirlpool into it on a moving chart.',
  lore: 'A tide table for a pool that has no tide. Somebody has kept it up to date.',
})
