import { defaults, type Parameter } from '../../../simulation/settings/settings'
import { steamKeys } from '../../../simulation/fire/steam'

export const fireGroups = {
  bed: ['flame', 'flameRadius', 'fuelLoad', 'flameSplit', 'flameTaper', 'flameEdge'],
  flow: [
    'fireDraft',
    'flameSpeed',
    'flameTwist',
    'fireCurl',
    'fireEddy',
    'flameBreakup',
    'flicker',
    'flickerRate',
  ],
  heat: ['warmth', 'coreBoost', 'tipCooling', 'coalHeat', 'blueBase', 'fireDensity', 'flameGlow', 'coalGlow'],
  light: ['firePower', 'bedLight', 'fireSoftness'],
  sparks: ['embers', 'sparkSpeed', 'sparkDrag', 'sparkSize', 'sparkTrail', 'sparkCooling'],
  smoke: ['smoke', 'smokeLift', 'smokeAngle'],
} as const satisfies Record<string, readonly Parameter[]>

// Start each recipe from the same fire, regardless of which was tried last.
// Keep scene wind, shelter, Color studio and water settings independent.
export const fireBase = Object.fromEntries(
  Object.values(fireGroups)
    .flat()
    .map((key) => [key, defaults[key]]),
)

export const fireTint = ['tintFireAmount', 'tintFireHue', 'tintFireSaturation', 'tintFireLightness'] as const
export const campfireKeys = [
  'fire', 'shelter', ...Object.values(fireGroups).flat(), ...fireTint, 'steam', ...steamKeys,
] as const
