import { rigDials, rigFields } from '@waterfallsim/studio/scene/guitar-design'
import { rotorDials, rotorFields } from '@waterfallsim/studio/scene/rotor-design'
import { extendDials } from '@waterfallsim/sdk/parameters/dials'
import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import colorDials from './config/inserts/color.json'

const palette = configuredDials(colorDials, [
  'audioFlightDrive', 'audioFlightCutoff', 'audioFlightResonance', 'audioFlightDepth',
  'audioFlightPattern', 'audioFlightEcho', 'audioFlightFeedback', 'audioFlightTrails', 'audioFlightTrailTime', 'audioFlightTrailWidth', 'audioFlightMix',
  'audioFlightBypass', 'audioPrismBand1', 'audioPrismBand2', 'audioPrismBand3', 'audioPrismBand4',
  'audioPrismBand5', 'audioPrismBand6', 'audioPrismBand7', 'audioPrismBand8', 'audioPrismFeedback',
  'audioPrismSpread', 'audioPrismMix', 'audioPrismBypass', 'audioTrailTime', 'audioTrailFeedback',
  'audioTrailWidth', 'audioTrailMix', 'audioTrailBypass', 'audioPeakCeiling', 'audioPeakRelease',
  'audioPeakBypass', 'audioDottedFeedback', 'audioDottedMix', 'audioDottedBypass', 'audioBurnDrive',
  'audioBurnCutoff', 'audioBurnMix', 'audioBurnBypass',
  'audioFoldOvertone', 'audioFoldMultiply', 'audioFoldContour', 'audioFoldTrim', 'audioFoldMix', 'audioFoldBypass',
])
export const color = extendDials(palette, { ...rotorDials, ...rigDials })
export type ColorKey = keyof typeof color.defaults
export const colorFields = {
  TURBULENCE: ['audioFlightDrive', 'audioFlightCutoff', 'audioFlightResonance', 'audioFlightDepth', 'audioFlightPattern', 'audioFlightEcho', 'audioFlightFeedback', 'audioFlightTrails', 'audioFlightTrailTime', 'audioFlightTrailWidth', 'audioFlightMix', 'audioFlightBypass'],
  Spectrum: ['audioPrismBand1', 'audioPrismBand2', 'audioPrismBand3', 'audioPrismBand4', 'audioPrismBand5', 'audioPrismBand6', 'audioPrismBand7', 'audioPrismBand8', 'audioPrismFeedback', 'audioPrismSpread', 'audioPrismMix', 'audioPrismBypass'],
  Trails: ['audioTrailTime', 'audioTrailFeedback', 'audioTrailWidth', 'audioTrailMix', 'audioTrailBypass'],
  Peak: ['audioPeakCeiling', 'audioPeakRelease', 'audioPeakBypass'],
  Dotted: ['audioDottedFeedback', 'audioDottedMix', 'audioDottedBypass'],
  Drive: ['audioBurnDrive', 'audioBurnCutoff', 'audioBurnMix', 'audioBurnBypass'],
  ROT0R: rotorFields,
  Wavefolder: ['audioFoldOvertone', 'audioFoldMultiply', 'audioFoldContour', 'audioFoldTrim', 'audioFoldMix', 'audioFoldBypass'],
  ...rigFields,
} as const satisfies Record<string, readonly ColorKey[]>
export type ColorEffect = keyof typeof colorFields
// IDs travel in saved rack orders. Everywhere a person looks up a device
// (picker, rack, parameter search) should use the same display name.
export const colorLabels = {
  TURBULENCE: 'TURBULENCE', Spectrum: 'Spectral delay', Trails: 'Stereo trails',
  Peak: 'Peak limiter', Dotted: 'Dotted echo', Drive: 'Overdrive', ROT0R: 'ROT0R', Wavefolder: 'Wavefolder',
  Pedal: 'Pedal', Amp: 'Amp', Cabinet: 'Cabinet',
} as const satisfies Record<ColorEffect, string>
export const colorNames = Object.keys(colorFields) as ColorEffect[]
export const colorPower = {
  TURBULENCE: 'audioFlightBypass',
  Spectrum: 'audioPrismBypass',
  Trails: 'audioTrailBypass',
  Peak: 'audioPeakBypass',
  Dotted: 'audioDottedBypass',
  Drive: 'audioBurnBypass',
  ROT0R: 'audioRotorBypass',
  Wavefolder: 'audioFoldBypass',
  Pedal: 'audioPedalBypass', Amp: 'audioAmpBypass', Cabinet: 'audioCabBypass',
} as const
export const colorMix = {
  TURBULENCE: 'audioFlightMix',
  Spectrum: 'audioPrismMix',
  Trails: 'audioTrailMix',
  Peak: undefined,
  Dotted: 'audioDottedMix',
  Drive: 'audioBurnMix',
  ROT0R: 'audioRotorMix',
  Wavefolder: 'audioFoldMix',
  Pedal: 'audioPedalMix', Amp: 'audioAmpMix', Cabinet: 'audioCabMix',
} as const
export const isColor = (id: string): id is ColorEffect => Object.hasOwn(colorFields, id)
