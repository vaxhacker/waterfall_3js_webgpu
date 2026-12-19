import { defineDials } from './dials'
import type { Settings } from './settings'

export const idle = defineDials({
  mystify: [
    0,
    'Bouncing vectors',
    0,
    3,
    0.01,
    '×',
    'Trace a polygon whose corners rebound independently from the screen. Two points draw a single line.',
  ],
  mystCorners: [5, 'Vector corners', 2, 12, 1, '', 'Choose a pair of endpoints or a closed wire polygon.'],
  mystCopies: [
    12,
    'Phosphor echoes',
    1,
    64,
    1,
    '',
    'Leave delayed copies of each edge. More echoes give a longer, denser wake.',
  ],
  mystGap: [0.052, 'Trace interval', 0.002, 0.3, 0.001, 's', 'Change the time between consecutive echoes.'],
  mystDrag: [0.81, 'Trail decay', 0, 1, 0.01, '', 'Dim older copies along the wake.'],
  mystSeed: [51, 'Bounce pattern', 0, 999, 1, '', 'Choose initial corner positions, speeds and headings.'],
  mystSpeed: [0.28, 'Bounce speed', 0, 2, 0.01, '×', 'Set how fast the points travel between the edges.'],
  hypercube: [
    0,
    'Tesseract',
    0,
    3,
    0.01,
    '×',
    'Connect all sixteen vertices of a four-dimensional cube through a double perspective projection.',
  ],
  hyperSize: [
    0.21,
    'Tesseract size',
    0.02,
    0.57,
    0.005,
    '',
    'Frame the projection in units of the window height.',
  ],
  hyperXW: [
    0.058,
    'XW rotation',
    -0.5,
    0.5,
    0.001,
    'Hz',
    'Turn the first and fourth axes through one another.',
  ],
  hyperYZ: [0.027, 'YZ rotation', -0.5, 0.5, 0.001, 'Hz', 'Turn the other two axes in an independent plane.'],
  hyperWY: [0.011, 'WY precession', -0.5, 0.5, 0.001, 'Hz', 'Tilt the main rotations with a third rotation.'],
  hyperDepth: [
    3.97,
    'Fourth-axis eye',
    2.12,
    10,
    0.01,
    '',
    'Approach the fourth dimension to make distant cells nest inside near ones.',
  ],
  hyperTilt: [27, 'Projection tilt', -180, 180, 1, '°', 'Rotate the projected body about its vertical axis.'],
  idleNib: [
    1.65,
    'Line diameter',
    0.3,
    9,
    0.05,
    'px',
    'Set the line width at 1080p. Narrow lines keep a continuous one-pixel core.',
  ],
  idleHalo: [
    0.62,
    'Trace glow',
    0,
    2,
    0.01,
    '×',
    'Give the quads a soft luminous skirt before the lens and exposure passes.',
  ],
  soap: [0, 'Glass bubbles', 0, 1, 0.01, '', 'Float transparent film lenses across the live image.'],
  soapCount: [
    3,
    'Bubble layers',
    1,
    6,
    1,
    '',
    'Put extra layers of smaller bubbles in front of the larger ones.',
  ],
  soapSize: [
    0.12,
    'Film radius',
    0.025,
    0.28,
    0.005,
    '',
    'Choose a typical radius relative to the available height.',
  ],
  soapDrift: [
    0.041,
    'Bubble rise',
    -0.24,
    0.24,
    0.001,
    '',
    'Set the drift speed. Negative values sink toward the bottom.',
  ],
  soapLens: [
    0.68,
    'Bubble refraction',
    -1,
    1,
    0.01,
    '',
    'Bend the moving waterfall inward, or reverse the sign for a concave lens.',
  ],
  soapSheen: [
    0.91,
    'Film iridescence',
    0,
    2,
    0.01,
    '×',
    'Color the moving shell with bands of thin-film interference.',
  ],
  soapThickness: [
    0.84,
    'Soap thickness',
    0.05,
    4,
    0.01,
    'µm',
    'Change the optical path through the shell and the spacing of its colors.',
  ],
  soapWobble: [
    0.36,
    'Film wobble',
    0,
    1,
    0.01,
    '',
    'Deform the surface and vary the drift from column to column.',
  ],
  interference: [
    0,
    'Plasma field',
    0,
    2,
    0.01,
    '×',
    'Cross two moving sets of concentric waves with a traveling sine field.',
  ],
  interferePitch: [
    14,
    'Ring frequency',
    2,
    84,
    0.2,
    '',
    'Choose the number of interference cycles across the picture.',
  ],
  interfereTravel: [
    0.21,
    'Fringe travel',
    -2,
    2,
    0.01,
    'Hz',
    'Move the two wave sources at related frequencies.',
  ],
  interfereClip: [
    0.39,
    'Plasma contrast',
    0,
    1,
    0.01,
    '',
    'Push a wash of color toward narrow luminous contours.',
  ],
  interfereOrbit: [
    0.37,
    'Source orbit',
    0,
    1,
    0.01,
    '',
    'Move the centers of the interfering waves farther from one another.',
  ],
  interfereBend: [
    0.23,
    'Plasma refraction',
    0,
    1,
    0.01,
    '',
    'Bend the waterfall along the interference field.',
  ],
  interfereSteps: [
    0,
    'Palette cycling',
    0,
    48,
    1,
    '',
    'Quantize the colors into scrolling stripes. Zero keeps continuous color.',
  ],
  brickMaze: [
    0,
    '3D maze',
    0,
    1,
    0.01,
    '',
    'Follow a looping route through a grid of brick corridors. Each ray stops at the first solid cell.',
  ],
  mazeStride: [
    0.81,
    'Maze travel',
    -4,
    4,
    0.01,
    'm/s',
    'Walk the path forward, reverse it or hold your position.',
  ],
  mazeTime: [0, 'Maze start', 0, 1, 0.001, '', 'Scrub around the full route, including the corners.'],
  mazeWindow: [
    0.63,
    'Maze windows',
    0,
    1,
    0.01,
    '',
    'Open arched views through the masonry onto the current scene.',
  ],
  mazeView: [
    76,
    'Corridor lens',
    46,
    119,
    1,
    '°',
    'Set the horizontal field of view for the ray-cast passage.',
  ],
  mazeBrick: [
    8,
    'Brick courses',
    3,
    24,
    1,
    '',
    'Change the number of bricks between the reflective floor and ceiling.',
  ],
  mazeHue: [9, 'Masonry hue', 0, 360, 1, '°', 'Change the clay color independently of the window light.'],
  mazePolish: [0.43, 'Corridor polish', 0, 1, 0.01, '', 'Increase light reflected off the stone floor.'],
  mazeEye: [
    0.49,
    'Corridor eye',
    0.12,
    0.88,
    0.01,
    '',
    'Raise or lower the viewpoint between the floor and ceiling.',
  ],
  mazeBob: [
    0.022,
    'Walking sway',
    0,
    0.11,
    0.001,
    '',
    'Add a small vertical step to the ride. Zero keeps the horizon still.',
  ],
  mazeLight: [1, 'Passage lamps', 0, 3, 0.01, '×', 'Brighten the walls, trim and pools of light.'],
})

