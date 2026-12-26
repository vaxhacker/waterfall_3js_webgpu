/**
 * TOXIC: scum, sludge and the glow of waste in the water. Its window is in
 * toxic.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { pours, toxicKeys } from './toxic-settings'

export const toxicApp = defineApp({
  id: 'toxic',
  title: 'TOXIC',
  group: 'Water',
  heading: 'Water',
  element: 'toxic-studio',
  keys: toxicKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readWasteTurn', 'watchVideo'],
  windowNeeds: [{ scene: 'sceneToken' }, 'origin'],
  active: (s) => [pours(s, 'Sewage') && 'Sewage', pours(s, 'Toxic waste') && 'Toxic waste'].filter(Boolean).join(' + '),
  words:
    'toxic waste effluent sewage sewer scum sludge clumps floc slick pollution pollutant plume outfall drain wastewater fluorescent glow flecks pulse chemical spill reactor acid slime green goo',
  glyph: 'M2 3v9M2 4h8q2 0 2 3.500T10 11H2M12 6q6 0 6 10M10 11q2 1 2 5M3 20q2.250-2.500 4.500 0t4.500 0 4.500 0 4.500 0',
  tags: ['water', 'waste', 'glow'],
  use: 'Set the scum, sludge and glow of sewage and toxic waste.',
  lore: 'Outfall 2 was closed years ago. The night shift says it still hums.',
})
