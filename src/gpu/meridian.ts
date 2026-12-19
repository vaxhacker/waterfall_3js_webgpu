import type { Settings } from '../sim/settings'
import {
  indexBearing,
  jettyStart,
  orreryHub,
  skiffOffset,
  wheelHub,
  wheelYaw,
} from '../sim/meridian-controls'

type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, kind: number, finish: number) => void
type Surface = (a: Point, b: Point, c: Point, finish: number) => void
type Profile = readonly (readonly [height: number, radius: number, finish: number])[]

const tau = 2 * Math.PI
const origin: Point = [0, 0, 0]

// The second attribute identifies the finish. Only buried supports use
// the ordinary solid material, so waves can pass below the timber deck.
const footing = 0.82,
  stone = 10,
  brass = 11,
  copper = 12,
  enamel = 13,
  oak = 14,
  iron = 15,
  glass = 16,
  crystal = 17,
  rope = 18,
  ivory = 19,
  sapphire = 20

// Fixed pieces are in world space. Moving pieces keep their local positions
// around the axle, including in the shadow and reflected camera passes.
function fixed(tri: Triangle, [x, y, z]: Readonly<Point>, yaw: number, size: number): Surface {
  const c = Math.cos(yaw) * size,
    s = Math.sin(yaw) * size
  const point = ([u, v, w]: Point): Point => [x + c * u + s * w, y + size * v, z - s * u + c * w]
  return (a, b, c, finish) => tri(point(a), point(b), point(c), finish === footing ? 4 : 5.125, finish)
}
function rotor(tri: Triangle, kind: number): Surface {
  return (a, b, c, finish) => tri(a, b, c, kind, finish)
}
function face(draw: Surface, a: Point, b: Point, c: Point, d: Point, finish: number) {
  draw(a, b, c, finish)
  draw(a, c, d, finish)
}
const polar = (angle: number, radius: number, y: number): Point => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
]
const radial = (angle: number, radius: number, z: number): Point => [
  Math.sin(angle) * radius,
  Math.cos(angle) * radius,
  z,
]

// Turn an open or closed profile about an axis tilted from vertical
// toward the viewer. Zero-radius knots finish a cap without sliver faces.
function turn(draw: Surface, [x, y, z]: Point, knots: Profile, steps: number, tilt = 0) {
  const ct = Math.cos(tilt),
    st = Math.sin(tilt)
  function point(i: number, [h, r]: Profile[number]): Point {
    const a = (i * tau) / steps,
      d = r * Math.cos(a)
    return [x + r * Math.sin(a), y + h * ct - d * st, z + h * st + d * ct]
  }
  for (const [j, low] of knots.entries()) {
    const high = knots[j + 1]
    if (!high) break
    let a = point(0, low),
      b = point(0, high)
    for (let i = 1; i <= steps; i++) {
      const c = point(i, high),
        d = point(i, low)
      if (low[1]) draw(a, d, c, low[2])
      if (high[1]) draw(a, c, b, low[2])
      a = d
      b = c
    }
  }
}
function globe(draw: Surface, center: Point, r: number, finish: number, n = 12) {
  const knots: Profile = Array.from({ length: n / 2 + 1 }, (_, i) => [
    -r * Math.cos((tau * i) / n),
    i === 0 || i === n / 2 ? 0 : r * Math.sin((tau * i) / n),
    finish,
  ])
  turn(draw, center, knots, n)
}

