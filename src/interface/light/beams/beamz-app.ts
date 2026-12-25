/**
 * Beamz: the key, fill and rim lamps and the light tubes.
 * Its window is in beamz.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { beamKeys } from './lighting'

export const beamzApp = defineApp({
  id: 'beamz',
  title: 'Beamz',
  group: 'Sky',
  heading: 'Scene',

  element: 'beamz-studio',
  keys: beamKeys,
  needs: ['settings', 'live', 'pins', 'readTime', 'readTransit', 'watchVideo'],
  windowNeeds: ['running', 'rig', { readClock: 'readBeamClock' }],
  active: (s) => {
    const lamps = [s.keyPower, s.fillPower, s.rimPower].filter(Boolean).length
    if (!lamps) return ''
    return lamps === 1 ? '1 lamp' : `${lamps} lamps`
  },

  words:
    'lighting beam key fill rim lamps strips fixtures studio backlit water backlighting haze fluorescent circuits mist flare dimmer color wheel temperature lights spotlight',
  glyph: 'M2 6l4-4 5 5-4 4zM9 12l5 10m-2-13 10 5M11 11l9 9M15 2v4m-2-2h4M4 14v4m-2-2h4',
  tags: ['light', 'lamps', 'waterfall'],
  use: 'Aim the light fixtures and set their colors, spread and flicker.',
  lore: 'Three waterproof lamps from the company night photography kit.',
})
