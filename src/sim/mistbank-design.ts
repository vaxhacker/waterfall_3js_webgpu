import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { gridDrive, valveBias, valveModel, valveModels, valveSag } from '@waterfallsim/studio/scene/valve-design'

const shapes = ['Low shelf', 'Bell', 'High shelf'] as const
export const mistbankOptions = {
  audioMistClock: ['Free', '1 bar', '2 beats', '1 beat', '2 per beat', '4 per beat', '8 per beat', '16 per beat'],
  audioMistFeel: ['Straight', 'Triplet', 'Dotted'],
  audioMistEarlyShape: shapes,
  audioMistLateShape: shapes,
  audioMistMode: ['Left / right', 'Mid / side'],
  audioMistValve: valveModels,
} as const

export const mistbank = defineDials({
  audioMistPre: [19, 'Pre-delay', 0, 500, 1, 'ms',
    'Delay the first reflections in Free mode. The dry signal always arrives immediately.'],
  audioMistClock: [0, 'Pre-delay clock', 0, 7, 1, '',
    'Choose Free for milliseconds or set the basic pulse. Note timing adjusts the gap. A bar lasts four beats.'],
  audioMistFeel: [0, 'Note timing', 0, 2, 1, '',
    'Straight keeps the pulse. Triplet fits three pulses into the space of two. Dotted fits two into the space of three. Free delay keeps your choice for later.'],
  audioMistEarlySize: [42, 'Early size', 0, 100, 1, '%',
    'Spread the first wall reflections farther apart and lengthen the early diffusers.'],
  audioMistEarlyCut: [74, 'Early low cut', 0, 22000, 1, 'Hz',
    'Remove bass before the first reflections reach either return. Zero passes all lows.'],
  audioMistCross: [44, 'Crosstalk', 0, 100, 1, '%',
    'Send a delayed set of reflections from each wall to the opposite ear.'],
  audioMistEarlyLight: [78, 'Early brightness', 0, 100, 1, '%',
    'Turn up to keep more treble in the first group of echoes.'],
  audioMistEarlyDiffusion: [64, 'Early diffusion', 0, 100, 1, '%',
    'Break the separate wall echoes into a dense cluster with four all-pass sections in each ear.'],
  audioMistEarlyMotion: [22, 'Early modulation', 0, 100, 1, '%',
    'Move the early all-pass delays independently. Zero holds them still.'],
  audioMistEarlyShape: [1, 'Early EQ type', 0, 2, 1, '',
    'Shape both the early return and the signal entering the late network.'],
  audioMistEarlyGain: [0, 'Early EQ gain', -24, 24, .1, 'dB',
    'Boost or cut the selected part of the early signal.'],
  audioMistEarlyHz: [1800, 'Early EQ frequency', 20, 22000, 1, 'Hz',
    'Set the centre of the early bell or the transition of the early shelf.'],
  audioMistEarlyWidth: [1.5, 'Early EQ bandwidth', .5, 4, .1, 'oct',
    'Widen the early bell or make the slope of the early shelf gentler.'],
  audioMistLateSize: [54, 'Late size', 0, 100, 1, '%',
    'Increase the time between passes through the eight late paths. Larger spaces ring longer.'],
  audioMistLateCut: [42, 'Late low cut', 0, 22000, 1, 'Hz',
    'Remove bass on each trip through the late network. Zero passes all lows.'],
  audioMistFeedback: [60, 'Feedback', 0, 100, 1, '%',
    'Return more energy to the late paths. Zero makes one pass and the maximum still fades away.'],
  audioMistLateLight: [68, 'Late brightness', 0, 100, 1, '%',
    'Turn down to absorb more treble each time the tail circulates.'],
  audioMistLateDiffusion: [83, 'Late diffusion', 0, 100, 1, '%',
    'Scatter each delayed reflection again inside the feedback loop to soften the tail.'],
  audioMistLateMotion: [38, 'Late modulation', 0, 100, 1, '%',
    'Let eight slow, independent delay movements soften sustained tones. Zero holds them still.'],
  audioMistLateShape: [2, 'Late EQ type', 0, 2, 1, '',
    'Shape the late return after feedback. Changing this filter leaves the stored tail intact.'],
  audioMistLateGain: [0, 'Late EQ gain', -24, 24, .1, 'dB',
    'Boost or cut the selected part of the late return.'],
  audioMistLateHz: [4300, 'Late EQ frequency', 20, 22000, 1, 'Hz',
    'Set the centre of the late bell or the transition of the late shelf.'],
  audioMistLateWidth: [2, 'Late EQ bandwidth', .5, 4, .1, 'oct',
    'Widen the late bell or make the slope of the late shelf gentler.'],
  audioMistMode: [0, 'Balance mode', 0, 1, 1, '',
    'Balance left against right or centre against stereo difference on both returns.'],
  audioMistEarlyBalance: [0, 'Early balance', -100, 100, 1, '%',
    'Favor left or right. In Mid / side mode turn left for the centre or right for the sides.'],
  audioMistEarlyLevel: [-5, 'Early level', -60, 12, .1, 'dB',
    'Set the first reflections in the wet mix. The minimum mutes this return while the late network keeps playing.'],
  audioMistLateBalance: [0, 'Late balance', -100, 100, 1, '%',
    'Favor left or right. In Mid / side mode turn left for the centre or right for the sides.'],
  audioMistLateLevel: [0, 'Late level', -60, 12, .1, 'dB',
    'Adjust the tail in the wet mix. The minimum mutes the late return.'],
  audioMistMix: [32, 'Mix', 0, 100, 1, '%',
    'Blend the original signal with the two returns. Zero passes the input unchanged.'],
  audioMistCurve: [66, 'Mix curve', 0, 100, 1, '%',
    'Move from a linear crossfade to equal power for a stronger middle blend.'],
  audioMistDuck: [18, 'Ducking', 0, 100, 1, '%',
    'Lower both wet returns when the dry sound gets loud. The reflections keep circulating.'],
  audioMistSpeed: [40, 'Attack / release', 0, 100, 1, '%',
    'Slow the ducking response from 2 ms attack and 50 ms release to 16 ms and 400 ms.'],
  audioMistOutput: [0, 'Output', -60, 12, .1, 'dB',
    'Trim the mixture of dry sound and reflections. The minimum silences the output.'],
  audioMistValve: valveModel,
  audioMistGrid: gridDrive,
  audioMistCathode: valveBias,
  audioMistSag: valveSag,
  audioMistBypass: [0, 'Bypass', 0, 1, 1, '',
    'Pass the original sound without changing the room settings.'],
  audioMistBuildup: [0, 'Buildup', 0, 700, 1, 'ms',
    'Spread the wet sound over time after the first reflections arrive. Zero leaves both returns unchanged.'],
  audioMistFocus: [0, 'Early focus', 0, 100, 1, '%',
    'Keep the first reflections clear as Buildup spreads the sound. At 100% only the tail spreads.'],
  audioMistMatch: [0, '48 kHz match', 0, 100, 1, '%',
    'Above 48 kHz, bring the brightness and decay closer to their sound at 48 kHz. Zero keeps the original voicing.'],
})
export type MistbankKey = keyof typeof mistbank.defaults
export type MistbankFrame = typeof mistbank.defaults & { audioTempo: number; loudness?: number }
export const mistbankFields = Object.keys(mistbank.defaults) as MistbankKey[]

