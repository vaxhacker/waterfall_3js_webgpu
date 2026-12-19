import type { Settings } from '../sim/settings'

type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, material: number, shade: number) => void
type Profile = readonly (readonly [height: number, radius: number, finish: number])[]
const tau = Math.PI * 2
const sides = [-1, 1] as const

// Material zero is the buried foundation for the collision and pool raster.
// Exposed stone uses exact binary subdivisions of material 6. Overhangs,
// windows and bridges then leave navigable water beneath them.
const footing = 0,
  field = 6 + 1 / 64,
  red = 6 + 2 / 64,
  jade = 6 + 3 / 64
const ochre = 6 + 4 / 64,
  dark = 6 + 5 / 64,
  lime = 6 + 6 / 64

function site(tri: Triangle, s: Settings, cx: number, cz: number, scale: number, yaw = 0) {
  const c = Math.cos(yaw),
    d = Math.sin(yaw)
  const world = ([x, y, z]: Point): Point => [
    cx + scale * (c * x + d * z),
    scale * y,
    cz + scale * (c * z - d * x),
  ]
  const bed = (-s.depth - 0.12) / scale
  function face(a: Point, b: Point, p: Point, q: Point, finish: number, shade = 1) {
    const l = world(a),
      r = world(b),
      u = world(p),
      v = world(q)
    tri(l, r, u, finish, shade)
    tri(l, u, v, finish, shade)
  }
  // Half extents in plan. Offsetting the upper rectangle makes a raking
  // parapet, or keeps one edge flush against a vertical wall.
  function block(
    x: number,
    z: number,
    w: number,
    depth: number,
    y: number,
    top: number,
    finish = field,
    shade = 1,
    tw = w,
    td = depth,
    dx = 0,
    dz = 0,
    cap = shade,
  ) {
    const a: Point = [x - w, y, z + depth],
      b: Point = [x + w, y, z + depth]
    const c: Point = [x + w, y, z - depth],
      d: Point = [x - w, y, z - depth]
    const e: Point = [x + dx - tw, top, z + dz + td],
      f: Point = [x + dx + tw, top, z + dz + td]
    const g: Point = [x + dx + tw, top, z + dz - td],
      h: Point = [x + dx - tw, top, z + dz - td]
    face(a, b, f, e, finish, shade)
    face(b, c, g, f, finish, shade)
    face(c, d, h, g, finish, shade)
    face(d, a, e, h, finish, shade)
    face(e, f, g, h, finish, cap)
    if (y !== bed) face(d, c, b, a, finish, shade * 0.67)
  }
  // Revolve a masonry or bowl profile, omitting zero-area triangles at poles.
  function turn(x: number, z: number, profile: Profile, count: number, shade = 1) {
    const vertex = (angle: number, [y, r]: Profile[number]): Point => [
      x + Math.sin(angle) * r,
      y,
      z + Math.cos(angle) * r,
    ]
    for (const [j, lo] of profile.entries()) {
      const hi = profile[j + 1]
      if (!hi) break
      let a = world(vertex(0, lo)),
        b = world(vertex(0, hi))
      for (let i = 1; i <= count; i++) {
        const angle = (tau * i) / count
        const p = world(vertex(angle, lo)),
          q = world(vertex(angle, hi))
        if (lo[1]) tri(a, p, q, lo[2], shade)
        if (hi[1]) tri(a, q, b, lo[2], shade)
        a = p
        b = q
      }
    }
  }
  function stairs(x: number, w: number, front: number, back: number, y: number, top: number, trim: number) {
    const steps = Math.ceil((top - y) / 0.21)
    const run = (front - back) / steps,
      rise = (top - y) / steps
    block(x, (front + back) / 2, w + 0.21, (front - back) / 2, bed, y - 0.22, footing)
    for (let i = 0; i < steps; i++) {
      const z = front - i * run
      const h = y + i * rise
      block(
        x,
        z - 0.5 * run,
        w,
        run * 0.51,
        y - 0.25,
        h + rise,
        lime,
        0.56 + 0.08 * Math.sin(i * 3.79),
        w,
        run * 0.51,
        0,
        0,
        1.19,
      )
      block(x, z, w, 0.037, h + rise - 0.036, h + rise + 0.004, lime, 1.15)
    }
    for (const sign of sides) {
      const u = x + sign * (w + 0.12)
      block(u, front - 0.17, 0.18, 0.31, y - 0.29, top + 0.18, field, 0.94, 0.18, 0.31, 0, back - front)
      block(u, front + 0.03, 0.16, 0.12, y + 0.06, top + 0.24, trim, 0.94, 0.16, 0.12, 0, back - front)
      block(u, front, 0.29, 0.37, y - 0.39, y + 0.53, lime)
      block(u, front, 0.31, 0.39, y + 0.34, y + 0.46, trim)
    }
  }
  // A deep core supports each setback. Projecting lips cast continuous
  // shadows over the painted ribbons below.
  function platform(
    levels: number,
    w: number,
    depth: number,
    tw: number,
    td: number,
    y: number,
    top: number,
    paint: number,
  ) {
    block(0, 0, w + 0.06, depth + 0.06, bed, y - 0.18, footing)
    block(0, 0, w + 0.18, depth + 0.18, y - 0.26, y, lime, 0.77)
    const drop = (w - tw) / levels,
      inset = (depth - td) / levels
    const rise = (top - y) / levels
    for (let i = 0; i < levels; i++) {
      const h = y + i * rise,
        a = w - i * drop,
        b = depth - i * inset
      const u = a - drop * 0.46,
        v = b - inset * 0.46
      block(0, 0, a, b, h, h + rise * 0.78, field, 0.85, u, v)
      block(0, 0, u + 0.06, v + 0.06, h + rise * 0.78, h + rise * 0.91, i % 2 ? paint : lime)
      block(0, 0, u + 0.1, v + 0.1, h + rise * 0.91, h + rise, lime, 1.04)
    }
  }
  // A pierced screen stays open in the shadow pass and from the rear.
  function comb(y: number, width: number) {
    const height = s.terraceRelief * 1.58
    if (!height) return
    const u = height / 3
    for (let j = 0; j < 3; j++) {
      const h = y + j * u,
        bays = 4 - j,
        span = width / 4.5
      const w = (bays + 0.56) * span
      block(0, 0, w, 0.31, h, h + 0.24 * u, j === 1 ? red : lime)
      for (let i = -bays; i <= bays; i++)
        block(i * span, 0, (i === 0 ? 0.43 : 0.25) * span, 0.23, h + 0.24 * u, h + u, lime, 0.86)
      if (j === 2) block(0, 0, w, 0.28, h + u, h + 1.15 * u, lime)
    }
  }
  // Alternating recessed and projecting stones form a geometric frieze.
  function frieze(x: number, z: number, w: number, y: number, h: number, count: number, tint: number) {
    const u = w / count
    for (let i = -count + 1; i < count; i += 2) {
      const center = x + i * u
      block(center, z, 0.76 * u, 0.058, y, y + h, tint)
      block(center, z + 0.064, 0.39 * u, 0.04, y + h * 0.21, y + h * 0.79, lime)
    }
  }
  return { bed, block, face, turn, stairs, platform, comb, frieze, world }
}
type Site = ReturnType<typeof site>

