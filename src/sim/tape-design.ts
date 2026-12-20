import { toneFields, toneInitial, toneKeys, type ToneField } from './strip-eq'
import { defineDials } from './dials'

export const tapeReturns = ['TapeA', 'TapeB'] as const
export type TapeReturn = (typeof tapeReturns)[number]
export type TapeId = 'Tape' | TapeReturn
export const tapeIds = ['Tape', ...tapeReturns] as const
export const tapeNames = { Tape: 'Master tape', TapeA: 'Tape return A', TapeB: 'Tape return B' }
export const tapeSpeeds = [1.875, 3.75, 7.5, 15, 30] as const

// All three paths share this calibration. The insert has a dry blend.
// Each auxiliary is entirely wet and has its own fader and room send.
const head = {
  Speed: [
    15,
    'Speed',
    1.875,
    30,
    0.125,
    'IPS',
    'Tape speed in inches per second. Slower speeds soften treble and lower the bass resonance. The music stays in tune.',
  ],
  TubePre: [
    3,
    'Tube pre',
    0,
    24,
    0.1,
    'dB',
    'Drive the input valve before recording. Adds even harmonics to the signal reaching the tape. Zero bypasses the valve.',
  ],
  Saturation: [
    28,
    'Saturation',
    0,
    100,
    0.1,
    '%',
    'Round loud transients with magnetic saturation. Push higher for distortion. Zero keeps the recording stage linear.',
  ],
  Bias: [
    0,
    'Bias',
    -100,
    100,
    0.1,
    '%',
    'Lower bias for grain and brighter edges. Higher bias softens the top end and cleans up low levels.',
  ],
  Bump: [
    1.4,
    'Head bump',
    0,
    6,
    0.1,
    'dB',
    'Boost the bass around the playback head’s resonance. Speed moves the center frequency.',
  ],
  TubePost: [
    2,
    'Tube post',
    0,
    24,
    0.1,
    'dB',
    'Drive the output valve after playback and hiss. Both valves compensate for gain. Use Trim to match level.',
  ],
  Wow: [
    8,
    'Wow',
    0,
    100,
    0.1,
    '%',
    'Bend pitch slowly with a slightly eccentric reel. Both channels follow the same motion.',
  ],
  Flutter: [
    6,
    'Flutter',
    0,
    100,
    0.1,
    '%',
    'Add fast pitch tremors. Higher tape speeds increase the rate of flutter.',
  ],
  Warble: [
    0,
    'Warble',
    0,
    100,
    0.1,
    '%',
    'Add uneven pitch drift as the tape slips and catches. Try it on a sustained chord.',
  ],
  Wear: [
    0,
    'Wear',
    0,
    100,
    0.1,
    '%',
    'Simulate worn patches of oxide with intermittent, softened drops in level and treble.',
  ],
  Hiss: [
    0,
    'Hiss',
    0,
    100,
    0.1,
    '%',
    'Add independent filtered noise in each ear. It fades out when the source goes quiet.',
  ],
  Trim: [
    0,
    'Trim',
    -24,
    6,
    0.1,
    'dB',
    'Adjust the processed signal after the output valve. Match its level before comparing with bypass.',
  ],
} as const

const insert = {
  ...head,
  Mix: [
    100,
    'Mix',
    0,
    100,
    0.1,
    '%',
    'Blend the tape into the full mix before Output EQ. Zero leaves the direct signal untouched.',
  ],
  Bypass: [
    1,
    'Bypass',
    0,
    1,
    1,
    '',
    'Set to 1 to hear the full mix without the master tape. The two tape returns keep their own settings.',
  ],
} as const
const returnEQ = {} as Record<ToneField, Sheet[string]>
for (const key of toneKeys) returnEQ[key] = [toneInitial[key], ...toneFields[key]]
const aux = {
  ...head,
  ...returnEQ,
  Level: [
    -9,
    'Level',
    -60,
    6,
    0.1,
    'dB',
    'Mix this wet return into the master. At −60 dB its direct and room paths are silent.',
  ],
  Pan: [
    0,
    'Pan',
    -100,
    100,
    1,
    '%',
    'Move the whole tape return across the stereo field. Its room send follows the same pan.',
  ],
  Room: [
    -60,
    'Room send',
    -60,
    6,
    0.1,
    'dB',
    'Send the processed return to reverb after its level and pan. Raise Reverb mix to hear the room.',
  ],
  Mute: [
    0,
    'Mute',
    0,
    1,
    1,
    '',
    'Silence this tape return and its room send while keeping every source send. Mute overrides solo.',
  ],
  Solo: [
    0,
    'Solo',
    0,
    1,
    1,
    '',
    'Hear only soloed tape returns and their room reflections. Channel mutes and solos still choose which sources feed them.',
  ],
} as const