/** Seconds. Early estimates the last wall, the mean transit through four
 * diffusers in the slower ear and the ringing in its longest section.
 * Late is nominal midband RT60 before frequency-dependent circulation losses. */
export function mistbankTimes(s: MistbankFrame) {
  const clock = Math.round(s.audioMistClock), feel = Math.round(s.audioMistFeel)
  const beat = 60 / Math.max(30, s.audioTempo)
  const pre = clock ? beat * 2 ** (3 - clock) * (feel === 1 ? 2 / 3 : feel === 2 ? 1.5 : 1) : .001 * s.audioMistPre
  const earlyScale = .34 + .016 * s.audioMistEarlySize
  const lateScale = .26 + .018 * s.audioMistLateSize
  const scatter = .0068 * s.audioMistEarlyDiffusion
  const early = earlyScale * (.043 + .01437 + .0061 * Math.log(.001) / Math.log(scatter))
  const feedback = .978 * (1 - (1 - .01 * s.audioMistFeedback) ** 2.6)
  const late = lateScale * .038 * Math.log(.001) / Math.log(feedback)
  const buildup = .001 * (s.audioMistBuildup ?? 0)
  const earlyBuildup = buildup * (1 - .01 * (s.audioMistFocus ?? 0))
  return { pre, early, late, earlyScale, lateScale, buildup, earlyBuildup }
}

