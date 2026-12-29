import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const {
  defaults: waterfrontDefaults,
  controls: waterfrontControls,
  advice: waterfrontAdvice,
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
    'Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed.',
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
    0,
    'Bow lantern',
    0,
    1.2,
    0.01,
    '×',
    'Hang a storm lantern over the skiff’s bow seat and set its size. Zero leaves it off. The jetty keeps its own lights.',
  ],
  jettyX: [
    -0.62,
    'Jetty head X',
    -7,
    7,
    0.01,
    'm',
    'Slide the jetty and skiff together across the pool.',
  ],
  jettyZ: [
    2.35,
    'Jetty head Z',
    -2,
    10,
    0.01,
    'm',
    'Move the jetty and skiff downstream. The waterfall runs near −2 m.',
  ],
  jettyYaw: [
    0,
    'Jetty heading',
    -180,
    180,
    0.1,
    '°',
    'Turn the jetty and skiff together. Zero faces the viewing bank.',
  ],
  tideDrive: [
    2.4,
    'Wheel speed',
    -8,
    8,
    0.05,
    ' rpm',
    'Turn the paddle wheel. Negative speeds reverse it. Zero holds it still.',
  ],
  signalHue: [
    35,
    'Signal hue',
    0,
    360,
    1,
    '°',
    'Tint the tower windows and the lanterns on the boat and jetty.',
  ],
  signalPower: [
    1,
    'Signal light',
    0,
    4,
    0.01,
    '×',
    'Brighten the signal glass. At zero the lamps go dark.',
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

type Key = keyof typeof waterfrontDefaults

// Only these dimensions change the shoreline raster or the baked geometry.
// Use the same set for the terrain cache, the morph and modulation.
export const waterfrontTerrain = [
  'signalTower',
  'towerX',
  'towerZ',
  'tideWheel',
  'tideX',
  'tideZ',
  'tideYaw',
  'tideDraft',
  'tideSpray',
  'jetty',
  'skiff',
  'skiffLamp',
  'jettyX',
  'jettyZ',
  'jettyYaw',
] as const satisfies readonly Key[]

const rad = Math.PI / 180
export const wheelYaw = (s: Settings) => s.tideYaw * rad
export const wheelHub = (s: Settings) => [s.tideX, (1.79 - s.tideDraft) * s.tideWheel, s.tideZ] as const
export function skiffOffset(s: Settings) {
  if (!s.jetty) return [0, 0] as const
  return [1.1 + 0.72 * s.skiff, 0.34 + 1.78 * s.skiff] as const
}

export function waterfrontUniforms(s: Settings) {
  const [u, v] = skiffOffset(s)
  const heading = s.jettyYaw * rad
  const cos = Math.cos(heading),
    sin = Math.sin(heading)
  return [
    ...wheelHub(s),
    s.tideWheel,
    s.jettyX + u * cos + v * sin,
    s.jettyZ - u * sin + v * cos,
    s.skiff,
    heading,
    wheelYaw(s),
    s.jetty,
    (s.tideDrive * Math.PI) / 30,
    s.skiffLamp,
    s.signalHue * rad,
    s.signalPower,
    s.verdigris,
    0,
  ]
}
