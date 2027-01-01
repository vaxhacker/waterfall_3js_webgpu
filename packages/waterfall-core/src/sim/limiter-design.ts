import { limiterAlgorithms } from '@waterfallsim/studio/audio/peak-limiter'
import { defineDials, extendDials } from '@waterfallsim/sdk/parameters/dials'

export const limiterFactors = [1, 2, 4, 8] as const
export const limiterOptions = {
  audioLimiterAlgorithm: limiterAlgorithms,
  audioLimiterTransient: ['React', 'Predict short', 'Predict smooth'],
  audioLimiterOrder: ['First', 'Second'],
  audioLimiterSafe: ['Normal', 'Safe'],
  audioLimiterAuto: ['Manual', 'Match drive'],
  audioLimiterRecon: ['Follow', 'Sample', '2×', '4×', '8×'],
  audioLimiterInput: ['Driven', 'Before gain'],
  audioLimiterOversample: limiterFactors.map(n => n === 1 ? 'Sample peak' : 'True peak ' + n + '×'),
}

// One append-only group for the new addresses. Its saved position is after
// all existing banks, even though it belongs on the same device.
const options = {
  audioLimiterAlgorithm: [0, 'Master · Limiter algorithm', 0, limiterAlgorithms.length - 1, 1, '',
    'Classic uses a fixed release. Adaptive responds to how long the mix stays loud. Punch recovers quickly from deep cuts. Studio separates slow leveling, program gain, transient handling and peak correction.'],
  audioLimiterOversample: [0, 'Master · Limiter true peak oversampling', 0, limiterFactors.length - 1, 1, '',
    'Sample peak reads the original samples. True peak checks between samples at 2×, 4× or 8×. Higher settings use more CPU. Lookahead stays at 1.5 ms.'],
  audioLimiterHold: [13, 'Master · Limiter hold', 0, 50, .1, 'ms',
    'Hold the deepest cut before release. Shorten for tight rhythms or lengthen to keep the gain steady across bass waves.'],
  audioLimiterKnee: [0, 'Master · Limiter knee', 0, 12, .1, 'dB',
    'Soften the approach to the ceiling. A 6 dB knee starts easing gain 3 dB below the limit. Zero keeps a hard corner.'],
  audioLimiterLevel: [0, 'Master · Studio leveler threshold', -24, 0, .1, 'dB',
    'Reduce sustained loud passages before the main limiter. Relative to ceiling, 0 turns the leveler off.'],
  audioLimiterAttack: [2, 'Master · Studio attack', .05, 10, .05, 'ms',
    'Let more of the leading edge reach the independent transient stage with a longer attack.'],
  audioLimiterLink: [80, 'Master · Studio stereo link', 0, 100, 1, '%',
    'Tie the two main gain envelopes together to steady the image. The final transient catch stays independent.'],
  audioLimiterEnhance: [0, 'Master · Studio enhance', 0, 125, 1, '%',
    'Emphasize brief rises above the recent sound. High amounts can color attacks.'],
  audioLimiterMasking: [75, 'Master · Studio masking', 0, 100, 1, '%',
    'Back off enhancement when its estimated error stands out from nearby sound.'],
  audioLimiterTrim: [0, 'Master · Limiter output trim', -18, 0, .1, 'dB',
    'Lower the limited signal before the fixed output guard.'],
  audioLimiterTransient: [2, 'Master · Studio transient mode', 0, 2, 1, '',
    'React clips overshoots. Predict short or smooth rounds the gain into each hit using lookahead.'],
  audioLimiterOrder: [1, 'Master · Studio envelope order', 0, 1, 1, '',
    'Use one or two stages of adaptive smoothing in the main gain detector.'],
  audioLimiterSafe: [1, 'Master · Studio safe enhancement', 0, 1, 1, '',
    'Reduce emphasis on exposed attacks. Both settings keep the peak catch and guard.'],
  audioLimiterAuto: [0, 'Master · Limiter automatic output', 0, 1, 1, '',
    'Match drive applies the opposite of the input gain for an approximate listening comparison. The ceiling still applies.'],
  audioLimiterRecon: [0, 'Master · Limiter reconstruction meter', 0, 4, 1, '',
    'Measure output peaks independently of the detector or follow its oversampling. Does not change the sound.'],
  audioLimiterInput: [0, 'Master · Limiter input meter position', 0, 1, 1, '',
    'Read the input signal before or after the input gain.'],
  audioLimiterRecovery: [3, 'Master · Studio recovery', .05, 30, .05, 'ms',
    'Recover after a predicted peak independently of the main Release. Very short times add edge and may distort bass.'],
} as const
export const limiterExtension = defineDials(options)

