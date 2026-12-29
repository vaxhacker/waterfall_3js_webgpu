/**
 * FRONDZ: palms by the water, and the wind in them. Its window is in frondz.ts.
 */
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { frondzKeys } from '@waterfallsim/studio/ui/frondz-settings'

export const frondzApp = defineApp({
  id: 'frondz',
  windowLayout: 'illustrated',
  group: 'World',
  element: 'frondz-studio',
  keys: frondzKeys,
  needs: ['live', 'running', 'watchVideo', 'scene', 'origin'],
  active: (s) => (s.palms ? 'Palms' : ''),
})
