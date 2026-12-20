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
    'Raise a copper-domed lighthouse on a stone pier. Zero removes it.',
  ],
  towerX: [
    -5.21,
    'Lighthouse X',
    -9,
    9,
    0.01,
    'm',
    'Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall.',
  ],
  towerZ: [
    -4.33,
    'Lighthouse Z',
    -8,
    8,
    0.01,
    'm',
    'Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge.',
  ],
  tideWheel: [
    0,
    'Tide wheel',
    0,
    1.65,
    0.01,
    '×',
    'Scale the paddle wheel, bearings and stone piers together. Zero removes them.',
  ],
  tideX: [
    2,
    'Wheel axle X',
    -7,
    7,
    0.01,
    'm',
    'Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle.',
  ],
  tideZ: [
    2.4,
    'Wheel axle Z',
    -2,
    10,
    0.01,
    'm',
    'Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves.',
  ],
  tideYaw: [
    -31,
    'Wheel heading',
    -180,
    180,
    0.1,
    '°',
    'Turn the whole mill and its wake. Zero points the axle toward the viewing bank.',
  ],
  tideDraft: [
    0.16,
    'Paddle draft',
    0.04,
    0.4,
    0.01,
    'm',
    'Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1×.',
  ],
  tideSpray: [
    0,
    'Paddle spray',
    0,
    100,
    1,
    '%',
    'Set how many drops the rising paddles shed. Clockwork speed sets their direction and launch speed.',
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
  orreryClock: [
    0,
    'Astronomical clock',
    0,
    1,
    1,
    '',
    'Add a Roman dial, exposed gears and a stone pedestal to the orrery. Set Orrery size above zero to see it.',
  ],
  orreryLift: [
    0,
    'Orrery pedestal',
    0,
    2,
    0.01,
    'm',
    'Extend the stone drum under the orrery or clock. Raise the dial above the jetty lanterns.',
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
  skiffLamp: [
    0.7,
    'Bow lantern',
    0,
    1.2,
    0.01,
    '×',
    'Scale the lantern bolted to the skiff’s forward deck. Zero removes it and leaves the jetty lights on.',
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
    'Turn the paddle wheel, orrery rings and clock gears. Negative speeds reverse them. Zero holds them still.',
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

// The World panel and the island scene use the same assembly, including
// the landing, so it can be transplanted without changing the landscape.
export const clockLanding = {
  orrery: 0.9,
  orreryClock: 1,
  orreryLift: 0.91,
  jetty: 7.5,
  jettyX: 2.59,
  jettyZ: 3.78,
  jettyYaw: -6.8,
  meridianDial: 49,
  tideDrive: 2.4,
  signalHue: 31,
  signalPower: 0.96,
  verdigris: 0.62,
} as const satisfies Partial<typeof meridianDefaults>

// Only these dimensions change the shoreline raster or the baked geometry.
// Use the same set for the terrain cache, the morph and modulation.
export const meridianTerrain = [
  'signalTower',
  'towerX',
  'towerZ',
  'tideWheel',
  'tideX',
  'tideZ',
  'tideYaw',
  'tideDraft',
  'tideSpray',
  'orrery',
  'orreryClock',
  'orreryLift',
  'jetty',
  'skiff',
  'skiffLamp',
  'jettyX',
  'jettyZ',
  'jettyYaw',
] as const satisfies readonly Key[]

const rad = Math.PI / 180
export const indexBearing = 315
export const wheelYaw = (s: Settings) => s.tideYaw * rad
export const wheelHub = (s: Settings) => [s.tideX, (1.79 - s.tideDraft) * s.tideWheel, s.tideZ] as const
export const orreryHub = (s: Settings) => [s.jettyX, 0.41 + s.orreryLift + 2.26 * s.orrery, s.jettyZ] as const
// Start on the lip of the drum so the first two lantern posts land
// outside its curved wall. The original bare plinth has a narrower foot.
export const jettyStart = (s: Settings) =>
  (s.orreryClock ? 1.2 : s.orreryLift ? 1.07 : 0.79) * s.orrery
export function skiffOffset(s: Settings) {
  const u = s.jetty > 0 ? 1.1 + 0.72 * s.skiff : 0
  const drum = s.orreryClock ? 1.37 : s.orreryLift ? 1.24 : 1.18
  const v =
    s.jetty > 0 ? jettyStart(s) + 0.34 + 1.78 * s.skiff : s.orrery > 0 ? drum * s.orrery + 1.9 * s.skiff : 0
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
    wheelYaw(s),
    heading,
    (s.tideDrive * Math.PI) / 30,
    s.meridianDial * rad,
    s.signalHue * rad,
    s.signalPower,
    s.verdigris,
    x * x * (3 - 2 * x),
  ]
}
