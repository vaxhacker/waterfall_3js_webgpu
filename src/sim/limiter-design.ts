import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const limiter = defineDials({
  audioLimiterBypass: [1, 'Master · Limiter bypass', 0, 1, 1, '',
    'Skip gain and limiting at the end of the Master chain. A fixed safety stage still guards playback and capture.'],
  audioLimiterGain: [4, 'Master · Limiter input gain', -12, 18, 0.1, 'dB',
    'Drive the linked stereo limiter. Raise this to bring quieter passages toward the ceiling.'],
  audioLimiterCeiling: [-9, 'Master · Limiter ceiling', -36, -3.5, 0.1, 'dBFS',
    'Set the maximum sample peak for both channels, below the fixed output guard. Lower it to tame sharp attacks.'],
  audioLimiterRelease: [120, 'Master · Limiter release', 10, 1500, 1, 'ms',
    'Set how quickly gain returns after a loud peak. Lengthen release to smooth bass and reduce pumping.'],
})
export type LimiterDesign = typeof limiter.defaults

function program(name: string, description: string, gain: number, ceiling: number, release: number) {
  return { name, description, patch: {
    audioLimiterBypass: 0, audioLimiterGain: gain, audioLimiterCeiling: ceiling, audioLimiterRelease: release,
  } satisfies LimiterDesign }
}
export const limiterPresets = [
  program('Peak guard', 'Leave quiet detail unchanged and stop loud peaks at −6 dBFS.', 0, -6, 90),
  program('Lift and hold', 'Lift the body of a mix and catch louder accents.', 4, -9, 120),
  program('Short strikes', 'A quick recovery between percussive hits.', 6, -12, 42),
  program('Slow tide', 'Hold sustained swells under a lower ceiling.', 3, -15, 460),
]