const original = defineDials({
  audioLimiterBypass: [1, 'Master · Limiter bypass', 0, 1, 1, '',
    'Skip gain and limiting at the end of the Master chain. Playback stays protected. Audio export receives the full mix.'],
  audioLimiterGain: [4, 'Master · Limiter input gain', -12, 18, 0.1, 'dB',
    'Drive the master limiter. Raise this to bring quieter passages toward the ceiling.'],
  audioLimiterCeiling: [-9, 'Master · Limiter ceiling', -36, -3.5, 0.1, 'dBFS',
    'Set the stereo peak limit. True peak reserves extra room between samples. Playback softens peaks above −4.76 dBFS.'],
  audioLimiterRelease: [120, 'Master · Limiter release', 10, 1500, 1, 'ms',
    'Set how quickly gain returns after a loud peak. Lengthen release to smooth bass and reduce pumping.'],
})
export const limiter = extendDials(original, options)
export type LimiterDesign = typeof limiter.defaults

function program(name: string, description: string, gain: number, ceiling: number, release: number,
  extra: Partial<typeof limiterExtension.defaults> = {}) {
  return { name, description, patch: {
    ...limiterExtension.defaults, ...extra,
    audioLimiterBypass: 0, audioLimiterGain: gain, audioLimiterCeiling: ceiling, audioLimiterRelease: release,
  } satisfies LimiterDesign }
}
const studio = { audioLimiterAlgorithm: 3, audioLimiterOversample: 3, audioLimiterHold: 1, audioLimiterKnee: 2 }
export const limiterPresets = [
  program('Peak guard', 'Leave quiet detail unchanged and stop loud peaks at −6 dBFS.', 0, -6, 90),
  program('Lift and hold', 'Lift the body of a mix and catch louder accents.', 4, -9, 120),
  program('Short strikes', 'A quick recovery between percussive hits.', 6, -12, 42),
  program('Slow tide', 'Hold sustained swells under a lower ceiling.', 3, -15, 460),
  program('Clear master', 'Check between samples at 8× and ease back after sustained peaks.', 3, -6, 160,
    { audioLimiterAlgorithm: 1, audioLimiterOversample: 3, audioLimiterKnee: 2 }),
  program('Drum bus', 'Give the next hit room with a short hold and Punch release.', 5, -8, 75,
    { audioLimiterAlgorithm: 2, audioLimiterOversample: 2, audioLimiterHold: 4, audioLimiterKnee: 1 }),
  program('Deep swells', 'Smooth out long bass waves with a wide knee and longer hold.', 2, -9, 320,
    { audioLimiterAlgorithm: 1, audioLimiterOversample: 2, audioLimiterHold: 28, audioLimiterKnee: 6 }),
  program('Studio master', 'Level sustained passages and catch brief peaks on their own side.', 3, -6, 150,
    { ...studio, audioLimiterLevel: -5, audioLimiterEnhance: 38 }),
  program('Wide transients', 'Leave space on the opposite side of sharp hits.', 2, -7, 90,
    { ...studio, audioLimiterTransient: 1, audioLimiterLink: 25, audioLimiterAttack: 4, audioLimiterEnhance: 58 }),
  program('Dense attack', 'Let attacks through the main stage and clip the tips before true peak correction.', 4, -6, 60,
    { ...studio, audioLimiterTransient: 0, audioLimiterEnhance: 85, audioLimiterLevel: -4, audioLimiterAttack: 3 }),
  program('Backbeat lift', 'Lift quiet hits by 6 dB and ease into a −6 dBFS sample ceiling with a soft knee.', 6, -6, 125,
    { audioLimiterHold: 23, audioLimiterKnee: 4 }),
]
