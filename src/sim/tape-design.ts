import { cassetteDials, cassettePresets } from '@waterfallsim/studio/scene/cassette-design'
import { serviceDials } from '@waterfallsim/studio/scene/tape-service-design'
import { tapeSaturation, tapeBias, tapeStock } from '@waterfallsim/studio/scene/coating-design'
import { machine } from '@waterfallsim/studio/scene/hardware'
import { toneFields, toneInitial, toneKeys, type ToneField } from '@waterfallsim/studio/scene/strip-eq'
import { valveBias, valveSag } from '@waterfallsim/studio/scene/valve-design'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const tapeReturns = ['TapeA', 'TapeB'] as const
export type TapeReturn = (typeof tapeReturns)[number]
export type TapeId = 'Tape' | TapeReturn
export const tapeIds = ['Tape', ...tapeReturns] as const
export const tapeNames = { Tape: 'Master tape', TapeA: 'Return A', TapeB: 'Return B' }
export const tapeSpeeds = [1.875, 3.75, 7.5, 15, 30] as const

// All three paths share this calibration. The insert has a dry blend.
// Each auxiliary is entirely wet and has its own level and pan.
export const tapeStation = {
  RecordValve: [0, 'Record valve', 0, 2, 1, '',
    'Choose the circuit before the record head. Original keeps the old tube curve. Raise Tube pre above zero to hear it.'],
  PlayValve: [0, 'Playback valve', 0, 2, 1, '',
    'Choose the circuit after the playback head. Original keeps the old tube curve. Raise Tube post above zero to hear it.'],
  ValveBias: valveBias,
  ValveSag: valveSag,
  Stock: tapeStock,
} as const
export { tapeStocks } from '@waterfallsim/studio/scene/coating-design'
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
  Saturation: tapeSaturation,
  Bias: tapeBias,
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
  ...tapeStation,
  ...serviceDials,
  Machine: machine('audioTapeMachine', 'Recorder', 'Select the record head, coating response and playback electronics. PCM-R500 replaces the analog path with a digital converter.'),
  Digital: [0, 'DAT clock', 0, 2, 1, '', 'Choose the digital recording rate for PCM-R500. The 32 kHz mode uses a companded word.'],
  ...cassetteDials,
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
    'Blend the tape into the full mix at its position in the Master chain. Zero leaves the direct signal untouched.',
  ],
  Bypass: [
    1,
    'Bypass',
    0,
    1,
    1,
    '',
    'Set to 1 to hear the full mix without the master tape. The two returns keep their own settings.',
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
    'Mix this wet return into the master. At −60 dB this return is silent.',
  ],
  Pan: [
    0,
    'Pan',
    -100,
    100,
    1,
    '%',
    'Move the whole return across the stereo field.',
  ],
  Mute: [
    0,
    'Mute',
    0,
    1,
    1,
    '',
    'Silence this return while keeping every source send. Mute overrides solo.',
  ],
  Solo: [
    0,
    'Solo',
    0,
    1,
    1,
    '',
    'Hear only soloed returns. Channel mutes and solos still choose which sources feed them.',
  ],
} as const

type Sheet = Parameters<typeof defineDials>[0]
function bank<T extends TapeId, D extends Sheet>(id: T, dials: D) {
  const result: Sheet = {}
  for (const [key, [value, label, ...rest]] of Object.entries(dials)) {
    const initial = id === 'TapeB' && key === 'Level' ? -6.1 : value
    result['audio' + id + key] = [initial, tapeNames[id] + ' · ' + label, ...rest]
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
export const tapeHeadDials = head
export const headDials = defineDials(head)
export const headKeys = Object.keys(head) as (keyof TapeHead)[]
// Group remains editable, routable and serializable on the console.
// Only signal parameters cross the audio or analysis worker boundary.
export const tapeSignalKeys = headKeys.filter(key => key !== 'Group')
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
    description: 'Low head resonance and a wandering echo of the original. Send Bells or Synth and raise the return.',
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
  {
    name: 'Valve reel',
    description: '15 IPS. Push the record grid into a ferric coating, then replay through a higher-headroom valve.',
    patch: { Speed: 15, RecordValve: 1, PlayValve: 2, TubePre: 14, TubePost: 9, Stock: 1, Saturation: 46, ValveSag: 65, Bump: 1.8 },
  },
  {
    name: 'Headroom',
    description: '30 IPS. Keep crisp attacks on high-output tape and warm the return through a 12AU7.',
    patch: { Speed: 30, RecordValve: 2, PlayValve: 2, TubePre: 7, TubePost: 13, Stock: 2, Saturation: 33, ValveBias: 125, ValveSag: 22, Bump: .8 },
  },
  {
    name: '911 · 15',
    description: '15 IPS, NAB, 320 nWb/m at 0 VU. Data-sheet alignment with independent noise.',
    patch: { Quality: 1, Profile: 2, RecEQ: 4, Noise: 1, Saturation: 50, TubePre: 0, TubePost: 0,
      Bump: 0, Wow: 0, Flutter: 0, Hiss: 18.5 },
  },
  {
    name: 'Skewed cassette',
    description: 'Slow tape, narrow tracks and a tilted head. Check mono to hear the loss.',
    patch: { Profile: 1, Stock: 1, Speed: 1.875, Noise: 1, Width: .6, ReadGap: 1.5, WriteGap: 3,
      Thickness: 4, Azimuth: 12, Hiss: 34, Asperity: 50, Leak: 28, Flutter: 21, Encode: 3, Decode: 6 },
  },
  {
    name: 'Reel crossing',
    description: 'Throw the second reel through zero. Reverse phase makes the two paths cancel at the crossing.',
    patch: { Flange: 2, Invert: 1, Range: 4, Sweep: 3, Quality: 1, Noise: 1, Stock: 2, Wow: 0, Flutter: 0 },
  },
  ...([
    ['A800 · Weight', 15, 32, 2.4, 2, 7, 6],
    ['A80 · Round', 15, 24, 1.8, 1, 8, 5],
    ['ATR-102 · Print', 30, 17, .8, 2, 3, 2],
    ['38 · Eight track', 15, 37, 1.4, 1, 13, 11],
    ['424 · Cassette', 3.75, 46, 1.8, 1, 23, 15],
    ['PCM-R500 · DAT', 15, 0, 0, 0, 0, 0],
  ] as const).map(([name, Speed, Saturation, Bump, Stock, Wow, Flutter], i) => ({
    name, description: 'Load the transport, recording curve and playback head together.',
    patch: { Machine: i + 1, Speed, Saturation, Bump, Stock, Wow, Flutter, TubePre: 0, TubePost: 0, Warble: 0, Wear: 0, Hiss: 0 },
  })),
  ...cassettePresets,
] satisfies { name: string; description: string; patch: Partial<TapeHead> }[]

export function tapePatch(id: TapeId, values: Partial<TapeHead>) {
  const patch: Partial<TapeDesign> = {}
  for (const key of headKeys) {
    // A program changes the deck, not its membership in a linked group.
    if (key !== 'Group' || values.Group !== undefined) patch[tapeKey(id, key)] = values[key] ?? headDials.defaults[key]
  }
  if (id === 'Tape') {
    patch.audioTapeMix = 100
    patch.audioTapeBypass = 0
  }
  return patch
}
