import { drumLanes, drumSignal } from './break-score'
import { grainLanes, grainSignal } from './grain-score'
import { defineDials } from './dials'
import type { Parameter, Settings } from './settings'

// Lane IDs are serialized. Keep old pairs and append new ones beyond all
// published sensors and score lanes. Channels and masks use row indices.
export const sceneSensors = [
  { name: 'Crest', level: 4, trigger: 11, tip: 'Water crossing the lip. Adjust At the lip to set its strength.' },
  { name: 'Impact', level: 5, trigger: 12, tip: 'Plunge pressure and individual contacts. The contact sensitivities and pickup radius apply.' },
  { name: 'Spray', level: 6, trigger: 13, tip: 'Airborne spray leaving the curtain and rising from the pool.' },
  { name: 'Rain', level: 7, trigger: 14, tip: 'Follow rainfall or trigger from individual pool strikes. Includes drizzle and hail.' },
  { name: 'Wind', level: 8, trigger: 15, tip: 'Crosswind strength shaped by the breeze and gusts at the scene origin.' },
  { name: 'Lightning', level: 9, trigger: 16, tip: 'Follow the flash and afterglow, or catch each bolt as it strikes.' },
  { name: 'Fire', level: 10, trigger: 17, tip: 'Follow the pit, hot stick and barrel fires. Water can cool and extinguish them.' },
  { name: 'Pattern', level: 24, trigger: 25, tip: 'Follow wet pattern coverage or catch fresh growth on the rock. Enable Wet patterns in World.' },
  { name: 'Branching', level: 26, trigger: 27, tip: 'Follow open forks or pluck a note when a side shoot opens. Try Rain bells in Growth & vines.' },
  { name: 'Pigment', level: 28, trigger: 29, tip: 'Follow the concentration of dye reaching the pool. Each rising arrival can fire a trigger.' },
] as const
export const firstSceneLane = sceneSensors[0].level
export type SceneLane = (typeof sceneSensors)[number]['level' | 'trigger']

const sensors = new Map<number, number>()
for (const [index, sensor] of sceneSensors.entries()) {
  sensors.set(sensor.level, index)
  sensors.set(sensor.trigger, index)
}
export function sensorIndex(id: number) {
  return sensors.get(id) ?? -1
}
export function isTrigger(id: number) {
  return sceneSensors[sensorIndex(id)]?.trigger === id
}
// Glue detector is itself a mappable dial. Its persisted steps stay dense
// (Self, Input, three input bands, physical sensors) across gaps for scores.
export const detectorLanes = [-1, 0, 1, 2, 3, ...Array.from(sensors.keys()).sort((a, b) => a - b)]
// Saved score lanes can sit between banks of physical sensors. Identify
// them by ID so later sensors still use the scene detector and its depth.
const parts = [
  ...drumLanes.map((part) => ({ ...part, signal: drumSignal })),
  ...grainLanes.map((part) => ({ ...part, signal: grainSignal })),
]
const scores = new Map<number, (typeof parts)[number]>(parts.map((part) => [part.id, part]))
export const scoreSource = (id: number) => scores.get(id)

export function sensorLabel(id: number) {
  const part = scoreSource(id)
  if (part) return part.name
  const sensor = sceneSensors[sensorIndex(id)]!
  return sensor.name + (sensor.trigger === id ? ' trigger' : ' level')
}

type Surface = Pick<Settings, 'chainLanes' | 'routes' | 'audioGlueMix' | 'audioGlueSource'>
/** Only a live pink route or a master key arms a scene sensor. */
export function sceneMask(s: Surface) {
  const key = s.audioGlueMix > 0 ? sensorIndex(detectorLanes[s.audioGlueSource]!) : -1
  let mask = key >= 0 ? 1 << key : 0
  for (const target in s.chainLanes) {
    const param = target as Parameter
    const index = sensorIndex(s.chainLanes[param]!)
    if (index >= 0 && ((s.routes[param] ?? 0) & 16)) mask |= 1 << index
  }
  return mask
}

export const sceneDials = defineDials({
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
