import { forgeWheel } from '@waterfallsim/studio/graphics/forge-wheel'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { wheelHub, wheelYaw } from '@waterfallsim/studio/scene/waterfront'
import {
  type Point,
  type Triangle,
  type Surface,
  tau,
  origin,
  footing,
  stone,
  brass,
  copper,
  enamel,
  oak,
  iron,
  fixed,
  rotor,
  face,
  radial,
  turn,
  box,
  rod,
} from '@waterfallsim/studio/graphics/waterfront-parts'

const paddle = 26,
  stave = 27,
  gunmetal = 28,
  lens = 29,
  spray = 30
const blades = 24
const upright = tau / 4

// Cut each spoke from a single tapered timber. The spoke runs into
// sockets in the nave and the rim, and passes through a split brass hoop.
function spoke(draw: Surface, a: number, z: number, side: number) {
  const point = (r: number, s: number, d: number): Point => [
    r * Math.sin(a) + s * Math.cos(a),
    r * Math.cos(a) - s * Math.sin(a),
    z + d,
  ]
  for (const end of [-1, 1]) {
    const f = 0.059 * end
    face(
      draw,
      point(0.3, -0.078 * end, f),
      point(0.3, 0.078 * end, f),
      point(1.419, 0.05 * end, f),
      point(1.419, -0.05 * end, f),
      stave,
    )
    face(
      draw,
      point(0.3, 0.078 * end, f),
      point(0.3, 0.078 * end, -f),
      point(1.419, 0.05 * end, -f),
      point(1.419, 0.05 * end, f),
      stave,
    )
  }
  box(draw, point(0.398, 0, 0), 0.087, 0.073, 0.072, copper, a)
  box(draw, point(0.86, 0, 0), 0.078, 0.066, 0.063, gunmetal, a)
  box(draw, point(0.86, 0, side * 0.064), 0.034, 0.034, 0.011, brass, a + tau / 8)
  box(draw, point(1.331, 0, 0), 0.068, 0.056, 0.065, copper, a)
  rod(draw, point(0.866, 0.054, 0), radial(a + tau / 12, 1.39, z), 0.017, brass, 5)
}

// A pair of concentric hoops with chamfered edges captures the spoke
// ends. Alternating cleats and round nuts hold the blades to both hoops.
function cheek(draw: Surface, side: number, preview: boolean) {
  const z = side * 0.43
  const steps = preview ? 24 : 72
  turn(
    draw,
    [0, 0, z],
    [
      [-0.052, 1.35, brass],
      [-0.08, 1.375, stave],
      [-0.08, 1.523, brass],
      [-0.065, 1.55, gunmetal],
      [0.065, 1.55, brass],
      [0.08, 1.523, stave],
      [0.08, 1.375, brass],
      [0.052, 1.35, oak],
      [-0.052, 1.35, oak],
    ],
    steps,
    upright,
  )
  turn(
    draw,
    [0, 0, z],
    [
      [-0.035, 0.823, brass],
      [-0.035, 0.897, copper],
      [0.035, 0.897, brass],
      [0.035, 0.823, copper],
      [-0.035, 0.823, copper],
    ],
    steps,
    upright,
  )
  for (let i = 0; i < blades; i++) {
    const a = (tau * i) / blades
    if (i % 2 === 0) spoke(draw, a, z, side)
    box(draw, radial(a, 1.45, side * 0.517), 0.036, 0.091, 0.013, copper, a)
    if (!preview)
      turn(
        draw,
        radial(a, 1.45, side * 0.529),
        [
          [0, 0.041, iron],
          [0.018, 0.041, brass],
          [0.026, 0.033, brass],
          [0.026, 0, brass],
        ],
        6,
        side * upright,
      )
  }
}

// An undershot wheel. The tipped lip is at radius 1.79 and touches the
// pool on both sides of bottom dead centre. Match paddleWake in pool.wgsl.
function buckets(draw: Surface) {
  for (let i = 0; i < blades; i++) {
    const a = (tau * i) / blades
    box(draw, radial(a, 1.52, 0), 0.04, 0.136, 0.402, paddle, a)
    box(draw, radial(a + 0.018, 1.702, 0), 0.036, 0.082, 0.395, paddle, a + 0.44)
    box(draw, radial(a + 0.034, 1.753, 0), 0.044, 0.021, 0.408, copper, a + 0.44)
    for (const side of [-1, 1]) {
      box(draw, radial(a + 0.013, 1.649, side * 0.387), 0.054, 0.112, 0.018, gunmetal, a + 0.31)
    }
  }
}

