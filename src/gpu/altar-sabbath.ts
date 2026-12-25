import type { Point, Sculpture } from './altar-sculpt'

const iron = 5.67,
  shadow = 5.5,
  bone = 3.83,
  brass = 2.77,
  wax = 6.78
const tau = Math.PI * 2

export function sabbath({ tri, quad, oval, tube, lathe, box }: Sculpture) {
  // Black iron reliquary with a stepped, gold-bound foot behind the jaw.
  lathe(
    0,
    -0.17,
    [
      [1.546, 0.433, iron],
      [1.608, 0.438, 0.69],
      [1.636, 0.396, brass],
      [1.688, 0.314, 0.78],
      [1.712, 0.29, 2.59],
      [1.916, 0.185, iron],
      [2.269, 0.224, 0.78],
      [2.49, 0.187, iron],
    ],
    16,
  )

  // The face pitches forward from the poll. Broad frontals narrow to
  // paired ridges on the bridge, then flare again at the nasal opening.
  type Slice = [y: number, width: number, back: number, front: number, tone: number]
  const skull: Slice[] = [
    [1.857, 0.077, 0.23, 0.476, 3.57],
    [1.914, 0.117, 0.132, 0.544, 3.7],
    [2.003, 0.128, 0.063, 0.588, bone],
    [2.14, 0.135, 0.016, 0.541, 3.76],
    [2.251, 0.168, -0.08, 0.503, bone],
    [2.364, 0.255, -0.17, 0.476, 3.72],
    [2.478, 0.333, -0.238, 0.404, 3.75],
    [2.592, 0.373, -0.271, 0.39, 3.64],
    [2.724, 0.372, -0.29, 0.388, bone],
    [2.868, 0.294, -0.236, 0.36, bone],
    [2.951, 0.19, -0.191, 0.269, 3.78],
    [2.987, 0.079, -0.05, 0.138, 3.66],
  ]
  function contour([y, w, back, front]: Slice, a: number): Point {
    const c = Math.cos(a),
      x = Math.sin(a)
    const flutes = y > 2 && y < 2.55 && c > 0 ? 0.027 * Math.cos(10 * a) : 0
    return [w * x, y, back + ((front - back) * (1 + c)) / 2 + flutes]
  }
  for (const [i, row] of skull.entries()) {
    const prev = skull[i - 1]
    for (let j = 0; j < 24; j++) {
      const a = (j * tau) / 24,
        b = ((j + 1) * tau) / 24
      const c = contour(row, b),
        d = contour(row, a)
      const mid: Point = [0, row[0], (row[2] + row[3]) / 2]
      if (prev) quad(contour(prev, a), contour(prev, b), c, d, row[4])
      else tri(mid, c, d, row[4])
      if (i === skull.length - 1) tri(mid, d, c, row[4])
    }
  }

  // Each horn has an oval section and real raised growth rings. The
  // engraved ferrules taper with the horn instead of cutting across it.
  function horn(side: number) {
    const curve = (t: number) => {
      const x = 0.245 + 1.32 * t - 0.313 * t ** 5
      const y = 2.647 + 2.291 * t - 5.417 * t * t + 3.74 * t ** 3
      const z = -0.032 - 0.28 * Math.sin(Math.PI * t) + 0.18 * t
      const slope = Math.atan2(2.291 - 10.834 * t + 11.22 * t * t, 1.32 - 1.565 * t ** 4)
      const r = 0.209 * (1 - t ** 1.43) + 0.004
      return (a: number, height: number): Point => {
        const across = r * height * Math.sin(a),
          depth = 0.91 * r * height * Math.cos(a)
        return [side * (x - Math.sin(slope) * across), y + Math.cos(slope) * across, z + depth]
      }
    }
    const bands = 18,
      sides = 12
    let last = curve(0),
      old = 0.96
    const root: Point = [side * 0.168, 2.565, -0.025]
    for (let j = 0; j < sides; j++)
      tri(last((side * j * tau) / sides, old), last((side * (j + 1) * tau) / sides, old), root, iron)
    for (let i = 0; i < bands; i++) {
      const band = i === 3 || i === 4 || i === 12 || i === 15
      for (const [phase, size, tone] of [
        [0.31, band ? 1.13 : 1.04, band ? 2.93 : 5.83],
        [1, 0.93, band ? 2.64 : 5.62],
      ] as const) {
        const next = curve((i + phase) / bands)
        for (let j = 0; j < sides; j++) {
          const a = (side * tau * j) / sides,
            b = (side * tau * (j + 1)) / sides
          quad(last(a, old), next(a, size), next(b, size), last(b, old), tone)
        }
        last = next
        old = size
      }
    }
    const apex: Point = [side * 1.249, 3.292, 0.163]
    for (let j = 0; j < sides; j++)
      tri(last((side * j * tau) / sides, old), apex, last((side * (j + 1) * tau) / sides, old), brass)
  }

  function ring(x: number, y: number, z: number, r: number, d: number, tone: number) {
    const arc = Array.from(
      { length: 21 },
      (_, i): Point => [x + r * Math.cos((tau * i) / 20), y + r * Math.sin((tau * i) / 20), z],
    )
    tube(arc, d, tone, 6)
  }

  for (const side of [-1, 1]) {
    horn(side)
    const at = (x: number, y: number, z: number): Point => [side * x, y, z]
    // Splayed ears with a recessed pinna and a hanging brass ring.
    const base = at(0.279, 2.507, 0.007),
      tip = at(0.889, 2.626, -0.164)
    const ridge = at(0.566, 2.45, 0.084),
      back = at(0.569, 2.449, -0.168)
    const points = [
      base,
      at(0.417, 2.368, -0.008),
      at(0.52, 2.335, -0.021),
      at(0.65, 2.401, -0.044),
      at(0.736, 2.51, -0.098),
      tip,
      at(0.746, 2.598, -0.09),
      at(0.613, 2.624, 0.005),
      at(0.493, 2.608, 0.048),
      base,
    ]
    tube(points, [0.049, 0.038, 0.029, 0.021, 0.014, 0.003, 0.017, 0.026, 0.036, 0.049], 3.69, 7)
    if (side < 0) points.reverse()
    for (const [i, p] of points.entries()) {
      const q = points[i + 1]
      if (!q) break
      tri(p, q, ridge, iron)
      tri(q, p, back, 0.71)
    }
    tube([at(0.418, 2.438, 0.07), at(0.576, 2.494, 0.078), at(0.701, 2.557, 0.017)], [0.034, 0.022, 0.002], 3.56, 6)
    ring(side * 0.519, 2.239, -0.011, 0.106, 0.014, brass)
    oval(at(0.519, 2.33, -0.011), [0.041, 0.04, 0.04], brass, 7, 4)
    box(at(0.519, 2.026, -0.011), [0.017, 0.121, 0.019], brass)
    box(at(0.519, 1.982, -0.011), [0.071, 0.016, 0.017], brass)

    // Sloping eye sockets. Multiple returns from brow to hollow make
    // the burning iris recede into the orbit even at a grazing angle.
    const lid = (a: number, r: number, depth: number): Point => {
      const u = r * Math.cos(a),
        v = r * Math.sin(a)
      return at(0.263 + 0.148 * u, 2.531 + 0.046 * u + 0.108 * v, 0.343 - 0.095 * u + depth)
    }
    for (let i = 0; i < 16; i++) {
      const a = (side * tau * i) / 16,
        b = (side * tau * (i + 1)) / 16
      quad(lid(a, 1.17, -0.062), lid(b, 1.17, -0.062), lid(b, 1, 0.033), lid(a, 1, 0.033), bone)
      quad(lid(a, 1, 0.033), lid(b, 1, 0.033), lid(b, 0.85, 0.03), lid(a, 0.85, 0.03), 3.73)
      quad(lid(a, 0.85, 0.03), lid(b, 0.85, 0.03), lid(b, 0.68, 0.009), lid(a, 0.68, 0.009), shadow)
      tri(lid(a, 0.68, 0.009), lid(b, 0.68, 0.009), lid(0, 0, 0.012), shadow)
      tri(lid(a, 0.414, 0.016), lid(b, 0.414, 0.016), lid(0, 0, 0.028), 6.98)
    }
    tube([at(0.087, 2.553, 0.389), at(0.173, 2.618, 0.417), at(0.37, 2.717, 0.245)], [0.036, 0.059, 0.076], bone, 10)
    tube([at(0.216, 2.522, 0.397), at(0.264, 2.533, 0.373), at(0.313, 2.542, 0.333)], [0.007, 0.014, 0.006], 4.81, 7)
    tube(
      [at(0.377, 2.543, 0.167), at(0.313, 2.368, 0.203), at(0.163, 2.228, 0.302), at(0.089, 1.936, 0.471)],
      [0.079, 0.052, 0.043, 0.036],
      3.74,
      9,
    )
    tube(
      [at(0.114, 2.491, 0.396), at(0.124, 2.362, 0.408), at(0.084, 2.144, 0.486), at(0.092, 1.984, 0.539)],
      [0.061, 0.05, 0.047, 0.03],
      bone,
      9,
    )
    tube([at(0.024, 2.196, 0.545), at(0.058, 2.023, 0.573), at(0.044, 1.979, 0.575)], [0.009, 0.037, 0.02], shadow, 8)
    for (let i = 0; i < 4; i++) {
      const z = 0.217 + 0.071 * i
      tube([at(0.095, 1.985, z), at(0.098, 1.916 - 0.02 * i, z)], [0.037, 0.026], 3.81, 6)
    }
  }

  // Inverted star set into the forehead and a ring through the septum.
  const brow = (x: number, y: number, inset = 0): Point => [x, 2.772 + y, 0.417 - y * 0.37 - 1.43 * x * x - inset]
  const rim = (i: number, inset = 0) => brow(0.15 * Math.cos((tau * i) / 24), 0.15 * Math.sin((tau * i) / 24), inset)
  for (let i = 0; i < 24; i++) {
    quad(rim(i, 0.103), rim(i + 1, 0.103), rim(i + 1, 0.007), rim(i, 0.007), 2.64)
    tri(rim(i, 0.007), rim(i + 1, 0.007), brow(0, 0, 0.027), 3.68)
  }
  for (let i = 0; i < 5; i++) {
    const ray = (j: number) => brow(0.142 * Math.sin((tau * j) / 5), -0.142 * Math.cos((tau * j) / 5))
    tube([ray(i), ray(i + 2)], 0.012, wax, 6)
  }
  tube(Array.from({ length: 25 }, (_, i) => rim(i)), 0.01, brass, 6)
  ring(0, 1.869, 0.563, 0.105, 0.018, brass)

  // The forked torch rises from a brass cup between the horn roots.
  lathe(0, -0.033, [
    [2.934, 0.149, iron],
    [2.976, 0.145, brass],
    [3.011, 0.079, iron],
    [3.055, 0.128, 2.64],
    [3.076, 0.125, brass],
  ])
  tube(
    [
      [0, 3.057, -0.031],
      [0, 3.14, -0.032],
      [0.022, 3.206, -0.028],
      [-0.026, 3.293, -0.031],
    ],
    [0.077, 0.062, 0.034, 0.002],
    4.94,
    9,
  )
  for (const side of [-1, 1])
    tube(
      [
        [0, 3.084, -0.031],
        [0.063 * side, 3.117, -0.032],
        [0.091 * side, 3.191, -0.031],
      ],
      [0.032, 0.029, 0.002],
      4.63,
      6,
    )

  function candle(x: number, z: number, h: number, r: number) {
    lathe(
      x,
      z,
      [
        [1.551, r * 1.46, iron],
        [1.589, r * 1.56, brass],
        [1.643, r * 1.21, iron],
        [1.678, r * 1.35, 2.63],
        [1.697, r * 1.29, brass],
        [1.7, r, wax],
        [h - 0.024, r, wax],
        [h, r * 0.91, 6.93],
        [h - 0.021, r * 0.48, 6.65],
      ],
      10,
    )
    for (let i = 0; i < 4; i++) {
      const a = i * 1.29 + 0.47
      const point = (y: number, d: number): Point => [x + r * d * Math.cos(a), y, z + r * d * Math.sin(a)]
      tube(
        [point(h - 0.015, 0.87), point(h - 0.039, 0.99), point(h - r * (0.59 + (i % 3) * 0.49), 1)],
        [0.019, 0.018, 0.01],
        6.92,
        5,
      )
    }
    tube(
      [
        [x, h - 0.02, z],
        [x, h + 0.05, z],
      ],
      0.008,
      iron,
      5,
    )
    tube(
      [
        [x, h + 0.024, z],
        [x, h + 0.072, z],
        [x + 0.008, h + 0.132, z],
        [x - 0.026, h + 0.213, z],
      ],
      [0.008, 0.044, 0.031, 0.002],
      4.85,
      8,
    )
  }
  for (const side of [-1, 1]) {
    candle(side * 1.008, -0.273, 2.269 + 0.047 * side, 0.104)
    candle(side * 0.802, 0.214, 2.038 - 0.057 * side, 0.082)
    candle(side * 1.022, 0.426, 1.878 + 0.033 * side, 0.087)
  }
}
