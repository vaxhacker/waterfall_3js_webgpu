import type { Point, Sculpture } from './altar-sculpt'

// A silver crescent cradles a suspended brass pentacle. Leave the spaces
// around the star open so the waterfall can show through the metalwork.
export function coven({ tri, quad, lathe, oval, tube }: Sculpture) {
  const tau = Math.PI * 2
  const outer = 0.544,
    inner = 0.489,
    offset = 0.283
  const joint = (outer * outer - inner * inner + offset * offset) / (2 * offset)
  const y = 2.693,
    z = -0.386,
    x = 0.152 - joint
  function section(t: number) {
    const arc = (radius: number, shift: number): Point => {
      const start = Math.acos((joint - shift) / radius)
      const angle = start + (tau - 2 * start) * t
      return [x + shift + radius * Math.cos(angle), y + radius * Math.sin(angle), z]
    }
    const a = arc(outer, 0),
      b = arc(inner, offset)
    const mid = (u: number, depth: number): Point => [
      (1 - u) * a[0] + u * b[0],
      (1 - u) * a[1] + u * b[1],
      z + depth * Math.sin(t * Math.PI),
    ]
    return { a, b, rim: mid(0.1, 0.042), ridge: mid(0.46, 0.096), lip: mid(0.93, 0.034), back: mid(0.5, -0.072) }
  }
  const steps = 36
  let prev = section(0.006)
  const hook = prev.ridge
  function horn(ring: ReturnType<typeof section>, end: number) {
    const tip = section(end).a
    const rim = [ring.a, ring.rim, ring.ridge, ring.lip, ring.b, ring.back, ring.a]
    if (end) rim.reverse()
    for (const [i, point] of rim.entries()) {
      const next = rim[i + 1]
      if (next) tri(tip, point, next, 3.93)
    }
  }
  horn(prev, 0)
  for (let i = 1; i <= steps; i++) {
    const next = section(0.006 + (0.988 * i) / steps)
    quad(prev.a, next.a, next.rim, prev.rim, 2.91)
    quad(prev.rim, next.rim, next.ridge, prev.ridge, 3.96)
    quad(prev.ridge, next.ridge, next.lip, prev.lip, 3.78)
    quad(prev.lip, next.lip, next.b, prev.b, 2.79)
    quad(prev.b, next.b, next.back, prev.back, 3.71)
    quad(prev.back, next.back, next.a, prev.a, 3.82)
    if (i % 4 === 2) {
      const [u, v, w] = next.ridge
      const r = 0.032 * Math.sin((i * Math.PI) / steps)
      oval([u, v, w], [r, r, r * 0.7], 11.91, 7, 3)
    }
    prev = next
  }
  horn(prev, 1)
  // The lower horn seats on a turned stem behind the cup.
  lathe(
    -0.166,
    z,
    [
      [1.549, 0.18, 5.71],
      [1.61, 0.169, 2.79],
      [1.66, 0.083, 2.86],
      [1.69, 0.052, 5.69],
      [2.08, 0.042, 5.78],
      [2.119, 0.076, 2.88],
      [2.162, 0.076, 2.71],
      [2.181, 0.118, 2.89],
    ],
    10,
  )
  const ring = (angle: number, radius: number, lift = 0): Point => [
    0.152 + radius * Math.sin(angle),
    y + radius * Math.cos(angle),
    z + lift,
  ]
  const halo = Array.from({ length: 33 }, (_, i) => ring((i * tau) / 32, 0.302))
  tube(halo, 0.02, 2.96, 6)
  tube([hook, ring(0, 0.392), ring(0, 0.302)], 0.012, 2.83, 6)
  oval(ring(0, 0.392), [0.035, 0.042, 0.036], 2.98, 8, 4)
  for (let i = 0; i < 5; i++) {
    tube([ring((i * tau) / 5, 0.299, 0.012), ring(((i + 2) * tau) / 5, 0.299, 0.012)], 0.019, 2.97, 7)
    oval(ring((i * tau) / 5, 0.299, 0.022), [0.026, 0.026, 0.02], 12.84, 7, 3)
  }

  // The enamel bowl has a thin rolled rim, an actual inner wall and
  // a recessed pool of wine. Both handles turn down into the stem.
  const cup = 0.078
  lathe(
    0,
    cup,
    [
      [1.55, 0.205, 2.69],
      [1.588, 0.224, 2.91],
      [1.605, 0.19, 2.74],
      [1.619, 0.152, 11.83],
      [1.661, 0.062, 2.91],
      [1.696, 0.043, 2.79],
      [1.747, 0.042, 2.82],
      [1.778, 0.092, 2.95],
      [1.813, 0.094, 11.89],
      [1.846, 0.044, 2.96],
      [1.918, 0.051, 2.77],
      [1.94, 0.128, 2.82],
      [1.978, 0.185, 2.93],
      [2.04, 0.248, 11.87],
      [2.12, 0.271, 11.78],
      [2.143, 0.272, 2.96],
      [2.194, 0.281, 11.85],
      [2.218, 0.299, 2.87],
      [2.244, 0.301, 2.96],
      [2.244, 0.273, 2.8],
      [2.209, 0.258, 2.62],
      [2.201, 0.256, 6.73],
    ],
    16,
  )
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const at = (r: number, h: number): Point => [Math.sin(a) * r, h, cup + Math.cos(a) * r]
    tube([at(0.17, 1.965), at(0.248, 2.041), at(0.273, 2.128)], [0.018, 0.009, 0.005], 2.92, 5)
    oval(at(0.28, 2.168), [0.021, 0.021, 0.021], i % 2 ? 2.91 : 12.93, 6, 3)
  }
  for (const sign of [-1, 1]) {
    tube(
      [
        [sign * 0.269, 2.191, cup],
        [sign * 0.356, 2.22, cup],
        [sign * 0.395, 2.179, cup],
        [sign * 0.381, 2.108, cup],
        [sign * 0.292, 2.036, cup],
        [sign * 0.234, 2.036, cup],
      ],
      [0.032, 0.025, 0.021, 0.018, 0.022, 0.032],
      2.92,
      7,
    )
  }

  function candle(u: number, w: number, base: number, top: number, r: number, wax: number) {
    const sign = Math.sign(u)
    lathe(
      u,
      w,
      [
        [1.55, r * 1.37, 5.66],
        [1.586, r * 1.48, 2.78],
        [1.614, r * 1.32, 10.85],
        [1.642, r * 0.95, 5.88],
        [1.691, r * 0.58, 10.89],
        [1.732, r * 0.74, 2.86],
        [1.779, r * 0.41, 5.88],
        [base - 0.134, r * 0.33, 5.88],
        [base - 0.107, r * 0.68, 2.96],
        [base - 0.072, r * 0.69, 10.84],
        [base - 0.034, r * 1.36, 5.69],
        [base, r * 1.43, 2.95],
        [base + 0.02, r * 1.326, 2.74],
        [base + 0.02, r, 2.84],
      ],
      10,
    )
    lathe(
      u,
      w,
      [
        [base, r, wax],
        [top - 0.044, r, wax],
        [top - 0.017, r * 1.042, wax + 0.05],
        [top, r * 0.946, wax + 0.09],
        [top - 0.01, r * 0.749, wax + 0.04],
        [top - 0.05, r * 0.43, wax - 0.06],
      ],
      14,
    )
    // Falling streams of wax thicken into tear-shaped drops.
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8 + sign * 0.277
      const drip = (angle: number, v: number, d: number): Point => [u + Math.sin(angle) * d, v, w + Math.cos(angle) * d]
      const h = top - 0.086 - 0.154 * (0.5 + 0.5 * Math.sin(i * 2.23 + sign))
      const end = drip(a + 0.091, h, r)
      tube([drip(a, top - 0.018, r * 0.977), drip(a, top - 0.076, r), end], [0.036, 0.021, 0.013], wax + 0.072, 5)
      oval(end, [0.023, 0.037, 0.023], wax + 0.087, 5, 2)
    }
    // Moon phases inlaid on the curved face of the pillar.
    const medallion = (dx: number, dy: number): Point => [
      u + dx,
      base + 0.154 + dy,
      w + Math.sqrt(r * r - dx * dx) + 0.003,
    ]
    oval(medallion(0, 0), [0.046, 0.046, 0.012], wax > 12 ? 11.88 : 2.92, 10, 4)
    for (const sign of [-1, 1]) {
      const arc = Array.from({ length: 7 }, (_, i) => {
        const a = ((i - 3) * Math.PI) / 6
        return medallion((0.067 + 0.044 * Math.cos(a)) * sign, 0.049 * Math.sin(a))
      })
      tube(arc, [0.002, 0.008, 0.014, 0.017, 0.014, 0.008, 0.002], wax > 12 ? 11.88 : 2.92, 5)
    }
    tube(
      [
        [u, top - 0.048, w],
        [u + 0.012, top + 0.047, w],
      ],
      0.012,
      5.57,
      6,
    )
    tube(
      [
        [u, top + 0.01, w],
        [u, top + 0.071, w],
        [u + sign * 0.009, top + 0.116, w],
        [u + sign * 0.047, top + 0.201, w],
        [u + sign * 0.026, top + 0.26, w],
      ],
      [0.014, 0.063, 0.051, 0.022, 0.003],
      4.94,
      9,
    )
    oval([u, top + 0.063, w + 0.048], [0.031, 0.052, 0.019], 4.65, 7, 4)
  }
  candle(-0.894, -0.262, 2.089, 2.735, 0.151, 15.83)
  candle(0.895, -0.246, 1.995, 2.58, 0.157, 11.81)

  // Hexagonal crystal habits with uneven shoulders and separate pyramid
  // faces. Each cluster has a few long, tilted points and smaller sprouts.
  function crystal(u: number, w: number, h: number, r: number, lean: number, tone: number) {
    const corner = (i: number, v: number): Point => {
      const a = (i * tau) / 6 + u
      return [u + lean * v + r * Math.sin(a), 1.543 + h * v, w + r * Math.cos(a) - 0.04 * v]
    }
    const edge = (i: number) => corner(i, 0.728 + 0.076 * Math.sin((i * tau) / 6 + u))
    const tip: Point = [u + lean, 1.543 + h, w - 0.04]
    for (let i = 0; i < 6; i++) {
      const a = corner(i, 0),
        b = corner(i + 1, 0)
      quad(a, b, edge(i + 1), edge(i), tone + 0.12 * Math.sin(2.7 * i))
      tri(edge(i), edge(i + 1), tip, tone + 0.17)
      tri([u, 1.543, w], b, a, tone - 0.11)
    }
  }
  for (const side of [-1, 1]) {
    const gem = side < 0 ? 11.78 : 10.77
    crystal(side * 0.805, 0.188, side < 0 ? 0.61 : 0.497, 0.133, side * 0.113, gem)
    crystal(side * 0.617, 0.12, 0.413, 0.097, -side * 0.142, 10.76)
    crystal(side * 0.96, 0.173, 0.39, 0.099, side * 0.158, gem)
    crystal(side * 0.676, 0.327, 0.36, 0.081, -side * 0.075, 11.78)
    crystal(side * 0.856, 0.363, 0.253, 0.074, side * 0.016, 14.79)
    crystal(side * 0.984, 0.306, 0.177, 0.079, side * 0.061, 10.8)
    // A daisy and a small blossom tuck between the quartz points.
    for (let j = 0; j < 2; j++) {
      const px = side * (0.441 + j * 0.62)
      const py = 1.647 + j * 0.04,
        pz = 0.284
      tube(
        [
          [px + side * 0.05, 1.554, pz - 0.07],
          [px, py, pz],
        ],
        0.013,
        8.69,
        5,
      )
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7
        oval(
          [px + 0.063 * Math.sin(a), py + 0.063 * Math.cos(a), pz],
          [0.039, 0.039, 0.021],
          j === 0 ? 3.96 : 14.9,
          5,
          2,
        )
      }
      oval([px, py, pz + 0.021], [0.044, 0.044, 0.029], 13.96, 7, 3)
    }
    // Lavender spikes rising behind the quartz, with folded sage leaves.
    for (let i = 0; i < 3; i++) {
      const stem = (t: number): Point => [
        side * (0.956 + (0.123 + i * 0.076) * t),
        1.57 + (0.832 - i * 0.175) * t,
        -0.052 + 0.114 * t * t,
      ]
      tube([stem(0), stem(0.5), stem(1)], [0.014, 0.009, 0.004], 8.66, 5)
      for (let j = 0; j < 7; j++) {
        const a = stem(0.52 + j * 0.068)
        a[0] += j % 2 ? 0.026 : -0.026
        oval(a, [0.034, 0.052, 0.031], j % 2 ? 11.96 : 14.86, 4, 2)
      }
      for (const dir of [-1, 1]) {
        const [px, py, pz] = stem(0.18 + i * 0.096)
        const tip: Point = [px + 0.192 * dir, py + 0.206, pz + 0.1]
        const mid: Point = [px + 0.108 * dir, py + 0.096, pz + 0.094]
        const center: Point = [px, py, pz]
        const a: Point = [px + 0.096 * dir - 0.045, py + 0.103 + 0.042 * dir, pz + 0.05]
        const b: Point = [px + 0.096 * dir + 0.045, py + 0.103 - 0.042 * dir, pz + 0.05]
        tri(center, b, mid, 8.95)
        tri(b, tip, mid, 8.88)
        tri(tip, a, mid, 8.73)
        tri(a, center, mid, 8.67)
        quad(center, a, tip, b, 8.66)
      }
    }
  }

  // A black-handled athame lies across the front. A raised median ridge
  // separates the blade's two bevels, including the long taper to the tip.
  const tool = (u: number, v = 0, w = 0): Point => [u, 1.624 + v, 0.549 + u * 0.102 + w]
  tube(
    [tool(-0.761), tool(-0.704), tool(-0.66), tool(-0.266), tool(-0.23)],
    [0.043, 0.069, 0.053, 0.046, 0.06],
    5.85,
    9,
  )
  for (const u of [-0.721, -0.637, -0.532, -0.427, -0.322, -0.242])
    tube([tool(u), tool(u + 0.024)], u < -0.7 ? 0.069 : 0.056, 2.89, 8)
  tube([tool(-0.184, 0, -0.154), tool(-0.226), tool(-0.184, 0, 0.154)], [0.041, 0.061, 0.041], 2.93, 8)
  const tip = tool(0.754)
  const left = tool(-0.219, 0, -0.087),
    right = tool(-0.219, 0, 0.087)
  const a = tool(0.352, 0, -0.059),
    b = tool(0.352, 0, 0.059)
  for (const sign of [-1, 1]) {
    const root = tool(-0.219, sign * 0.036),
      ridge = tool(0.352, sign * 0.026)
    const front = sign > 0 ? right : left,
      edge = sign > 0 ? b : a
    const back = sign > 0 ? left : right,
      spine = sign > 0 ? a : b
    quad(front, edge, ridge, root, 10.98)
    quad(root, ridge, spine, back, 10.76)
    tri(edge, tip, ridge, 10.98)
    tri(ridge, tip, spine, 10.76)
  }
}
