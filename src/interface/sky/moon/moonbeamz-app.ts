/**
 * Moonbeamz: moonlight on the water, in the mist and in a moonbow.
 * Its window is in moonbeamz.ts.
 */
import { moonbeamKeys } from '../../../simulation/sky/moon/moonlight'
import { defineApp } from '../../apps/app-definition'

export const moonbeamzApp = defineApp({
  id: 'moonbeamz',
  title: 'Moonbeamz',
  group: 'Sky',
  heading: 'Scene',

  element: 'moonbeamz-studio',
  keys: moonbeamKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  windowNeeds: ['rig'],
  active: (s) => {
    const moon = s.orreryEnabled ? s.orreryMoonRadius : s.moon
    if (!moon || !s.moonLight) return ''
    return s.moonShafts ? 'Moon beams' : 'Moonlight'
  },

  words:
    'moonbeams moonlight moonbow lunar optics silver glint reflection moonlit mist corona night telescope rainbow lights',
  glyph: 'M13 2a8 8 0 1 0 6 12A7 7 0 0 1 13 2ZM15 15l5 7M11 17l2 5M6 16l-2 6',
  tags: ['sky', 'light', 'moon'],
  use: 'Shape moonlight on the water, shafts in the mist, a lunar ring and the moonbow.',
  lore: 'Returned from the far side with a film canister nobody had loaded.',
})
