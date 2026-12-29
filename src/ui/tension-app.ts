import { liquids } from '@waterfallsim/studio/scene/liquids'
import { tensionKeys, tensionSettings } from '@waterfallsim/studio/scene/tension'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'

const { contactAngle, capillaryWaves } = tensionSettings.defaults
export const tensionApp = defineApp({
  id: 'tension',
  group: 'Water',
  element: 'tension-studio',
  keys: tensionKeys,
  opaque: true,
  needs: ['live', 'scene'],
  active: s => s.tension !== liquids[s.liquid].tension ? `${+s.tension.toFixed(1)} mN/m`
    : s.contactAngle !== contactAngle ? `${Math.round(s.contactAngle)}°`
      : s.capillaryWaves !== capillaryWaves ? `${+s.capillaryWaves.toFixed(2)}× ripples` : '',
})
