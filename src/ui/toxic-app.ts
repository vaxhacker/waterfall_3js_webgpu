/**
 * TOXIC: scum, sludge and the glow of waste in the water. Its window is in
 * instruments/toxic/toxic.ts.
 */
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { pours, toxicKeys } from '@waterfallsim/studio/ui/toxic-settings'

export const toxicApp = defineApp({
  id: 'toxic',
  windowLayout: 'illustrated',
  group: 'Water',
  element: 'toxic-studio',
  keys: toxicKeys,
  needs: ['live', 'running', 'readWasteTurn', 'watchVideo', 'scene', 'origin'],
  active: (s) => [pours(s, 'Sewage') && 'Sewage', pours(s, 'Toxic waste') && 'Toxic waste'].filter(Boolean).join(' + '),
})