// Both bearings stand on mortared, tapered piers. Only the submerged
// courses use the solid collision material, so the wheel can turn freely.
function bearing(draw: Surface, side: number, bed: number, waterline: number) {
  const z = 0.81 * side
  for (const leg of [-1, 1]) {
    const x = leg * 0.73
    turn(
      draw,
      [x, 0, z],
      [
        [bed, 0.274, footing],
        [-1.225, 0.247, footing],
        [-1.225, 0, footing],
      ],
      8,
    )
    turn(
      draw,
      [x, 0, z],
      [
        [waterline - 0.09, 0.277, stone],
        [waterline + 0.055, 0.268, copper],
        [waterline + 0.079, 0.272, stone],
        [-1.236, 0.253, stone],
        [-1.124, 0.256, copper],
        [-1.115, 0.285, stone],
        [-1.041, 0.283, stone],
        [-1.013, 0.25, stone],
        [-1.013, 0, stone],
      ],
      8,
    )
    const tilt = -0.602 * leg
    box(draw, [x / 2, -0.52, z], 0.109, 0.678, 0.109, oak, tilt)
    box(draw, [x * 0.914, -0.95, z], 0.127, 0.066, 0.124, gunmetal, tilt)
    box(draw, [x * 0.39, -0.405, z], 0.115, 0.055, 0.116, copper, tilt)
    box(draw, [x * 0.71, -0.742, z], 0.106, 0.089, 0.131, copper)
    for (const [u, y] of [
      [0.4, -0.405],
      [0.71, -0.742],
      [0.914, -0.95],
    ] as const) {
      turn(
        draw,
        [x * u, y, z + side * 0.111],
        [
          [0, 0.047, iron],
          [0.037, 0.047, brass],
          [0.037, 0, brass],
        ],
        6,
        side * upright,
      )
    }
  }
  box(draw, [0, -0.742, z], 0.69, 0.078, 0.118, oak)
  box(draw, [0, -0.81, z], 0.698, 0.013, 0.125, gunmetal)
  box(draw, [0, -0.205, z], 0.36, 0.064, 0.161, gunmetal)
  turn(
    draw,
    [0, 0, z],
    [
      [-0.14, 0, iron],
      [-0.14, 0.283, copper],
      [0.14, 0.283, brass],
      [0.14, 0.218, enamel],
      [0.14, 0, iron],
    ],
    16,
    upright,
  )
}

function spindle(draw: Surface) {
  turn(
    draw,
    origin,
    [
      [-1.08, 0, brass],
      [-1.08, 0.165, iron],
      [-0.59, 0.165, brass],
      [-0.57, 0.36, copper],
      [-0.38, 0.36, oak],
      [-0.31, 0.22, oak],
      [0.31, 0.22, oak],
      [0.38, 0.36, copper],
      [0.57, 0.36, brass],
      [0.59, 0.165, iron],
      [1.01, 0.165, copper],
      [1.019, 0.35, brass],
      [1.079, 0.36, brass],
      [1.09, 0.326, gunmetal],
      [1.09, 0.178, brass],
      [1.146, 0.143, lens],
      [1.182, 0.09, lens],
      [1.194, 0, lens],
    ],
    32,
    upright,
  )
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    box(draw, radial(a, 0.38, 1.052), 0.037, 0.051, 0.033, copper, a)
    const r = i % 4 === 0 ? 0.322 : 0.266
    const root = radial(a, 0.17, 1.128)
    const tip = radial(a, r, 1.097)
    draw(radial(a - 0.154, 0.174, 1.089), root, tip, brass)
    draw(root, radial(a + 0.154, 0.174, 1.089), tip, copper)
  }
}

// The integer part of X identifies each drop. The shader uses that
// identifier to replay the same trajectory for the shadow and reflection.
function droplets(draw: Surface, amount: number, preview: boolean) {
  const count = Math.ceil(amount * (preview ? 0.8 : 2.4))
  for (let i = 0; i < count; i++) {
    const r = 0.011 + 0.016 * ((i * 0.618) % 1)
    const top: Point = [i, r * 1.6, 0]
    const low: Point = [i, -r * 1.6, 0]
    const first: Point = [i + r, 0, 0]
    const corners: Point[] = [[i, 0, -r], [i - r, 0, 0], [i, 0, r], first]
    let a = first
    for (const b of corners) {
      draw(a, b, top, spray)
      draw(b, a, low, spray)
      a = b
    }
  }
}

export function mill(tri: Triangle, s: Settings, preview: boolean) {
  const k = s.tideWheel,
    hub = wheelHub(s)
  const stand = fixed(tri, hub, wheelYaw(s), k),
    wheel = rotor(tri, 5.25)
  if (s.oreForge) forgeWheel(wheel, preview)
  else {
    const bed = (-s.depth - 0.28 - hub[1]) / k
    for (const side of [-1, 1]) {
      cheek(wheel, side, preview)
      bearing(stand, side, bed, -hub[1] / k)
    }
    buckets(wheel)
    spindle(wheel)
  }
  if (s.tideSpray > 0) droplets(rotor(tri, 5.265625), s.tideSpray, preview)
}
