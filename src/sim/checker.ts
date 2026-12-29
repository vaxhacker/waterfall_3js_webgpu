import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { FLOOR_SIDE } from '@waterfallsim/studio/scene/hard-floor'
import type { Body } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { Vector3 } from 'three'

export const checker = defineDials({
  checkerBall: [
    0,
    'Checkerball radius',
    0,
    2,
    0.01,
    'm',
    'Place a bouncing checker sphere in the scene. Zero removes the sphere and stops new impact rings.',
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
    'Set the launch height. Restitution and drag reduce the next bounce. Set zero to turn off the upward drive.',
  ],
  checkerReach: [
    2.12,
    'Bounce travel',
    0,
    6,
    0.01,
    'm',
    'Set the reach of the sideways push. Zero lets the ball drift freely.',
  ],
  checkerRate: [
    0.11,
    'Sideways rate',
    0,
    1.5,
    0.005,
    'Hz',
    'Set the rhythm of the sideways push. Zero lets wind, currents and collisions steer the ball.',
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
    'Checker pattern',
    0,
    1,
    0.01,
    '',
    'Print a checkerboard on water or on the solid surface beneath puddles when Hard floor is on.',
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

const turn = 2 * Math.PI
export interface CheckerDrive {
  x: number
  z: number
  phase: number
  compression: number
}

export function launchChecker(s: Settings, level: number): Body {
  return {
    kind: 'Checkerball',
    p: new Vector3(s.checkerX, level + s.checkerBall, s.checkerZ),
    v: new Vector3(turn * s.checkerRate * s.checkerReach, Math.sqrt(2 * s.gravity * s.checkerHeight), 0),
    radius: s.checkerBall,
    age: 0,
    skips: 0,
    angle: 0,
    drive: { x: s.checkerX, z: s.checkerZ, phase: 0, compression: 0 },
  }
}

// A driven spring supplies the demo's side-to-side motion. Integrate only
// forces here so a shove, gust or stone can knock the ball off course.
export function steerChecker(s: Settings, b: Body, dt: number) {
  const { p, v, drive } = b
  if (!drive) return
  b.angle = (b.angle + dt * turn * s.checkerSpin) % turn
  drive.compression *= Math.exp(-dt * 14)
  const omega = turn * s.checkerRate
  if (!omega || !s.checkerReach) return
  const offset = p.x - drive.x
  const reach = s.checkerReach * Math.sin(drive.phase)
  const speed = omega * s.checkerReach * Math.cos(drive.phase)
  v.x += dt * (-omega * omega * offset + 4 * (reach - offset) + 3 * (speed - v.x))
  v.z += dt * (drive.z - p.z - 1.5 * v.z)
  drive.phase = (drive.phase + dt * omega) % turn
}

// Compress while immersed, then give the ball a kick at the actual
// turnaround. With the drive off this is an ordinary buoyant ball.
export function reboundChecker(s: Settings, b: Body, depth: number, incoming: number, dt: number) {
  const { drive, radius, v } = b
  if (!drive || !s.checkerHeight || !s.bounce || incoming > 0) return
  const speed = Math.sqrt(2 * s.gravity * s.checkerHeight * s.bounce)
  // Resolve even the smallest ball over at least two ticks, and bound
  // the force when switching on a ball that is already deep underwater.
  const stroke = Math.max(2 * dt * speed, 0.22 * radius)
  const compression = Math.min(1, depth / stroke)
  v.y += (speed * speed * compression * dt) / stroke
  if (v.y >= 0) v.y = Math.max(v.y, speed)
  drive.compression = Math.max(drive.compression, compression * Math.min(1, s.checkerHeight / radius))
}

export function checkerScale(s: Settings, b: Body) {
  return 1 - s.checkerSquash * (b.drive?.compression ?? 0)
}

export function checkerUniforms(s: Settings, b?: Body, dt = 0, surface = 0) {
  const x = b ? b.p.x + dt * b.v.x : 0
  const y = b ? b.p.y + dt * b.v.y : 0
  const z = b ? b.p.z + dt * b.v.z : 0
  const radius = b?.radius ?? 0
  const squash = b ? checkerScale(s, b) : 1
  return [
    x,
    y,
    z,
    radius,
    s.checkerHue / 360,
    Math.round(s.checkerTiles / 2) * 2,
    (s.checkerTilt * Math.PI) / 180,
    (b?.angle ?? 0) + dt * turn * s.checkerSpin,
    squash,
    Math.max(0, y - radius * squash - surface),
    s.checkerGloss,
    s.checkerFloor,
    s.floorSize,
    s.floorHue / 360,
    (s.floorSpin * Math.PI) / 180,
    s.floorScroll,
    s.floorContrast,
    s.hardFloor ? FLOOR_SIDE : 0,
    0,
    0,
  ]
}