function temple({ block, stairs, platform, comb, frieze }: Site, tiers: number) {
  platform(tiers, 5.18, 4.28, 2.62, 1.65, 0.81, 7.09, red)
  stairs(0, 1.12, 5.32, 1.76, 0.6, 7.1, red)
  // Three doorways lead to a shadowed chamber under the roof comb.
  block(0, -1.05, 2.32, 0.43, 7.09, 9.19, field, 0.35)
  for (const sign of sides) {
    block(sign * 2.04, 0.16, 0.3, 1.22, 7.09, 9.19, field)
    block(sign * 0.64, 1.1, 0.18, 0.28, 7.09, 9.19, lime)
    block(sign * 1.77, 1.1, 0.24, 0.29, 7.09, 9.19, lime)
    block(sign * 2.04, 1.36, 0.29, 0.1, 7.18, 9.1, red)
  }
  block(0, 0, 2.52, 1.6, 9.19, 9.4, lime)
  block(0, 0, 2.47, 1.54, 9.4, 10.12, red, 0.9, 2.1, 1.24)
  frieze(0, 1.5, 2.29, 9.45, 0.39, 9, lime)
  block(0, 0, 2.23, 1.34, 10.12, 10.24, lime)
  comb(10.24, 2.14)
}

function twins({ block, stairs, platform, frieze }: Site, tiers: number) {
  platform(tiers, 9.7, 4.92, 5.35, 2.18, 4.76, 10.62, red)
  for (const sign of sides) {
    const x = sign * 2.68,
      pigment = sign > 0 ? red : jade
    stairs(x, 1.67, 6.07, 2.35, 6.43, 10.62, pigment)
    block(x, 0, 2.18, 1.84, 10.62, 10.98, lime)
    block(x, 0, 2.07, 1.73, 10.98, 11.08, pigment)
    block(x, -0.68, 1.9, 0.75, 11.08, 12.96, dark, 0.65)
    for (const edge of sides) {
      block(x + edge * 1.38, 0.08, 0.58, 1.56, 11.08, 12.96, lime)
      block(x + edge * 1.38, 1.65, 0.47, 0.055, 11.13, 12.96, pigment)
      block(x + edge * 1.38, 1.72, 0.22, 0.028, 11.62, 12.48, lime, 0.91)
    }
    block(x, 0, 2.16, 1.83, 12.96, 13.16, ochre)
    block(x, 0, 2.24, 1.89, 13.16, 14.02, pigment, 1.2, 1.92, 1.6)
    frieze(x, 1.82, 2.07, 13.22, 0.44, 7, lime)
    block(x, 0, 2.04, 1.7, 14.02, 14.17, lime)
    for (let j = -3; j <= 3; j++) {
      block(x + j * 0.56, 0.54, 0.15, 0.48, 14.17, 14.73, pigment, 1.36, 0.23, 0.59)
      block(x + j * 0.56, 0.54, 0.25, 0.59, 14.73, 14.82, lime)
    }
  }
}

