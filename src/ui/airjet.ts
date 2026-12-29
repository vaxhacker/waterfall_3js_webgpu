import { airjet, airRecipes } from '@waterfallsim/studio/scene/airjet'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const airBank: ParameterBankSpec = {
  title: 'wind and fog machines',
  help: 'Aim a local air stream and a fog nozzle separately. Their pulses share the simulation clock.',
  recipes: airRecipes,
  base: airjet.defaults,
  fields: ['fanPower', 'fogClouds'],
  groups: [
    {
      title: 'Position the fan',
      fields: [
        'fanX',
        'fanY',
        'fanZ',
        'fanYaw',
        'fanTilt',
        'fanLength',
        'fanRadius',
        'fanSpread',
        'fanPulse',
        'fanHz',
      ],
    },
    {
      title: 'Fog nozzle',
      fields: [
        'fogJetX',
        'fogJetY',
        'fogJetZ',
        'fogYaw',
        'fogTilt',
        'fogJetSpeed',
        'fogLift',
        'fogJetLife',
        'fogSpread',
        'fogExpansion',
      ],
    },
    {
      title: 'Pulse & color',
      fields: ['fogJetOpacity', 'fogHz', 'fogDuty', 'fogTint', 'fogColor', 'fogLamp'],
    },
  ],
}
