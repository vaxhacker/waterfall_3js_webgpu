import type { Settings } from '@waterfallsim/studio/scene/settings'
import { engagedColumn, insetRelief } from '@waterfallsim/studio/graphics/reliefs'
import type { Finish } from '@waterfallsim/studio/graphics/architecture'
import { wheelHub, wheelYaw } from '@waterfallsim/studio/scene/waterfront'
import {
  box,
  turn as lathe,
  tau,
  type Point,
  type Profile,
  type Surface,
} from '@waterfallsim/studio/graphics/waterfront-parts'
import { furnaceBase, furnaceYaw } from '@waterfallsim/studio/scene/forge'
import { furnace, sluice, tiltHammer } from '@waterfallsim/studio/graphics/ore-forge'

type Triangle = (
  a: Point,
  b: Point,
  c: Point,
  material: number,
  shade: Finish,
  na?: Point,
  nb?: Point,
  nc?: Point,
) => void
const sides = [-1, 1] as const

// Material zero is the buried foundation for the collision and pool raster.
// Exposed stone uses exact binary subdivisions of material 6. Overhangs,
// windows and bridges then leave navigable water beneath them.
const footing = 0,
  field = 6 + 4 / 256,
  carved = 6 + 5 / 256,
  shell = 6 + 6 / 256,
  rain = 6 + 7 / 256,
  red = 6 + 8 / 256,
  jade = 6 + 12 / 256,
  ochre = 6 + 16 / 256,
  dark = 6 + 20 / 256,
  lime = 6 + 24 / 256

function site(
  tri: Triangle,
  s: Pick<Settings, 'depth' | 'terraceRelief'>,
  cx: number,
  cz: number,
  scale: number,
  yaw = 0,
) {
  const c = Math.cos(yaw),
    d = Math.sin(yaw)
  const world = ([x, y, z]: Point): Point => [
    cx + scale * (c * x + d * z),
    scale * y,
    cz + scale * (c * z - d * x),
  ]
  const bed = (-s.depth - 0.12) / scale
  const draw: Surface = (a, b, c, m) => tri(world(a), world(b), world(c), m, 1)
  function face(a: Point, b: Point, p: Point, q: Point, finish: number, shade = 1, crown = shade) {
    const l = world(a),
      r = world(b),
      u = world(p),
      v = world(q)
    tri(l, r, u, finish, shade === crown ? shade : [shade, shade, crown])
    tri(l, u, v, finish, shade === crown ? shade : [shade, crown, crown])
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
  function turn(x: number, z: number, profile: Profile, count: number, shade = 1) {
    lathe((a, b, c, m) => tri(world(a), world(b), world(c), m, shade), [x, 0, z], profile, count)
  }
  // Shallow bevelled carvings. Leave the buried back open. A single
  // outline works for capitals, eyebrows, feathers and iron shield plates.
  function plaque(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    finish: number,
    angle = 0,
    cut = 0.25,
  ) {
    const co = Math.cos(angle),
      si = Math.sin(angle)
    function corner(i: number, k: number, height: number): Point {
      const u = (i === 0 || i === 3 ? -w : w) * k * Math.sign(d),
        v = (i < 2 ? -h : h) * k
      return [x + co * u - si * v, y + si * u + co * v, z + height]
    }
    const top = (i: number) => corner(i, 1 - cut, d)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(corner(i, 1, 0), corner(j, 1, 0), top(j), top(i), finish)
    }
    face(top(0), top(1), top(2), top(3), finish)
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
      // A pale raised rail, set into the inclined painted stone.
      block(
        u,
        front + 0.127,
        0.057,
        0.047,
        y + 0.117,
        top + 0.28,
        carved,
        0.92,
        0.057,
        0.047,
        0,
        back - front,
      )
      block(u, back, 0.229, 0.251, top - 0.12, top + 0.29, carved)
      block(u, back, 0.264, 0.273, top + 0.29, top + 0.367, trim)
      block(u, front, 0.36, 0.432, y - 0.39, y + 0.53, field, 0.94, 0.29, 0.37)
      block(u, front, 0.31, 0.39, y + 0.34, y + 0.46, trim)
      block(u, front, 0.33, 0.407, y + 0.481, y + 0.573, lime)
      plaque(u, y + 0.104, front + 0.395, 0.196, 0.196, 0.091, trim, tau / 8)
      plaque(u, y + 0.104, front + 0.483, 0.102, 0.102, 0.051, carved, tau / 8)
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
      block(0, 0, u + 0.086, v + 0.086, h + rise * 0.91, h + rise * 0.963, carved, 0.72, u + 0.144, v + 0.144)
      block(0, 0, u + 0.144, v + 0.144, h + rise * 0.963, h + rise, lime, 1.04)
      // Raised returns wrap the corners and follow the batter of each
      // tier. The edge reveals the thickness of the facing stone.
      for (const side of sides) {
        const w = Math.min(0.287, rise * 0.287)
        block(
          side * (a - w),
          b - w + 0.043,
          w,
          w,
          h,
          h + rise * 0.778,
          carved,
          0.84,
          w,
          w,
          side * (u - a),
          v - b,
        )
      }
    }
  }
  // Two openwork screens lean together above a deep eave. The
  // galleries between them stay open in the shadow and mirror passes.
  function comb(y: number, width: number) {
    const height = s.terraceRelief * 1.91
    if (!height) return
    const u = height / 3
    const span = width / 4.5
    for (const side of sides) {
      for (let j = 0; j < 3; j++) {
        const h = y + j * u,
          bays = 4 - j,
          z = side * (0.428 - 0.105 * j)
        const w = span * (bays + 0.489)
        block(0, z, w, 0.168, h, h + 0.193 * u, j === 1 ? red : carved)
        for (let i = -bays; i <= bays; i++) {
          const half = span * (i === 0 ? 0.512 : 0.244)
          block(
            i * span,
            z,
            half,
            0.132,
            h + 0.193 * u,
            h + u,
            carved,
            0.921,
            half * 0.94,
            0.127,
            0,
            -side * 0.106,
          )
        }
        if (side === 1) {
          plaque(0, h + u * 0.597, z + 0.121, span * 0.473, u * 0.401, 0.079, j === 1 ? jade : red)
          plaque(0, h + u * 0.597, z + 0.196, span * 0.217, u * 0.227, 0.049, lime)
        }
      }
    }
    block(0, 0, span * 2.46, 0.362, y + height, y + height + 0.23 * u, carved)
    block(0, 0, span * 1.48, 0.317, y + height + 0.23 * u, y + height + 0.43 * u, red)
  }
  // A stepped fret. Alternating returns give the band a continuous
  // rhythm with a clean shadow below the outermost stones.
  function frieze(
    x: number,
    z: number,
    w: number,
    y: number,
    h: number,
    count: number,
    tint: number,
    brow = false,
  ) {
    const u = w / count
    for (let i = -count + 1; i < count; i += 2) {
      const center = x + i * u
      // Reserve a quarter-step on the two normal finishes for the
      // removable fret over the central block of the viewing gallery.
      const cover = brow && i === 0 ? 0.25 / 256 : 0
      block(center, z - 0.035, 0.939 * u, 0.107, y, y + h, tint, 0.74)
      for (const side of sides) {
        const a = y + h * (side > 0 ? 0.651 : 0.055)
        plaque(
          center + side * 0.412 * u,
          a + h * 0.14,
          z + 0.062,
          0.521 * u,
          h * 0.146,
          0.071,
          carved + cover,
          0,
          0.119,
        )
        plaque(
          center + side * 0.672 * u,
          y + h * 0.496,
          z + 0.063,
          0.214 * u,
          h * 0.17,
          0.069,
          carved + cover,
          0,
          0.119,
        )
      }
      plaque(
        center,
        y + h * 0.493,
        z + 0.071,
        Math.min(0.295 * u, 0.186 * h),
        0.178 * h,
        0.062,
        jade + cover,
        tau / 8,
      )
    }
  }
  return { bed, draw, block, face, turn, stairs, platform, comb, frieze, plaque, world }
}
export type Site = ReturnType<typeof site>

