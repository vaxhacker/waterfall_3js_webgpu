import { color as base, colorFields as fields } from '@waterfallsim/studio/scene/color-design'
import { extendDials } from '@waterfallsim/sdk/parameters/dials'
import { flightStation } from '@waterfallsim/studio/scene/flight-design'

export { colorNames, colorMix, colorPower, colorLabels, isColor, type ColorEffect } from '@waterfallsim/studio/scene/color-design'

// The original catalog can be supplied by configuration. Keep the Studio
// extension in one place, with the same shared valve fields as the other racks.
export const color = extendDials(base, flightStation)
export type ColorKey = keyof typeof color.defaults
export const colorFields = {
  ...fields,
  TURBULENCE: [...fields.TURBULENCE, ...Object.keys(flightStation) as (keyof typeof flightStation)[]],
} as const
color.advice.audioFlightDrive += ' In Studio, drive the folding, crushing and exciter branches.'
color.advice.audioFlightEcho = 'Blend the stereo repeats. Original offers a dotted eighth or Stereo trails. Studio has independent score divisions.'

// Aligned bands recombine the original stereo signal at the first repeat.
export const spectrumPresets = {
  'Unbroken taps': {
    audioPrismBand1: 183, audioPrismBand2: 183, audioPrismBand3: 183, audioPrismBand4: 183,
    audioPrismBand5: 183, audioPrismBand6: 183, audioPrismBand7: 183, audioPrismBand8: 183,
    audioPrismSpread: 0, audioPrismFeedback: 39, audioPrismMix: 24,
  },
}
export const peakPresets = {
  'Close fence': { audioPeakCeiling: -3, audioPeakRelease: 147 },
}