function gateway({ bed, block, comb, frieze }: Site) {
  for (const sign of sides) {
    const x = sign * 4.28
    block(x, 0, 1.26, 1.27, bed, 1.12, footing)
    block(x, 0, 1.43, 1.42, 0.84, 1.31, lime)
    block(x, 0, 1.21, 1.14, 1.31, 5.49, field)
    block(x, 1.17, 0.79, 0.06, 1.32, 5.43, red, 0.84)
    for (let j = 0; j < 6; j++) {
      const y = 1.54 + j * 0.64
      block(x, 1.24, 0.53, 0.06, y, y + 0.54, lime)
      block(x, 1.31, 0.24, 0.035, y + 0.13, y + 0.41, j % 2 ? jade : ochre)
    }
    block(x, 0, 1.34, 1.29, 5.49, 5.78, lime)
    block(x, 0, 1.31, 1.25, 5.78, 5.91, jade)
    for (let j = 0; j < 7; j++) {
      const h = 5.91 + j * 0.354
      const inner = 2.79 - 0.298 * j
      const outer = 5.49 - 0.045 * j
      block(
        sign * (inner + outer) * 0.5,
        0,
        (outer - inner) * 0.5,
        1.13,
        h,
        h + 0.354,
        field,
        0.83 + 0.04 * j,
      )
      block(sign * (inner + 0.21), 0, 0.21, 1.27, h, h + 0.354, lime)
    }
  }
  block(0, 0, 5.27, 1.29, 8.388, 8.62, lime)
  block(0, 0, 5.16, 1.17, 8.62, 9.13, red)
  frieze(0, 1.17, 5.1, 8.67, 0.4, 17, lime)
  block(0, 0, 5.31, 1.32, 9.13, 9.31, lime)
  comb(9.31, 3.76)
}

