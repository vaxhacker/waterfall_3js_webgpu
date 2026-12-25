/**
 * Orrery: the sun, the moon and the planets, and their paths.
 * Its window is in orrery.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { orreryKeys } from './sky-bodies'

export const orreryApp = defineApp({
  id: 'orrery',
  title: 'Orrery',
  group: 'Sky',
  heading: 'Scene',

  element: 'orrery-studio',
  keys: orreryKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  windowNeeds: ['rig'],
  active: (s) => (s.orreryEnabled ? 'Orbital motion' : ''),

  words:
    'planet solar sun moon tide sky orbit position elevation bearing size radius eclipse moonlight antikythera space astronomy stars time of day night dawn dusk',
  glyph: 'M6 9a7 7 0 1 1 5 10M4 16C-5 20 9 8 17 6s6 2-3 7S1 20 2 17M6 5h.1',
  tags: ['sky', 'orbit', 'planets'],
  use: 'Position celestial bodies and set their paths through the sky.',
  lore: 'A brass observatory small enough to carry up the gorge.',
})
