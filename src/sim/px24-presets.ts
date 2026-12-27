import { initialPattern, steps, type Lane, type Pattern } from './px24'

/** A program owns the four shapes and their timing. Transport and mutes
 * stay under the player's control while comparing programs. */
export type Program = Pick<Pattern, 'division' | 'swing' | 'lanes'>
export interface PX24Preset extends Program { name: string; description: string }

function loop(key: Lane['key'], low: number, high: number, glide: number, cycle: number[]): Lane {
  return { key, low, high, glide, length: cycle.length, muted: false,
    values: Array.from({ length: steps }, (_, i) => cycle[i % cycle.length]!) }
}

export const px24Presets: readonly PX24Preset[] = [
  { ...initialPattern(), name: 'Cascade', description: 'Roar and spray drive two long mist and bloom loops.' },
  {
    name: 'Long Swell', description: 'Slow, overlapping waves of roar, spray, mist and light.', division: 1, swing: 0,
    lanes: [
      loop('audioRoar', 22, 68, 100, [8, 15, 28, 50, 74, 90, 100, 92, 78, 58, 32, 18]),
      loop('audioSpray', 10, 48, 100, [85, 68, 38, 18, 6, 12, 30, 60, 75, 94]),
      loop('mist', 16, 125, 100, [0, 7, 19, 38, 58, 76, 90, 98, 100, 96, 86, 72, 55, 35, 18, 6]),
      loop('bloom', 32, 86, 100, [90, 60, 25, 10, 15, 36, 65, 88]),
    ],
  },
  {
    name: 'Seven Falls', description: 'Seven spray accents slip past a five-step mist loop.', division: 2, swing: 0,
    lanes: [
      loop('audioRoar', 20, 75, 22, [92, 25, 46, 18, 85, 38, 20, 60]),
      loop('audioSpray', 8, 52, 6, [15, 80, 32, 95, 20, 55, 35]),
      loop('mist', 30, 96, 100, [18, 54, 95, 71, 40]),
      loop('bloom', 22, 70, 100, [78, 65, 32, 15, 27, 45, 66, 85, 92]),
    ],
  },
  {
    name: 'Glass Rain', description: 'Quick spray and dotted echoes over a soft glow.', division: 4, swing: 26,
    lanes: [
      loop('audioSpray', 6, 55, 0, [95, 5, 15, 58, 8, 85, 20, 38, 72, 20, 19, 94, 34, 6, 60, 14]),
      loop('audioEcho', 4, 32, 45, [12, 28, 62, 96, 52, 30]),
      loop('bloom', 40, 86, 100, [35, 54, 74, 83, 60, 48, 29, 18]),
      loop('vtChroma', 86, 126, 100, [8, 18, 40, 75, 98, 83, 62, 40, 30, 12]),
    ],
  },
  {
    name: 'Prism Drift', description: 'All four lanes shape color, mist and light. Audio stays untouched.', division: 1, swing: 0,
    lanes: [
      loop('vtHue', -48, 48, 100, [10, 24, 42, 62, 79, 92, 98, 88, 67, 54, 36, 22, 9, 3]),
      loop('vtChroma', 56, 144, 100, [90, 64, 51, 22, 4, 16, 36, 60, 78, 96]),
      loop('mist', 26, 90, 100, [35, 12, 0, 7, 32, 60, 84, 98, 90, 80, 68, 46]),
      loop('bloom', 15, 74, 100, [75, 45, 25, 16, 33, 82, 94]),
    ],
  },
  {
    name: 'Tape Bloom', description: 'A closing filter and echo leave soft trails in the picture.', division: 2, swing: 14,
    lanes: [
      loop('audioCutoff', 650, 8200, 85, [95, 74, 51, 33, 16, 10, 35, 63]),
      loop('audioEcho', 3, 42, 30, [12, 18, 80, 45, 5, 63, 26, 35, 92, 16, 25, 40]),
      loop('vtFeedback', 8, 60, 100, [4, 18, 46, 76, 97, 72, 54, 28]),
      loop('bloom', 20, 95, 100, [68, 52, 21, 16, 35, 78, 91, 80, 66, 58, 37, 28, 48]),
    ],
  },
  {
    name: 'Shale Steps', description: 'Climbing tiles and a fast triplet pulse of water.', division: 3, swing: 0,
    lanes: [
      loop('audioRoar', 18, 65, 12, [90, 22, 18, 66, 28, 5, 78, 12, 38, 62, 5, 36]),
      loop('audioSpray', 8, 42, 0, [0, 12, 78, 5, 35, 92]),
      loop('vtMosaic', 0, 42, 100, [0, 10, 24, 40, 62, 84, 100, 88, 74, 46, 30, 10]),
      loop('vtChroma', 76, 114, 100, [90, 75, 40, 18, 28, 62]),
    ],
  },
  {
    name: 'Night Fog', description: 'A muted tone and slow changes in fog and exposure.', division: 1, swing: 0,
    lanes: [
      loop('audioCutoff', 420, 3400, 100, [4, 10, 25, 56, 87, 96, 73, 48, 20]),
      loop('audioRoar', 10, 42, 95, [72, 49, 18, 12, 35, 74, 81]),
      loop('mist', 50, 160, 100, [25, 38, 61, 76, 93, 100, 86, 61, 45, 35, 22, 12, 5, 12]),
      loop('exposure', -1.2, -.25, 100, [95, 70, 55, 38, 20, 9, 3, 10, 32, 52, 74, 88]),
    ],
  },
]

export function matchesProgram(p: Pattern, program: Program) {
  return p.division === program.division && p.swing === program.swing && p.lanes.every((lane, i) => {
    const ref = program.lanes[i]!
    return lane.key === ref.key && lane.low === ref.low && lane.high === ref.high && lane.glide === ref.glide &&
      lane.length === ref.length && lane.values.every((v, j) => v === ref.values[j])
  })
}

export function loadProgram(p: Pattern, program: Program): Pattern {
  return { ...p, division: program.division, swing: program.swing,
    lanes: program.lanes.map((lane, i) => ({ ...lane, values: [...lane.values], muted: p.lanes[i]!.muted })) }
}
