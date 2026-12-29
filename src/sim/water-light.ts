import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'
export { mercuryIndex } from '@waterfallsim/studio/scene/liquids'

export const waterLight = defineDials({
  innerScatter: [
    0.88,
    'Body scatter',
    0,
    2.5,
    0.01,
    '×',
    'Fill deep folds of whitewater with light scattered by entrained air. A clear crest still shows the rock behind it.',
  ],
  cellScale: [
    1,
    'Foam cell size',
    0.25,
    4,
    0.01,
    '×',
    'Set the size of the rolling pockets of whitewater. The texture stretches as the water gains speed.',
  ],
  veilThreads: [
    0.76,
    'Silk threads',
    0,
    2.5,
    0.01,
    '×',
    'Catch light on small strands shearing away from larger folds. Fine lines fade as the camera moves back.',
  ],
  thinRim: [
    0.78,
    'Transmitted rim',
    0,
    3,
    0.01,
    '×',
    'Pass sunlight through the thin edges of the falling sheet. Look toward the sun through the water.',
  ],
  bowGain: [
    0.65,
    'Spray rainbow',
    0,
    6,
    0.01,
    '×',
    'Face away from a low sun. Look about 42° from your shadow in water or 49° in liquid methane. Zero removes all bows.',
  ],
  bowWidth: [
    0.53,
    'Bow softness',
    0.12,
    2.5,
    0.01,
    '°',
    'Widen each color across the arc. A mist of small drops produces a broad, pale bow.',
  ],
  bowChroma: [
    1,
    'Bow dispersion',
    0,
    3,
    0.01,
    '×',
    'Vary the separation of the red and violet edges. At zero the bow becomes white.',
  ],
  bowEcho: [
    0.19,
    'Second bow',
    0,
    1,
    0.01,
    '',
    'Two internal reflections reverse the colors. This arc sits outside the main bow for water and inside it for methane.',
  ],
  bowMoon: [
    0,
    'Moonbow',
    0,
    8,
    0.01,
    '×',
    'Use the orbiting moon as a second source. Raise moonlight and face away from the moon toward airborne water.',
  ],
  bowVeil: [
    0,
    'Rainbow mist',
    0,
    3,
    0.01,
    '×',
    'Reveal a volume of backlit droplets in front of the scenery. Zero leaves just the simulated spray.',
  ],
  bowX: [
    -0.5,
    'Cloud across',
    -20,
    20,
    0.05,
    'm',
    'Slide the center of the droplet cloud between the banks.',
  ],
  bowLift: [
    2.5,
    'Cloud height',
    0,
    28,
    0.05,
    'm',
    'Lift the mist off the water. A high cloud can carry both bows above the lip.',
  ],
  bowZ: [
    1.5,
    'Cloud reach',
    -18,
    22,
    0.05,
    'm',
    'Move the mist downstream from the plunge, or back above the river.',
  ],
  bowSpan: [
    7.5,
    'Cloud width',
    0.25,
    60,
    0.05,
    'm',
    'Spread the reflecting spray sideways across the basin.',
  ],
  bowHeight: [
    4.5,
    'Cloud thickness',
    0.25,
    35,
    0.05,
    'm',
    'Spread the mist vertically about its center. Low values break the rainbow at the top.',
  ],
  bowDepth: [
    3.6,
    'Cloud depth',
    0.25,
    32,
    0.05,
    'm',
    'Extend the spray along the valley. Nearby rocks still cut off the light.',
  ],
  bowPatch: [
    0.44,
    'Mist gaps',
    0,
    1,
    0.01,
    '',
    'Break up the colors with billows of airborne water. Zero is an even veil.',
  ],
  bowTravel: [
    0.24,
    'Mist drift',
    -3,
    3,
    0.01,
    'm/s',
    'Carry the gaps in the rainbow sideways with the wind. Negative values reverse the drift.',
  ],
  bowRain: [
    0.52,
    'Rain curtain',
    0,
    2,
    0.01,
    '×',
    'Spread the bow beyond the waterfall when rain, drizzle or sideways rain is active.',
  ],
  bowRadius: [
    1,
    'Angular scale',
    0.28,
    1.7,
    0.001,
    '×',
    'At 1, use the radius calculated from the optical index. Reduce this to fit a full circle in a wide shot.',
  ],
  bowGap: [
    0,
    'Second arc offset',
    -12,
    22,
    0.05,
    '°',
    'Move only the second bow. Zero keeps the angle for two internal reflections, inside the main bow for methane.',
  ],
  bowEchoWidth: [
    1.23,
    'Second arc softness',
    0.25,
    4,
    0.01,
    '×',
    'Spread the reversed spectrum of the second arc independently of the first.',
  ],
  bowTurn: [
    0,
    'Arc pan',
    -90,
    90,
    0.1,
    '°',
    'Offset the apparent source horizontally. Zero follows the real sun direction.',
  ],
  bowTilt: [
    0,
    'Arc tilt',
    -55,
    55,
    0.1,
    '°',
    'Raise the center of the bow above its physical position. Zero keeps the antisolar point.',
  ],
  bowDark: [
    0.41,
    'Alexander band',
    0,
    1,
    0.01,
    '',
    'Reduce light between the two arcs where fewer rays leave the drops. Methane has overlapping rays and no dark gap.',
  ],
  bowFill: [0.25, 'Inner glow', 0, 1, 0.01, '', 'Add the pale scattered light inside the first bow.'],
  bowIridescence: [
    0.18,
    'Interference',
    0,
    1.5,
    0.01,
    '',
    'Add faint, repeating colors just inside the main bow. Use a narrow drop distribution to see more arcs.',
  ],
  bowDiameter: [
    0.65,
    'Mist drop diameter',
    0.035,
    2.6,
    0.005,
    'mm',
    'Smaller mist drops space the interference bands farther apart and soften the spectrum.',
  ],
  bowScatter: [
    0.42,
    'Mist size variation',
    0,
    1,
    0.01,
    '',
    'Mix unequal droplet sizes. A wider distribution washes out the fine interference arcs first.',
  ],
  bowSaturation: [
    1,
    'Spectrum saturation',
    0,
    2,
    0.01,
    '×',
    'Move between a white fogbow and strongly separated spectral colors.',
  ],
  bowHue: [
    0,
    'Spectrum shift',
    -180,
    180,
    1,
    '°',
    'Rotate the visible colors without moving the arcs. Zero preserves the normal band order.',
  ],
  bowPolar: [
    0,
    'Polarizer',
    0,
    1,
    0.01,
    '',
    'Darken parts of the polarized arc. Rotate the filter to move the extinction points.',
  ],
  bowAxis: [
    0,
    'Polarizer angle',
    0,
    180,
    0.5,
    '°',
    'Rotate the polarizer around the optical source. Raise Polarizer to see the effect.',
  ],
  metalK: [
    3.061,
    'Metal extinction κ',
    0.05,
    8,
    0.001,
    '',
    'Imaginary part of the refractive index. Higher extinction makes the mercury surface more reflective.',
  ],
  metalRough: [
    0.114,
    'Metal roughness',
    0.04,
    0.65,
    0.001,
    '',
    'Spread silver highlights across the pool, river, falling metal and drops.',
  ],
  metalReflect: [
    1,
    'Silver reflection',
    0,
    2.5,
    0.01,
    '×',
    'Set the strength of reflected light in liquid metal. One uses the conductor reflectance.',
  ],
  metalNeck: [
    0.76,
    'Metal beading',
    0,
    1.5,
    0.01,
    '×',
    'Pull the metal into round ligaments and pinched droplets. The surface tension and fall time govern breakup.',
  ],
  metalCords: [
    11,
    'Silver strands',
    2,
    36,
    1,
    '',
    'Set how many separate rivulets can form across the falling metal.',
  ],
  metalWobble: [
    0.55,
    'Capillary roll',
    0,
    2,
    0.01,
    '×',
    'Roll the reflection around each moving ligament. Raise this to exaggerate small ripples in the metal.',
  ],
  metalMouth: [
    0.92,
    'Contact flare',
    0,
    2,
    0.01,
    '×',
    'Widen each liquid-metal thread just above the pool. The last curve flattens into the reflective surface.',
  ],
  metalRise: [
    0.14,
    'Silver meniscus',
    0,
    0.36,
    0.005,
    'm',
    'Raise a rounded reflective collar where a thread lands. Flow, gravity, tension and freeze change its height.',
  ],
  metalSpread: [
    1,
    'Collar width',
    0.45,
    2,
    0.01,
    '×',
    'Set how far each collar reaches across the pool. Wide collars meet between closely spaced strands.',
  ],
  metalWake: [
    1,
    'Metal ripples',
    0,
    2,
    0.01,
    '×',
    'Transfer the pulses in each strand to the wave grid. Set plunge and ripple height above zero to see the rings spread.',
  ],
})

