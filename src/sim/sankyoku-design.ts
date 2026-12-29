import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const players = ['Koto', 'Shamisen', 'Flute', 'Drum'] as const
export type Player = (typeof players)[number]
export const playerName = {
  Koto: 'Koto', Shamisen: 'Shamisen', Flute: 'Shakuhachi', Drum: 'Shime-daiko',
} as const

// All four tracks divide the *same* cycle. A decimal offset is measured in
// that player's own pulses, so both rotation and sub-pulse delays are exact.
const rhythm = {
  Pulses: [0, 23, 1, '', 'Divide the cycle evenly. Zero stops this pattern. You can still play koto strings by hand.'],
  Rests: [0, 23, 1, '', 'Distribute silent slots among the pulses. Resting every pulse silences the pattern.'],
  Accents: [0, 23, 1, '', 'Emphasize this many attacks, evenly spaced among the notes left after Rests.'],
  Offset: [-12, 12, 0.01, '', 'Move the part by its own pulses. Try 1 to shift the accents or 0.5 to play halfway between pulses.'],
  Mix: [0, 100, 1, '%', 'Balance this voice within Sankyoku. Zero silences its pattern and any hand-played notes.'],
} as const
type LaneField = keyof typeof rhythm
type LaneKey = `audioSankyoku${Player}${LaneField}`
export const partKey = <T extends Player, F extends LaneField>(id: T, field: F) => `audioSankyoku${id}${field}` as const

type Defaults = readonly [pulses: number, rests: number, accents: number, offset: number, mix: number]
const initial: Record<Player, Defaults> = {
  Koto: [7, 0, 2, 0, 86], Shamisen: [5, 0, 2, 0, 66],
  Flute: [3, 0, 1, 0, 56], Drum: [0, 0, 3, 0, 48],
}
type Dial = readonly [number, string, number, number, number, string, string]
const lanes = {} as Record<LaneKey, Dial>
for (const id of players) {
  const [Pulses, Rests, Accents, Offset, Mix] = initial[id]
  const values = { Pulses, Rests, Accents, Offset, Mix }
  for (const field of Object.keys(rhythm) as LaneField[]) {
    lanes[partKey(id, field)] = [values[field], `${playerName[id]} · ${field}`, ...rhythm[field]]
  }
}

export const tunings = ['Hira-jōshi', 'Kumoi', 'Open fifths', 'Minor pentatonic'] as const

export const sankyoku = defineDials({
  audioSankyoku: [0, 'Sankyoku level', 0, 100, 1, '%',
    'Raise Level while audio plays to hear this ensemble on its own mixer strip. Presets keep this level.'],
  audioSankyokuCycle: [8, 'Sankyoku cycle', 2, 16, 1, 'beats',
    'Choose how many quarter notes the players share before the pattern begins again at Audio tempo.'],
  ...lanes,
  audioSankyokuTuning: [0, 'Sankyoku tuning', 0, tunings.length - 1, 1, '',
    'Retune all thirteen bridges and the other melodic voices around Root pitch. These five-note scales use equal-tempered intervals.'],
  audioSankyokuSeed: [37, 'Sankyoku seed', 1, 999, 1, '',
    'Choose a repeatable contour for the players to share. The rhythm stays in place.'],
  audioSankyokuRange: [9, 'Sankyoku range', 0, 11, 1, '',
    'Set how many scale steps the melody can climb. Zero holds the root. The hand-played koto keeps all thirteen strings.'],
  audioSankyokuEvolve: [54, 'Sankyoku variation', 0, 100, 1, '%',
    'Vary the melodic contour between cycles. At zero the same pitches return each time.'],
  audioSankyokuMa: [0, 'Sankyoku ma', 0, 75, 1, '%',
    'Leave the last part of every cycle free of new attacks. Let ringing strings fade naturally in that space.'],
  audioSankyokuHuman: [26, 'Sankyoku humanize', 0, 100, 1, '%',
    'Vary touch and let individual attacks fall slightly behind their pulse. Zero keeps the shared swing exact.'],
  audioSankyokuTurn: [0, 'Sankyoku phase drift', -50, 50, 1, '%',
    'Shift each new cycle by a fraction of one pulse. Koto stays fixed. Shamisen and drum move against the flute.'],
  audioSankyokuWidth: [64, 'Sankyoku width', 0, 100, 1, '%',
    'Spread the players across the stereo field. Zero centers every player.'],
  audioSankyokuPress: [35, 'Koto pressure', 0, 100, 1, '%',
    'Bend a plucked string upward and back with the left hand. Accents bend further.'],
  audioSankyokuRing: [1.65, 'Koto ring', 0.18, 3, 0.01, 's',
    'Set the ringing time after a pluck. Upper harmonics fade fastest.'],
  audioSankyokuSawari: [58, 'Shamisen sawari', 0, 100, 1, '%',
    'Bring out the buzzing contact of the lowest string. Higher notes excite it more lightly.'],
  audioSankyokuBachi: [51, 'Shamisen bachi', 0, 100, 1, '%',
    'Sharpen the plectrum strike against the skin and expose brighter harmonics.'],
  audioSankyokuAir: [47, 'Shakuhachi air', 0, 100, 1, '%',
    'Blend breath noise with the pitched bamboo tone. More air brings out the first rush over the blowing edge.'],
  audioSankyokuYuri: [46, 'Shakuhachi vibrato', 0, 100, 1, '%',
    'Deepen the pitch vibrato after the flute settles into a note. Long pulses give it time to develop.'],
  audioSankyokuTension: [45, 'Shime-daiko tension', 0, 100, 1, '%',
    'Tighten the drumheads to raise the pitch of each strike. Raise Shime-daiko pulses to add the optional drum.'],
  audioSankyokuRim: [32, 'Shime-daiko rim', 0, 100, 1, '%',
    'Move the beater toward the edge for a sharp wooden crack. Accents still bring out the centre of the skin.'],
})
export type Sankyoku = typeof sankyoku.defaults
const { audioSankyoku: _level, ...tone } = sankyoku.defaults
type Patch = typeof tone

