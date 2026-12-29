import { drumDials, drumVelocityKeys, type DrumVelocity } from '@waterfallsim/studio/scene/break-score'

// Numeric voice IDs are saved in scenes. Append new instruments.
export const percussion = [
  'Kick',
  'Frame drum',
  'Snare',
  'Rim',
  'Hi-hat',
  'Shaker',
  'Talking drum',
  'Glass',
  'Sonar',
  'Water tap',
] as const
export const lanes = [1, 2, 3] as const
export type Lane = (typeof lanes)[number]
const fields = {
  Voice: [
    'Instrument',
    0,
    percussion.length - 1,
    1,
    '',
    'Choose a synthesized percussion voice. Map an LFO to switch instruments as the pattern runs.',
  ],
  Steps: [
    'Steps',
    2,
    32,
    1,
    '',
    'Length of this ring in sixteenth notes. Unequal rings fall in and out of sync.',
  ],
  Pulses: [
    'Pulses',
    0,
    32,
    1,
    '',
    'Spread this many strikes evenly around the ring. The number of steps caps the audible count.',
  ],
  Rotation: [
    'Rotation',
    0,
    31,
    1,
    '',
    'Shift the first strike clockwise by this many steps. The offset wraps around the ring.',
  ],
  Pitch: ['Transpose', -24, 24, 1, 'st', 'Retune this instrument by up to two octaves either way.'],
  Level: [
    'Level',
    0,
    100,
    1,
    '%',
    'Balance this ring against the other two. Set it to zero to mute the ring.',
  ],
} as const
export type LaneField = keyof typeof fields
type LaneKey = `audioRing${Lane}${LaneField}`
export const laneKey = (id: Lane, key: LaneField): LaneKey => `audioRing${id}${key}`
const controls = {} as Record<LaneKey, readonly [string, number, number, number, string]>
const advice = {} as Record<LaneKey, string>
for (const id of lanes) {
  for (const field of Object.keys(fields) as LaneField[]) {
    const [name, lo, hi, step, unit, hint] = fields[field]
    controls[laneKey(id, field)] = [`Ring ${id} · ${name}`, lo, hi, step, unit]
    advice[laneKey(id, field)] = hint
  }
}
type Part = readonly [
  voice: (typeof percussion)[number],
  steps: number,
  pulses: number,
  rotation: number,
  pitch: number,
  level: number,
]
function rings(...parts: [Part, Part, Part]) {
  const values = {} as Record<LaneKey, number>
  for (const id of lanes) {
    const [voice, steps, pulses, rotation, pitch, level] = parts[id - 1]!
    values[laneKey(id, 'Voice')] = percussion.indexOf(voice)
    values[laneKey(id, 'Steps')] = steps
    values[laneKey(id, 'Pulses')] = pulses
    values[laneKey(id, 'Rotation')] = rotation
    values[laneKey(id, 'Pitch')] = pitch
    values[laneKey(id, 'Level')] = level
  }
  return values
}
export const rhythmDefaults = {
  ...drumDials.defaults,
  audioEuclid: 0,
  audioHumanize: 8,
  audioAccent: 46,
  audioPanMotion: 43,
  audioRhythmDecay: 1,
  ...rings(['Kick', 16, 4, 0, 0, 83], ['Rim', 16, 2, 4, 0, 69], ['Hi-hat', 16, 8, 2, 0, 73]),
}
export type Rhythm = typeof rhythmDefaults
export const rhythmControls = {
  ...drumDials.controls,
  ...controls,
  audioEuclid: ['Euclidean level', 0, 100, 1, '%'],
  audioHumanize: ['Humanize', 0, 100, 1, '%'],
  audioAccent: ['Beat accent', 0, 100, 1, '%'],
  audioPanMotion: ['Pan motion', 0, 100, 1, '%'],
  audioRhythmDecay: ['Percussion decay', 0.25, 2, 0.05, '×'],
} as const
export const agateKeys = Object.keys(rhythmControls).filter(key => !Object.hasOwn(drumDials.controls, key))
export const rhythmAdvice: Record<keyof Rhythm, string> = {
  ...advice,
  ...drumDials.advice,
  audioEuclid: 'Mix the three Euclidean rings independently of the classic drum groove.',
  audioHumanize: 'Vary the timing and strength of individual strikes without changing the tempo.',
  audioAccent: 'Emphasize the first hit of each cycle and the regular quarter-note pulse.',
  audioPanMotion: 'Move percussion around the stereo field. The kick stays near the centre.',
  audioRhythmDecay: 'Shorten or lengthen the resonant tail of all three instruments.',
}