// The first angle is measured clockwise from noon on the instrument face.
function box(
  draw: Surface,
  [x, y, z]: Point,
  w: number,
  h: number,
  d: number,
  finish: number,
  phase = 0,
  yaw = 0,
) {
  const c = Math.cos(phase),
    s = Math.sin(phase),
    cy = Math.cos(yaw),
    sy = Math.sin(yaw)
  function corner(i: number, v: number): Point {
    const u = i === 0 || i === 3 ? -w : w,
      k = i < 2 ? d : -d
    const r = c * u + s * v
    return [x + cy * r + sy * k, y + c * v - s * u, z - sy * r + cy * k]
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face(draw, corner(i, -h), corner(j, -h), corner(j, h), corner(i, h), finish)
  }
  face(draw, corner(0, h), corner(1, h), corner(2, h), corner(3, h), finish)
  face(draw, corner(3, -h), corner(2, -h), corner(1, -h), corner(0, -h), finish)
}
function cross(a: Point, b: Point): Point {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
function unit([x, y, z]: Point): Point {
  const k = 1 / Math.hypot(x, y, z)
  return [x * k, y * k, z * k]
}
function rod(draw: Surface, a: Point, b: Point, r: number, finish: number, sides = 6) {
  const axis = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  const u = unit(cross(axis, Math.abs(axis[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]))
  const v = cross(u, axis)
  function point(p: Point, i: number): Point {
    const c = r * Math.cos((tau * i) / sides),
      s = r * Math.sin((tau * i) / sides)
    return [p[0] + c * u[0] + s * v[0], p[1] + c * u[1] + s * v[1], p[2] + c * u[2] + s * v[2]]
  }
  for (let i = 0; i < sides; i++)
    face(draw, point(a, i), point(b, i), point(b, i + 1), point(a, i + 1), finish)
}

// A gallery wraps a stone drum. Follow one rising handrail from the rock
// shelf up to the leaded lantern room and the ribs of its copper dome.
function lighthouse(draw: Surface, bed: number, preview: boolean) {
  const steps = preview ? 24 : 48
  turn(
    draw,
    origin,
    [
      [bed, 2.06, footing],
      [1.43, 1.87, footing],
      [1.43, 0, footing],
    ],
    16,
  )
  turn(
    draw,
    origin,
    [
      [1.36, 1.88, stone],
      [2.48, 1.74, stone],
      [2.6, 1.51, copper],
      [2.75, 1.5, brass],
      [2.78, 1.43, stone],
      [5.56, 1.24, stone],
      [5.74, 1.73, copper],
      [5.96, 1.74, brass],
      [6.02, 1.74, stone],
      [6.07, 1.09, stone],
      [9.66, 0.96, copper],
      [9.94, 1.44, enamel],
      [10.06, 1.93, copper],
      [10.23, 1.94, brass],
      [10.28, 1.94, stone],
      [10.31, 1.28, enamel],
      [10.68, 1.26, brass],
      [10.74, 1.26, copper],
      [10.81, 1.15, glass],
      [12.47, 1.15, copper],
      [12.51, 1.34, enamel],
      [12.64, 1.37, brass],
      [12.7, 1.72, copper],
      [12.78, 1.73, copper],
      [12.88, 1.43, copper],
      [13.29, 1.23, copper],
      [13.74, 0.9, copper],
      [14.12, 0.42, brass],
      [14.19, 0.51, brass],
      [14.27, 0.51, enamel],
      [14.31, 0.3, glass],
      [14.8, 0.3, brass],
      [14.91, 0.44, copper],
      [15.16, 0.14, brass],
      [16.27, 0, brass],
    ],
    steps,
  )
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      next = (tau * (i + 1)) / 12
    // Tall brass mullions and a double row of diamond panes.
    box(draw, polar(a, 1.16, 11.62), 0.062, 0.88, 0.073, enamel, 0, a)
    rod(draw, polar(a, 1.225, 10.79), polar(a, 1.225, 12.5), 0.032, brass)
    for (const h of [10.82, 11.65]) {
      rod(draw, polar(a, 1.21, h), polar(next, 1.21, h + 0.82), 0.016, iron, 4)
      rod(draw, polar(next, 1.21, h), polar(a, 1.21, h + 0.82), 0.016, iron, 4)
    }
    rod(draw, polar(a, 1.47, 12.85), polar(a, 1.25, 13.31), 0.035, brass)
    rod(draw, polar(a, 1.25, 13.31), polar(a, 0.92, 13.76), 0.033, brass)
    rod(draw, polar(a, 0.92, 13.76), polar(a, 0.42, 14.16), 0.03, brass)
    rod(draw, polar(a, 0.96, 8.96), polar(a, 1.77, 10.05), 0.069, copper)
    rod(draw, polar(a, 1.84, 10.29), polar(a, 1.84, 10.97), 0.037, iron)
    for (const y of [10.6, 10.95, 11.66])
      rod(draw, polar(a, y > 11 ? 1.21 : 1.84, y), polar(next, y > 11 ? 1.21 : 1.84, y), 0.027, brass)
    if (i % 2 === 0) {
      for (const [r, y] of [
        [1.4, 3.99],
        [1.07, 7.97],
      ] as const) {
        box(draw, polar(a, r, y), 0.197, 0.51, 0.081, enamel, 0, a)
        box(draw, polar(a, r + 0.081, y), 0.134, 0.43, 0.008, glass, 0, a)
        box(draw, polar(a, r + 0.1, y), 0.143, 0.023, 0.017, brass, 0, a)
      }
    }
  }
  for (let i = 0; i < 28; i++) {
    const a = 1.9 - 0.153 * i,
      y = 6.05 + 0.153 * i
    box(draw, polar(a, 1.37, y), 0.154, 0.081, 0.424, oak, 0, a)
    box(draw, polar(a, 1.792, y), 0.144, 0.054, 0.018, copper, 0, a)
    rod(draw, polar(a, 1.73, y), polar(a, 1.73, y + 0.76), 0.022, iron)
    rod(draw, polar(a, 1.73, y + 0.76), polar(a - 0.153, 1.73, y + 0.913), 0.037, brass)
  }
  globe(draw, [0, 15.37, 0], 0.15, brass)
}

function mill(tri: Triangle, s: Settings, preview: boolean) {
  const k = s.tideWheel,
    hub = wheelHub(s)
  const stand = fixed(tri, hub, wheelYaw, k),
    wheel = rotor(tri, 5.25)
  const bed = (-s.depth - 0.28 - hub[1]) / k
  const n = preview ? 28 : 56
  for (const side of [-1, 1]) {
    const z = side * 0.43
    turn(
      wheel,
      [0, 0, z],
      [
        [-0.06, 1.36, oak],
        [-0.08, 1.38, oak],
        [-0.08, 1.55, brass],
        [-0.06, 1.59, oak],
        [0.06, 1.59, brass],
        [0.08, 1.55, oak],
        [0.08, 1.38, brass],
        [0.06, 1.36, oak],
        [-0.06, 1.36, oak],
      ],
      n,
      tau / 4,
    )
    turn(
      wheel,
      [0, 0, z],
      [
        [-0.035, 0.81, brass],
        [-0.035, 0.92, copper],
        [0.035, 0.92, brass],
        [0.035, 0.81, copper],
        [-0.035, 0.81, copper],
      ],
      n,
      tau / 4,
    )
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      box(wheel, radial(a, 0.81, z), 0.058, 0.588, 0.056, oak, a)
      box(wheel, radial(a, 0.87, z * 1.13), 0.086, 0.084, 0.021, copper, a)
      rod(wheel, radial(a, 0.86, z), radial(a + tau / 12, 1.39, z), 0.021, brass)
      if (!preview) globe(wheel, radial(a, 1.47, side * 0.515), 0.047, brass, 8)
    }
    const outside = 0.81 * side
    for (const leg of [-1, 1]) {
      const x = leg * 0.73
      box(stand, [x, (bed - 1.09) / 2, outside], 0.224, (-1.09 - bed) / 2, 0.204, footing)
      box(stand, [x, -1.075, outside], 0.24, 0.083, 0.21, stone)
      box(stand, [x / 2, -0.52, outside], 0.103, 0.68, 0.101, oak, -0.602 * leg)
    }
    box(stand, [0, -0.74, outside], 0.67, 0.086, 0.117, copper)
    turn(
      stand,
      [0, 0, outside],
      [
        [-0.14, 0, iron],
        [-0.14, 0.283, copper],
        [0.14, 0.283, brass],
        [0.14, 0.218, enamel],
        [0.14, 0, iron],
      ],
      16,
      tau / 4,
    )
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    box(wheel, radial(a, 1.589, 0), 0.048, 0.188, 0.41, oak, a + 0.21)
    box(wheel, radial(a + 0.022, 1.766, 0), 0.052, 0.028, 0.425, copper, a + 0.21)
    for (const side of [-1, 1]) box(wheel, radial(a, 1.47, side * 0.524), 0.045, 0.097, 0.02, brass, a)
  }
  turn(
    wheel,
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
      [1.02, 0.165, copper],
      [1.04, 0.35, brass],
      [1.09, 0.36, enamel],
      [1.1, 0.27, copper],
      [1.16, 0.21, brass],
      [1.16, 0.12, glass],
      [1.195, 0, glass],
    ],
    24,
    tau / 4,
  )
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    box(wheel, radial(a, 0.382, 1.064), 0.042, 0.059, 0.036, brass, a)
  }
}