/** Unpolarized Fresnel power for air → complex index η + iκ. */
export function conductorFresnel(cosine: number, eta: number, k: number) {
  const c = Math.min(1, Math.abs(cosine))
  const sin2 = 1 - c * c
  const u = eta * eta - k * k - sin2
  // For complex index m = η + iκ, let u + iv = m² − sin²θ. Squaring a + ib gives
  // a² − b² = u and a² + b² = hypot(u,v) = ab. Add these to get the real part a =
  // √((ab + u)/2) used in both polarizations.
  const ab = Math.hypot(u, 2 * eta * k)
  const x = 2 * c * Math.sqrt(Math.max(0, (ab + u) / 2))
  const y = ab + c * c
  const z = c * c * ab + sin2 * sin2
  const rs = (y - x) / (y + x)
  // Average the two reflected powers. Looking straight down, both reduce to
  // ((η−1)² + κ²)/((η+1)² + κ²). With η = 1.485 and κ = 3.061 this gives .61788.
  return 0.5 * rs * (1 + (z - x * sin2) / (z + x * sin2))
}

/** Radius about the antisolar point at stationary deviation. One or two internal reflections. */
export function bowAngle(ior: number, order: 1 | 2) {
  const p = order + 1
  if (ior <= 1 || ior >= p) return undefined
  // Rays bunch up where the exit angle barely changes with incidence. At n = 1.333
  // the primary peaks at i ≈ 59.41°. Moving i a degree either way shrinks the
  // 42.08° radius by just .022°.
  // Differentiate sin i = n sin r. At a turning point of p·r − i, p·dr/di = 1 so p
  // cos i = n cos r. Squaring eliminates r and leaves (p²−1) sin²i = p²−n².
  const sinI = Math.sqrt((p * p - ior * ior) / (p * p - 1))
  const i = Math.asin(sinI)
  const r = Math.asin(sinI / ior)
  // The primary radius is a maximum and the secondary a minimum. With the three
  // shifts below around 1.333, red to blue runs 42.56° → 41.21° on the first bow
  // and 50.02° → 52.45° on the second.
  const radius = order === 1 ? 4 * r - 2 * i : Math.PI + 2 * i - 6 * r
  return radius > 0 && radius < Math.PI ? radius : undefined
}

