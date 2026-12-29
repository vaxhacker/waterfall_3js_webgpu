import type { Settings } from '@waterfallsim/studio/scene/settings'

/** What the windows look like. None of it reaches the waterfall. */
export const appearanceKeys = [
  'theme',
  'lettering',
  'glassTint',
  'accentHue',
  'glassSaturation',
  'glassShine',
  'glassBorder',
  'glassOpacity',
  'glassBlur',
  'roundness',
  'desktopRelief',
  'desktopStripe',
  'desktopOpen',
  'desktopShade',
  'tipDelay',
  'tipWidth',
  'tipOpacity',
  'tipSize',
] as const satisfies readonly (keyof Settings)[]
