import { defineDials } from './dials'
import type { Settings } from './settings'

export const {
  defaults: meridianDefaults,
  controls: meridianControls,
  advice: meridianAdvice,
} = defineDials({
  signalTower: [
    0,
    'Signal tower',
    0,
    1.8,
    0.01,
    '×',
    'Raise a copper-domed lighthouse on the left bank. Zero removes it.',
  ],
  tideWheel: [
    0,
    'Tide wheel',
    0,
    1.65,
    0.01,
    '×',
    'Scale the paddle wheel and its bearings on the right of the falls. Zero removes them.',
  ],
  orrery: [
    0,
    'Orrery size',
    0,
    2,
    0.01,
    '×',
    'Set the size of the mechanical sky model at the jetty head. It can stand alone. Zero removes it.',
  ],
  jetty: [
    0,
    'Jetty length',
    0,
    12,
    0.1,
    'm',
    'Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it.',
  ],
  skiff: [
    0,
    'Rowing skiff',
    0,
    1.6,
    0.01,
    '×',
    'Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it.',
  ],
  jettyX: [
    -0.62,
    'Jetty head X',
    -7,
    7,
    0.01,
    'm',
    'Slide the orrery, jetty and skiff together across the pool.',
  ],
  jettyZ: [
    2.35,
    'Jetty head Z',
    -2,
    10,
    0.01,
    'm',
    'Move the orrery, jetty and skiff downstream. The waterfall runs near −2 m.',
  ],
  jettyYaw: [
    0,
    'Jetty heading',
    -180,
    180,
    0.1,
    '°',
    'Turn the jetty, skiff and the face of the orrery together. Zero faces the viewing bank.',
  ],
  meridianDial: [
    56,
    'Meridian dial',
    0,
    360,
    1,
    '°',
    'Turn the pointer clockwise. Match it to the diamond on the outer rim to open the two brass shells.',
  ],
  tideDrive: [
    2.4,
    'Clockwork speed',
    -8,
    8,
    0.05,
    ' rpm',
    'Turn the paddle wheel and the orbit rings. Negative speeds reverse them. Zero holds them still.',
  ],
  signalHue: [
    35,
    'Signal hue',
    0,
    360,
    1,
    '°',
    'Tint the tower windows, the lanterns on the boat and jetty, and the light inside the orrery.',
  ],
  signalPower: [
    1,
    'Signal light',
    0,
    4,
    0.01,
    '×',
    'Brighten the signal glass. At zero the lamps and the orrery go dark.',
  ],
  verdigris: [
    0.51,
    'Verdigris',
    0,
    1,
    0.01,
    '',
    'Grow a green patina on brass fittings and copper roof panels.',
  ],
})

type Key = keyof typeof meridianDefaults

// Only these dimensions change the shoreline raster or the baked geometry.
// Use the same set for the terrain cache, the morph and modulation.
export const meridianTerrain = [
  'signalTower',
  'tideWheel',
  'orrery',
  'jetty',
  'skiff',
  'jettyX',
  'jettyZ',
  'jettyYaw',
] as const satisfies readonly Key[]

const rad = Math.PI / 180
export const indexBearing = 315
export const wheelYaw = -31 * rad
export const wheelHub = (s: Settings) => [2.35, 1.63 * s.tideWheel, 0.41] as const
export const orreryHub = (s: Settings) => [s.jettyX, 0.41 + 2.26 * s.orrery, s.jettyZ] as const
export const jettyStart = (s: Settings) => 0.79 * s.orrery
export function skiffOffset(s: Settings) {
  const u = s.jetty > 0 ? 1.1 + 0.72 * s.skiff : 0
  const v =
    s.jetty > 0 ? jettyStart(s) + 0.34 + 1.78 * s.skiff : s.orrery > 0 ? 1.18 * s.orrery + 1.9 * s.skiff : 0
  return [u, v] as const
}

export function meridianUniforms(s: Settings) {
  // A cam lifts both shells as the pointer enters the slot. The stops at
  // 0° and 360° coincide, even if the index is moved across north.
  const distance = Math.abs(((s.meridianDial - indexBearing + 540) % 360) - 180)
  const x = Math.max(0, Math.min(1, (22 - distance) / 20))
  const [u, v] = skiffOffset(s)
  const heading = s.jettyYaw * rad
  const cos = Math.cos(heading),
    sin = Math.sin(heading)
  return [
    ...wheelHub(s),
    s.tideWheel,
    ...orreryHub(s),
    s.orrery,
    s.jettyX + u * cos + v * sin,
    s.jettyZ - u * sin + v * cos,
    s.skiff,
    heading,
    wheelYaw,
    heading,
    (s.tideDrive * Math.PI) / 30,
    s.meridianDial * rad,
    s.signalHue * rad,
    s.signalPower,
    s.verdigris,
    x * x * (3 - 2 * x),
  ]
}
