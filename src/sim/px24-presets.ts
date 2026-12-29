import { initialPattern, steps, type Lane, type Pattern } from '@waterfallsim/studio/scene/px24'

/** A program owns both shapes and their timing. Transport and mutes
 * stay under the player's control while comparing programs. */
export type Program = Pick<Pattern, 'division' | 'swing' | 'lanes'>
export interface PX24Preset extends Program { name: string; description: string }

function loop(key: Lane['key'], low: number, high: number, glide: number, cycle: number[]): Lane {
  return { key, low, high, glide, length: cycle.length, muted: false,
    values: Array.from({ length: steps }, (_, i) => cycle[i % cycle.length]!) }
}

export const px24Presets: readonly PX24Preset[] = [
  { ...initialPattern(), name: 'Cascade', description: 'Low roar pulses under a 24-step mist sweep.' },
  {
    name: 'Long Swell', description: 'Fine spray swells as the light rises and falls.', division: 1, swing: 0,
    lanes: [
      loop('audioSpray', 10, 48, 100, [85, 68, 38, 18, 6, 12, 30, 60, 75, 94]),
      loop('bloom', 32, 86, 100, [90, 60, 25, 10, 15, 36, 65, 88]),
    ],
  },
  {
    name: 'Seven Falls', description: 'Seven spray accents slip past a five-step mist loop.', division: 2, swing: 0,
    lanes: [
      loop('audioSpray', 8, 52, 6, [15, 80, 32, 95, 20, 55, 35]),
      loop('mist', 30, 96, 100, [18, 54, 95, 71, 40]),
    ],
  },
  {
    name: 'Glass Rain', description: 'Quick spray accents send the falls to Return A.', division: 4, swing: 26,
    lanes: [
      loop('audioSpray', 6, 55, 0, [95, 5, 15, 58, 8, 85, 20, 38, 72, 20, 19, 94, 34, 6, 60, 14]),
      loop('audioMixFallsTapeA', -34, -10, 45, [12, 28, 62, 96, 52, 30]),
    ],
  },
  {
    name: 'Prism Drift', description: 'Hue and chroma drift together with sound untouched.', division: 1, swing: 0,
    lanes: [
      loop('vtHue', -48, 48, 100, [10, 24, 42, 62, 79, 92, 98, 88, 67, 54, 36, 22, 9, 3]),
      loop('vtChroma', 56, 144, 100, [90, 64, 51, 22, 4, 16, 36, 60, 78, 96]),
    ],
  },
  {
    name: 'Tape Bloom', description: 'The falls feed Return A as the picture trails behind.', division: 2, swing: 14,
    lanes: [
      loop('audioMixFallsTapeA', -29, -6, 30, [12, 18, 80, 45, 5, 63, 26, 35, 92, 16, 25, 40]),
      loop('vtFeedback', 8, 60, 100, [4, 18, 46, 76, 97, 72, 54, 28]),
    ],
  },
  {
    name: 'Shale Steps', description: 'Climbing tiles over a triplet pulse of water.', division: 3, swing: 0,
    lanes: [
      loop('audioRoar', 18, 65, 12, [90, 22, 18, 66, 28, 5, 78, 12, 38, 62, 5, 36]),
      loop('vtMosaic', 0, 42, 100, [0, 10, 24, 40, 62, 84, 100, 88, 74, 46, 30, 10]),
    ],
  },
  {
    name: 'Night Fog', description: 'Soften the high end of the falls as the fog rolls in.', division: 1, swing: 0,
    lanes: [
      loop('audioToneFallsHigh', -8, -1, 100, [4, 10, 25, 56, 87, 96, 73, 48, 20]),
      loop('mist', 50, 160, 100, [25, 38, 61, 76, 93, 100, 86, 61, 45, 35, 22, 12, 5, 12]),
    ],
  },
]

export function matchesProgram(p: Pattern, program: Program) {
  return p.division === program.division && p.swing === program.swing && p.lanes.every((lane, i) => {
    const ref = program.lanes[i]!
    return !lane.unassigned && !!lane.layered === !!ref.layered && lane.key === ref.key && lane.low === ref.low && lane.high === ref.high && lane.glide === ref.glide &&
      lane.length === ref.length && lane.values.every((v, j) => v === ref.values[j])
  })
}

export function loadProgram(p: Pattern, program: Program): Pattern {
  const copy = (i: 0 | 1): Lane => {
    const lane = program.lanes[i]
    return { ...lane, values: [...lane.values], muted: lane.unassigned || p.lanes[i].muted }
  }
  return { ...p, division: program.division, swing: program.swing, lanes: [copy(0), copy(1)] }
}
