import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const towBands = [1, 2, 3, 4] as const
export type TowBand = typeof towBands[number]
const shapes = ['Clean', 'Velvet', 'Hard clip', 'Arc', 'Fold', 'Sine', 'Crush', 'Diode', 'Pinch', 'Steps', 'Fracture', 'Reed']
const families = ['Original', 'Odd', 'Even']
// Added together, after the original rack in indexed settings and links.
const tone = {
  Bass: [0, 'Bass', -12, 12, .1, 'dB', 'Shape the low shelf at 160 Hz on this band’s wet signal.'],
  Mid: [0, 'Mid', -12, 12, .1, 'dB', 'Cut or boost the body around 800 Hz after distortion.'],
  Bite: [0, 'Bite', -12, 12, .1, 'dB', 'Shape the upper mids around 3.2 kHz, including new harmonics.'],
  Air: [0, 'Air', -12, 12, .1, 'dB', 'Shape the high shelf at 8 kHz before blending the dry band.'],
  Detector: [0, 'Detector', 0, 3, 1, '', 'Choose the band input that triggers Strike, before feedback, mute and solo.'],
  Strike: [0, 'Strike', -18, 18, .1, 'dB', 'Push or ease the drive on transients from the detector. Clean ignores Strike.'],
} as const
export const towToneFields: ReadonlySet<string> = new Set(towBands.flatMap(id =>
  Object.keys(tone).map(key => `audioTow${id}${key}`)))
const band = defineDials({
  Threshold: [-48, 'Threshold', -80, 0, .1, 'dBFS', 'Listen to the full input before splitting it. Feedback cannot open the gate.'],
  Attack: [3, 'Attack', .1, 200, .1, 'ms', 'Fade in as the input crosses the threshold.'],
  Release: [110, 'Release', 2, 1500, 1, 'ms', 'Let sound through this long after the detector falls.'],
  Depth: [0, 'Amount', 0, 100, .1, '%', 'Set how far the gate closes. Zero disables gating.'],
  Shape: [0, 'Shape', -100, 100, .1, '%', 'Turn left to bring up the sustain or right to emphasize attacks.'],
  Body: [45, 'Body', 0, 100, .1, '%', 'Set the strength of dynamic shaping.'],
  Type: [0, 'Type', 0, shapes.length - 1, 1, '', 'Select the distortion curve. Clean ignores drive, bias and family.'],
  Family: [0, 'Family', 0, 2, 1, '', 'Use the original curve, emphasize odd harmonics or rectify for an octave edge.'],
  Gain: [9, 'Gain', -20, 60, .1, 'dB', 'Drive the shaper with partial level compensation.'],
  Alt: [35, 'Alt', 0, 100, .1, '%', 'Vary the bend, number of folds, step size or transition width.'],
  Bias: [0, 'Bias', -100, 100, .1, '%', 'Offset the shaper to make positive and negative peaks sound different.'],
  Feedback: [0, 'Feedback', 0, 100, .1, '%', 'Return a bounded, tuned copy of this band ahead of its gate.'],
  Pitch: [220, 'Frequency', 16, 1024, 1, 'Hz', 'Tune the delay in the feedback loop.'],
  Spread: [0, 'Spread', -100, 100, .1, '%', 'Left swaps the feedback channels. Center sums to mono. Right keeps them separate.'],
  Side: [0, 'Mid/side', 0, 1, 1, '', 'Process the sum and difference separately. Pan then balances center and sides.'],
  Solo: [0, 'Solo', 0, 1, 1, '', 'Hear the selected bands even if muted. Disabled bands cannot solo.'],
  Mute: [0, 'Mute', 0, 1, 1, '', 'Remove this band from the processed sum.'],
  Pan: [0, 'Pan', -100, 100, .1, '%', 'Balance left and right or the mid and side channels.'],
  Mix: [100, 'Wet', 0, 100, .1, '%', 'Blend the processed sound with the clean split before level and pan.'],
  Level: [0, 'Level', -60, 12, .1, 'dB', 'Adjust this band in the final sum. Fully left is silent.'],
  ...tone,
})
type Field = keyof typeof band.defaults
export type TowDial = `audioTow${TowBand}${Field}`
const split = (n: number, hz: number) => [hz, 'Split ' + n, 20, 20000, 1, 'Hz',
  'Set a shared crossover. Later boundaries follow if needed. At 20 kHz the higher bands turn off.'] as const
