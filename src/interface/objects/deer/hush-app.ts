/**
 * HUSH: deer around the pool.
 * Its window is in hush.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { hushKeys } from './hush-settings'

export const hushApp = defineApp({
  id: 'hush',
  title: 'HUSH',
  group: 'World',
  heading: 'Scene',

  element: 'hush-studio',
  keys: hushKeys,
  needs: [
    'settings',
    'live',
    'pins',
    'running',
    'watchVideo',
    'preview',
    'readTerrain',
    'readLand',
  ],
  active: (s) => (s.deer ? 'Deer' : ''),
  opaque: true,

  words:
    'deer buck stag hart doe hind fawn calf antlers velvet herd whitetail white-tailed red fallow roe animals wildlife watchfulness bank',
  glyph:
    'M9 12.5Q9 10 12 10t3 2.5l-1.3 7Q12 21 10.3 19.5ZM9 12.5 4.5 11Q5.5 14 9.2 14M15 12.5l4.5-1.5q-1 3-4.7 3M10.5 10Q6 8.5 6.5 3M8 7.3 9.5 4M13.5 10Q18 8.5 17.5 3M16 7.3 14.5 4',
  tags: ['nature', 'animals', 'deer'],
  use: 'Place up to nine deer around the pool and choose their poses, coats and antlers.',
  lore: 'The night guard logged footsteps in the shallows. Four sets, all in pairs.',
})
