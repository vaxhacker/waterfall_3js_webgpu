import { drumLanes, drumSignal } from '@waterfallsim/studio/scene/break-score'
import { envelopeName, isEnvelope } from '@waterfallsim/studio/scene/envelope-lanes'
import { grainLanes, grainSignal } from '@waterfallsim/studio/scene/grain-score'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

import { detectorLanes, firstSceneLane, sceneSensors, sensorIndex } from '@waterfallsim/studio/scene/scene-detectors'
import { effectOrder } from '@waterfallsim/studio/scene/effect-chains'
import {channelIds, deviceKeys, type Binding} from '@waterfallsim/studio/scene/insert-design'
export * from '@waterfallsim/studio/scene/scene-detectors'

// Saved score lanes can sit between banks of physical sensors. Identify
// them by ID so later sensors still use the scene detector and its depth.
const parts = [
  ...drumLanes.map((part) => ({ ...part, signal: drumSignal })),
  ...grainLanes.map((part) => ({ ...part, signal: grainSignal })),
]
const scores = new Map<number, (typeof parts)[number]>(parts.map((part) => [part.id, part]))
export const scoreSource = (id: number) => scores.get(id)

/** Made by the app itself, from a score or by an envelope. Such a source has no input that
 * could be missing, and neither of the shared depths applies to it. */
export const ownSource = (id: number) => !!scoreSource(id) || isEnvelope(id)

export function depthFor(s: Settings, lane: number) {
  return ownSource(lane) ? 100 : lane >= firstSceneLane ? s.sceneDepth : s.chainDepth
}

export function sensorLabel(id: number) {
  const part = scoreSource(id)
  if (part) return part.name
  if (isEnvelope(id)) return envelopeName(id)
  const sensor = sceneSensors[sensorIndex(id)]!
  return sensor.name + (sensor.trigger === id ? ' trigger' : ' level')
}

type DetectorFrame = Partial<Pick<Settings, Binding | 'effectChains'>>
type Surface = Pick<Settings, 'chainLanes' | 'routes'> & Partial<Pick<Settings, 'octopus'>> & DetectorFrame

// Use the DSP addresses, including return inserts. Keep sensors alive for
// a listening strip even if Master and every other route are switched off.
const ports=[...channelIds,'Master' as const].map(id => ({ id, port: deviceKeys(id) }))
function glueMask(s: DetectorFrame, input: boolean) {
  let mask=0
  for (const { id, port } of ports) {
    if((s[port.audioGlueMix]??0)<=0 || (s[port.audioGlueBypass]??0)>=.5) continue
    if (!effectOrder(s, id).includes('Glue')) continue
    const source=detectorLanes[Math.round(s[port.audioGlueSource]??0)] ?? -1
    if(input){
      if(source > 0 && source <= 3)return 1
    }else{
      const index=sensorIndex(source)
      if(index>=0)mask |= 1<<index
    }
  }
  return mask
}
export const usesSplitDetector=(s:DetectorFrame)=>!!glueMask(s,true)

/** A source scope also needs live sensors before its first destination. */
export function sceneMask(s: Surface) {
  let mask = glueMask(s,false)
  if (s.octopus?.mix) for (const { lane } of s.octopus.mix.sources) {
    const index = typeof lane === 'number' ? sensorIndex(lane) : -1
    if (index >= 0) mask |= 1 << index
  }
  for (const target in s.chainLanes) {
    const param = target as Parameter
    const index = sensorIndex(s.chainLanes[param]!)
    if (index >= 0 && ((s.routes[param] ?? 0) & 16)) mask |= 1 << index
  }
  return mask
}

export const sceneDials = defineDials({
  pictureX: [50, 'Sample X', 0, 100, .1, '%', 'Center the sampled area from left to right.'],
  pictureY: [50, 'Sample Y', 0, 100, .1, '%', 'Center the sampled area from top to bottom.'],
  pictureSize: [100, 'Sample size', 2, 100, .1, '%', 'Width and height of the sampled area as a percentage of the picture.'],
  pictureHue: [30, 'Target hue', 0, 359, 1, '°', 'Follow this hue. Red wraps through zero. Gray carries no hue.'],
  pictureBand: [30, 'Hue tolerance', 1, 180, 1, '°', 'Give less weight to colors further from the target hue.'],
  sceneDepth: [100, 'Scene depth', 0, 100, 0.1, '%',
    'Scale the scene followers and triggers together. A negative route amount makes an individual destination dip.'],
  sceneGain: [0, 'Scene trim', -24, 24, 0.1, 'dB',
    'Adjust scene levels before measuring threshold. Leaves the selected audio input alone.'],
  sceneAttack: [18, 'Follower attack', 1, 2000, 1, 'ms',
    'How quickly a scene level rises. Short attacks reveal individual splashes.'],
  sceneRelease: [225, 'Follower release', 5, 4000, 1, 'ms',
    'How slowly a scene level falls back. Lengthen to blend a stream of impacts.'],
  sceneThreshold: [-18, 'Scene threshold', -72, 0, 0.1, 'dB',
    'Trigger when a source crosses this level. Fresh contacts, rain strikes and bolts can retrigger above a steady bed.'],
  sceneCooldown: [105, 'Retrigger delay', 40, 3000, 1, 'ms',
    'Minimum time between two triggers of the same sensor. Each sensor has its own clock.'],
  sceneDecay: [320, 'Trigger decay', 40, 4000, 1, 'ms',
    'Each trigger starts at full strength and fades to 5% in this time. Long tails can be retriggered.'],
})