const globalDials = defineDials({
  audioTowInput: [0, 'Input', -24, 24, .1, 'dB', 'Set the input level before pre-distortion and detection.'],
  audioTowPre: [0, 'Pre', 0, 100, .1, '%', 'Add a soft bend before the four bands separate.'],
  audioTowLink: [1, 'Stereo link', 0, 1, 1, '', 'Share detector levels between left and right.'],
  audioTowLow: split(1, 140), audioTowMid: split(2, 820), audioTowHigh: split(3, 4600),
  audioTowCut: [20000, 'Low-pass', 60, 20000, 1, 'Hz', 'Round off the combined sound. Fully right opens the filter.'],
  audioTowRes: [0, 'Resonance', 0, 100, .1, '%', 'Add a peak near the final cutoff.'],
  audioTowMix: [68, 'Mix', 0, 100, .1, '%', 'Blend with the original signal. Zero uses the dry wire.'],
  audioTowTrim: [-2, 'Output', -60, 12, .1, 'dB', 'Trim the blended output before peak protection.'],
  audioTowGlide: [80, 'Morph', 0, 3000, 1, 'ms', 'Glide between sounds when selecting a preset. Small changes use a short smoothing ramp.'],
  audioTowBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the input unchanged and keep the band settings.'],
})

function perBand<T>(entries: Record<Field, T>, label: (id: TowBand, v: T) => T) {
  const result = {} as Record<TowDial, T>
  for (const id of towBands) for (const k of Object.keys(entries) as Field[]) {
    result[`audioTow${id}${k}`] = label(id, entries[k])
  }
  return result
}
// Buttons have readout labels, but they are not indexed menus.
export const undertowButtons: ReadonlySet<string> = new Set([
  'audioTowLink', 'audioTowBypass',
  ...towBands.flatMap(id => ['Solo', 'Mute', 'Side'].map(key => `audioTow${id}${key}`)),
])
export const undertowOptions: Partial<Record<TowDial, readonly string[]>> = {}
for (const id of towBands) {
  undertowOptions[`audioTow${id}Type`] = shapes
  undertowOptions[`audioTow${id}Family`] = families
  undertowOptions[`audioTow${id}Detector`] = towBands.map(n => 'Band ' + n)
}

export const undertow = {
  defaults: { ...globalDials.defaults, ...perBand(band.defaults, (_, v) => v),
    audioTow2Type: 1, audioTow3Type: 7, audioTow3Gain: 12, audioTow4Type: 3 },
  controls: { ...globalDials.controls, ...perBand(band.controls, (n, [label, ...rest]) =>
    ['Band ' + n + ' ' + label, ...rest] as const) },
  advice: { ...globalDials.advice, ...perBand(band.advice, (_, v) => v) },
}
export type UndertowKey = keyof typeof undertow.defaults
export type UndertowFrame = typeof undertow.defaults & {
  loudness?: number
  /** See towFactor. The kernel reads it once, from its first frame. */
  extraOversampling?: boolean
}
export const undertowFields = Object.keys(undertow.defaults) as UndertowKey[]

// As in RIPTIDE, double twice only below 80 kHz. At higher rates one
// doubling already puts the shapers at 160 kHz or more.
export function towFactor(rate: number, extraOversampling = false) {
  return extraOversampling && rate < 80000 ? 4 : 2
}

/** A disabled interval has zero width. The UI and processor use the same boundaries. */
export function towSplits(s: Pick<UndertowFrame, 'audioTowLow' | 'audioTowMid' | 'audioTowHigh'>) {
  const mid = Math.max(s.audioTowLow, s.audioTowMid)
  return [20, s.audioTowLow, mid, Math.max(mid, s.audioTowHigh), 20000] as const
}