export function laneSettings(s: Rhythm, id: Lane) {
  const read = (key: LaneField) => Math.round(s[laneKey(id, key)])
  const steps = read('Steps')
  return {
    id,
    steps,
    pulses: Math.min(steps, read('Pulses')),
    rotation: read('Rotation') % steps,
    instrument: percussion[read('Voice')]!,
    pitch: read('Pitch'),
    level: read('Level'),
  }
}
export type Pattern = ReturnType<typeof laneSettings>

// A modular accumulator distributes p hits over n steps with gaps of
// floor(n/p) or ceil(n/p). The first pulse lands on the chosen rotation.
export function euclideanHit(
  step: number,
  { steps, pulses, rotation }: Pick<Pattern, 'steps' | 'pulses' | 'rotation'>,
) {
  // When adding p wraps the accumulator past the end of the ring, its new
  // remainder is below p. Thus hit(i) = floor(ip/n) − floor((i−1)p/n). The terms
  // cancel in pairs over a turn and leave p hits even if p and n share a factor.
  // The second modulo also wraps steps before the rotation.
  const local = (((step - rotation) % steps) + steps) % steps
  return (local * pulses) % steps < pulses
}

// Sessions and tours use the full arrangement. Agate takes only its rings.
const beatDefaults = Object.fromEntries(
  Object.entries(rhythmDefaults).filter(([key]) => !drumVelocityKeys.includes(key as DrumVelocity)),
) as Omit<Rhythm, DrumVelocity>

function beat(
  tempo: number,
  level: number,
  parts: [Part, Part, Part],
  swing: number,
  human: number,
  orbit: number,
  decay = 1,
  drum = 0,
) {
  return {
    ...beatDefaults,
    ...rings(...parts),
    audioTempo: tempo,
    audioSwing: swing,
    audioEuclid: level,
    audioHumanize: human,
    audioPanMotion: orbit,
    audioRhythmDecay: decay,
    audioBeat: drum,
  }
}
export const beatPresets = {
  'Four floor': beat(
    118,
    68,
    [
      ['Kick', 16, 4, 0, 0, 93],
      ['Snare', 16, 2, 4, -1, 67],
      ['Hi-hat', 16, 4, 2, 2, 66],
    ],
    5,
    4,
    24,
  ),
  'Dust trail': beat(
    82,
    63,
    [
      ['Frame drum', 12, 5, 0, -4, 87],
      ['Rim', 9, 2, 2, -5, 54],
      ['Shaker', 16, 7, 1, -2, 81],
    ],
    24,
    46,
    44,
    1.15,
  ),
  'Lunar dub': beat(
    69,
    60,
    [
      ['Kick', 16, 3, 2, -2, 86],
      ['Rim', 8, 1, 4, -9, 67],
      ['Sonar', 23, 3, 7, -12, 53],
    ],
    32,
    22,
    69,
    1.4,
  ),
  'Wire garden': beat(
    112,
    56,
    [
      ['Talking drum', 17, 5, 0, -5, 75],
      ['Glass', 13, 3, 6, 0, 69],
      ['Shaker', 7, 4, 2, 5, 57],
    ],
    13,
    15,
    82,
  ),
  'Broken orbit': beat(
    152,
    57,
    [
      ['Frame drum', 16, 5, 3, -3, 61],
      ['Snare', 15, 4, 6, 3, 80],
      ['Hi-hat', 11, 7, 2, -3, 81],
    ],
    18,
    15,
    66,
    0.65,
    37,
  ),
  'Star map': beat(
    53,
    58,
    [
      ['Sonar', 19, 3, 0, -12, 72],
      ['Glass', 23, 4, 9, -5, 60],
      ['Water tap', 31, 7, 16, 0, 64],
    ],
    9,
    35,
    97,
    1.75,
  ),
  'Tidal step': beat(
    96,
    70,
    [
      ['Kick', 16, 3, 0, 0, 92],
      ['Talking drum', 12, 5, 6, 2, 73],
      ['Water tap', 9, 4, 1, -7, 84],
    ],
    22,
    14,
    46,
    0.85,
  ),
  'Signal box': beat(
    128,
    58,
    [
      ['Rim', 5, 2, 0, 7, 73],
      ['Glass', 8, 3, 3, 12, 71],
      ['Hi-hat', 32, 11, 1, 3, 69],
    ],
    0,
    0,
    93,
    0.45,
  ),
}
