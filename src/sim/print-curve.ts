import { defineDials } from '@waterfallsim/sdk/parameters/dials'

/** A smooth shoulder in stops above 18% gray and a separate toe below.
 * Both halves have the same value and slope at middle gray. */
export const printDials = defineDials({
  toneMix: [
    0,
    'Curve mix',
    0,
    100,
    0.1,
    '%',
    'Blend this response with the standard print in linear light. At zero the standard print is unchanged.',
  ],
  toneGrey: [
    25,
    'Middle gray',
    10,
    42,
    0.1,
    '%',
    'Output light at 18% scene gray. Lift this point to bring a shaded waterfall out of the dark.',
  ],
  toneSlope: [
    23,
    'Slope at gray',
    7,
    38,
    0.1,
    '%/EV',
    'Extra display light per stop near middle gray. A steeper curve separates midtones and leaves less room for highlights.',
  ],
  toneToe: [
    2.64,
    'Shadow bend',
    1.1,
    5,
    0.01,
    '',
    'Control how fast shade approaches black. Lower values reveal more texture in rock and foliage.',
  ],
  toneShoulder: [
    2.05,
    'Highlight bend',
    0.86,
    5,
    0.01,
    '',
    'Shape the roll into white. Lower values keep bright sky and aerated water apart for longer.',
  ],
  toneFloor: [
    0.12,
    'Black floor',
    0,
    2,
    0.01,
    '%',
    'Set the darkest visible light as a percentage of reference white. A small lift gives dense shadows a film base.',
  ],
  toneWhite: [
    1.86,
    'Bleach start',
    -1,
    6,
    0.01,
    'EV',
    'Let very bright colors turn toward white above this many stops over middle gray. Raise it for stronger sunset color.',
  ],
  toneBleach: [
    8,
    'Bleach rate',
    0,
    45,
    0.1,
    '%',
    'Fade color toward white without rotating its hue. Zero keeps the ratios of red, green and blue in the brightest lights.',
  ],
})
export type PrintShape = typeof printDials.defaults
export const printKeys = Object.keys(printDials.defaults) as (keyof PrintShape)[]
export const isPrintKey = (key: string): key is keyof PrintShape => Object.hasOwn(printDials.defaults, key)
export function printUniforms(s: PrintShape, amount = 1) {
  return [
    amount * s.toneMix * 0.01,
    s.toneGrey * 0.01,
    s.toneSlope * 0.01,
    s.toneToe,
    s.toneShoulder,
    s.toneFloor * 0.01,
    s.toneWhite,
    s.toneBleach * 0.01,
  ]
}
export function exposedLight(s: PrintShape, energy: number) {
  const floor = s.toneFloor / 100
  if (energy <= 0) return floor
  const stops = Math.log2(energy / 0.18)
  const anchor = s.toneGrey / 100
  const low = stops < 0
  const bend = low ? s.toneToe : s.toneShoulder
  const span = low ? anchor - floor : 1 - anchor
  // Near gray, x/(1 + x^b)^(1/b) is nearly x. The span cancels and the slope is
  // toneSlope/100 per stop on either side. Far from gray the denominator
  // approaches x, so the output travels at most one span toward black or white.
  const x = (Math.abs(stops) * s.toneSlope) / (100 * span)
  return anchor + ((low ? -1 : 1) * span * x) / (1 + x ** bend) ** (1 / bend)
}
export function printValue(s: PrintShape, energy: number) {
  const c = Math.min(8192, Math.max(0, energy))
  const standard = Math.min(1, (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14))
  return standard + ((exposedLight(s, c) - standard) * s.toneMix) / 100
}
export function highlightChroma(s: PrintShape, stops: number) {
  // Half the chroma remains when the exponent reaches −1. At 8% bleach this takes
  // √(100/8) ≈ 3.54 stops past white. Twice that distance leaves 2⁻⁴ = 1/16.
  return 2 ** ((-s.toneBleach / 100) * Math.max(0, stops - s.toneWhite) ** 2)
}

export function grayResponse(s: PrintShape, stops: number) {
  // Standard print has a small black subtraction before the split toning stage.
  // At zero curve mix the subtraction consumes the entire signal below
  // log₂(.012/.18) ≈ −3.91 EV. At −4 EV the input is .01125, so even half mix
  // leaves some light after the smaller subtraction.
  return printValue(s, 0.18 * 2 ** stops - 0.012 * (1 - s.toneMix / 100))
}
export function effectiveCurve(s: PrintShape & { gradeMix: number; gradeBypass: boolean }) {
  return s.gradeBypass ? 0 : (s.toneMix * s.gradeMix) / 100
}

export const curveAnchors = { toneToe: -2, toneGrey: 0, toneShoulder: 3 } as const
export type CurveAnchor = keyof typeof curveAnchors

/** Move the anchor vertically in output light. The toe is decreasing in bend
 * and the shoulder increasing. Invert their monotone response to a hundredth. */
export function fitBend(s: PrintShape, key: CurveAnchor, light: number) {
  const [, min, max, step] = printDials.controls[key]
  if (key === 'toneGrey') return Math.max(min, Math.min(max, Math.round((light * 100) / step) * step))
  const energy = 0.18 * 2 ** curveAnchors[key]
  let lo = min,
    hi = max
  const trial = { ...s }
  // Sixteen halvings shrink the wider bend interval (5 − 0.86) to less than
  // 0.000064. The final factor 50 takes the midpoint and scales it by 100 for
  // rounding to the dial's hundredths.
  for (let i = 0; i < 16; i++) {
    trial[key] = (lo + hi) / 2
    const below = exposedLight(trial, energy) < light
    if (below === (key === 'toneShoulder')) lo = trial[key]
    else hi = trial[key]
  }
  return Math.round((lo + hi) * 50) / 100
}

const look = (name: string, description: string, patch: Partial<PrintShape>) => ({
  name,
  description,
  patch: { ...printDials.defaults, toneMix: 100, ...patch },
})
export const printLooks = [
  look('Sun through mist', 'Keep separation in bright spray and open the shadows under the trees.', {}),
  look('Silver print', 'Hold deep blacks under an emphatic midtone rise. Let the speculars go white.', {
    toneGrey: 23,
    toneSlope: 29.8,
    toneShoulder: 2.85,
    toneToe: 3.35,
    toneFloor: 0.03,
    toneWhite: 1.2,
    toneBleach: 17,
  }),
  look('Cloud bank', 'Trade contrast for texture across a wide range of cloudy whites.', {
    toneGrey: 29,
    toneSlope: 18.4,
    toneShoulder: 1.55,
    toneToe: 2.55,
    toneFloor: 0.23,
    toneBleach: 5.3,
  }),
  look(
    'Night glass',
    'Keep the color of neon and fire in a dark room. Preserve the glow around each source.',
    {
      toneGrey: 19.4,
      toneSlope: 17.3,
      toneShoulder: 2.22,
      toneToe: 2.9,
      toneFloor: 0.06,
      toneWhite: 3.43,
      toneBleach: 2.2,
    },
  ),
  look('Faded slide', 'Give low light a soft base and gently mute daylight above the lip.', {
    toneMix: 77,
    toneGrey: 27,
    toneSlope: 20,
    toneToe: 2.12,
    toneFloor: 0.78,
    toneWhite: 1.25,
    toneBleach: 10,
  }),
] as const