type Sheet = Parameters<typeof defineDials>[0]
function bank<T extends TapeId, D extends Sheet>(id: T, dials: D) {
  const result: Sheet = {}
  for (const [key, [value, label, ...rest]] of Object.entries(dials)) {
    result['audio' + id + key] = [value, tapeNames[id] + ' · ' + label, ...rest]
  }
  return result as Record<`audio${T}${keyof D & string}`, Sheet[string]>
}
export const tape = defineDials({
  ...bank('Tape', insert),
  ...bank('TapeA', aux),
  ...bank('TapeB', aux),
})
export type TapeDesign = typeof tape.defaults
export type TapeKey = keyof TapeDesign
export type TapeHead = Record<keyof typeof head, number>
export const headDials = defineDials(head)
export const headKeys = Object.keys(head) as (keyof TapeHead)[]
export const tapeKeys = Object.keys(tape.defaults) as TapeKey[]
export const tapeKey = <T extends TapeId, K extends keyof TapeHead>(id: T, key: K) =>
  `audio${id}${key}` as const
export const auxKey = <T extends TapeReturn, K extends keyof typeof aux>(id: T, key: K) =>
  `audio${id}${key}` as const

export function tapeLane(key: string): TapeId | undefined {
  if (!Object.hasOwn(tape.defaults, key)) return
  // Bias, Bypass and Bump share their first letter with return B.
  if (Object.hasOwn(insert, key.slice('audioTape'.length))) return 'Tape'
  return key.startsWith('audioTapeA') ? 'TapeA' : 'TapeB'
}

export function resetTape(id: TapeId) {
  const patch: Partial<TapeDesign> = {}
  for (const key of tapeKeys) if (tapeLane(key) === id) patch[key] = tape.defaults[key]
  return patch
}

export const tapePresets = [
  {
    name: 'Master · 30',
    description: 'Keep the air and catch just the sharpest peaks. A quiet, steady mastering pass.',
    patch: { Speed: 30, TubePre: 1, TubePost: 1.2, Saturation: 22, Bump: 0.7, Wow: 2, Flutter: 2 },
  },
  {
    name: 'Studio · 15',
    description: 'A rounded bottom end and a little valve warmth for a broad stereo mix.',
    patch: { TubePre: 6, TubePost: 4, Saturation: 38, Bump: 2.1, Bias: 8, Wow: 9, Flutter: 7 },
  },
  {
    name: 'Drum crush',
    description: 'Drive short hits into saturation. Try a parallel send from Drums or Rings.',
    patch: { TubePre: 13, Saturation: 81, TubePost: 8, Bump: 3, Bias: -23, Wow: 0, Flutter: 0, Trim: 1.8 },
  },
  {
    name: 'Slow dub',
    description: 'Low head resonance and a wandering echo of the original. Send Bells or Synth and add room.',
    patch: {
      Speed: 7.5,
      TubePre: 9,
      TubePost: 10,
      Saturation: 58,
      Bump: 3.8,
      Bias: 18,
      Wow: 35,
      Flutter: 16,
      Warble: 32,
      Wear: 12,
      Hiss: 20,
    },
  },
  {
    name: 'Sun faded',
    description: 'Dull highs, pitch dips and patches of worn oxide for a distant field recording.',
    patch: {
      Speed: 3.75,
      TubePre: 7,
      TubePost: 8,
      Saturation: 52,
      Bump: 1.2,
      Bias: 32,
      Wow: 45,
      Flutter: 33,
      Warble: 56,
      Wear: 59,
      Hiss: 47,
    },
  },
  {
    name: 'Pocket tape',
    description: 'Narrow, ragged and noisy at 1⅞ IPS. A strong effect for a quiet return.',
    patch: {
      Speed: 1.875,
      TubePre: 15,
      TubePost: 12,
      Saturation: 70,
      Bias: -46,
      Bump: 0.4,
      Wow: 58,
      Flutter: 68,
      Warble: 73,
      Wear: 80,
      Hiss: 68,
    },
  },
] satisfies { name: string; description: string; patch: Partial<TapeHead> }[]

export function tapePatch(id: TapeId, values: Partial<TapeHead>) {
  const patch: Partial<TapeDesign> = {}
  for (const key of headKeys) patch[tapeKey(id, key)] = values[key] ?? headDials.defaults[key]
  if (id === 'Tape') {
    patch.audioTapeMix = 100
    patch.audioTapeBypass = 0
  }
  return patch
}