function causeway({ bed, block }: Site, length: number) {
  const rows = Math.ceil(length / 0.74)
  const step = Math.min(0.215, length * 0.1)
  const run = (length - 4 * step) / rows
  for (let i = 0; i < rows + 4; i++) {
    const depth = i < rows ? run : step
    const z = i < rows ? (i + 0.5) * run : rows * run + (i - rows + 0.5) * step
    const y = i < rows ? 0.68 + 0.15 * Math.max(0, 4 - i) : 0.68 - (i - rows + 1) * 0.18
    block(0, z, 0.95, depth * 0.5, bed, y - 0.055, footing)
    block(0, z, 1.01, depth * 0.5, y - 0.18, y - 0.035, field, 0.61)
    for (let k = -1; k <= 1; k++) {
      const grain = Math.cos(i * 31 + k * 7.79)
      block(k * 0.68, z, 0.335, depth * 0.487, y - 0.04, y + 0.015 * grain, lime, 0.94 + 0.063 * grain)
    }
    if (i >= rows) continue
    for (const sign of sides) {
      block(sign * 0.97, z, 0.12, depth * 0.496, y - 0.09, y + 0.14, lime)
      if (i % 4) continue
      block(sign * 0.94, z, 0.21, 0.22, y, y + 0.53, field)
      block(sign * 0.94, z, 0.24, 0.25, y + 0.41, y + 0.48, jade)
      block(sign * 0.94, z, 0.26, 0.27, y + 0.53, y + 0.61, lime)
    }
  }
}

function lookout({ block, stairs, platform, turn }: Site, tiers: number, preview: boolean) {
  platform(tiers, 4.51, 3.89, 2.68, 2.6, 0.84, 4.93, jade)
  stairs(0, 1.28, 5.56, 2.66, 0.64, 4.93, ochre)
  const steps = preview ? 24 : 48
  turn(
    0,
    0,
    [
      [4.93, 2.58, lime],
      [5.19, 2.46, red],
      [5.39, 2.45, field],
      [7.2, 2.19, lime],
      [7.21, 2.39, lime],
      [7.4, 2.39, jade],
      [7.54, 2.26, lime],
      [7.59, 0, lime],
    ],
    steps,
  )
  for (let i = 0; i < 12; i++) {
    const angle = ((i + 0.5) * tau) / 12
    const u = Math.sin(angle),
      v = Math.cos(angle)
    turn(
      1.78 * u,
      1.78 * v,
      [
        [7.52, 0.37, lime],
        [7.78, 0.37, red],
        [7.95, 0.33, field],
        [9.21, 0.29, ochre],
        [9.34, 0.36, lime],
        [9.49, 0.38, lime],
      ],
      8,
    )
    if (i === 0 || i === 11) continue
    block(2.26 * u, 2.26 * v, 0.22, 0.22, 5.37, 7.22, red, 0.94, 0.18, 0.18, -0.19 * u, -0.19 * v)
  }
  // A second drum, set back from the openings, keeps the far windows
  // visible around its edges while catching the interior lamplight.
  turn(
    0,
    0,
    [
      [7.56, 0.75, field],
      [9.44, 0.75, field],
    ],
    steps,
    0.57,
  )
  turn(
    0,
    0,
    [
      [9.45, 0, lime],
      [9.45, 2.29, lime],
      [9.58, 2.38, red],
      [9.84, 2.38, ochre],
      [9.96, 2.29, lime],
      [10.59, 1.81, jade],
      [10.68, 1.88, lime],
      [10.82, 1.83, lime],
      [10.82, 0, lime],
    ],
    steps,
  )
  for (let i = 0; i < 24; i++) {
    const angle = (i * tau) / 24
    block(2.38 * Math.sin(angle), 2.38 * Math.cos(angle), 0.091, 0.091, 9.56, 9.89, lime)
  }
}

