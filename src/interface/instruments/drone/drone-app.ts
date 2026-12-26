/**
 * Strata: a sustained chord that slowly drifts.
 * Its window is in drone-studio.ts.
 */
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const droneApp = defineApp({
  id: 'drone',
  title: 'Strata',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'drone-studio',
  keys: ['audioPad', 'audioPadEnter', 'audioDrift', 'audioDetune'],
  bus: 'Drone',
  monitor: 'Strata',
  needs: soundNeeds,

  words: 'pads ambient chord sustained meditation relaxing calm sleep music',
  glyph: 'M2 9q5-7 10 0t10 0M2 13q5-7 10 0t10 0M2 17q5-7 10 0t10 0',
  tags: ['audio', 'drone', 'ambient'],
  use: 'Build a sustained harmonic bed and shape its movement.',
  lore: 'A deep note runs underneath the valley from bank to bank.',
})
