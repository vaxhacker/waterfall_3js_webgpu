/**
 * Grains: tiny slices of sound in a moving cloud.
 * Its window is in grain-studio.ts.
 */
import { grainKeys } from '../../../simulation/instruments/grains/grain-studies'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const grainsApp = defineApp({
  id: 'grains',
  title: 'Grains',
  group: 'Sound',
  heading: 'Sound design',

  element: 'grain-studio',
  keys: grainKeys,
  bus: 'Grains',
  needs: soundNeeds,

  words: 'granular synthesis particles sample',
  glyph: 'M2 12h.5M6 8v8m4-13v18m4-14v10m4-8v6m3-3h.5',
  tags: ['audio', 'samples', 'granular'],
  use: 'Turn tiny slices of sound into a moving cloud of grains.',
  lore: 'A flour mill for sound, right down to the dust on the floor.',
})