function court({ block, bed, face, frieze }: Site, preview: boolean) {
  // Local +z faces the playing alley. Each sloped bench meets the water
  // with a solid toe and rises to a vertical gallery behind the ring.
  block(0, 0, 5.64, 1.39, bed, 0.33, footing)
  block(0, 0, 5.73, 1.51, 0.28, 0.63, lime)
  block(0, 0, 5.58, 1.42, 0.63, 2.18, field, 0.89, 5.58, 0.79, 0, -0.63)
  block(0, -0.58, 5.54, 0.87, 2.18, 2.37, jade)
  block(0, -0.72, 5.47, 0.66, 2.37, 4.86, field, 0.91)
  block(0, -0.72, 5.57, 0.75, 4.86, 4.99, lime)
  block(0, -0.72, 5.57, 0.72, 4.99, 5.32, red)
  frieze(0, 0, 5.56, 5.02, 0.26, 21, ochre)
  block(0, -0.72, 5.69, 0.84, 5.32, 5.46, lime)
  for (const sign of sides) {
    block(sign * 5.26, -0.55, 0.34, 0.92, 2.31, 4.91, lime)
    block(sign * 5.26, -0.55, 0.41, 1.02, 2.57, 2.83, red)
    block(sign * 5.26, -0.55, 0.41, 1.02, 4.48, 4.71, jade)
  }
  block(0, 0.14, 0.21, 0.29, 3.37, 3.83, lime)
  // Cut through a stepped radial profile to leave a real opening in the
  // ring. Its axis follows the court, so both sides read from the pool.
  const profile = [
    [-0.17, 0.44, lime],
    [-0.17, 0.55, red],
    [-0.17, 0.72, lime],
    [-0.12, 0.78, field],
    [0.12, 0.78, lime],
    [0.17, 0.72, red],
    [0.17, 0.55, lime],
    [0.17, 0.44, dark],
  ] as const
  const steps = preview ? 20 : 40
  function point(i: number, [x, r]: (typeof profile)[number]): Point {
    const a = (tau * i) / steps
    return [x, 3.6 + r * Math.cos(a), 0.83 + r * Math.sin(a)]
  }
  for (const [j, k] of profile.entries()) {
    const l = profile[j + 1] ?? profile[0]
    for (let i = 0; i < steps; i++) face(point(i, k), point(i + 1, k), point(i + 1, l), point(i, l), k[2])
  }
}

