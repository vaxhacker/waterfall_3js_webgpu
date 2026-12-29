import { planetarium, planetariumRecipes } from '@waterfallsim/studio/scene/planetarium'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const planetariumBank: ParameterBankSpec = {
  title: 'planetarium',
  help: 'Choose a world to set its disc, atmosphere and rings. Move it with Planet azimuth and Planet elevation in Planets & moons. Horizon haze also works without a planet.',
  base: planetarium.defaults,
  recipes: planetariumRecipes,
  fields: ['worldPower', 'limbPower', 'cloudCover', 'aerialHaze'],
  groups: [
    {
      title: 'Globe & transit',
      fields: ['worldFlattening', 'worldSunHeight', 'earthLights', 'moonClearance'],
    },
    {
      title: 'Surface & atmosphere',
      open: true,
      fields: ['worldHue', 'worldTint', 'worldNight', 'limbHue', 'limbWidth', 'limbSunset'],
    },
    {
      title: 'Clouds & cyclones',
      fields: [
        'cloudHue',
        'cloudScale',
        'cloudSpeed',
        'zonalBands',
        'stormEye',
        'stormLongitude',
        'stormLatitude',
      ],
    },
    { title: 'Ring system', fields: ['ringPitch', 'ringSpan', 'ringHue', 'ringShade'] },
    { title: 'Horizon', fields: ['hazeHue', 'hazeAltitude', 'hazeClouds'] },
  ],
}
