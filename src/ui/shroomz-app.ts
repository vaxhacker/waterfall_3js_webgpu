/**
 * SHROOMZ: mushrooms at the water's edge, and the light they give off. Its
 * window is in instruments/shroomz/shroomz.ts.
 */
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { shroomzKeys } from '@waterfallsim/studio/ui/shroomz-settings'

export const shroomzApp = defineApp({
  id: 'shroomz',
  windowLayout: 'illustrated',
  group: 'World',
  element: 'shroomz-studio',
  opaque: true,
  keys: [...shroomzKeys, 'mushroomPatches'],
  needs: ['readTerrain', 'live', 'running', 'watchVideo', 'scene', 'origin'],
  active: (s) => (s.fungi ? 'Mushrooms' : s.tendrils ? 'Tendrils' : s.spores ? 'Spores' : ''),
})
