import { defaults, type Parameter } from '@waterfallsim/studio/scene/settings'
import { steamKeys } from '@waterfallsim/studio/scene/steam'
import { sliderGroups } from '@waterfallsim/studio/ui/slider-groups'

const fireSliders = [
  'flame', 'flameRadius', 'fuelLoad', 'flameSplit', 'flameTaper', 'flameEdge', 'fireDraft', 'flameSpeed',
  'flameTwist', 'fireCurl', 'fireEddy', 'flameBreakup', 'flicker', 'flickerRate', 'warmth', 'coreBoost',
  'tipCooling', 'coalHeat', 'blueBase', 'fireDensity', 'flameGlow', 'coalGlow', 'firePower', 'bedLight',
  'fireSoftness', 'embers', 'sparkSpeed', 'sparkDrag', 'sparkSize', 'sparkTrail', 'sparkCooling',
  'smoke', 'smokeLift', 'smokeAngle',
] as const satisfies readonly Parameter[]
export const fireGroups = sliderGroups('campfire', fireSliders, ['bed', 'flow', 'heat', 'light', 'sparks', 'smoke'])

// Start each recipe from the same fire, regardless of which was tried last.
// Keep scene wind, shelter, Color studio and water settings independent.
export const fireBase = Object.fromEntries(fireSliders.map(key => [key, defaults[key]]))

export const fireTint = ['tintFireAmount', 'tintFireHue', 'tintFireSaturation', 'tintFireLightness'] as const
export const campfireKeys = [
  'fire', 'shelter', ...fireSliders, ...fireTint, 'steam', ...steamKeys,
] as const
