/**
 * Mr. BOILS: boiling mud and its vents. Its window is in instruments/mudd/mudd.ts.
 */
import { defineApp } from './app-definition'
import { boilHeat, muddKeys } from './mudd-settings'

export const muddApp = defineApp({
  id: 'mudd',
  windowLayout: 'illustrated',
  group: 'Water',
  element: 'mudd-studio',
  opaque: true,
  keys: muddKeys,
  needs: ['live', 'running', 'watchVideo', 'scene', 'origin'],
  active: (s) => (boilHeat(s) > 0 ? 'Boiling' : ''),
})