function armillary(tri: Triangle, s: Settings, preview: boolean) {
  const k = s.orrery,
    hub = orreryHub(s)
  const draw = fixed(tri, hub, (s.jettyYaw * tau) / 360, k)
  const n = preview ? 36 : 72,
    upright = tau / 4
  turn(
    draw,
    origin,
    [
      [(-s.depth - 0.19 - hub[1]) / k, 1.05, footing],
      [-2.27, 1.05, footing],
      [-2.27, 0, footing],
    ],
    24,
  )
  turn(
    draw,
    origin,
    [
      [-2.28, 1.07, stone],
      [-2.24, 1.07, brass],
      [-2.2, 1.02, stone],
      [-2.2, 0.86, stone],
      [-2.09, 0.86, copper],
      [-2.05, 0.74, enamel],
      [-2.04, 0.65, enamel],
      [-1.88, 0.54, brass],
      [-1.84, 0.53, brass],
      [-1.78, 0.66, copper],
      [-1.73, 0.66, copper],
      [-1.68, 0.39, enamel],
      [-1.45, 0.24, brass],
      [-1.45, 0, brass],
    ],
    24,
  )
  turn(
    draw,
    origin,
    [
      [-0.066, 1.37, brass],
      [-0.12, 1.41, copper],
      [-0.12, 1.61, brass],
      [-0.083, 1.66, copper],
      [0.083, 1.66, brass],
      [0.137, 1.615, brass],
      [0.137, 1.591, enamel],
      [0.123, 1.438, brass],
      [0.123, 1.4, brass],
      [0.062, 1.37, copper],
      [-0.066, 1.37, copper],
    ],
    n,
    upright,
  )
  for (const side of [-1, 1]) {
    // The cradle ends in two bearings at the equator.
    rod(draw, [side * 0.43, -1.89, 0], [side * 1.27, -1.18, 0], 0.085, brass)
    rod(draw, [side * 1.27, -1.18, 0], [side * 1.76, -0.05, 0], 0.079, copper)
    globe(draw, [side * 1.27, -1.18, 0], 0.113, enamel)
    rod(draw, [side * 1.19, 0, 0], [side * 1.9, 0, 0], 0.127, brass, 12)
    globe(draw, [side * 1.76, 0, 0], 0.185, copper)
    globe(draw, [side * 1.91, 0, 0], 0.092, brass)
  }
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72
    const noon = i % 6 === 0
    box(
      draw,
      radial(a, 1.52, 0.137),
      noon ? 0.026 : 0.013,
      noon ? 0.071 : 0.036,
      0.009,
      noon ? ivory : brass,
      a,
    )
    if (noon) globe(draw, radial(a, 1.644, 0), 0.056, brass, 8)
  }
  // The fixed jewel and rotating pointer use the same clockwise bearing
  // as the slider. Give the arrow a counterweight on the opposite side.
  const index = (indexBearing * tau) / 360
  box(draw, radial(index, 1.78, 0), 0.103, 0.176, 0.08, brass, index)
  box(draw, radial(index, 1.91, 0), 0.196, 0.196, 0.116, copper, index)
  box(draw, radial(index, 1.91, 0), 0.154, 0.154, 0.13, brass, index)
  box(draw, radial(index, 1.91, 0), 0.106, 0.106, 0.142, glass, index)
  const pointer = rotor(tri, 5.625)
  turn(
    pointer,
    origin,
    [
      [0.14, 1.289, copper],
      [0.14, 1.335, brass],
      [0.2, 1.335, brass],
      [0.2, 1.289, copper],
      [0.14, 1.289, copper],
    ],
    n,
    upright,
  )
  for (const side of [-1, 1]) {
    const a: Point = [side * 0.161, 1.156, 0.167]
    const tip: Point = [0, 1.699, 0.16]
    const base: Point = [0, 1.195, 0.167]
    const ridge: Point = [0, 1.234, 0.265]
    if (side < 0) pointer(a, ridge, tip, brass)
    else pointer(tip, ridge, a, ivory)
    pointer(a, tip, base, copper)
  }
  globe(pointer, [0, 1.285, 0.252], 0.064, glass)
  globe(pointer, [0, -1.308, 0.18], 0.093, brass)

  // Independent orbits carry the planets. The axial bearings, rings and
  // planets on each gimbal form a single rigid mesh.
  function orbit(spin: Surface, radius: number, tilt: number, phase: number, material: number) {
    turn(
      spin,
      origin,
      [
        [-0.058, radius - 0.031, brass],
        [-0.059, radius + 0.026, copper],
        [-0.033, radius + 0.043, material],
        [0.033, radius + 0.043, brass],
        [0.059, radius + 0.026, brass],
        [0.058, radius - 0.031, enamel],
        [-0.058, radius - 0.031, enamel],
      ],
      n,
      tilt,
    )
    for (let i = 0; i < 3; i++) {
      const a = phase + (tau * i) / 3,
        b = Math.cos(a) * radius
      const body: Point = [Math.sin(a) * radius, -b * Math.sin(tilt), b * Math.cos(tilt)]
      const r = i === 0 ? 0.149 : 0.089
      globe(spin, body, r, i === 0 ? material : brass, preview ? 10 : 16)
      if (i === 0)
        turn(
          spin,
          body,
          [
            [-0.015, r, brass],
            [0, r * 1.35, brass],
            [0.015, r, brass],
          ],
          24,
          tilt,
        )
    }
  }
  orbit(rotor(tri, 5.375), 1.162, 0.84, 1.76, sapphire)
  orbit(rotor(tri, 5.5), 0.83, -0.52, 3, ivory)
  rod(draw, [0, -1.36, 0], [0, 1.38, 0], 0.023, iron)
  globe(draw, origin, 0.284, crystal, preview ? 16 : 32)
  const shell: Profile = [
    [0.023, 0.313, brass],
    [0.022, 0.411, brass],
    [0.057, 0.409, enamel],
    [0.095, 0.394, brass],
    [0.13, 0.381, copper],
    [0.22, 0.335, copper],
    [0.3, 0.264, brass],
    [0.376, 0.142, brass],
    [0.397, 0.084, enamel],
    [0.451, 0.076, brass],
    [0.476, 0, brass],
  ]
  turn(rotor(tri, 5.75), origin, shell, 28)
  turn(rotor(tri, 5.875), origin, shell, 28, Math.PI)
}

