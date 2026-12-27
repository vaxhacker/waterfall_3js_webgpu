// Lane IDs are serialized. Keep old pairs and append new ones beyond all
// published sensors and score lanes. Channels and masks use row indices.
// Only these values describe pictures. In particular 36 stays unassigned.
export const pictureSensors = [
  { name: 'Light', level: 33, trigger: 38, tip: 'Brightness in the sample area.' },
  { name: 'Chroma', level: 34, trigger: 39, tip: 'Color intensity. White, black and gray stay quiet.' },
  { name: 'Warmth', level: 35, trigger: 40, tip: 'How far red exceeds blue. Cool and neutral colors rest.' },
  { name: 'Change', level: 41, trigger: 37, tip: 'How much the pixels changed since the last picture.' },
  { name: 'Hue', level: 42, trigger: 43, tip: 'Coverage of the hue chosen in Synesthesia, weighted by color intensity.' },
] as const
const pictureIds = new Set<number>(pictureSensors.flatMap(row => [row.level, row.trigger]))
export const isPictureLane = (id: number) => pictureIds.has(id)

// Keep note and score controls out of color routing, including indirect
// paths through a macro, an LFO or a sensor's own controls.
const textures = new Set(['audioResponse', 'audioField', 'audioRoar', 'audioSpray', 'audioDrops', 'audioSwell',
  'audioCycle', 'audioEcho', 'audioSize', 'audioEarly', 'audioDiffusion', 'audioWidth', 'audioLowCut'])
export function pictureTarget(key: string) {
  if (key.startsWith('audio')) return textures.has(key)
  return !/^(?:macro\d|tempo$|chain|scene|sense|picture|(?:rate|depth|phase|division|attack|decay|sustain|hold|release)[ABCD]$)/.test(key)
}

// Leave 44–47 free for the parallel routing changes.
export const forgeSensor = {
  name: 'Forge', level: 48, trigger: 49, tip: 'Measure the decay of a hammer blow or catch each fresh contact at the anvil.',
} as const

export const flockSensor = {
  name: 'Flock', level: 50, trigger: 51, tip: 'Follow birds near the centre of the gorge or trigger as one enters the crossing.',
} as const
export const depthSensor = {
  name: 'Dive', level: 52, trigger: 53, tip: 'Measure immersion at the lens or trigger as it goes underwater.',
} as const
export const flowSensor = {
  name: 'Flow', level: 54, trigger: 55, tip: 'Discharge reaching the pool, attenuated by distance from the falls.',
} as const

export const sceneSensors = [
  { name: 'Crest', level: 4, trigger: 11, tip: 'Water crossing the lip. Adjust At the lip to set its strength.' },
  { name: 'Impact', level: 5, trigger: 12, tip: 'Plunge pressure and individual contacts. The contact sensitivities and pickup radius apply.' },
  { name: 'Spray', level: 6, trigger: 13, tip: 'Airborne spray leaving the curtain and rising from the pool.' },
  { name: 'Rain', level: 7, trigger: 14, tip: 'Follow precipitation or trigger from individual pool strikes. Snow produces softer impacts than rain and hail.' },
  { name: 'Wind', level: 8, trigger: 15, tip: 'Crosswind strength shaped by the breeze and gusts at the scene origin.' },
  { name: 'Lightning', level: 9, trigger: 16, tip: 'Follow the flash and afterglow, or catch each bolt as it strikes.' },
  { name: 'Fire', level: 10, trigger: 17, tip: 'Follow the pit, hot stick and barrel fires. Water can cool and extinguish them.' },
  { name: 'Pattern', level: 24, trigger: 25, tip: 'Follow wet pattern coverage or catch fresh growth on the rock. Enable Wet patterns in World.' },
  { name: 'Branching', level: 26, trigger: 27, tip: 'Follow open forks or pluck a note when a side shoot opens. Try Rain bells in Growth & vines.' },
  { name: 'Pigment', level: 28, trigger: 29, tip: 'Follow the concentration of dye reaching the pool. Each rising arrival can fire a trigger.' },
  ...pictureSensors,
  forgeSensor, flockSensor, depthSensor, flowSensor,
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