// A stone figure reclining on its elbows. Cross sections follow the spine,
// legs and arms, so the flexed knees, turned head and bowl retain their
// silhouettes in the reflection and from either side of the pool.
function sculpture({ block, bed, turn, world }: Site, tri: Triangle, preview: boolean) {
  block(0, 0, 1.77, 0.79, bed, 0.08, footing)
  block(0, 0, 1.53, 0.59, 0.08, 0.615, footing)
  block(0, 0, 1.83, 0.86, -0.22, 0.14, field, 0.68)
  block(0, 0, 1.83, 0.86, 0.14, 0.33, field, 0.82, 1.67, 0.69)
  block(0, 0, 1.68, 0.7, 0.33, 0.42, jade)
  block(0, 0, 1.73, 0.75, 0.42, 0.51, lime, 0.83)
  block(0, 0, 1.54, 0.6, 0.51, 0.62, lime, 0.67)
  type Section = readonly [x: number, y: number, breadth: number, depth: number, material?: number]
  const rounded = (v: number) => Math.sign(v) * Math.abs(v) ** 0.68
  function carve(z: number, profile: readonly Section[], shade = 1, steps = preview ? 8 : 16) {
    let last: Point[] = []
    for (const [i, section] of profile.entries()) {
      const [x, y, w, d] = section
      const behind = profile[i - 1] ?? section,
        ahead = profile[i + 1] ?? section
      const angle = Math.atan2(ahead[1] - behind[1], ahead[0] - behind[0])
      const ring: Point[] = []
      for (let j = 0; j < steps; j++) {
        const a = (j * tau) / steps,
          r = w * rounded(Math.cos(a))
        ring.push(
          world([x - r * Math.sin(angle), y + 0.6 + r * Math.cos(angle), z + d * rounded(Math.sin(a))]),
        )
      }
      let a = last.at(-1),
        b = ring.at(-1)
      for (const [j, q] of ring.entries()) {
        const p = last[j]
        if (!a || !b || !p) break
        const material = behind[4] ?? lime
        if (behind[2]) tri(a, p, q, material, shade)
        if (w) tri(a, q, b, material, shade)
        a = p
        b = q
      }
      last = ring
    }
  }
  function relief(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    material = lime,
    shade = 1,
  ) {
    carve(
      z,
      [
        [x, y - h, 0, 0, material],
        [x, y - h * 0.68, w * 0.81, d * 0.81, material],
        [x, y, w, d, material],
        [x, y + h * 0.68, w * 0.81, d * 0.81, material],
        [x, y + h, 0, 0],
      ],
      shade,
      preview ? 6 : 10,
    )
  }
  // Hips resting on the slab, then the raised chest and the neck.
  carve(0, [
    [0.43, 0.19, 0, 0],
    [0.33, 0.21, 0.2, 0.36, red],
    [0.16, 0.22, 0.245, 0.38, red],
    [0.087, 0.22, 0.257, 0.4, jade],
    [0.012, 0.23, 0.26, 0.405],
    [-0.26, 0.31, 0.228, 0.333],
    [-0.42, 0.44, 0.229, 0.356],
    [-0.63, 0.68, 0.268, 0.395],
    [-0.75, 0.82, 0.249, 0.404],
    [-0.81, 0.91, 0.217, 0.38],
    [-0.84, 0.973, 0.174, 0.24, jade],
    [-0.857, 1.05, 0.165, 0.202],
    [-0.87, 1.17, 0, 0],
  ])
  for (const sign of sides) {
    const limb = sign * 0.205
    carve(limb, [
      [0.14, 0.2, 0, 0, red],
      [0.29, 0.22, 0.219, 0.206, red],
      [0.42, 0.36, 0.223, 0.198, red],
      [0.51, 0.52, 0.209, 0.186, jade],
      [0.54, 0.58, 0.19, 0.181],
      [0.69, 0.82, 0.162, 0.165],
      [0.78, 0.895, 0.14, 0.157],
      [0.9, 0.84, 0.138, 0.148],
      [0.956, 0.69, 0.151, 0.146],
      [1.006, 0.52, 0.145, 0.137],
      [1.067, 0.296, 0.109, 0.118, jade],
      [1.097, 0.184, 0.117, 0.124],
      [1.11, 0.081, 0.068, 0.107],
      [1.12, 0.03, 0, 0],
    ])
    relief(1.227, 0.096, limb, 0.233, 0.099, 0.135, lime, 0.9)
    for (let i = -1; i <= 1; i++) relief(1.403, 0.117, limb + 0.069 * i, 0.067, 0.059, 0.04)
    // The forearms rise from the slab to support the underside of the rim.
    carve(sign * 0.371, [
      [-0.77, 0.95, 0, 0],
      [-0.786, 0.869, 0.133, 0.126],
      [-0.838, 0.747, 0.16, 0.148],
      [-0.871, 0.619, 0.144, 0.128, ochre],
      [-0.88, 0.545, 0.153, 0.136],
      [-0.917, 0.258, 0.12, 0.124],
      [-0.903, 0.146, 0.128, 0.131],
      [-0.8, 0.129, 0.12, 0.117],
      [-0.65, 0.196, 0.127, 0.123],
      [-0.403, 0.383, 0.113, 0.102, jade],
      [-0.324, 0.453, 0.132, 0.109, jade],
      [-0.278, 0.489, 0.11, 0.11],
      [-0.151, 0.552, 0.087, 0.108],
      [-0.023, 0.568, 0, 0],
    ])
    relief(-0.079, 0.561, sign * 0.346, 0.156, 0.114, 0.091, lime, 0.8)
    for (let j = 0; j < 4; j++)
      relief(-0.05 + j * 0.009, 0.503 + j * 0.044, sign * 0.39, 0.131, 0.029, 0.068, lime, 0.92)
  }
  // A shallow open dish. The final knots turn down into its hollow.
  turn(
    0.02,
    0,
    [
      [1.051, 0, lime],
      [1.051, 0.248, lime],
      [1.143, 0.282, red],
      [1.235, 0.394, ochre],
      [1.266, 0.418, jade],
      [1.317, 0.418, lime],
      [1.317, 0.344, lime],
      [1.266, 0.32, lime],
      [1.19, 0.184, lime],
      [1.179, 0, lime],
    ],
    preview ? 16 : 32,
    0.89,
  )
  // The face turns toward the viewing bank, perpendicular to the torso.
  const x = -0.893
  carve(
    0,
    [
      [x, 1.008, 0, 0],
      [x, 1.034, 0.137, 0.218],
      [x, 1.089, 0.194, 0.238],
      [x, 1.26, 0.227, 0.249],
      [x, 1.426, 0.24, 0.257],
      [x, 1.548, 0.24, 0.248],
      [x, 1.591, 0.178, 0.209],
      [x, 1.62, 0, 0],
    ],
    1,
    preview ? 14 : 24,
  )
  for (const sign of sides) {
    relief(x + sign * 0.209, 1.231, 0.042, 0.091, 0.112, 0.074, lime)
    relief(x + sign * 0.232, 1.19, 0.099, 0.077, 0.086, 0.048, jade)
    relief(x + sign * 0.232, 1.19, 0.134, 0.034, 0.039, 0.022, dark)
    const eye = x + sign * 0.093
    relief(eye, 1.298, 0.23, 0.092, 0.046, 0.032, lime, 0.53)
    relief(eye, 1.298, 0.255, 0.074, 0.021, 0.019, dark, 0.68)
    relief(eye, 1.316, 0.252, 0.087, 0.019, 0.024, lime)
    relief(eye, 1.355, 0.239, 0.099, 0.029, 0.05, lime, 1.08)
    relief(x + sign * 0.039, 1.212, 0.269, 0.037, 0.028, 0.034, lime)
  }
  carve(0.249, [
    [x, 1.187, 0, 0],
    [x, 1.207, 0.049, 0.076],
    [x, 1.257, 0.036, 0.065],
    [x, 1.35, 0.027, 0.042],
    [x, 1.365, 0, 0],
  ])
  relief(x, 1.132, 0.24, 0.091, 0.02, 0.024, dark)
  for (const h of [1.113, 1.154]) relief(x, h, 0.249, 0.091, 0.019, 0.029, lime, 0.93)
  carve(0, [
    [x, 1.393, 0, 0],
    [x, 1.393, 0.277, 0.298, ochre],
    [x, 1.426, 0.28, 0.302, red],
    [x, 1.521, 0.282, 0.304, jade],
    [x, 1.556, 0.291, 0.313],
    [x, 1.633, 0.213, 0.267],
    [x, 1.689, 0, 0],
  ])
  for (let i = -2; i <= 2; i++) relief(x + 0.094 * i, 1.471, 0.302 - 0.014 * i * i, 0.036, 0.042, 0.023, lime)
}

