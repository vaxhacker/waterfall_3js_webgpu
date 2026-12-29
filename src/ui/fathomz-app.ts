/**
 * FATHOMZ: the fish, manta rays and jellyfish of the pool. Its window is in
 * instruments/fathomz/fathomz.ts.
 */
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { fathomzKeys } from '@waterfallsim/studio/ui/fathomz-settings'

export const fathomzApp = defineApp({
  id: 'fathomz',
  windowLayout: 'illustrated',
  group: 'World',
  element: 'fathomz-studio',
  opaque: true,
  keys: fathomzKeys,
  needs: ['live', 'running', 'watchVideo', 'scene', 'origin'],
  active: (s) => (s.fish ? 'Fish' : s.rays ? 'Manta rays' : s.jellies ? 'Jellyfish' : ''),
})
