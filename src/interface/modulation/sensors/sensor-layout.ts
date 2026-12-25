import { waterfallInput } from '../../../simulation/modulation/sensors/environmental-design'
import { firstSceneLane, sceneDials, sceneSensors, sensorIndex } from '../../../simulation/modulation/scene-signals'
import { contactDefaults } from '../../../simulation/modulation/sidechain/sidechain-design'
import { rainStrikes } from '../../../simulation/air/weather/weather-input'
import { visiblePatterns } from '../../../simulation/water/patterns/wet-patterns'
import { branching } from '../../../simulation/plants/branches/branches'
import type { Parameter, Settings } from '../../../simulation/settings/settings'

export const contactKeys = Object.keys(contactDefaults) as (keyof typeof contactDefaults)[]
export const sensorKeys = [
  ...Object.keys(sceneDials.controls), ...Object.keys(waterfallInput.controls), ...contactKeys,
] as Parameter[]

// Main input bands change meaning with the active source. Drum and grain
// lanes share the same ID space, but never pass through the scene detector.
export function sensorRoute(lane: number, water: boolean) {
  return sensorIndex(lane) >= 0 || (water && lane >= 0 && lane < firstSceneLane)
}

export function quietReason(lane: number, s: Settings) {
  switch (sceneSensors[sensorIndex(lane)]?.name) {
    case 'Rain': return !rainStrikes(s, 1) ? s.weather === 'Clear' ? 'Clear sky' : 'No rain strikes' : ''
    case 'Lightning': return s.lightning ? '' : 'Lightning off'
    case 'Fire': return s.fire || (s.barrelCount && s.barrelFlame) ? '' : 'No fire detected'
    case 'Wind': return s.wind ? '' : 'No crosswind'
    case 'Crest': return !s.senseLip ? 'Lip trim zero' : s.freeze >= 100 ? 'Frozen' : ''
    case 'Spray': return s.spray ? '' : 'Spray off'
    case 'Pattern': return visiblePatterns(s) ? '' : 'Wet patterns off'
    case 'Branching': return branching(s) ? '' : 'Branching off'
    case 'Pigment': return !s.dyeEnabled ? 'Dye off' : !s.riverEnabled ? 'River off' : s.dyeHold ? 'Dye held' : s.freeze >= 100 ? 'Frozen' : ''
    default: return ''
  }
}