// Recipes set every voice and pattern control. They never touch the global
// tempo, tuning reference, swing, audio permission, strip or source gain.
function program(
  name: string, description: string, group: string,
  cycle: number, [k, s, f, d]: [number, number, number, number], changes: Partial<Patch>,
) {
  return { name, description, group, patch: {
    ...tone, audioSankyokuCycle: cycle, audioSankyokuKotoPulses: k, audioSankyokuShamisenPulses: s,
    audioSankyokuFlutePulses: f, audioSankyokuDrumPulses: d, ...changes,
  } }
}
const trio = 'Chamber trio', small = 'Solo & duet', phase = 'Shifting pulses', drum = 'With shime-daiko'
export const sankyokuPresets = [
  program('Moon on water', 'Seven koto plucks, five shamisen strokes and three flute breaths in eight beats.',
    trio, 8, [7, 5, 3, 0], {}),
  program('Plum at dusk', 'The flute answers two interlocking parts, leaving room for the final string to ring.',
    trio, 12, [9, 6, 4, 0], {
      audioSankyokuSeed: 21, audioSankyokuTuning: 1, audioSankyokuKotoRests: 2,
      audioSankyokuShamisenOffset: 0.5, audioSankyokuFluteOffset: 0.5, audioSankyokuPress: 55,
      audioSankyokuRange: 7, audioSankyokuMa: 16, audioSankyokuRing: 2.2,
    }),
  program('Silk fan', 'A low, unhurried trio with a repeating shamisen lead and gentle accents.',
    trio, 10, [4, 7, 2, 0], {
      audioSankyokuSeed: 76, audioSankyokuKotoMix: 62, audioSankyokuShamisenMix: 85,
      audioSankyokuSawari: 23, audioSankyokuBachi: 29, audioSankyokuRange: 6, audioSankyokuEvolve: 12,
      audioSankyokuKotoOffset: 0.75, audioSankyokuFluteOffset: 0.25, audioSankyokuAir: 61,
    }),
  program('Herons', 'Nine ripples against four, over a rising breath of bamboo.',
    trio, 6, [9, 4, 1, 0], {
      audioSankyokuTuning: 2, audioSankyokuSeed: 82, audioSankyokuKotoAccents: 3,
      audioSankyokuKotoRests: 1, audioSankyokuShamisenOffset: -0.25, audioSankyokuYuri: 68,
      audioSankyokuAir: 26, audioSankyokuWidth: 93, audioSankyokuPress: 18,
    }),
  program('By hand', 'Rest all four patterns. Tap a string or sweep across the koto.',
    small, 8, [0, 0, 0, 0], { audioSankyokuRing: 2.54, audioSankyokuPress: 23, audioSankyokuKotoMix: 96 }),
  program('Winter reed', 'Solo shakuhachi with spacious phrasing and a pronounced vibrato.',
    small, 13, [0, 0, 5, 0], {
      audioSankyokuFluteMix: 84, audioSankyokuFluteRests: 1, audioSankyokuFluteAccents: 2,
      audioSankyokuMa: 21, audioSankyokuAir: 74, audioSankyokuYuri: 79,
      audioSankyokuRange: 5, audioSankyokuSeed: 90, audioSankyokuHuman: 61,
    }),
  program('Bridge of rain', 'One koto, thirteen pulses and an answering shimmer of high notes.',
    small, 8, [13, 0, 0, 0], {
      audioSankyokuKotoRests: 3, audioSankyokuKotoAccents: 4, audioSankyokuRange: 11,
      audioSankyokuSeed: 216, audioSankyokuPress: 62, audioSankyokuRing: 2.36, audioSankyokuEvolve: 81,
    }),
  program('Paper lanterns', 'A clear koto line against terse, low shamisen replies.',
    small, 5, [5, 8, 0, 0], {
      audioSankyokuSeed: 181, audioSankyokuTuning: 3, audioSankyokuShamisenRests: 3,
      audioSankyokuShamisenOffset: 1.5, audioSankyokuBachi: 76, audioSankyokuSawari: 74,
      audioSankyokuRing: 1.16, audioSankyokuMa: 9, audioSankyokuHuman: 9,
    }),
  program('Still pond', 'The same five plucks return as two other parts move through them.',
    phase, 8, [5, 5, 5, 0], {
      audioSankyokuSeed: 31, audioSankyokuRange: 5, audioSankyokuTurn: 13, audioSankyokuEvolve: 0,
      audioSankyokuFluteOffset: 0.5, audioSankyokuFluteRests: 2, audioSankyokuHuman: 0,
      audioSankyokuKotoAccents: 1, audioSankyokuShamisenAccents: 1, audioSankyokuPress: 6,
    }),
  program('Falling leaves', 'Rotating accents in an eleven-beat cycle with a quiet ending.',
    phase, 11, [17, 11, 7, 0], {
      audioSankyokuKotoRests: 4, audioSankyokuKotoAccents: 5, audioSankyokuShamisenRests: 3,
      audioSankyokuShamisenAccents: 3, audioSankyokuFluteRests: 3, audioSankyokuTurn: -17,
      audioSankyokuMa: 12, audioSankyokuTuning: 1, audioSankyokuSeed: 19, audioSankyokuEvolve: 86,
    }),
  program('Crossing tides', 'A fixed 3 against 5 against 7 against 11. Each attack lands precisely on its pulse.',
    drum, 8, [3, 5, 7, 11], {
      audioSankyokuSeed: 73, audioSankyokuTension: 62, audioSankyokuRim: 49,
      audioSankyokuHuman: 0, audioSankyokuKotoAccents: 1, audioSankyokuFluteAccents: 2,
      audioSankyokuFluteMix: 49, audioSankyokuKotoMix: 92, audioSankyokuDrumMix: 59,
    }),
  program('River festival', 'Drum and shamisen lead with a sharp snap and rolling gaps in the drum line.',
    drum, 6, [7, 12, 3, 16], {
      audioSankyokuTuning: 2, audioSankyokuDrumMix: 76, audioSankyokuShamisenMix: 81,
      audioSankyokuDrumRests: 5, audioSankyokuDrumAccents: 5, audioSankyokuShamisenRests: 3,
      audioSankyokuShamisenOffset: 0.25, audioSankyokuRing: 0.72, audioSankyokuBachi: 81,
      audioSankyokuSawari: 69, audioSankyokuTension: 38, audioSankyokuRim: 71, audioSankyokuSeed: 315,
    }),
  program('Passing clouds', 'Four prime divisions unfold across sixteen beats with shifting wood and skin accents.',
    drum, 16, [23, 13, 5, 19], {
      audioSankyokuSeed: 498, audioSankyokuRange: 11, audioSankyokuKotoAccents: 7,
      audioSankyokuDrumRests: 8, audioSankyokuDrumMix: 38, audioSankyokuRim: 18,
      audioSankyokuTension: 14, audioSankyokuTurn: 25, audioSankyokuShamisenRests: 6,
      audioSankyokuYuri: 57, audioSankyokuTuning: 1, audioSankyokuWidth: 94, audioSankyokuEvolve: 72,
    }),
]