function temple({ block, stairs, platform, comb, frieze, plaque }: Site, tiers: number) {
  platform(tiers, 5.18, 4.28, 2.62, 1.65, 0.81, 7.09, red)
  stairs(0, 1.12, 5.32, 1.76, 0.6, 7.1, red)
  // Three doorways lead to a shadowed chamber under the roof comb.
  block(0, -1.05, 2.32, 0.43, 7.09, 9.19, field, 0.35)
  for (const sign of sides) {
    block(sign * 2.04, 0.16, 0.3, 1.22, 7.09, 9.19, field)
    block(sign * 0.64, 1.1, 0.18, 0.28, 7.09, 9.19, lime)
    block(sign * 1.77, 1.1, 0.24, 0.29, 7.09, 9.19, lime)
    block(sign * 2.04, 1.36, 0.29, 0.1, 7.18, 9.1, red)
    for (const x of [sign * 0.64, sign * 1.77]) {
      block(x, 1.104, 0.257, 0.332, 7.09, 7.35, carved)
      block(x, 1.104, 0.26, 0.333, 8.916, 9.102, ochre)
      block(x, 1.104, 0.289, 0.374, 9.102, 9.19, carved)
      plaque(x, 8.135, 1.39, 0.156, 0.695, 0.072, red, 0, 0.121)
      for (const h of [7.802, 8.147, 8.492]) plaque(x, h, 1.459, 0.093, 0.102, 0.018, carved, tau / 8)
    }
    block(sign * 0.853, -0.562, 0.283, 0.223, 7.09, 8.704, red, 0.61)
  }
  block(0, -0.503, 0.59, 0.141, 8.532, 8.791, carved, 0.61)
  block(0, 0, 2.422, 1.516, 9.154, 9.27, jade)
  block(0, 0, 2.52, 1.6, 9.19, 9.4, lime)
  block(0, 0, 2.47, 1.54, 9.4, 10.12, red, 0.9, 2.1, 1.24)
  frieze(0, 1.5, 2.29, 9.45, 0.39, 9, lime)
  block(0, 0, 2.23, 1.34, 10.12, 10.24, lime)
  comb(10.24, 2.14)
}

function twins({ block, stairs, platform, frieze, plaque, draw }: Site, tiers: number) {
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
      const post = x + edge * 1.38
      block(post, 1.719, 0.349, 0.038, 11.416, 12.619, carved, 0.87)
      plaque(post, 12.016, 1.756, 0.293, 0.491, 0.065, pigment)
      lathe(
        draw,
        [post, 12.016, 1.797],
        [
          [0, 0.249, carved],
          [0.084, 0.238, ochre],
          [0.114, 0.196, carved],
          [0.114, 0.127, jade],
          [0.093, 0.078, pigment],
          [0.093, 0, pigment],
        ],
        10,
        tau / 4,
      )
      for (const y of [11.123, 12.816]) block(post, 1.68, 0.549, 0.134, y, y + 0.096, ochre)
      const base = x + edge * 1.824
      block(base, 5.899, 0.393, 0.419, 6.425, 7.183, field, 0.86, 0.266, 0.286)
      block(base, 5.899, 0.297, 0.312, 7.183, 7.312, pigment)
      plaque(base, 6.814, 6.21, 0.213, 0.232, 0.13, pigment, tau / 8)
    }
    block(x, 0, 2.16, 1.83, 12.96, 13.16, ochre)
    block(x, 0, 2.24, 1.89, 13.16, 14.02, pigment, 1.2, 1.92, 1.6)
    frieze(x, 1.82, 2.07, 13.22, 0.44, 7, lime)
    block(x, 0, 2.04, 1.7, 14.02, 14.17, lime)
    block(x, 0, 1.922, 1.509, 14.17, 14.458, pigment, 1.11, 1.726, 1.323)
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.719
      const h = 14.859 + (j === 0 ? 0.317 : Math.abs(j) === 2 ? 0.167 : 0)
      block(u, 0.553, 0.183, 0.393, 14.458, h, pigment, 1.13, 0.244, 0.411)
      block(u, 0.553, 0.253, 0.438, h, h + 0.115, lime)
      plaque(u, (14.458 + h) * 0.5, 0.948, 0.134, 0.173, 0.083, ochre, tau / 8)
    }
  }
}

