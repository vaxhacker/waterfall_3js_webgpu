import { flightStation } from './flight-design'
import { defineDials } from './dials'

export const color = defineDials({
  audioFlightDrive: [6, 'Drive', 0, 24, 1, 'dB', 'Push the signal into soft saturation. In Studio, drive the folding, crushing and exciter branches.'],
  audioFlightCutoff: [4600, 'Cutoff', 100, 16000, 1, 'Hz', 'Set the resonant low pass corner.'],
  audioFlightResonance: [24, 'Resonance', 0, 90, 1, '%', 'Emphasize the cutoff.'],
  audioFlightDepth: [65, 'Depth', 0, 100, 1, '%', 'Close the rhythmic gate on dark steps.'],
  audioFlightPattern: [46811, 'Pattern', 0, 65535, 1, '', 'Sixteen switches, one per sixteenth note.'],
  audioFlightEcho: [22, 'Echo', 0, 100, 1, '%', 'Blend the stereo repeats. Original uses a dotted eighth. Studio has independent score divisions.'],
  audioFlightFeedback: [29, 'Feedback', 0, 85, 1, '%', 'Feed the echo into the opposite ear.'],
  audioFlightMix: [65, 'Mix', 0, 100, 1, '%', 'Blend the processed signal into the input.'],
  audioFlightBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and retain settings.'],
  ...flightStation,
  audioPrismBand1: [0, 'Sub', 0, 1200, 1, 'ms', 'Delay band 1, from bass to treble.'],
  audioPrismBand2: [35, 'Bass', 0, 1200, 1, 'ms', 'Delay band 2, from bass to treble.'],
  audioPrismBand3: [90, 'Low mid', 0, 1200, 1, 'ms', 'Delay band 3, from bass to treble.'],
  audioPrismBand4: [160, 'Mid', 0, 1200, 1, 'ms', 'Delay band 4, from bass to treble.'],
  audioPrismBand5: [230, 'Presence', 0, 1200, 1, 'ms', 'Delay band 5, from bass to treble.'],
  audioPrismBand6: [305, 'High mid', 0, 1200, 1, 'ms', 'Delay band 6, from bass to treble.'],
  audioPrismBand7: [415, 'Treble', 0, 1200, 1, 'ms', 'Delay band 7, from bass to treble.'],
  audioPrismBand8: [540, 'Air', 0, 1200, 1, 'ms', 'Delay band 8, from bass to treble.'],
  audioPrismFeedback: [32, 'Feedback', 0, 85, 1, '%', 'Regenerate the eight independent delay lines.'],
  audioPrismSpread: [55, 'Spread', 0, 100, 1, '%', 'Place adjacent frequency bands on alternating sides.'],
  audioPrismMix: [35, 'Mix', 0, 100, 1, '%', 'Blend delayed bands with the original.'],
  audioPrismBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and retain settings.'],
  audioTrailTime: [370, 'Time', 25, 1200, 1, 'ms', 'Delay the left side. The right side takes a longer path.'],
  audioTrailFeedback: [42, 'Feedback', 0, 85, 1, '%', 'Cross the repeats between ears.'],
  audioTrailWidth: [120, 'Width', 0, 200, 1, '%', 'Set the width of the repeats.'],
  audioTrailMix: [32, 'Mix', 0, 100, 1, '%', 'Blend stereo repeats into the input.'],
  audioTrailBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and retain settings.'],
  audioPeakCeiling: [-6, 'Ceiling', -36, 0, 1, 'dB', 'Maximum sample level for this insert.'],
  audioPeakRelease: [110, 'Release', 10, 900, 1, 'ms', 'Recover after a peak.'],
  audioPeakBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and retain settings.'],
  audioDottedFeedback: [38, 'Feedback', 0, 85, 1, '%', 'Feed the filtered repeat back to the input.'],
  audioDottedMix: [25, 'Mix', 0, 100, 1, '%', 'Blend a dotted eighth repeat into the input.'],
  audioDottedBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and retain settings.'],
  audioBurnDrive: [9, 'Drive', 0, 30, 1, 'dB', 'Warm the sound before a low pass filter.'],
  audioBurnCutoff: [8200, 'Cutoff', 150, 18000, 1, 'Hz', 'Roll off the harmonics of the driven signal.'],
  audioBurnMix: [70, 'Mix', 0, 100, 1, '%', 'Blend the filtered saturation with the input.'],
  audioBurnBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and retain settings.'],
})
export type ColorKey = keyof typeof color.defaults
export const colorFields = {
  TURBULENCE: ['audioFlightDrive', 'audioFlightCutoff', 'audioFlightResonance', 'audioFlightDepth', 'audioFlightPattern', 'audioFlightEcho', 'audioFlightFeedback', 'audioFlightMix', 'audioFlightBypass',
    ...Object.keys(flightStation) as (keyof typeof flightStation)[]],
  Spectrum: ['audioPrismBand1', 'audioPrismBand2', 'audioPrismBand3', 'audioPrismBand4', 'audioPrismBand5', 'audioPrismBand6', 'audioPrismBand7', 'audioPrismBand8', 'audioPrismFeedback', 'audioPrismSpread', 'audioPrismMix', 'audioPrismBypass'],
  Trails: ['audioTrailTime', 'audioTrailFeedback', 'audioTrailWidth', 'audioTrailMix', 'audioTrailBypass'],
  Peak: ['audioPeakCeiling', 'audioPeakRelease', 'audioPeakBypass'],
  Dotted: ['audioDottedFeedback', 'audioDottedMix', 'audioDottedBypass'],
  Drive: ['audioBurnDrive', 'audioBurnCutoff', 'audioBurnMix', 'audioBurnBypass'],
} as const satisfies Record<string, readonly ColorKey[]>
export type ColorEffect = keyof typeof colorFields
// IDs travel in saved rack orders. Everywhere a person looks up a device
// (picker, rack, parameter search) should use the same display name.
export const colorLabels = {
  TURBULENCE: 'TURBULENCE', Spectrum: 'Spectral delay', Trails: 'Stereo trails',
  Peak: 'Peak limiter', Dotted: 'Dotted echo', Drive: 'Overdrive',
} as const satisfies Record<ColorEffect, string>
export const colorNames = Object.keys(colorFields) as ColorEffect[]
export const colorPower = {
  TURBULENCE: 'audioFlightBypass',
  Spectrum: 'audioPrismBypass',
  Trails: 'audioTrailBypass',
  Peak: 'audioPeakBypass',
  Dotted: 'audioDottedBypass',
  Drive: 'audioBurnBypass',
} as const
export const colorMix = {
  TURBULENCE: 'audioFlightMix',
  Spectrum: 'audioPrismMix',
  Trails: 'audioTrailMix',
  Peak: undefined,
  Dotted: 'audioDottedMix',
  Drive: 'audioBurnMix',
} as const
export const isColor = (id: string): id is ColorEffect => Object.hasOwn(colorFields, id)
