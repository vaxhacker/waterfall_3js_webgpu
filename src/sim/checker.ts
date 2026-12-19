import { defineDials } from './dials'
import type { Settings } from './settings'

export const checker = defineDials({
  checkerBall: [
    0,
    'Checkerball radius',
    0,
    2,
    0.01,
    'm',
    'Place a bouncing checker sphere over the water. Zero removes the sphere and stops new impact rings.',
  ],
  checkerX: [-0.5, 'Checkerball X', -8, 8, 0.05, 'm', 'Set the center of the horizontal path.'],
  checkerZ: [
    2.45,
    'Checkerball Z',
    -5,
    10,
    0.05,
    'm',
    'Bring the ball toward the lens or send it toward the plunge.',
  ],
  checkerHeight: [
    2.45,
    'Bounce height',
    0,
    7,
    0.01,
    'm',
    'Choose the rise above the water. Gravity sets the time of flight.',
  ],
  checkerReach: [2.12, 'Bounce travel', 0, 6, 0.01, 'm', 'Stretch the path to either side of the center.'],
  checkerRate: [
    0.11,
    'Sideways rate',
    0,
    1.5,
    0.005,
    'Hz',
    'Set horizontal cycles per second separately from the bounce.',
  ],
  checkerSpin: [
    0.34,
    'Checker spin',
    -3,
    3,
    0.005,
    'Hz',
    'Rotate the grid around the tilted pole. Negative values reverse the spin.',
  ],
  checkerTilt: [17, 'Checker tilt', -90, 90, 0.5, '°', 'Lean the axis of rotation.'],
  checkerTiles: [
    16,
    'Checker divisions',
    4,
    44,
    2,
    '',
    'Set the number of colored and white squares around the equator.',
  ],
  checkerHue: [0, 'Checker hue', 0, 360, 1, '°', 'Choose the ink on alternating squares.'],
  checkerGloss: [
    0.51,
    'Enamel gloss',
    0,
    1,
    0.01,
    '',
    'Control the specular highlight and environmental reflection.',
  ],
  checkerSquash: [
    0.1,
    'Bounce squash',
    0,
    0.6,
    0.01,
    '',
    'Compress the ball at contact and widen it to conserve its volume.',
  ],
  checkerRipple: [
    0.87,
    'Bounce ripples',
    0,
    2,
    0.01,
    '×',
    'Send a disturbance through the same wave grid used by skipping stones.',
  ],
  checkerFloor: [
    0,
    'Checker floor',
    0,
    1,
    0.01,
    '',
    'Print a perspective checkerboard onto the surface. Water motion and reflection remain visible.',
  ],
  floorSize: [
    0.83,
    'Floor tile size',
    0.12,
    4,
    0.01,
    'm',
    'Set the width of a square in world units. The distant grid fades to avoid shimmer.',
  ],
  floorHue: [241, 'Floor hue', 0, 360, 1, '°', 'Choose the color of the dark floor tiles.'],
  floorSpin: [0, 'Floor rotation', -180, 180, 0.5, '°', 'Rotate the grid around the center of the pool.'],
  floorScroll: [
    0,
    'Floor scroll',
    -6,
    6,
    0.01,
    'm/s',
    'Scroll the grid upstream or downstream under the checkerball.',
  ],
  floorContrast: [0.92, 'Tile contrast', 0, 1, 0.01, '', 'Separate the dark and light floor squares.'],
})

export const checkerRecipes = {
  'Trade show': {
    checkerBall: 0.91,
    checkerFloor: 0.85,
    checkerTiles: 16,
    checkerSpin: 0.42,
    checkerHeight: 2.9,
  },
  'Oil slick': {
    checkerBall: 0.63,
    checkerHue: 163,
    checkerFloor: 0.37,
    floorScroll: -0.73,
    floorSpin: 33,
    floorHue: 295,
    checkerGloss: 0.94,
  },
  'Endless floor': { checkerFloor: 0.94, floorSize: 0.59, floorHue: 219, floorScroll: 1.7 },
  Off: { checkerBall: 0, checkerFloor: 0 },
} satisfies Record<string, Partial<Settings>>

// Continuous parabola with a new vertical impulse at each water contact.
// Keep the vertex, shadow and water impact on one simulation clock.
export function checkerState(s: Settings, t: number) {
  const period = 2 * Math.sqrt((2 * s.checkerHeight) / s.gravity)
  const cycles = period ? t / period : 0
  const phase = cycles - Math.floor(cycles)
  const lift = 4 * phase * (1 - phase) * s.checkerHeight
  const squash = 1 - s.checkerSquash * Math.exp(-32 * lift) * Math.min(1, s.checkerHeight * 10)
  const x = s.checkerX + s.checkerReach * Math.sin(t * 2 * Math.PI * s.checkerRate)
  return { x, y: lift + s.checkerBall * squash, z: s.checkerZ, period, phase, squash, lift }
}
export function checkerUniforms(s: Settings, t: number) {
  const { x, y, z, squash, lift } = checkerState(s, t)
  return [
    x,
    y,
    z,
    s.checkerBall,
    s.checkerHue / 360,
    Math.round(s.checkerTiles / 2) * 2,
    (s.checkerTilt * Math.PI) / 180,
    s.checkerSpin,
    squash,
    lift,
    s.checkerGloss,
    s.checkerFloor,
    s.floorSize,
    s.floorHue / 360,
    (s.floorSpin * Math.PI) / 180,
    s.floorScroll,
    s.floorContrast,
    0,
    0,
    0,
  ]
}
