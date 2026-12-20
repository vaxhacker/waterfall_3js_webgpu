import { defineDials } from './dials'
import type { Settings } from './settings'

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
    'Turn toward the spray with your back to a low sun. Look about 42° from your shadow. Zero removes both bows.',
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
    'Light reflected twice inside a drop produces a larger, dimmer arc with the colors reversed.',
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
})

// Liquid mercury at 546.1 nm. Keep the stable Liquid metal identifier for old links.
// https://opg.optica.org/josa/abstract.cfm?uri=josa-56-11-1539
export const mercuryIndex = 1.485

/** Unpolarized Fresnel power for air → complex index η + iκ. */
export function conductorFresnel(cosine: number, eta: number, k: number) {
  const c = Math.min(1, Math.abs(cosine))
  const sin2 = 1 - c * c
  const u = eta * eta - k * k - sin2
  const ab = Math.hypot(u, 2 * eta * k)
  const x = 2 * c * Math.sqrt(Math.max(0, (ab + u) / 2))
  const y = ab + c * c
  const z = c * c * ab + sin2 * sin2
  const rs = (y - x) / (y + x)
  return 0.5 * rs * (1 + (z - x * sin2) / (z + x * sin2))
}

/** Radius about the antisolar point at stationary deviation. One or two internal reflections. */
export function bowAngle(ior: number, order: 1 | 2) {
  const p = order + 1
  if (ior <= 1 || ior >= p) return undefined
  const sinI = Math.sqrt((p * p - ior * ior) / (p * p - 1))
  const i = Math.asin(sinI)
  const r = Math.asin(sinI / ior)
  const radius = order === 1 ? 4 * r - 2 * i : Math.PI + 2 * i - 6 * r
  return radius > 0 && radius < Math.PI ? radius : undefined
}

// The optical approximation uses three bands. Match the prism in rayVS.
export const dispersion = [-0.0033, 0, 0.006] as const

function cone(ior: number, chroma: number, order: 1 | 2) {
  return dispersion.map((shift) => {
    const a = bowAngle(ior + chroma * shift, order)
    // A cosine outside the unit interval turns off an unavailable ray.
    return a === undefined ? 4 : Math.cos(a)
  })
}

export function waterLightUniforms(s: Settings) {
  return [
    s.innerScatter,
    s.cellScale,
    s.veilThreads,
    s.thinRim,
    ...cone(s.ior, s.bowChroma, 1),
    s.bowGain,
    ...cone(s.ior, s.bowChroma, 2),
    s.bowEcho,
    (Math.PI * s.bowWidth) / 180,
    s.bowMoon,
    s.metalCords,
    s.metalWobble,
    s.metalK,
    s.metalRough,
    s.metalReflect,
    s.metalNeck,
  ]
}