function lantern(draw: Surface, x: number, y: number, z: number) {
  turn(
    draw,
    [x, y, z],
    [
      [0, 0.092, enamel],
      [0.05, 0.144, copper],
      [0.091, 0.11, glass],
      [0.33, 0.137, brass],
      [0.35, 0.174, copper],
      [0.376, 0.171, copper],
      [0.471, 0.038, brass],
      [0.53, 0, brass],
    ],
    8,
  )
  for (let j = 0; j < 4; j++) {
    const a = (tau * j) / 4
    rod(
      draw,
      [x + 0.113 * Math.cos(a), y + 0.08, z + 0.113 * Math.sin(a)],
      [x + 0.141 * Math.cos(a), y + 0.35, z + 0.141 * Math.sin(a)],
      0.013,
      enamel,
      4,
    )
  }
}

function walkway(draw: Surface, bed: number, start: number, length: number, preview: boolean) {
  const count = Math.max(1, Math.round(length / 0.23))
  const run = length / count
  for (let i = 0; i < count; i++) {
    const z = start + run * (i + 0.5)
    const shift = 0.027 * Math.sin(i * 3.735)
    box(draw, [shift, 0.368 + 0.006 * Math.sin(1.33 * i), z], 0.931, 0.047, run * 0.473, oak)
    if (!preview && run > 0.12)
      for (const x of [-0.64, 0.64]) box(draw, [x, 0.42, z], 0.021, 0.009, 0.021, iron)
  }
  const bays = Math.max(1, Math.round(length / 2.15))
  const stride = length / bays
  for (const side of [-1, 1]) {
    const x = side * 0.79
    box(draw, [0.64 * side, 0.243, start + length * 0.5], 0.077, 0.09, 0.5 * length, oak)
    for (let i = 0; i <= bays; i++) {
      const z = start + i * stride
      turn(
        draw,
        [x, 0, z],
        [
          [bed, 0.104, footing],
          [0.32, 0.104, footing],
          [0.32, 0, footing],
        ],
        8,
      )
      turn(
        draw,
        [x, 0, z],
        [
          [0.31, 0.113, copper],
          [0.49, 0.113, oak],
          [1.01, 0.098, rope],
          [1.139, 0.105, oak],
          [1.23, 0.098, copper],
          [1.245, 0.124, brass],
          [1.29, 0.124, brass],
          [1.31, 0, brass],
        ],
        10,
      )
      if (i % 2 === 0) lantern(draw, x, 1.29, z)
      if (i === bays) break
      const at = (t: number): Point => [x, 1.071 - 0.414 * stride * t * (1 - t), z + t * stride]
      const links = preview ? 6 : 12
      for (let j = 0; j < links; j++) rod(draw, at(j / links), at((j + 1) / links), 0.026, rope)
    }
  }
}