function gateway({ bed, block, comb, frieze, turn, draw, plaque }: Site) {
  for (const sign of sides) {
    const x = sign * 4.28
    block(x, 0, 1.26, 1.27, bed, 1.12, footing)
    block(x, 0, 1.43, 1.42, 0.84, 1.31, lime)
    block(x, 0, 1.21, 1.14, 1.31, 5.49, field)
    block(x, 1.112, 1.19, 0.113, 1.348, 1.562, jade)
    block(x, 1.124, 1.213, 0.144, 1.562, 1.712, carved)
    block(x, 1.138, 0.758, 0.086, 1.715, 5.431, red, 0.78)
    for (const edge of sides) {
      const u = x + edge * 0.972
      turn(
        u,
        1.133,
        [
          [1.711, 0.224, carved],
          [1.927, 0.231, ochre],
          [2.032, 0.171, carved],
          [4.989, 0.171, jade],
          [5.056, 0.193, carved],
          [5.208, 0.231, carved],
        ],
        8,
      )
      block(u, 1.167, 0.234, 0.229, 5.183, 5.486, carved)
    }
    for (let j = 0; j < 3; j++) {
      const y = 2.362 + j * 1.183
      plaque(x, y, 1.224, 0.537, 0.537, 0.087, carved, tau / 8, 0.078)
      plaque(x, y, 1.302, 0.389, 0.389, 0.082, jade, tau / 8, 0.094)
      lathe(
        draw,
        [x, y, 1.384],
        [
          [-0.031, 0.34, carved],
          [0.051, 0.321, ochre],
          [0.076, 0.289, carved],
          [0.076, 0.189, red],
          [0.114, 0.151, jade],
          [0.118, 0, jade],
        ],
        12,
        tau / 4,
      )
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
      block(sign * (inner + 0.491), 1.19, 0.077, 0.099, h, h + 0.354, jade)
      block(sign * (inner + 0.179), 1.25, 0.117, 0.052, h + 0.057, h + 0.297, ochre, 0.89)
      block(sign * (outer - 0.201), 1.152, 0.217, 0.077, h, h + 0.354, carved)
    }
    // Stepped returns frame a deep cross-shaped recess in each
    // spandrel. Their stone courses wrap the corner below the frieze.
    const u = sign * 3.829
    plaque(u, 7.255, 1.117, 0.931, 0.888, 0.086, red, 0, 0.074)
    for (const d of sides) {
      const p = u + d * 0.601
      block(p, 1.231, 0.182, 0.089, 6.838, 7.672, carved)
      for (const v of sides) {
        const y = 7.255 + v * 0.592
        block(u + d * 0.211, 1.231, 0.207, 0.089, y - 0.168, y + 0.168, carved)
        plaque(p, y, 1.196, 0.132, 0.121, 0.074, ochre, tau / 8)
      }
    }
    plaque(u, 7.255, 1.194, 0.273, 0.273, 0.129, jade, tau / 8)
    plaque(u, 7.255, 1.323, 0.152, 0.152, 0.078, carved, tau / 8)
  }
  block(0, 0, 5.27, 1.29, 8.388, 8.62, lime)
  block(0, 0, 5.16, 1.17, 8.62, 9.13, red)
  frieze(0, 1.17, 5.1, 8.67, 0.4, 17, lime)
  block(0, 0, 5.31, 1.32, 9.13, 9.31, lime)
  comb(9.31, 3.76)
}

function causeway({ bed, block, plaque }: Site, length: number, landing: number) {
  const rows = Math.ceil(length / 0.74)
  const step = Math.min(0.215, length * 0.1)
  const run = (length - 4 * step) / rows
  for (let i = 0; i < rows + 4; i++) {
    const depth = i < rows ? run : step
    const z = i < rows ? (i + 0.5) * run : rows * run + (i - rows + 0.5) * step
    const y =
      i < rows
        ? 0.68 + (landing - 0.68) * Math.max(0, 1 - i / Math.min(7, rows))
        : 0.68 - (i - rows + 1) * 0.18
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
      const x = sign * 0.952
      block(x, z, 0.237, 0.246, y, y + 0.579, field, 0.93, 0.19, 0.207)
      block(x, z, 0.244, 0.254, y + 0.467, y + 0.54, jade)
      block(x, z, 0.269, 0.274, y + 0.579, y + 0.663, lime)
      block(x, z, 0.221, 0.232, y + 0.663, y + 0.758, carved, 1, 0.124, 0.138)
      plaque(x, y + 0.287, z + 0.212, 0.101, 0.104, 0.058, red, tau / 8)
    }
  }
}

function lookout({ block, stairs, platform, turn, draw, face }: Site, tiers: number, preview: boolean) {
  platform(tiers, 4.51, 3.89, 2.68, 2.6, 0.84, 4.93, jade)
  stairs(0, 1.28, 5.56, 2.66, 0.64, 4.93, ochre)
  const steps = preview ? 24 : 48
  turn(
    0,
    0,
    [
      [4.93, 2.58, lime],
      [5.19, 2.46, red],
      [5.29, 2.45, carved],
      [5.29, 0, carved],
    ],
    steps,
  )
  // Build the whole thickness of the circular wall around the entrance
  // and the three splayed slits. Their jambs, sill and ceiling continue
  // to receive light from inside the lower drum.
  const sill = 5.29,
    lintel = 6.934
  function mouth(i: number) {
    const sector = (((i + 0.5 + steps) % steps) * 48) / steps
    if (sector < 2 || sector > 46) return sill
    if (Math.abs((sector % 12) - 6) <= 1 && (sector < 12 || sector > 36)) return 5.93
    if (Math.abs(sector - 24) <= 1) return 5.93
    return lintel
  }
  function jamb(i: number, h: number, outer: boolean): Point {
    const a = (tau * i) / steps
    const r = outer ? 2.45 - (h - sill) * 0.135 : 1.763
    return [r * Math.sin(a), h, r * Math.cos(a)]
  }
  for (let i = 0; i < steps; i++) {
    const h = mouth(i)
    if (h > sill) {
      face(jamb(i, sill, true), jamb(i + 1, sill, true), jamb(i + 1, h, true), jamb(i, h, true), field)
      face(
        jamb(i + 1, sill, false),
        jamb(i, sill, false),
        jamb(i, h, false),
        jamb(i + 1, h, false),
        field,
        0.62,
      )
    }
    if (h < lintel) {
      if (h !== sill)
        face(jamb(i, h, true), jamb(i + 1, h, true), jamb(i + 1, h, false), jamb(i, h, false), carved)
      if (mouth(i - 1) === lintel)
        face(jamb(i, h, true), jamb(i, h, false), jamb(i, lintel, false), jamb(i, lintel, true), ochre)
      if (mouth(i + 1) === lintel)
        face(
          jamb(i + 1, h, false),
          jamb(i + 1, h, true),
          jamb(i + 1, lintel, true),
          jamb(i + 1, lintel, false),
          ochre,
        )
    }
  }
  block(0, 2.535, 0.804, 0.172, 4.93, 5.104, carved)
  block(0, 2.362, 0.721, 0.148, 5.104, 5.294, carved)
  block(0, 2.132, 0.957, 0.238, 6.932, 7.21, ochre)
  turn(
    0,
    0,
    [
      [5.28, 0.767, field],
      [6.94, 0.767, field],
    ],
    steps,
    0.51,
  )
  for (let i = 0; i < 7; i++) {
    const a = 0.343 * i
    box(draw, [1.197 * Math.sin(a), sill + 0.181 * i, 1.197 * Math.cos(a)], 0.273, 0.102, 0.493, carved, 0, a)
  }
  turn(
    0,
    0,
    [
      [lintel, 0, carved],
      [lintel, 2.228, field],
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
    // Radially oriented uprights and deep projecting lintels.
    box(draw, [1.837 * u, 9.309, 1.837 * v], 0.404, 0.143, 0.331, carved, 0, angle)
    box(draw, [1.842 * u, 7.765, 1.842 * v], 0.391, 0.189, 0.356, red, 0, angle)
    if (i <= 1 || i >= 10) continue
    const x = 2.333 * u,
      z = 2.333 * v
    block(x, z, 0.162, 0.162, 5.297, 7.217, red, 0.92, 0.114, 0.114, -0.14 * u, -0.14 * v)
    box(draw, [x, 5.448, z], 0.2, 0.105, 0.238, ochre, 0, angle)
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
      [9.96, 2.29, carved],
      [10.118, 2.247, carved],
      [10.118, 1.791, field],
      [10.624, 1.73, jade],
      [10.708, 1.814, carved],
      [10.82, 1.782, lime],
      [10.82, 0, lime],
    ],
    steps,
  )
  for (let i = 0; i < 24; i++) {
    const angle = (i * tau) / 24
    const x = 2.373 * Math.sin(angle),
      z = 2.373 * Math.cos(angle)
    box(draw, [x, 9.725, z], 0.181, 0.147, 0.064, carved, tau / 8, angle)
    box(draw, [x * 1.023, 9.725, z * 1.023], 0.107, 0.091, 0.039, jade, tau / 8, angle)
    if (i % 6 === 0) continue
    const h = 0.152 + 0.092 * (1 + Math.cos(angle * 3))
    box(
      draw,
      [1.536 * Math.sin(angle), 10.812 + h, 1.536 * Math.cos(angle)],
      0.209,
      h,
      0.202,
      field,
      0,
      angle,
    )
  }
}

