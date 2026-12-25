import type { Point, Sculpture } from './altar-sculpt'

// A carved oak guardian between two owl posts. The lifted facets are
// chip cuts, with the light edges left on the brows, nose and beard.
export function grove({ tri, quad, oval, tube, lathe }: Sculpture) {
  function chip(rim: Point[], ridge: Point, tone: number) {
    let area = 0
    for (const [i, a] of rim.entries()) {
      const b = rim[(i + 1) % rim.length] ?? a
      area += a[0] * b[1] - b[0] * a[1]
    }
    if (area < 0) rim.reverse()
    for (const [i, a] of rim.entries()) tri(a, rim[(i + 1) % rim.length] ?? a, ridge, tone)
  }

  // A folded blade, edged on the reverse as well for the outer sprays.
  function blade(a: Point, b: Point, w: number, relief: number, tone: number) {
    const x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2,
      z = (a[2] + b[2]) / 2
    const k = w / Math.hypot(a[0] - b[0], a[1] - b[1])
    const u = k * (b[1] - a[1]),
      v = k * (a[0] - b[0])
    const left: Point = [x + u, y + v, z],
      right: Point = [x - u, y - v, z]
    const ridge: Point = [x, y, z + relief]
    tri(a, left, ridge, tone)
    tri(left, b, ridge, tone)
    tri(b, right, ridge, tone)
    tri(right, a, ridge, tone)
    tri(left, a, right, tone - 0.09)
    tri(left, right, b, tone - 0.09)
  }

  const sides = [-1, 1]
  lathe(
    0,
    -0.305,
    [
      [1.545, 0.366, 7.62],
      [1.63, 0.376, 7.71],
      [1.66, 0.346, 2.78],
      [1.8, 0.303, 7.55],
      [2.32, 0.354, 7.78],
      [2.67, 0.369, 7.68],
      [2.79, 0.36, 7.85],
      [2.87, 0.311, 7.72],
      [2.9, 0.292, 2.77],
      [2.948, 0.172, 7.89],
      [2.956, 0.083, 7.66],
    ],
    14,
  )

  for (const side of sides) {
    const p = (x: number, y: number, z: number): Point => [side * x, y, z]
    // The cheek and temple leave a deep, dark almond under the brow.
    chip(
      [p(0.044, 2.39, 0.083), p(0.32, 2.52, -0.162), p(0.289, 2.21, -0.086), p(0.114, 2.09, 0.058)],
      p(0.21, 2.312, 0.113),
      7.88,
    )
    chip(
      [
        p(0.032, 2.455, 0.082),
        p(0.234, 2.595, 0.036),
        p(0.316, 2.511, -0.066),
        p(0.179, 2.362, 0.069),
        p(0.077, 2.37, 0.1),
      ],
      p(0.153, 2.458, 0.12),
      5.52,
    )
    oval(p(0.155, 2.465, 0.119), [0.047, 0.035, 0.022], 2.98, 8, 4)
    oval(p(0.15, 2.465, 0.14), [0.017, 0.022, 0.008], 5.5, 6, 3)
    chip(
      [
        p(0.013, 2.48, 0.152),
        p(0.08, 2.623, 0.084),
        p(0.298, 2.698, -0.037),
        p(0.374, 2.638, -0.111),
        p(0.102, 2.483, 0.142),
      ],
      p(0.154, 2.56, 0.18),
      7.97,
    )
    blade(p(0.04, 2.481, 0.157), p(0.311, 2.62, 0.051), 0.014, 0.019, 2.85)
    blade(p(0.103, 2.37, 0.099), p(0.293, 2.462, 0.043), 0.019, 0.02, 7.96)
    // Layered locks descend into the lower binding of the trunk.
    for (let i = 0; i < 4; i++) {
      const x = i * 0.073
      blade(
        p(0.057 + x, 2.237 + 0.03 * i, 0.118 - x * 0.43),
        p(0.021 + x * 1.07, 1.714 + 0.083 * i, 0.096 - x * 0.49),
        0.073,
        0.072,
        7.94 - i * 0.078,
      )
    }
    chip(
      [p(0, 2.275, 0.137), p(0.167, 2.27, 0.127), p(0.323, 2.088, 0.057), p(0.135, 2.129, 0.129), p(0, 2.194, 0.161)],
      p(0.123, 2.192, 0.213),
      7.97,
    )
    blade(p(0.116, 2.179, 0.213), p(0.313, 2.092, 0.071), 0.017, 0.024, 7.73)
    blade(p(0.309, 2.438, -0.104), p(0.34, 2.062, -0.083), 0.059, 0.078, 7.88)
    blade(p(0.29, 2.544, -0.073), p(0.47, 2.724, -0.145), 0.061, 0.053, 8.87)
    blade(p(0.292, 2.513, -0.095), p(0.515, 2.538, -0.109), 0.074, 0.043, 8.75)
    blade(p(0.301, 2.489, -0.101), p(0.448, 2.314, -0.069), 0.055, 0.038, 8.82)
  }
  chip(
    [
      [-0.042, 2.59, 0.122],
      [0.042, 2.59, 0.122],
      [0.097, 2.269, 0.132],
      [0, 2.232, 0.206],
      [-0.097, 2.269, 0.132],
    ],
    [0, 2.31, 0.282],
    7.97,
  )
  blade([0, 2.131, 0.182], [0, 1.762, 0.159], 0.085, 0.066, 7.88)
  blade([0, 2.08, 0.24], [0, 1.96, 0.204], 0.041, 0.025, 2.87)
  // The forehead disc is set in a twelve-rayed sun cut.
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const ray = (r: number): Point => [r * Math.cos(a), 2.755 + r * Math.sin(a), 0.086 - r * 0.14]
    blade(ray(0.062), ray(i % 2 ? 0.122 : 0.156), 0.019, 0.028, 2.88)
  }
  oval([0, 2.755, 0.066], [0.089, 0.089, 0.044], 2.78, 12, 4)
  oval([0, 2.755, 0.105], [0.058, 0.058, 0.033], 13.93, 10, 4)

  for (const side of sides) {
    // Unequal branching antlers, curving back and then towards the viewer.
    const p = (x: number, y: number, z: number): Point => [side * x, y + side * (x - 0.2) * 0.053, z]
    const elbow = p(0.735, 2.773, -0.303)
    const fork = p(1.042, 2.877, -0.301)
    tube(
      [p(0.204, 2.625, -0.263), p(0.472, 2.75, -0.181), elbow, fork, p(1.176, 3.048, -0.207), p(1.193, 3.207, -0.111)],
      [0.114, 0.089, 0.067, 0.053, 0.033, 0.004],
      3.84,
    )
    tube(
      [p(0.45, 2.738, -0.184), p(0.557, 2.906, -0.141), p(0.521, 3.076, -0.159), p(0.42, 3.231, -0.212)],
      [0.071, 0.049, 0.031, 0.005],
      3.91,
      7,
    )
    tube(
      [elbow, p(0.786, 2.926, -0.292), p(0.75, 3.06, -0.221), p(0.795, 3.173 + side * 0.059, -0.193)],
      [0.058, 0.044, 0.026, 0.002],
      3.83,
      7,
    )
    tube([fork, p(1.014, 3.028, -0.263), p(0.973, 3.139, -0.211)], [0.034, 0.026, 0.003], 3.83, 6)
    tube([p(1.15, 3.02, -0.229), p(1.279, 3.041, -0.17), p(1.361, 3.124, -0.126)], [0.033, 0.027, 0.003], 3.89, 6)
    tube([p(0.324, 2.689, -0.225), p(0.395, 2.722, -0.21)], [0.113, 0.108], 2.84, 9)
    // A short leather thong, a bead and a feather hang from each fork.
    const length = side < 0 ? 0 : 0.105
    tube([elbow, p(0.735, 2.578 - length, -0.202)], 0.012, 7.58, 5)
    oval(p(0.735, 2.603 - length, -0.22), [0.043, 0.048, 0.043], 2.96, 7, 4)
    blade(p(0.735, 2.566 - length, -0.209), p(0.625, 2.326 - length, -0.154), 0.05, 0.03, 6.89)
    blade(p(0.736, 2.572 - length, -0.183), p(0.622, 2.314 - length, -0.126), 0.008, 0.011, 2.83)
  }

  for (const side of sides) {
    const x = side * 0.968,
      z = -0.354,
      y = side < 0 ? 2.23 : 2.108
    const p = (u: number, v: number, w: number): Point => [x + u, y + v, z + w]
    lathe(
      x,
      z,
      [
        [1.55, 0.169, 7.57],
        [1.647, 0.208, 7.74],
        [1.691, 0.179, 2.79],
        [y - 0.243, 0.158, 7.65],
        [y - 0.197, 0.183, 2.7],
        [y - 0.124, 0.207, 7.69],
        [y + 0.065, 0.197, 7.81],
        [y + 0.127, 0.123, 7.76],
      ],
      10,
    )
    for (const sign of sides) {
      const a = sign * 0.083
      blade(p(a, 0.048, 0.117), p(0.205 * sign, 0.219, 0.09), 0.064, 0.064, 7.86)
      oval(p(a, 0, 0.172), [0.084, 0.085, 0.032], 5.61, 9, 4)
      oval(p(a, 0, 0.201), [0.06, 0.06, 0.025], 2.93, 9, 4)
      oval(p(a, 0, 0.222), [0.032, 0.033, 0.012], 5.54, 7, 3)
      blade(p(0, 0.018, 0.236), p(0.177 * sign, 0.114, 0.183), 0.031, 0.038, 7.98)
      blade(p(0.145 * sign, -0.123, 0.139), p(0.207 * sign, -0.395, 0.108), 0.079, 0.054, 7.79)
    }
    blade(p(0, 0.018, 0.226), p(0, -0.159, 0.215), 0.044, 0.043, 3.87)
    for (let k = -1; k <= 1; k++) {
      blade(p(k * 0.064, -0.224, 0.157), p(k * 0.064, -0.42 + 0.05 * Math.abs(k), 0.167), 0.031, 0.028, 7.9)
    }
    // Oak sprays grow out of the roots and arc around the outer posts.
    const branch = (t: number): Point => [side * (0.843 + 0.435 * t), 1.569 + t * t * 0.452, 0.185 - 0.317 * t]
    tube([branch(0), branch(0.28), branch(0.57), branch(0.81), branch(1)], [0.038, 0.029, 0.021, 0.013, 0.005], 7.62, 6)
    for (let i = 0; i < 8; i++) {
      const a = branch(0.192 + i * 0.106)
      const b: Point = [a[0] + side * (i % 2 ? -0.108 : 0.183), a[1] + (i % 2 ? 0.23 : 0.063), a[2] + 0.069]
      const edge = (t: number, w: number): Point => [
        a[0] + t * (b[0] - a[0]) - w * (b[1] - a[1]),
        a[1] + t * (b[1] - a[1]) + w * (b[0] - a[0]),
        a[2] + 0.069 * t,
      ]
      const middle = edge(0.51, 0)
      middle[2] += 0.046
      const rim: Point[] = []
      for (const dir of sides) {
        const half = [
          edge(0, 0),
          edge(0.21, 0.22 * dir),
          edge(0.29, 0.14 * dir),
          edge(0.38, 0.31 * dir),
          edge(0.49, 0.2 * dir),
          edge(0.63, 0.315 * dir),
          edge(0.69, 0.163 * dir),
          edge(0.82, 0.204 * dir),
        ]
        if (dir < 0) rim.push(...half, b)
        else rim.push(...half.slice(1).reverse())
      }
      chip(rim, middle, i % 2 ? 8.79 : 8.96)
      const back = edge(0.51, 0)
      for (const [j, p] of rim.entries()) tri(rim[(j + 1) % rim.length] ?? p, p, back, 8.62)
      blade(a, b, 0.007, 0.049, 8.98)
    }
    // Narrow folded linen runners with red woven bands. Keep the cloth
    // outside the tablet even at the most oblique inspection angle.
    const cloth = (t: number, h: number, depth: number): Point => [
      side * 0.978 + t * 0.138,
      h,
      depth + 0.013 * Math.sin(t * 7 + side * 0.63),
    ]
    const rows = [
      [1.573, 0.087, 3.83],
      [1.573, 0.665, 3.83],
      [1.516, 0.771, 3.94],
      [1.392, 0.772, 6.9],
      [1.363, 0.772, 3.93],
      [1.31, 0.772, 6.8],
      [1.282, 0.772, 3.86],
      [1.052, 0.772, 6.95],
      [1.024, 0.772, 3.98],
      [0.97, 0.772, 6.93],
      [0.81, 0.778, 3.82],
      [0.755, 0.786, 6.93],
      [0.722, 0.79, 3.89],
    ] as const
    for (const [j, [h, d, tone]] of rows.entries()) {
      const prev = rows[j - 1]
      if (!prev) continue
      for (let k = 0; k < 8; k++) {
        const u = k / 4 - 1,
          v = u + 0.25
        quad(cloth(u, prev[0], prev[1]), cloth(u, h, d), cloth(v, h, d), cloth(v, prev[0], prev[1]), tone)
      }
    }
    for (let k = -4; k <= 4; k++) {
      const a = cloth(k / 4, 0.723, 0.79)
      tube([a, [a[0] + 0.006, 0.636 + 0.015 * Math.sin(k), a[2] + 0.019]], [0.014, 0.009], 3.88, 5)
    }
    for (const col of [-1, 1]) {
      const u = col * 0.071
      const motif = (v: number): Point => [side * 0.978 + u, v, 0.787]
      blade(motif(1.264), motif(1.068), 0.062, 0.004, 3.98)
      blade([side * 0.978 + u, 1.218, 0.794], [side * 0.978 + u, 1.114, 0.794], 0.032, 0.003, 6.93)
      blade(motif(0.956), motif(0.827), 0.059, 0.006, 6.98)
    }
    // Two hammered brass braziers with charcoal and forked flames.
    const fire = 0.655 * side
    lathe(
      fire,
      0.208,
      [
        [1.553, 0.138, 5.76],
        [1.592, 0.152, 2.82],
        [1.624, 0.078, 2.66],
        [1.662, 0.077, 5.75],
        [1.735, 0.183, 2.71],
        [1.756, 0.204, 2.94],
        [1.787, 0.204, 2.79],
        [1.787, 0.17, 2.95],
        [1.751, 0.155, 5.5],
      ],
      12,
    )
    for (let i = -1; i <= 1; i++) {
      const u = fire + i * 0.078,
        z = 0.204 + (i === 0 ? 0.02 : -0.038)
      const top = 2.13 - 0.13 * Math.abs(i) + side * i * 0.037
      tube(
        [
          [u, 1.755, z],
          [u + i * 0.021, 1.844, z + 0.009],
          [u + 0.027, top - 0.083, z],
          [u - 0.021, top, z - 0.046],
        ],
        [0.044, 0.062, 0.031, 0.003],
        4.91 - i * i * 0.22,
        7,
      )
    }
  }

  // Apples heaped into a shallow turned offering dish at the front.
  lathe(
    0,
    0.359,
    [
      [1.554, 0.17, 7.63],
      [1.592, 0.165, 7.76],
      [1.669, 0.298, 7.9],
      [1.69, 0.311, 2.88],
      [1.694, 0.28, 2.76],
      [1.625, 0.208, 7.64],
    ],
    14,
  )
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI * 0.4
    const x = i === 5 ? 0 : Math.cos(angle) * 0.172
    const z = i === 5 ? 0.359 : 0.359 + Math.sin(angle) * 0.172
    const y = i === 5 ? 1.817 : 1.704
    oval([x, y, z], [0.104, 0.091, 0.106], i % 2 ? 6.95 : 13.95, 9, 5)
    tube(
      [
        [x, y + 0.079, z],
        [x + 0.019, y + 0.138, z],
      ],
      0.009,
      7.67,
      5,
    )
    blade([x, y + 0.103, z], [x - 0.094, y + 0.14, z + 0.039], 0.026, 0.015, 8.87)
  }
}
