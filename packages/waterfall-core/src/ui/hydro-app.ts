/**
 * Hydrodynamics: the current of the pool and the whirlpool in it. Its window is
 * in hydro.ts.
 */
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { hydroKeys, stillPool } from '@waterfallsim/studio/ui/hydro-settings'

export const hydroApp = defineApp({
  id: 'hydro',
  group: 'Water',
  element: 'hydro-studio',
  keys: hydroKeys,
  opaque: true,
  needs: ['live', 'running', 'readTransit', 'scene'],
  active: (s) => (s.whirlSpeed && !stillPool(s) ? 'Whirlpool' : ''),
})