// The markers are cut through along the length of the alley. Each has a
// tenon keyed into the wall, a deep bore, and two raised, interlaced bands
// around six roundels on each face. Both sides remain open to the light.
function marker({ draw, block }: Site, scale: number, preview: boolean) {
  const center = 3.24
  const offset = 0.11 + 0.96 * scale
  block(0, 0.06, 0.347, 0.229, center - 0.41, center + 0.41, carved, 0.79)
  block(0, 0.247, 0.259, 0.27, center - 0.265, center + 0.265, red, 0.87)
  const profile: Profile = [
    [-0.171, 0.386, dark],
    [-0.192, 0.424, carved],
    [-0.201, 0.47, ochre],
    [-0.185, 0.497, carved],
    [-0.185, 0.848, ochre],
    [-0.207, 0.874, carved],
    [-0.194, 0.914, carved],
    [-0.13, 0.958, red],
    [0.13, 0.958, carved],
    [0.194, 0.914, carved],
    [0.207, 0.874, ochre],
    [0.185, 0.848, carved],
    [0.185, 0.497, ochre],
    [0.201, 0.47, carved],
    [0.192, 0.424, dark],
    [0.171, 0.386, carved],
    [-0.171, 0.386, carved],
  ]
  const bands = preview ? 24 : 48
  const ring: Surface = (a, b, c, m) => {
    const at = ([u, v, w]: Point): Point => [w * scale, center + v * scale, offset - u * scale]
    draw(at(a), at(b), at(c), m)
  }
  lathe(ring, [0, 0, 0], profile, bands, tau / 4)
  for (const side of sides) {
    // Reverse both transverse axes on the far face so the same pattern
    // cuts into the opposite side of the ring with outward normals.
    const relief: Surface = (a, b, c, m) => {
      const point = ([x, y, z]: Point): Point => [x * side, y, z * side]
      ring(point(a), point(b), point(c), m)
    }
    for (const hand of sides) {
      function strand(i: number, side: number, top: boolean): Point {
        const a = (tau * i) / bands
        const r = 0.673 + 0.111 * hand * Math.sin(3 * a) + side * (top ? 0.034 : 0.061)
        const z = top ? 0.235 + 0.028 * hand * Math.cos(3 * a) : 0.181
        return [r * Math.sin(a), r * Math.cos(a), z]
      }
      const pigment = hand > 0 ? jade : red
      for (let i = 0; i < bands; i++) {
        const a = strand(i, -1, true),
          b = strand(i, 1, true)
        const c = strand(i + 1, 1, true),
          d = strand(i + 1, -1, true)
        relief(a, d, c, pigment)
        relief(a, c, b, pigment)
        for (const side of sides) {
          const u = strand(i, side, false),
            v = strand(i + 1, side, false)
          if (side > 0) {
            relief(u, b, c, carved)
            relief(u, c, v, carved)
          } else {
            relief(u, v, d, carved)
            relief(u, d, a, carved)
          }
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * tau) / 6
      lathe(
        relief,
        [0.673 * Math.sin(a), 0.673 * Math.cos(a), 0],
        [
          [0.181, 0.069, red],
          [0.224, 0.068, ochre],
          [0.242, 0.054, carved],
          [0.242, 0.031, jade],
          [0.239, 0, jade],
        ],
        preview ? 6 : 10,
        tau / 4,
      )
    }
  }
}

// Repeat a stepped return around a lozenge in the inclined face of
// each playing bench. The ornament follows the slope instead of floating
// on a vertical wall behind it.
function bench(draw: Surface) {
  const slab: Surface = (a, b, c, m) => {
    const point = ([u, v, w]: Point): Point => [
      u,
      0.947 + 0.746 * v + 0.666 * w,
      0.963 - 0.666 * v + 0.746 * w,
    ]
    draw(point(a), point(b), point(c), m)
  }
  for (let j = -5; j <= 5; j++) {
    const x = 1.202 * j
    box(slab, [x, 0, -0.026], 0.583, 0.557, 0.054, carved)
    box(slab, [x, 0, 0.034], 0.247, 0.247, 0.031, red, tau / 8)
    box(slab, [x, 0, 0.067], 0.157, 0.157, 0.028, jade, tau / 8)
    box(slab, [x, 0, 0.102], 0.087, 0.087, 0.024, ochre, tau / 8)
    for (const side of sides) {
      box(slab, [x + side * 0.271, -side * 0.428, 0.046], 0.259, 0.049, 0.047, lime)
      box(slab, [x + side * 0.477, -side * 0.087, 0.044], 0.052, 0.299, 0.048, lime)
      box(slab, [x + side * 0.407, side * 0.242, 0.047], 0.122, 0.058, 0.043, lime)
    }
  }
}
function court(site: Site, preview: boolean, sign: number, scale: number) {
  const { block, bed, draw, plaque, frieze } = site
  block(0, -0.28, 6.77, 1.78, bed, 0.259, footing)
  block(0, -0.26, 6.81, 1.85, -0.176, 0.332, field, 0.71)
  block(0, -0.26, 6.84, 1.88, 0.332, 0.426, carved)
  block(0, -0.304, 6.72, 1.733, 0.426, 1.47, field, 0.73, 6.72, 1.267, 0, -0.466)
  bench(draw)
  block(0, -0.71, 6.797, 1.284, 1.47, 1.56, red)
  block(0, -0.71, 6.837, 1.307, 1.56, 1.68, carved)
  block(0, -0.954, 6.698, 0.913, 1.68, 4.962, field, 0.78)
  block(0, -0.885, 6.747, 1.023, 1.68, 1.84, carved, 0.69, 6.7, 0.984)
  block(0, -0.906, 6.712, 0.935, 1.84, 1.91, jade)
  // Recessed casings at the springing of the marker. Keep the middle
  // of the wall clear so the opening can be read against the back stone.
  for (const side of sides) {
    const x = side * 6.354
    block(x, -0.7, 0.381, 1.014, 1.624, 4.89, field)
    for (const y of [1.91, 4.499]) {
      block(x, -0.703, 0.416, 1.046, y, y + 0.128, red)
      block(x, -0.703, 0.448, 1.088, y + 0.128, y + 0.203, lime)
    }
    const joint = side * 0.68
    block(joint, 0.012, 0.049, 0.053, 1.91, 4.664, red)
    for (const y of [2.043, 4.403]) plaque(joint, y, 0.054, 0.116, 0.116, 0.096, jade, tau / 8)
  }
  for (const y of [1.918, 4.635]) block(0, 0.006, 0.68, 0.056, y, y + 0.063, red)
  block(0, -0.946, 6.77, 1.04, 4.73, 4.828, carved)
  block(0, -0.946, 6.823, 1.097, 4.828, 4.91, jade)
  block(0, -0.955, 6.788, 1.022, 4.91, 5.26, red, 0.71)
  frieze(0, 0.078, 6.694, 4.936, 0.291, 19, carved)
  block(0, -0.955, 6.826, 1.09, 5.26, 5.331, ochre)
  block(0, -0.955, 6.89, 1.134, 5.331, 5.45, lime)
  marker(site, scale, preview)

  // An elevated viewing chamber faces the water at the head of one
  // bank. A lower covered gallery on the opposite bank opens to the sky.
  const x = -sign * 4.51
  const y = sign > 0 ? 6.88 : 6.4
  block(x, -0.994, 1.993, 1.107, 5.45, 5.562, red)
  for (let i = -2; i <= 2; i++) {
    const u = x + i * 0.837
    if (sign > 0 && i === 0) continue
    for (const z of [-1.58, -0.36]) {
      block(u, z, 0.182, 0.229, 5.562, 5.73, lime)
      block(u, z, 0.141, 0.18, 5.73, y - 0.139, carved, 0.77)
      block(u, z, 0.179, 0.221, y - 0.139, y, ochre)
    }
  }
  if (sign > 0) block(x, -1.697, 1.817, 0.212, 5.561, y, field, 0.55)
  block(x, -0.972, 2.022, 1.102, y, y + 0.159, carved)
  block(x, -0.972, 1.973, 1.048, y + 0.159, y + 0.477, red, 0.9, 1.817, 0.94)
  block(x, -0.972, 1.864, 0.987, y + 0.477, y + 0.561, carved)
  frieze(x, 0.08, 1.903, y + 0.203, 0.223, 9, ochre, sign === 1)
  if (sign > 0) {
    for (let i = -3; i <= 3; i++) {
      const h = 0.112 * (4 - Math.abs(i))
      block(x + i * 0.49, -1.155, 0.189, 0.274, y + 0.561, y + 0.56 + h, carved)
    }
  }
}

function sculpture(location: Site, tri: Triangle, preview: boolean, water: number) {
  const { block, bed, draw } = location
  block(0, 0, 1.77, 0.79, bed, 0.08, footing)
  block(0, 0, 1.53, 0.59, 0.08, 0.615, footing)
  block(0, 0, 1.83, 0.85, -0.22, 0.112, field, 0.68, 1.79, 0.81)
  block(0, 0, 1.78, 0.81, 0.112, 0.17, lime, 0.82, 1.68, 0.71)
  block(0, 0, 1.67, 0.7, 0.17, 0.408, red, 0.42)
  for (const side of sides) {
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.297
      block(x, side * 0.712, 0.133, 0.019, 0.182, 0.392, carved, 0.86)
      box(draw, [x, 0.287, side * 0.741], 0.073, 0.073, 0.014, jade, tau / 8)
      box(draw, [x, 0.287, side * 0.756], 0.039, 0.039, 0.014, ochre, tau / 8)
    }
    for (let i = -2; i <= 2; i++) {
      block(side * 1.68, i * 0.268, 0.019, 0.118, 0.182, 0.392, carved, 0.86)
      box(draw, [side * 1.704, 0.287, i * 0.268], 0.06, 0.06, 0.014, jade, tau / 8, tau / 4)
    }
  }
  block(0, 0, 1.69, 0.71, 0.398, 0.442, jade)
  block(0, 0, 1.7, 0.72, 0.442, 0.491, lime, 0.86, 1.75, 0.772)
  block(0, 0, 1.75, 0.772, 0.491, 0.543, carved, 0.94)
  block(0, 0, 1.62, 0.643, 0.543, 0.62, carved, 0.73, 1.599, 0.622)
  figure(location, tri, preview, water)
}