// A rowing boat built from transverse sections. The planks sweep up at
// the bow and flatten out at the stern. The waterline crosses the blue band.
function skiff(tri: Triangle, preview: boolean) {
  const draw = rotor(tri, 5.9375)
  const n = preview ? 10 : 18
  const hull: Profile = [
    [-0.31, 0, oak],
    [-0.274, 0.28, oak],
    [-0.126, 0.7, sapphire],
    [0.106, 0.887, ivory],
    [0.159, 0.921, enamel],
    [0.304, 0.97, brass],
    [0.335, 0.976, enamel],
    [0.386, 1, oak],
    [0.4, 1.038, oak],
    [0.452, 1.04, brass],
    [0.455, 0.921, oak],
    [0.317, 0.87, oak],
    [0.109, 0.739, oak],
    [0.109, 0, oak],
  ]
  function section(t: number, side: number, [height, fraction]: Profile[number]): Point {
    const beam = 0.033 + 0.609 * Math.sin(Math.PI * t) ** 0.71 + 0.31 * t ** 4
    const rise = 0.23 * (1 - t) ** 4 + 0.088 * t ** 4
    return [side * fraction * beam, height + rise, 3.52 * t - 1.84]
  }
  for (const side of [-1, 1]) {
    for (const [j, a] of hull.entries()) {
      const b = hull[j + 1]
      if (!b) break
      for (let i = 0; i < n; i++) {
        const t = i / n,
          u = (i + 1) / n
        const from = side > 0 ? t : u,
          to = side > 0 ? u : t
        face(
          draw,
          section(from, side, a),
          section(from, side, b),
          section(to, side, b),
          section(to, side, a),
          a[2],
        )
      }
      // Only the ascending, outer half of the section forms a transom.
      if (j >= 9) continue
      const end = side > 0 ? 1 : 0
      const left = section(end, -1, a),
        right = section(end, 1, a)
      const upperLeft = section(end, -1, b),
        upperRight = section(end, 1, b)
      if (a[1]) draw(left, right, upperRight, a[2])
      if (b[1]) draw(left, upperRight, upperLeft, a[2])
    }
    for (let i = 2; i < n; i += 2) {
      const t = i / n
      rod(draw, section(t, side, [0.101, 0.72, oak]), section(t, side, [0.421, 0.9, oak]), 0.029, copper)
    }
    // Oars rest across the seats, with the blades aft.
    const x = 0.201 * side
    rod(draw, [x, 0.378, -1.19], [x, 0.378, 0.8], 0.028, oak)
    rod(draw, [x, 0.378, -0.21], [x, 0.378, -0.043], 0.034, brass)
    box(draw, [x, 0.378, 1.051], 0.087, 0.023, 0.28, oak)
    box(draw, [x, 0.378, 1.261], 0.088, 0.024, 0.036, ivory)
    turn(
      draw,
      [side * 0.65, 0.438, -0.07],
      [
        [0, 0.035, brass],
        [0.093, 0.035, brass],
        [0.123, 0.058, brass],
        [0.134, 0, brass],
      ],
      8,
    )
  }
  for (const [z, w] of [
    [-0.95, 0.462],
    [-0.06, 0.61],
    [0.91, 0.552],
  ] as const) {
    box(draw, [0, 0.312, z], w, 0.037, 0.153, oak)
    for (const side of [-1, 1]) box(draw, [side * w * 0.82, 0.35, z], 0.023, 0.006, 0.023, brass)
  }
  turn(
    draw,
    [0, 0, -1.36],
    [
      [0.15, 0.086, copper],
      [0.47, 0.064, rope],
      [0.69, 0.064, brass],
      [0.73, 0.098, enamel],
      [0.746, 0.098, brass],
    ],
    10,
  )
  lantern(draw, 0, 0.736, -1.36)
}

export function islandMachinery(s: Settings, tri: Triangle, preview = false) {
  const bed = -s.depth - 0.28
  if (s.signalTower > 0)
    lighthouse(fixed(tri, [-5.21, 0, -4.33], 0, s.signalTower), bed / s.signalTower, preview)
  if (s.tideWheel > 0) mill(tri, s, preview)
  if (s.orrery > 0) armillary(tri, s, preview)
  if (s.skiff > 0) skiff(tri, preview)
  if (s.jetty > 0) {
    const draw = fixed(tri, [s.jettyX, 0, s.jettyZ], (s.jettyYaw * tau) / 360, 1)
    const start = jettyStart(s)
    walkway(draw, bed, start, s.jetty, preview)
    if (s.skiff > 0) {
      const [u, v] = skiffOffset(s)
      const at = (t: number): Point => [
        0.79 + t * (u - 0.79),
        1.07 + t * (0.59 * s.skiff - 1.07) - 0.85 * s.skiff * t * (1 - t),
        start + t * (v - 1.36 * s.skiff - start),
      ]
      for (let i = 0; i < 8; i++) rod(draw, at(i / 8), at((i + 1) / 8), 0.021, rope)
    }
  }
}
