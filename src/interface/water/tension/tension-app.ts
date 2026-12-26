// TENSION connects the liquid presets to contact angle and capillary waves.
import { liquids } from '../../../simulation/water/liquids/liquids'
import { tensionKeys, tensionSettings } from '../../../simulation/water/tension/tension'
import { defineApp } from '../../apps/app-definition'

const { contactAngle, capillaryWaves } = tensionSettings.defaults
export const tensionApp = defineApp({
  id: 'tension',
  title: 'TENSION',
  heading: 'Water',
  group: 'Water',
  element: 'tension-studio',
  keys: tensionKeys,
  opaque: true,
  unmixed: 'always',
  needs: ['settings', 'pins', 'live', { scene: 'sceneToken' }],
  active: s => s.tension !== liquids[s.liquid].tension ? `${+s.tension.toFixed(1)} mN/m`
    : s.contactAngle !== contactAngle ? `${Math.round(s.contactAngle)}°`
      : s.capillaryWaves !== capillaryWaves ? `${+s.capillaryWaves.toFixed(2)}× ripples` : '',
  words: 'water surface tension cohesion wetting meniscus contact angle capillary length ripples droplet drops pendant drop beading',
  glyph: 'M8 3h8M10 3c0 4-3 5-3 8a5 5 0 0 0 10 0c0-3-3-4-3-8M10 11q0 2 2 2M2 16q0 5 5 5h10q5 0 5-5',
  tags: ['water', 'tension', 'ripples'],
  use: 'Pull a drop to set surface tension. Bend the waterline and watch ripples spread from a splash.',
  lore: 'The last drop has been cleared to fall. It is waiting for the paperwork to let go.',
})