// ALT4R seats this same figure on its own tablet, in local coordinates.
export const chacMoolFinishes = { carved, shell, rain, red, jade, ochre, dark }
export function chacMoolFigure(tri: Triangle, water: number) {
  figure(site(tri, { depth: 0, terraceRelief: 0 }, 0, 0, 1), tri, true, water)
}

// Sections follow the spine and bent limbs, leaving open space beneath
// the back and between the legs. The contours are broad chisel planes.
// Normals bisect adjacent facets around each contour, but stay split at
// the raised edges of the cuffs, belt and headdress.
function figure({ turn, world, draw, plaque }: Site, tri: Triangle, preview: boolean, water: number) {
  type Section = readonly [x: number, y: number, breadth: number, depth: number, material?: number]
  const rounded = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72
  function carve(
    z: number,
    profile: readonly Section[],
    shade = 1,
    steps = preview ? 10 : 20,
    lift?: (x: number) => number,
  ) {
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
        const u = x - r * Math.sin(angle)
        ring.push(world([u, y + 0.6 + r * Math.cos(angle), z + d * rounded(Math.sin(a)) + (lift?.(u) ?? 0)]))
      }
      if (i) {
        const material = behind[4] ?? carved
        const normals = ring.map((q, j): Point => {
          const contour = w ? ring : last
          const a = contour[(j + steps - 1) % steps],
            b = contour[(j + 1) % steps],
            p = last[j]
          if (!a || !b || !p) throw new Error('Missing contour point')
          const u = b[0] - a[0],
            v = b[1] - a[1],
            w0 = b[2] - a[2]
          const h = q[0] - p[0],
            k = q[1] - p[1],
            l = q[2] - p[2]
          const x = v * l - w0 * k,
            y = w0 * h - u * l,
            z = u * k - v * h
          const len = Math.max(1e-9, Math.hypot(x, y, z))
          return [x / len, y / len, z / len]
        })
        for (let j = 0; j < steps; j++) {
          const k = (j + 1) % steps,
            a = last[j],
            b = last[k],
            c = ring[k],
            d = ring[j]
          if (!a || !b || !c || !d) throw new Error('Incomplete carving')
          if (behind[2]) tri(a, b, c, material, shade, normals[j], normals[k], normals[k])
          if (w) tri(a, c, d, material, shade, normals[j], normals[k], normals[j])
        }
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
    material = carved,
    shade = 1,
  ) {
    carve(
      z,
      [
        [x, y - h, 0, 0, material],
        [x, y - h * 0.65, w * 0.81, d * 0.81, material],
        [x, y, w, d, material],
        [x, y + h * 0.65, w * 0.81, d * 0.81, material],
        [x, y + h, 0, 0],
      ],
      shade,
      preview ? 8 : 12,
    )
  }
  // A wide girdle, raised breast and short neck, all part of one block.
  carve(0, [
    [0.437, 0.194, 0, 0],
    [0.33, 0.222, 0.226, 0.403],
    [0.208, 0.223, 0.245, 0.436, red],
    [0.132, 0.225, 0.26, 0.441, ochre],
    [0.098, 0.23, 0.278, 0.464, jade],
    [-0.022, 0.235, 0.281, 0.462, ochre],
    [-0.051, 0.239, 0.277, 0.459],
    [-0.063, 0.251, 0.251, 0.42],
    [-0.288, 0.329, 0.247, 0.375],
    [-0.463, 0.468, 0.264, 0.396],
    [-0.657, 0.712, 0.295, 0.442],
    [-0.731, 0.837, 0.265, 0.429],
    [-0.807, 0.906, 0.229, 0.371, jade],
    [-0.848, 0.97, 0.212, 0.313, ochre],
    [-0.859, 1.013, 0.191, 0.264],
    [-0.881, 1.127, 0.199, 0.235],
    [-0.887, 1.207, 0, 0],
  ])
  // The pectoral lies in the inclined plane of the chest. A central
  // cabochon holds two spread, stepped wings and a fan of pendant bars.
  const breast: Surface = (a, b, c, m) => {
    const local = ([u, v, w]: Point): Point => [
      -0.525 - 0.661 * v + 0.75 * w,
      1.514 + 0.75 * v + 0.661 * w,
      -u,
    ]
    draw(local(a), local(b), local(c), m)
  }
  for (const side of sides) {
    box(breast, [side * 0.169, 0.024, -0.036], 0.137, 0.093, 0.063, jade, -side * 0.17)
    box(breast, [side * 0.259, 0.042, -0.034], 0.062, 0.124, 0.069, ochre, -side * 0.17)
    box(breast, [side * 0.198, 0.022, 0.036], 0.069, 0.058, 0.015, red, -side * 0.17)
    for (let i = 0; i < 3; i++)
      box(
        breast,
        [side * (0.115 + 0.041 * i), -0.086, 0.009],
        0.018,
        0.069 - i * 0.011,
        0.027,
        carved,
        side * (0.11 + i * 0.17),
      )
  }
  lathe(
    breast,
    [0, 0, 0],
    [
      [-0.09, 0.118, red],
      [0.041, 0.117, ochre],
      [0.057, 0.103, jade],
      [0.057, 0.077, carved],
      [0.077, 0.046, carved],
      [0.077, 0, carved],
    ],
    16,
    tau / 4,
  )
  for (const sign of sides) {
    const limb = sign * 0.228
    // The knee and calf meet the mattress of stone at the heel. The
    // anklet and the sole follow the foot instead of a flat base.
    carve(limb, [
      [0.125, 0.216, 0, 0],
      [0.277, 0.239, 0.225, 0.22],
      [0.397, 0.37, 0.233, 0.216],
      [0.48, 0.534, 0.217, 0.215],
      [0.62, 0.803, 0.192, 0.203, red],
      [0.643, 0.848, 0.2, 0.212, ochre],
      [0.677, 0.907, 0.199, 0.203],
      [0.73, 0.973, 0.179, 0.186],
      [0.81, 0.998, 0.158, 0.176],
      [0.882, 0.966, 0.154, 0.173],
      [0.945, 0.826, 0.148, 0.167],
      [0.997, 0.621, 0.17, 0.172],
      [1.052, 0.416, 0.129, 0.148],
      [1.066, 0.37, 0.135, 0.15, ochre],
      [1.079, 0.338, 0.15, 0.166, jade],
      [1.102, 0.248, 0.143, 0.16, ochre],
      [1.112, 0.218, 0.131, 0.155],
      [1.131, 0.131, 0.128, 0.147],
      [1.142, 0.063, 0, 0],
    ])
    relief(1.245, 0.059, limb, 0.287, 0.058, 0.185, red, 0.7)
    relief(1.211, 0.144, limb, 0.225, 0.106, 0.166)
    relief(1.285, 0.174, limb, 0.076, 0.087, 0.175, jade)
    for (let i = 0; i < 5; i++) {
      const toe = limb + sign * (0.063 * i - 0.132)
      const h = 1 - i * 0.084
      relief(1.419 - i * 0.01, 0.139, toe, 0.105 * h, 0.063 * h, 0.041 * h)
    }
    plaque(1.089, 0.892, sign * 0.354, 0.08, 0.066, 0.051 * sign, ochre, 0.197)
    // Elbows rest on the slab. Forearms rise along the sides of the
    // abdomen, then the palms turn inward to cradle the bowl.
    carve(sign * 0.414, [
      [-0.73, 0.994, 0, 0],
      [-0.761, 0.927, 0.126, 0.121],
      [-0.81, 0.81, 0.168, 0.164],
      [-0.852, 0.686, 0.162, 0.146],
      [-0.868, 0.644, 0.176, 0.155, ochre],
      [-0.899, 0.557, 0.176, 0.152, jade],
      [-0.914, 0.518, 0.16, 0.139],
      [-0.966, 0.294, 0.145, 0.139],
      [-0.974, 0.182, 0.149, 0.141],
      [-0.911, 0.136, 0.121, 0.138],
      [-0.816, 0.144, 0.13, 0.137],
      [-0.667, 0.231, 0.149, 0.143],
      [-0.492, 0.382, 0.134, 0.117],
      [-0.451, 0.417, 0.143, 0.128, ochre],
      [-0.42, 0.447, 0.155, 0.139, jade],
      [-0.332, 0.516, 0.154, 0.135, ochre],
      [-0.307, 0.531, 0.131, 0.122],
      [-0.236, 0.586, 0.113, 0.115],
      [-0.151, 0.633, 0.115, 0.091],
      [-0.079, 0.657, 0, 0],
    ])
    // Carved knuckles, a thumb hooked over the lip, and four stacked
    // fingers. They are tapered into the vessel wall at the fingertips.
    relief(-0.124, 0.636, sign * 0.416, 0.148, 0.117, 0.096)
    for (let j = 0; j < 4; j++) {
      const h = 0.574 + 0.05 * j
      const tip = 0.108 + 0.014 * j
      carve(
        sign * (0.414 + 0.017 * j),
        [
          [-0.201, h - 0.044, 0, 0],
          [-0.137, h - 0.018, 0.039, 0.05],
          [-0.063, h, 0.033, 0.05],
          [0.013, h + 0.004, 0.033, 0.045],
          [tip - 0.039, h + 0.008, 0.03, 0.041],
          [tip - 0.011, h + 0.009, 0.025, 0.033],
          [tip, h + 0.008, 0, 0],
        ],
        1,
        preview ? 8 : 12,
        u => -sign * 1.69 * (u - 0.016) ** 2,
      )
    }
    carve(
      sign * 0.422,
      [
        [-0.223, 0.624, 0, 0],
        [-0.189, 0.667, 0.065, 0.059],
        [-0.173, 0.752, 0.052, 0.059],
        [-0.139, 0.791, 0.044, 0.053],
        [-0.077, 0.817, 0.044, 0.069],
        [-0.042, 0.814, 0.032, 0.054],
        [-0.022, 0.806, 0, 0],
      ],
      0.97,
    )
    lathe(
      draw,
      [-0.378, 1.076, sign * 0.521],
      [
        [-0.026, 0.074, red],
        [0.026, 0.07, ochre],
        [0.036, 0.048, jade],
        [0.036, 0, jade],
      ],
      10,
      (sign * tau) / 4,
    )
    lathe(
      draw,
      [0.04, 0.853, sign * 0.453],
      [
        [-0.016, 0.099, red],
        [0.026, 0.103, ochre],
        [0.038, 0.078, jade],
        [0.05, 0.049, carved],
        [0.05, 0, carved],
      ],
      12,
      (sign * tau) / 4,
    )
  }
  // Open dish. The water disc intersects the sloping inside, never the
  // painted outside. A dry bowl retains its carved, recessed floor.
  turn(
    0.021,
    0,
    [
      [1.069, 0, carved],
      [1.069, 0.214, carved],
      [1.117, 0.248, red],
      [1.154, 0.278, carved],
      [1.246, 0.393, ochre],
      [1.267, 0.414, red],
      [1.31, 0.443, jade],
      [1.337, 0.458, carved],
      [1.386, 0.467, ochre],
      [1.404, 0.451, carved],
      [1.404, 0.392, carved],
      [1.37, 0.37, carved],
      [1.267, 0.196, carved],
      [1.267, 0, carved],
    ],
    preview ? 24 : 48,
    0.91,
  )
  if (water > 0) {
    const y = 1.267 + (0.128 * water) / 100
    const radius = y < 1.37 ? 0.196 + ((y - 1.267) * 0.174) / 0.103 : 0.37 + ((y - 1.37) * 0.022) / 0.034
    turn(
      0.021,
      0,
      [
        [y, radius + 0.001, rain],
        [y, 0, rain],
      ],
      preview ? 24 : 48,
    )
  }

  // The head turns a full quarter-turn from the chest. The jutting
  // cheekbones narrow to a square jaw beneath inlaid, almond-shaped eyes.
  const x = -0.906
  carve(
    0,
    [
      [x, 0.985, 0, 0],
      [x, 1.028, 0.166, 0.243],
      [x, 1.106, 0.235, 0.269],
      [x, 1.232, 0.269, 0.274],
      [x, 1.304, 0.284, 0.279],
      [x, 1.397, 0.281, 0.281],
      [x, 1.508, 0.283, 0.287],
      [x, 1.593, 0.253, 0.25],
      [x, 1.653, 0, 0],
    ],
    1,
    preview ? 16 : 32,
  )
  for (const sign of sides) {
    relief(x + sign * 0.276, 1.274, 0.037, 0.085, 0.153, 0.095)
    const ear = x + sign * 0.307
    plaque(ear, 1.823, 0.078, 0.084, 0.155, 0.046, red, 0, 0.09)
    lathe(
      draw,
      [ear, 1.83, 0.113],
      [
        [-0.047, 0.118, carved],
        [0.041, 0.118, ochre],
        [0.063, 0.109, jade],
        [0.077, 0.085, jade],
        [0.077, 0.063, carved],
        [0.068, 0.054, dark],
        [0.048, 0.046, dark],
        [0.048, 0.023, ochre],
        [0.061, 0.018, ochre],
        [0.061, 0, ochre],
      ],
      preview ? 12 : 24,
      tau / 4,
    )
    const eye = x + sign * 0.122
    // Follow the temple back around the skull. The lids share the
    // eye's contour and partially occlude its shell and dark inset.
    const arc = (u: number) => -1.04 * (u - x) ** 2
    function lid(
      height: number,
      width: number,
      h: number,
      z: number,
      d: number,
      rise: number,
      m: number,
      shade = 1,
    ) {
      const profile: Section[] = []
      for (const t of [-1, -0.81, -0.5, -0.14, 0.2, 0.54, 0.84, 1]) {
        const f = 1 - Math.abs(t) ** 2
        profile.push([eye + width * t, height + 0.013 * t * sign + rise * f, h * f ** 0.58, d * f ** 0.49, m])
      }
      carve(z, profile, shade, preview ? 8 : 12, arc)
    }
    lid(1.264, 0.118, 0.069, 0.236, 0.066, 0.002, carved)
    lid(1.334, 0.111, 0.043, 0.275, 0.025, 0.001, dark, 0.65)
    lid(1.334, 0.094, 0.029, 0.283, 0.022, 0.001, shell, 0.68)
    lid(1.334, 0.036, 0.027, 0.303, 0.006, 0, dark, 0.97)
    lid(1.349, 0.128, 0.039, 0.274, 0.053, 0.037, carved)
    lid(1.327, 0.115, 0.022, 0.272, 0.036, -0.025, carved)
    relief(x + sign * 0.053, 1.233, 0.296, 0.045, 0.038, 0.046)
    relief(x + sign * 0.047, 1.215, 0.327, 0.024, 0.012, 0.019, dark, 0.66)
  }
  carve(0.282, [
    [x, 1.195, 0, 0],
    [x, 1.226, 0.061, 0.094],
    [x, 1.265, 0.044, 0.093],
    [x, 1.392, 0.035, 0.047],
    [x, 1.431, 0, 0],
  ])
  relief(x, 1.133, 0.277, 0.113, 0.019, 0.024, dark, 0.76)
  carve(
    0.277,
    [
      [x - 0.119, 1.127, 0, 0],
      [x - 0.087, 1.118, 0.015, 0.024],
      [x - 0.043, 1.111, 0.023, 0.039],
      [x, 1.111, 0.024, 0.042],
      [x + 0.043, 1.111, 0.023, 0.039],
      [x + 0.087, 1.118, 0.015, 0.024],
      [x + 0.119, 1.127, 0, 0],
    ],
    0.96,
  )
  carve(0.277, [
    [x - 0.128, 1.126, 0, 0],
    [x - 0.088, 1.144, 0.017, 0.028],
    [x - 0.04, 1.156, 0.021, 0.046],
    [x, 1.151, 0.018, 0.043],
    [x + 0.04, 1.156, 0.021, 0.046],
    [x + 0.088, 1.144, 0.017, 0.028],
    [x + 0.128, 1.126, 0, 0],
  ])
  // Bound headband with hexagonal bosses and a recessed central inlay.
  carve(
    0,
    [
      [x, 1.423, 0, 0],
      [x, 1.423, 0.308, 0.31, ochre],
      [x, 1.456, 0.322, 0.326, red],
      [x, 1.597, 0.321, 0.327, jade],
      [x, 1.629, 0.328, 0.329],
      [x, 1.722, 0.257, 0.278],
      [x, 1.743, 0.178, 0.203],
      [x, 1.747, 0, 0],
    ],
    1,
    preview ? 16 : 32,
  )
  for (let i = -2; i <= 2; i++) {
    const pos = x + i * 0.116,
      z = 0.321 - 0.013 * i * i
    const r = i === 0 ? 0.092 : 0.062
    lathe(
      draw,
      [pos, 2.127, z],
      [
        [-0.029, r, ochre],
        [0.029, r, carved],
        [0.041, r * 0.82, jade],
        [0.041, r * 0.52, jade],
        [0.035, 0, jade],
      ],
      6,
      tau / 4,
    )
  }
  for (const sign of sides)
    for (let i = -2; i <= 2; i++)
      relief(x + sign * (0.316 - 0.009 * i * i), 1.52, 0.108 * i, 0.027, 0.062, 0.039, carved)
}

