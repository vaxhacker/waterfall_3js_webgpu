import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import colorDials from './config/inserts/color.json'

export const color = configuredDials(colorDials, [
  'audioFlightDrive', 'audioFlightCutoff', 'audioFlightResonance', 'audioFlightDepth',
  'audioFlightPattern', 'audioFlightEcho', 'audioFlightFeedback', 'audioFlightMix',
  'audioFlightBypass', 'audioPrismBand1', 'audioPrismBand2', 'audioPrismBand3', 'audioPrismBand4',
  'audioPrismBand5', 'audioPrismBand6', 'audioPrismBand7', 'audioPrismBand8', 'audioPrismFeedback',
  'audioPrismSpread', 'audioPrismMix', 'audioPrismBypass', 'audioTrailTime', 'audioTrailFeedback',
  'audioTrailWidth', 'audioTrailMix', 'audioTrailBypass', 'audioPeakCeiling', 'audioPeakRelease',
  'audioPeakBypass', 'audioDottedFeedback', 'audioDottedMix', 'audioDottedBypass', 'audioBurnDrive',
  'audioBurnCutoff', 'audioBurnMix', 'audioBurnBypass',
])
export type ColorKey = keyof typeof color.defaults
export const colorFields = {
  TURBULENCE: ['audioFlightDrive', 'audioFlightCutoff', 'audioFlightResonance', 'audioFlightDepth', 'audioFlightPattern', 'audioFlightEcho', 'audioFlightFeedback', 'audioFlightMix', 'audioFlightBypass'],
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
