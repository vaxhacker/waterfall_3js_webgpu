/**
 * Darkroom: film stock, grain, contrast and halation.
 * Its window is in darkroom-studio.ts.
 */
import { darkroomKeys } from '../sim/darkroom-programs'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { defineApp } from './app-definition'

export const darkroomApp = defineApp({
  id: 'darkroom',
  title: 'Darkroom',
  group: 'Video',
  heading: 'Image',

  element: 'darkroom-studio',
  keys: darkroomKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => {
    if (s.filmBypass || !s.filmWet) return ''
    const developed =
      s.grain || s.contrast !== 1 || s.localContrast || (s.stock !== 'Neutral' && s.filmMix)
    if (developed) return 'Film'
    return s.halation && zones.some((zone) => s[sendKey('halation', zone)]) ? 'Halation' : ''
  },

  words:
    'camera film grain print photo vintage analog filters black white monochrome exposure contrast',
  glyph: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 4l5 8m6-6-6 10m7-1H9m6 5L9 10M4 17l6-10M4 9h10',
  tags: ['image', 'film', 'grain'],
  use: 'Pick a film stock and blend its color response and grain into the image.',
  lore: 'Leave the negatives to dry above the red lamp.',
})