export function terraceArchitecture(s: Settings, tri: Triangle, preview: boolean) {
  const tiers = Math.round(s.terraceLevels)
  if (s.oreForge) {
    const k = s.oreForge
    sluice(site(tri, s, -0.72, -0.92, k), preview)
    furnace(site(tri, s, ...furnaceBase(k), k, furnaceYaw), preview)
    if (s.tideWheel) {
      const [x, , z] = wheelHub(s)
      tiltHammer(site(tri, s, x, z, s.tideWheel, wheelYaw(s)), s.tideDraft)
    }
  }
  const bank = -0.72 - 7.65 * s.terraceSpread * Math.max(0.8, s.rainTemple)
  const bearing = 0.398
  if (s.rainTemple) {
    const building = site(tri, s, bank, -4.32, s.rainTemple, bearing)
    temple(building, tiers)
    // The lintel faces down over the center door, read from below.
    insetRelief(tri, 'lintel', (u, v, d) => building.world([u, 9.154 - d, 0.981 + v]))
  }
  if (s.twinShrines) {
    // Leave space for the whole channel, including a modulated river length.
    const far = s.riverEnabled ? 23.5 : 2.2
    twins(site(tri, s, -0.72, -far - 7.75 * s.twinShrines, s.twinShrines), tiers)
  }
  if (s.stoneGateway) {
    const gate = site(tri, s, -0.72, -1.39, s.stoneGateway)
    gateway(gate)
    engagedColumn(tri, (u, v, d) => gate.world([3.266 + u, 3.36 + v, 1.113 + d]), preview)
  }
  if (s.causeway) {
    // Pick up the temple stair above the rocky bank. Moving or scaling
    // the temple keeps its upper landing joined to the causeway.
    const run = 4.42 * s.rainTemple
    const x = run ? bank + Math.sin(bearing) * run : -6.28
    const z = run ? -4.32 + Math.cos(bearing) * run : 0.42
    causeway(site(tri, s, x, z, 1, 0.57), s.causeway, Math.max(0.84, 2.24 * s.rainTemple))
  }
  if (s.roundLookout) {
    const x = -0.72 + 7.05 * s.terraceSpread * Math.max(0.8, s.roundLookout)
    lookout(site(tri, s, x, -3.51, s.roundLookout, -0.59), tiers, preview)
  }
  if (s.courtWalls)
    for (const sign of sides) {
      const x = -0.72 + sign * 4.75 * s.terraceSpread
      const gallery = site(tri, s, x, 5.03, s.courtWalls, (-sign * tau) / 4)
      court(gallery, preview, sign, s.courtRing)
      if (sign === 1) insetRelief(tri, 'brow', (u, v, d) => gallery.world([-4.51 + u, 7.194 + v, 0.086 + d]))
    }
  if (s.chacMool)
    sculpture(site(tri, s, -0.72, 3.31, s.chacMool, (s.chacYaw * tau) / 360), tri, preview, s.chacWater)
}