export const idleRecipes = {
  Mystify: { mystify: 1.41, mystCopies: 23, saverDim: 0.92, saverRate: 0.73, saverRainbow: 1, saverHue: 311 },
  Qix: {
    mystify: 1.78,
    mystCorners: 2,
    mystCopies: 54,
    mystGap: 0.027,
    mystSpeed: 0.57,
    saverDim: 0.96,
    saverRainbow: 1,
  },
  Hypercube: {
    hypercube: 2,
    hyperXW: 0.034,
    hyperYZ: -0.019,
    hyperWY: 0.008,
    saverDim: 0.84,
    saverHue: 173,
    saverRainbow: 0.94,
  },
  Bubbles: { soap: 1, soapSize: 0.16, soapLens: 0.82, soapCount: 4, soapSheen: 1.2, saverDim: 0.25 },
  Moire: {
    interference: 1,
    interferePitch: 38,
    interfereTravel: 0.11,
    interfereClip: 0.87,
    saverDim: 0.48,
    saverRainbow: 0.1,
  },
  'Color cycle': {
    interference: 0.93,
    interferePitch: 6,
    interfereSteps: 13,
    interfereBend: 0.6,
    saverDim: 0.61,
    saverRainbow: 1,
  },
  Maze: { brickMaze: 1, mazeStride: 0.83, mazeWindow: 0.84, saverDim: 0.05 },
  Clear: { saverDim: 0, mystify: 0, hypercube: 0, soap: 0, interference: 0, brickMaze: 0 },
} satisfies Record<string, Partial<Settings>>

