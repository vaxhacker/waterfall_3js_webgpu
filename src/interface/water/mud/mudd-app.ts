/**
 * Mr. BOILS: boiling mud and its vents. Its window is in mudd.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { boilHeat, muddKeys } from './mudd-settings'

export const muddApp = defineApp({
  id: 'mudd',
  title: 'Mr. BOILS',
  group: 'Water',
  heading: 'Water',
  element: 'mudd-studio',
  opaque: true,
  keys: muddKeys,
  needs: ['settings', 'live', 'pins', 'running', 'watchVideo'],
  windowNeeds: [{ scene: 'sceneToken' }, 'origin'],
  active: (s) => (boilHeat(s) > 0 ? 'Boiling' : ''),
  words:
    'mr mister mudd mud muds boil boils boiling bubble bubbles bubbling vent vents geothermal hot spring springs mudpot mud pot paint pot fumarole steam vapor heat temperature clay mineral minerals bath thermal',
  glyph: 'M2 19h20M4 19q0-8 6-8t6 8M14.500 13q1-2 3-2 4 0 4 8M8 8q-1.500-1.500 0-3t0-3M13 8q-1.500-1.500 0-3t0-3',
  tags: ['mud', 'boiling', 'vents'],
  use: 'Bring the pool to a boil, move its vents and shape the bubbles.',
  lore: 'A kitchen timer from the canteen, set to nine hours. The porridge was never collected.',
})
