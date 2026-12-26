/**
 * K0LORS: color bands, tints of the materials and the overall grade.
 * Its element is in color-console.ts, and main.ts draws the window.
 */
import { colorTargets } from '../../../simulation/picture/color/color'
import type { Settings } from '../../../simulation/settings/settings'
import { bandEnabled, bands, zones } from '../../../simulation/picture/zones'
import { defineShellApp } from '../../apps/app-definition'

const bandsActive = (s: Settings) =>
  bands.some((n) => {
    if (!bandEnabled(s, n) || !s[`eq${n}Amount`]) return false
    return s[`eq${n}Shift`] || s[`eq${n}Brightness`] || s[`eq${n}Saturation`] || s[`eq${n}Vibrance`]
  })

export const colorApp = defineShellApp({
  id: 'color',
  title: 'K0LORS',
  group: 'Image',
  heading: 'Image',

  active: (s) => {
    if (colorTargets.some((id) => s[`tint${id}Amount`])) return 'Scene tints'
    const adjusted = zones.some(
      (id) =>
        s[`zone${id}Shift`] ||
        s[`zone${id}Brightness`] ||
        s[`zone${id}Saturation`] ||
        s[`zone${id}Crayon`],
    )
    if (adjusted) return 'Material adjustments'

    if (s.gradeBypass || !s.gradeMix) return ''
    if (s.paletteAmount) return 'Palette'
    if (s.toneMix) return 'Tone curve'
    return s.eqMix && (s.neutralBrightness || s.neutralTint || bandsActive(s)) ? 'Color EQ' : ''
  },

  words:
    'kolors color colors colour grading palette tints hue eq materials wax crayon crayons tone curves paint brightness contrast saturation',
  glyph:
    'M12 2a10 10 0 1 0 9.8 12q.4-2-2-2h-5q-3 0-2-3l2-5q1-2-2.8-2ZM7 8h.2M6 13h.2M9 17h.2M15 18h.2',
  tags: ['image', 'color', 'grading'],
  use: 'Balance color bands, tint materials and adjust the overall grade.',
  lore: 'The lab kept its first sunset in a tin of wax crayons.',
})