// The occupied cells and the camera share one description of the route.
// Keep the closed perimeter. A ray always hits a wall in <= 20 grid steps.
const route = [
  [1, 1],
  [4, 1],
  [4, 3],
  [7, 3],
  [7, 1],
  [9, 1],
  [9, 7],
  [6, 7],
  [6, 9],
  [1, 9],
  [1, 6],
  [4, 6],
  [4, 5],
  [1, 5],
] as const
const turns = route.map(([x, y], i) => {
  const [nx, ny] = route[(i + 1) % route.length]!
  return { x: x + 0.5, y: y + 0.5, angle: Math.atan2(ny - y, nx - x), length: Math.hypot(nx - x, ny - y) }
})
export const mazeLength = turns.reduce((total, t) => total + t.length, 0)
const walls = Array<number>(12).fill(2047)
function clear(x: number, y: number) {
  const row = Math.floor(y)
  walls[row] = walls[row]! & ~(1 << Math.floor(x))
}
for (const t of turns)
  for (let i = 0; i < t.length; i++) clear(t.x + Math.cos(t.angle) * i, t.y + Math.sin(t.angle) * i)
for (const [x, y] of [
  [2, 3],
  [3, 3],
  [3, 7],
  [5, 8],
  [7, 5],
  [8, 5],
  [6, 5],
  [8, 9],
] as const)
  clear(x, y)

export function mazePose(distance: number) {
  let left = ((distance % mazeLength) + mazeLength) % mazeLength
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i]!
    if (left >= t.length) {
      left -= t.length
      continue
    }
    const u = left < 0.5 ? left - 0.5 : left - t.length + 0.5
    const leading = left < 0.5
    const a = leading ? turns[(i + turns.length - 1) % turns.length]!.angle : t.angle
    const b = leading ? t.angle : turns[(i + 1) % turns.length]!.angle
    const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a))
    const smooth = Math.max(0, Math.min(1, u + Number(leading)))
    const angle = a + delta * smooth * smooth * (3 - 2 * smooth)
    return [t.x + left * Math.cos(t.angle), t.y + left * Math.sin(t.angle), Math.cos(angle), Math.sin(angle)]
  }
  return [1.5, 1.5, 1, 0]
}
export function vectorCount(s: Settings) {
  return (
    (s.mystify > 0
      ? Math.round(s.mystCopies) * (Math.round(s.mystCorners) === 2 ? 1 : Math.round(s.mystCorners))
      : 0) + (s.hypercube > 0 ? 32 : 0)
  )
}
export function idleUniforms(s: Settings, time: number) {
  const distance = time * s.saverRate * s.mazeStride + s.mazeTime * mazeLength
  return [
    s.mystify,
    Math.round(s.mystCorners),
    Math.round(s.mystCopies),
    s.mystGap,
    s.mystDrag,
    s.mystSeed,
    s.mystSpeed,
    vectorCount(s),
    s.hypercube,
    s.hyperSize,
    s.hyperXW,
    s.hyperYZ,
    s.hyperWY,
    s.hyperDepth,
    (s.hyperTilt * Math.PI) / 180,
    s.idleNib,
    s.idleHalo,
    s.soap,
    Math.round(s.soapCount),
    s.soapSize,
    s.soapDrift,
    s.soapLens,
    s.soapSheen,
    s.soapThickness,
    s.soapWobble,
    s.interference,
    s.interferePitch,
    s.interfereTravel,
    s.interfereClip,
    s.interfereOrbit,
    s.interfereBend,
    s.interfereSteps,
    s.brickMaze,
    s.mazeWindow,
    Math.tan((s.mazeView * Math.PI) / 360),
    s.mazeBrick,
    s.mazeHue / 360,
    s.mazePolish,
    s.mazeEye + s.mazeBob * Math.sin(distance * 8.48),
    s.mazeLight,
    ...(s.brickMaze ? mazePose(distance) : [0, 0, 0, 0]),
    ...walls,
  ]
}
