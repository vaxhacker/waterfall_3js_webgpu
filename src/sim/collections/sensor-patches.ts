import { depthSensor, flockSensor, flowSensor, forgeSensor } from '../scene-detectors'
import type { Settings } from '../settings'
import { addChainRoutes, type Suggestions } from '../sidechain-presets'

// These are scores for specific factory performances. A user scene, a
// recalled file and a live control change never pass through this table.
const hammer: Suggestions = { suggestions: { audioHammerStrike: 1 }, lanes: { audioHammerStrike: forgeSensor.trigger } }
export const calls: Suggestions = { suggestions: { audioMacawStrike: 1 }, lanes: { audioMacawStrike: flockSensor.trigger } }
export const dive: Suggestions = { suggestions: { audioDiveInput: 1 }, lanes: { audioDiveInput: depthSensor.level } }
const flow: Suggestions = { suggestions: { audioWaterInput: 1 }, lanes: { audioWaterInput: flowSensor.level } }

const scores: Readonly<Record<string, Suggestions>> = {
  'The Drowned Forge': hammer,
  'Nine Tons on the One': hammer,
  'The Other Side of the Lilies': dive,
  'Macaw Crossing': calls,
  'Cherry Rush': calls,
  'The Sunken Forum': calls,
  'Near and Far': calls,
  'Missing Macaws': calls,
  'Scarlet in Profile': calls,
  'Trouble in Paradise': calls,
  'Iguazú Falls': calls,
  'Kaieteur Falls': calls,
  'The Kingfisher Road': calls,
  'A Thousand Green Tomorrows': calls,
  'Dial Tone at Sunrise': calls,
  'The Aperture Opens': calls,
  'Under the Mango Trees': calls,
  'The Birds Answer First': calls,
  'Clear Return': calls,
  'The White Causeway': calls,
  'Orchid Gate': calls,
  'Parrot Patrol': calls,
  'Macaws Hold Court': calls,
  'Rinse Until Blue': calls,
  'None of Them Look Up': calls,
  'The Melt Line': flow,
  'Flood Stage': flow,
  'Inside the Plume': flow,
  'Three Winters': flow,
  'Steam in the Cedars': flow,
}

export function scored(options: Partial<Settings>, score: Suggestions) {
  const wiring = { routes: options.routes ?? {}, routeAmounts: options.routeAmounts ?? {}, chainLanes: options.chainLanes ?? {} }
  return { ...options, ...addChainRoutes(wiring, score) }
}

export function scorePerformance(name: string, options: Partial<Settings>) {
  const score = scores[name]
  return score ? scored(options, score) : options
}