// The optical approximation uses three bands. Match the prism in rayVS.
export const dispersion = [-0.0033, 0, 0.006] as const

// Relative to the user's optical index, never a replacement for it.
// Methane shifts approximate the 670, 583 and 400 nm entries at 90 K
// in Martonchik & Orton, https://doi.org/10.1364/AO.33.008306
export function sprayDispersion(s: Settings) {
  const methane = shareOf(s, 'Methane')
  return methane
    ? ([dispersion[0] + 0.0013 * methane, 0, dispersion[2] + 0.002 * methane] as const)
    : dispersion
}

const radians = Math.PI / 180
export function sprayAngle(s: Settings, shift: number, order: 1 | 2) {
  const radius = bowAngle(s.ior + shift * s.bowChroma, order)
  if (radius === undefined) return
  const a = radius * s.bowRadius + (order === 2 ? s.bowGap * radians : 0)
  return a > 0 && a < Math.PI ? a : undefined
}

function cone(s: Settings, order: 1 | 2) {
  return sprayDispersion(s).map((shift) => {
    const a = sprayAngle(s, shift, order)
    // A cosine outside the unit interval turns off an unavailable ray.
    return a === undefined ? 4 : Math.cos(a)
  })
}

/** Approximate angular fringe scale in degrees. The broadening follows
 * the small-angle Airy scaling with diameter at a representative wavelength. */
// Eight times the diameter squeezes the spacing by 8^(2/3) = 4. Drops of .25 and 2
// mm give about 1.016° and .254° respectively.
export const fringeSpacing = (s: Settings) => 0.64 * (0.5 / s.bowDiameter) ** (2 / 3)

type SkySource = { azimuth: number; altitude: number }
export function bowSource(s: Settings, star?: SkySource) {
  const az = (180 - (star?.azimuth ?? s.sun) - s.bowTurn) * radians
  const altitude = ((star?.altitude ?? s.elevation) - s.bowTilt) * radians
  return [Math.sin(az) * Math.cos(altitude), Math.sin(altitude), Math.cos(az) * Math.cos(altitude)] as const
}

export function waterLightUniforms(s: Settings, star?: SkySource) {
  return [
    s.innerScatter,
    s.cellScale,
    s.veilThreads,
    s.thinRim,
    ...cone(s, 1),
    s.bowGain,
    ...cone(s, 2),
    s.bowEcho,
    (Math.PI * s.bowWidth) / 180,
    s.bowMoon,
    s.metalCords,
    s.metalWobble,
    s.metalK,
    s.metalRough,
    s.metalReflect,
    s.metalNeck,
    ...bowSource(s, star),
    s.bowVeil,
    s.bowX,
    s.bowLift,
    s.bowZ,
    s.bowPatch,
    1 / s.bowSpan,
    1 / s.bowHeight,
    1 / s.bowDepth,
    s.bowTravel,
    s.bowDark,
    s.bowFill,
    s.bowEchoWidth,
    s.weather === 'Drizzle' || s.weather === 'Rain' || s.weather === 'Sideways rain'
      ? (s.bowRain * s.rain) / 100
      : 0,
    s.bowIridescence,
    fringeSpacing(s) * radians,
    s.bowScatter,
    Math.max(0, 1 - s.bowDiameter / 0.2),
    s.bowSaturation,
    s.bowHue * radians,
    s.bowPolar,
    s.bowAxis * radians,
    s.metalMouth,
    s.metalRise,
    s.metalSpread,
    s.metalWake,
  ]
}