// Program changes preserve power and the performer's chosen glide time.
const { audioTowBypass: _power, audioTowGlide: _time, ...start } = undertow.defaults
const clean = { ...start, audioTow2Type: 0, audioTow3Type: 0, audioTow4Type: 0, audioTowTrim: 0, audioTowMix: 100 }
export const undertowPresets = {
  'Shore break': start,
  'Low current': { ...clean, audioTowLow: 230, audioTow1Type: 1, audioTow1Gain: 15, audioTow1Shape: -60, audioTowTrim: -3 },
  'Salt spray': { ...start, audioTow4Type: 6, audioTow4Alt: 53, audioTow4Mix: 60, audioTow3Type: 3, audioTow3Gain: 18 },
  'Wire bridge': { ...start, audioTow2Type: 7, audioTow2Bias: 21, audioTow3Type: 2, audioTow3Shape: 64, audioTowCut: 8700 },
  'Razor foam': { ...start, audioTow3Type: 4, audioTow3Gain: 17, audioTow2Type: 8, audioTow4Type: 5, audioTowMix: 42 },
  'Flood gate': { ...start, audioTow2Depth: 100, audioTow3Depth: 100, audioTow4Depth: 100, audioTow2Threshold: -27,
    audioTow3Threshold: -30, audioTow4Threshold: -24, audioTow3Release: 55, audioTow3Type: 9, audioTowMix: 100 },
  'Stereo silt': { ...start, audioTow2Side: 1, audioTow3Side: 1, audioTow3Pan: 40, audioTow2Pan: -25, audioTow3Family: 1 },
  'Glass canyon': { ...start, audioTow3Type: 11, audioTow3Feedback: 58, audioTow3Pitch: 490, audioTow3Spread: -85, audioTowMix: 40 },
  'Undercut': { ...start, audioTowPre: 32, audioTow2Type: 10, audioTow2Gain: 20, audioTowCut: 4100, audioTowRes: 52, audioTowMix: 40 },
  'Upper octave': { ...start, audioTow2Family: 2, audioTow2Mix: 42, audioTow3Type: 5, audioTow4Type: 6, audioTowTrim: -4 },
  'Single chute': { ...clean, audioTowLow: 20000, audioTow1Type: 7, audioTow1Gain: 14, audioTow1Shape: -28, audioTowTrim: -4 },
  'Clear water': clean,
  // Extra menu programs leave the twelve performance keys in their original order.
  'Solid floor': { ...clean, audioTowLow: 180, audioTowMid: 20000, audioTowHigh: 20000,
    audioTow2Type: 1, audioTow2Gain: 6, audioTow2Mix: 30, audioTow2Mid: 2, audioTow2Air: -2 },
  'Strike': { ...clean, audioTowLow: 900, audioTowMid: 20000, audioTowHigh: 20000,
    audioTow2Type: 3, audioTow2Gain: 8, audioTow2Mix: 40, audioTow2Strike: 12, audioTow2Bite: 3 },
  'Side light': { ...clean, audioTow4Side: 1, audioTow4Pan: 22, audioTow4Type: 1,
    audioTow4Mix: 55, audioTow4Air: 4, audioTowHigh: 2500, audioTowTrim: -2 },
  'Amber seam': { ...clean, audioTowLow: 155, audioTowMid: 950, audioTowHigh: 5400,
    audioTow2Type: 1, audioTow2Gain: 7, audioTow2Bias: 14, audioTow3Type: 1, audioTow3Gain: 5,
    audioTow3Bias: 8, audioTow3Bite: -2.4, audioTow3Air: -2, audioTowMix: 65, audioTowTrim: -3 },
  // A diode in the middle with a soft bend on both sides of it, and a little less air.
  'Copper bend': { ...clean, audioTowLow: 210, audioTowMid: 1300, audioTowHigh: 6200,
    audioTow1Type: 1, audioTow1Gain: 8, audioTow1Bias: 12, audioTow2Type: 7, audioTow2Gain: 13,
    audioTow2Alt: 42, audioTow2Bias: 18, audioTow2Mix: 70, audioTow2Mid: 2, audioTow3Type: 3,
    audioTow3Gain: 9, audioTow3Bite: -3, audioTow4Level: -3, audioTowMix: 76, audioTowTrim: -3 },
  'Wire lead': { ...clean, audioTowLow: 360, audioTowMid: 2700, audioTowHigh: 7800,
    audioTow1Level: -9, audioTow2Type: 2, audioTow2Family: 1, audioTow2Gain: 21, audioTow2Alt: 28,
    audioTow2Mid: 3, audioTow3Type: 3, audioTow3Gain: 24, audioTow3Bite: 4, audioTow4Level: -6,
    audioTowMix: 88, audioTowTrim: -4 },
}
