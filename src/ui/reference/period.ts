import { defaults } from '../../sim/settings'
import { windowTokens } from '../window-theme'

/** The bevels, fields and list colors of the simulator's own Windows 98
 * desktop, whatever desktop the rest of the window is wearing. */
export const period = Object.entries(windowTokens({
  ...defaults,
  theme: 'Windows 98',
  lettering: 'Standard',
  accentHue: 240,
  glassTint: 240,
  glassSaturation: 0,
  glassShine: 0,
  glassBorder: 0,
  glassOpacity: 100,
  glassBlur: 0,
  roundness: 0,
  desktopRelief: 2,
  desktopShade: 32,
})).map(([name, value]) => `--${name}:${value}`).join(';')
