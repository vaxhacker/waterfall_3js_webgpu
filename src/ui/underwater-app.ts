import { underwaterDials } from '../sim/underwater'
import { defineApp } from './app-definition'

export const underwaterApp = defineApp({
  id: 'underwater',
  title: 'UNDERWATER',
  group: 'Water',
  heading: 'Water',
  element: 'underwater-studio',
  keys: Object.keys(underwaterDials.controls),
  opaque: true,
  needs: ['live', 'rig', 'watchVideo'],
  active: (s) => (s.diveEnabled ? 'Waterline' : ''),
  words:
    'underwater optics submerge dive particles sediment cloudiness visibility depth water color ambient scattering absorption bubbles light shafts caustics',
  glyph: 'M2 6q2.5-2.5 5 0t5 0 5 0 5 0M9 9 3 18m10-9-3 12m7-12 2 6m1 4a1.5 1.5 0 1 0 0 .01',
  tags: ['water', 'light', 'dive'],
  use: 'Light the water below the surface. Shape sunbeams and caustics, tint the depths and set bubbles and drifting particles separately.',
  lore: 'The window came from a diving bell. The glass still bears the marks of its last descent.',
})