const { audioMistBypass: _bypass, ...room } = mistbank.defaults
export const mistbankPresets = {
  'Slate chamber': room,
  'Drum booth': { ...room, audioMistPre: 3, audioMistEarlySize: 8, audioMistEarlyDiffusion: 33,
    audioMistEarlyLevel: 0, audioMistLateSize: 9, audioMistLateMotion: 0, audioMistFeedback: 34,
    audioMistValve: 2, audioMistGrid: 15, audioMistMix: 21 },
  'Across the gorge': { ...room, audioMistPre: 87, audioMistEarlySize: 95, audioMistEarlyDiffusion: 13,
    audioMistCross: 94, audioMistEarlyBalance: -43, audioMistLateBalance: 35, audioMistLateSize: 85,
    audioMistFeedback: 72, audioMistLateLight: 46, audioMistMix: 42 },
  'Candle vault': { ...room, audioMistValve: 1, audioMistGrid: 18, audioMistCathode: 124, audioMistSag: 81,
    audioMistEarlyGain: -4, audioMistEarlyHz: 620, audioMistLateLight: 43, audioMistLateCut: 85,
    audioMistFeedback: 68, audioMistLateSize: 63, audioMistDuck: 40, audioMistMix: 36 },
  'Dotted spill': { ...room, audioMistClock: 4, audioMistFeel: 2, audioMistEarlyDiffusion: 19,
    audioMistLateSize: 36, audioMistFeedback: 55, audioMistLateGain: 3, audioMistLateHz: 2500,
    audioMistDuck: 82, audioMistSpeed: 24, audioMistMix: 47 },
  'Suspended rain': { ...room, audioMistMode: 1, audioMistEarlyBalance: -70, audioMistLateBalance: 58,
    audioMistEarlyDiffusion: 90, audioMistLateDiffusion: 98, audioMistLateMotion: 81, audioMistLateLight: 92,
    audioMistLateSize: 94, audioMistFeedback: 85, audioMistDuck: 51, audioMistMix: 52 },
  // Let the first reflections do the work on a tight rhythm track.
  'Brush booth': { ...room, audioMistPre: 7, audioMistEarlySize: 14, audioMistEarlyLevel: -1.5,
    audioMistEarlyMotion: 0, audioMistEarlyLight: 89, audioMistEarlyDiffusion: 46,
    audioMistLateSize: 13, audioMistLateLevel: -9, audioMistFeedback: 28, audioMistLateMotion: 0,
    audioMistDuck: 0, audioMistMix: 17 },
  'Lead in marble': { ...room, audioMistPre: 46, audioMistEarlyCut: 175, audioMistEarlySize: 32,
    audioMistEarlyGain: -2.4, audioMistEarlyHz: 340, audioMistLateCut: 112, audioMistLateLight: 61,
    audioMistLateSize: 49, audioMistFeedback: 57, audioMistDuck: 56, audioMistSpeed: 31, audioMistMix: 24 },
  'Lantern choir': { ...room, audioMistPre: 64, audioMistEarlySize: 57, audioMistCross: 72,
    audioMistEarlyLevel: -8, audioMistLateSize: 79, audioMistLateCut: 138, audioMistLateLight: 52,
    audioMistLateMotion: 28, audioMistLateDiffusion: 94, audioMistFeedback: 74,
    audioMistMode: 1, audioMistLateBalance: 26, audioMistDuck: 38, audioMistMix: 33 },
  // Mute the early return only. It still feeds the tail after the long gap.
  'After the bow': { ...room, audioMistPre: 126, audioMistEarlyLevel: -60, audioMistEarlyCut: 145,
    audioMistLateSize: 66, audioMistLateMotion: 48, audioMistLateDiffusion: 90,
    audioMistFeedback: 64, audioMistLateLight: 78, audioMistDuck: 71, audioMistSpeed: 52, audioMistMix: 41 },
  'Window seat': { ...room, audioMistPre: 6, audioMistEarlySize: 18, audioMistEarlyLevel: -1,
    audioMistEarlyDiffusion: 38, audioMistCross: 22, audioMistLateLevel: -8, audioMistFeedback: 27,
    audioMistLateSize: 17, audioMistEarlyCut: 108, audioMistMode: 1, audioMistEarlyBalance: -12,
    audioMistLateBalance: 18, audioMistDuck: 0, audioMistEarlyMotion: 0, audioMistLateMotion: 0,
    audioMistMix: 19, audioMistOutput: -1 },
  'Rising shale': { ...room, audioMistPre: 28, audioMistEarlySize: 81, audioMistEarlyDiffusion: 84,
    audioMistEarlyLevel: -6.5, audioMistLateSize: 53, audioMistLateLevel: -1, audioMistFeedback: 55,
    audioMistLateLight: 61, audioMistDuck: 0, audioMistEarlyMotion: 0, audioMistLateMotion: 0,
    audioMistMix: 31, audioMistOutput: -1 },
  'Silt after rain': { ...room, audioMistPre: 48, audioMistEarlyLevel: -7, audioMistEarlySize: 52,
    audioMistEarlyMotion: 8, audioMistLateSize: 66, audioMistLateMotion: 24, audioMistLateDiffusion: 95,
    audioMistFeedback: 72, audioMistLateCut: 155, audioMistLateLight: 65, audioMistMode: 1,
    audioMistEarlyBalance: -22, audioMistLateBalance: 30, audioMistDuck: 44, audioMistSpeed: 27,
    audioMistMix: 29, audioMistOutput: -1 },
  // Wood close by: soft walls a few metres away, and a short warm tail that swells under the note.
  'Piano alcove': { ...room, audioMistBuildup: 110, audioMistPre: 9, audioMistEarlySize: 27,
    audioMistEarlyCut: 65, audioMistCross: 36, audioMistEarlyLight: 55, audioMistEarlyDiffusion: 48,
    audioMistEarlyMotion: 5, audioMistEarlyGain: -2, audioMistEarlyHz: 2600, audioMistEarlyWidth: 1.5,
    audioMistLateSize: 30, audioMistLateCut: 120, audioMistFeedback: 42, audioMistLateLight: 40,
    audioMistLateDiffusion: 72, audioMistLateMotion: 12, audioMistLateGain: -4, audioMistLateHz: 3000,
    audioMistEarlyLevel: -4, audioMistLateLevel: -1, audioMistDuck: 10, audioMistMix: 25, audioMistOutput: -1 },
  // A long stone hall. The lows stay out of it, and it makes way for each hit before it blooms.
  'Snare gallery': { ...room, audioMistBuildup: 260, audioMistPre: 16, audioMistEarlySize: 50,
    audioMistEarlyCut: 190, audioMistCross: 55, audioMistEarlyLight: 90, audioMistEarlyDiffusion: 58,
    audioMistEarlyMotion: 10, audioMistEarlyGain: 2.5, audioMistEarlyHz: 2300, audioMistEarlyWidth: 1.4,
    audioMistLateSize: 62, audioMistLateCut: 240, audioMistFeedback: 46, audioMistLateLight: 88,
    audioMistLateDiffusion: 78, audioMistLateMotion: 18, audioMistLateGain: 3, audioMistLateHz: 6000,
    audioMistEarlyLevel: -6, audioMistLateLevel: -1.5, audioMistDuck: 26, audioMistSpeed: 32,
    audioMistMix: 28, audioMistOutput: -1 },
  // The wall strike and late swell are timed separately. Leave the
  // feedback loop alone so the same room survives a live change of focus.
  'Copper staircase': { ...room, audioMistPre: 9, audioMistBuildup: 132, audioMistFocus: 100, audioMistMatch: 100,
    audioMistEarlySize: 16, audioMistEarlyLevel: -1, audioMistEarlyDiffusion: 42, audioMistEarlyLight: 87,
    audioMistLateSize: 35, audioMistLateCut: 124, audioMistLateLight: 58, audioMistFeedback: 48,
    audioMistLateLevel: -3, audioMistDuck: 0, audioMistMix: 26 },
  'Floodlit nave': { ...room, audioMistPre: 39, audioMistBuildup: 312, audioMistFocus: 100, audioMistMatch: 100,
    audioMistEarlySize: 38, audioMistEarlyLevel: -4, audioMistCross: 67, audioMistEarlyCut: 163,
    audioMistLateSize: 76, audioMistLateDiffusion: 95, audioMistLateLight: 64, audioMistLateMotion: 53,
    audioMistLateCut: 106, audioMistFeedback: 71, audioMistDuck: 28, audioMistMix: 39 },
} satisfies Record<string, typeof room>