export function terraceArchitecture(s: Settings, tri: Triangle, preview: boolean) {
  const tiers = Math.round(s.terraceLevels)
  if (s.rainTemple) {
    const x = -0.72 - 7.65 * s.terraceSpread * Math.max(0.8, s.rainTemple)
    temple(site(tri, s, x, -4.32, s.rainTemple, 0.398), tiers)
  }
  if (s.twinShrines) {
    // Leave space for the whole channel, including a modulated river length.
    const far = s.riverEnabled ? 23.5 : 2.2
    twins(site(tri, s, -0.72, -far - 7.75 * s.twinShrines, s.twinShrines), tiers)
  }
  if (s.stoneGateway) gateway(site(tri, s, -0.72, -1.39, s.stoneGateway))
  if (s.causeway) causeway(site(tri, s, -6.28, 0.42, 1, 0.57), s.causeway)
  if (s.roundLookout) {
    const x = -0.72 + 7.05 * s.terraceSpread * Math.max(0.8, s.roundLookout)
    lookout(site(tri, s, x, -3.51, s.roundLookout, -0.59), tiers, preview)
  }
  if (s.courtWalls)
    for (const sign of sides) {
      const x = -0.72 + sign * 4.75 * s.terraceSpread
      court(site(tri, s, x, 4.16, s.courtWalls, (-sign * tau) / 4), preview)
    }
  if (s.chacMool) sculpture(site(tri, s, -0.72, 3.31, s.chacMool, -0.106), tri, preview)
}
