import { barrelPositions, sluice } from '../sim/foundry'
import { floodworks } from './sluice'
import type { Settings } from '../sim/settings'
import { skycity } from './skycity'

type Point = [number, number, number]
type Triangle = (a: Point, b: Point, c: Point, material: number, shade: number) => void
const tau = 2 * Math.PI
const banks = [-1, 1] as const
const axis = -0.72

// Buried blocks contribute to the solver's shoreline. Everything else
// shares the static machinery pass, with the finish in the final attribute.
const footing = 0,
  crete = 32,
  panel = 33,
  grate = 34,
  iron = 35,
  pipe = 36,
  steel = 37,
  paint = 38,
  cable = 39
const office = 40,
  loft = 41,
  glass = 42,
  hotel = 43,
  tube = 44,
  pink = 45,
  lamp = 46,
  warning = 47,
  beacon = 48
const screen = 49,
  screenB = 50,
  transit = 51,
  thrust = 52,
  louvre = 53,
  drain = 54,
  soffit = 55,
  drum = 64

function cross(a: Point, b: Point): Point {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
function unit([x, y, z]: Point): Point {
  const k = 1 / Math.hypot(x, y, z)
  return [x * k, y * k, z * k]
}
function yard(tri: Triangle, preview: boolean) {
  function face(a: Point, b: Point, c: Point, d: Point, f: number) {
    const material = f === footing ? 4 : 5.125,
      shade = f === footing ? 0.84 : f
    tri(a, b, c, material, shade)
    tri(a, c, d, material, shade)
  }
  // Half extents on each axis. A narrower or offset top forms a batter,
  // a corbel or the visibly tapered belly of a levitating foundation.
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    f: number,
    tw = w,
    td = d,
    shift = 0,
  ) {
    const q = (i: number, top: boolean): Point => [
      x + (top ? shift : 0) + (i === 0 || i === 3 ? -1 : 1) * (top ? tw : w),
      y + (top ? h : -h),
      z + (i < 2 ? 1 : -1) * (top ? td : d),
    ]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(q(i, false), q(j, false), q(j, true), q(i, true), f)
    }
    face(q(0, true), q(1, true), q(2, true), q(3, true), f)
    face(q(0, false), q(3, false), q(2, false), q(1, false), f)
  }
  function rod(a: Point, b: Point, r: number, f: number, sides = preview ? 5 : 8, cap = false) {
    const dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const u = unit(cross(dir, Math.abs(dir[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]))
    const v = cross(dir, u)
    function vertex(p: Point, i: number): Point {
      const c = r * Math.cos((i * tau) / sides),
        s = r * Math.sin((i * tau) / sides)
      return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]
    }
    for (let i = 0; i < sides; i++) {
      const p = vertex(a, i),
        q = vertex(a, i + 1),
        r = vertex(b, i + 1),
        s = vertex(b, i)
      face(p, q, r, s, f)
      if (cap) {
        tri(a, q, p, 5.125, f)
        tri(b, s, r, 5.125, f)
      }
    }
  }
  function light(x: number, y: number, z: number, w: number, h: number, f: number) {
    box(x, y, z, w + 0.048, h + 0.048, 0.061, iron)
    box(x, y, z + 0.069, w, h, 0.014, f)
  }
  function cap(a: Point, b: Point, c: Point, finish: number) {
    tri(a, b, c, 5.125, finish)
  }
  return { box, face, rod, light, cap, preview }
}
export type Yard = ReturnType<typeof yard>

// Spread rows from the head of the channel outward. A stable index keeps
// each building's footprint and facade fixed as more blocks are added.
function skyline({ box, rod, light, preview }: Yard, s: Settings) {
  const industrial = sluice(s)
  let seed = s.citySeed | 0
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < Math.round(s.cityTowers); i++) {
    const row = Math.floor(i / 10),
      slot = i % 10
    const order = [1, 2, 0, 3, 4][Math.floor(slot / 2)] ?? 0
    const side = slot % 2 ? 1 : -1
    // Taller blocks behind the rail line leave space for the works and
    // read as a separate district instead of miniature office cubicles.
    const scale = industrial ? 2.16 : 1
    const x = axis + ((order + 0.5) * side + rand() * 0.23 - 0.115 + 0.48 * (row % 2)) * 5.27 * s.citySpread * scale
    const z = (-12.8 - row * 6.3 + rand() * 1.19) * scale - s.citySetback
    const w = (1.46 + rand() * 0.82) * s.citySpread * scale,
      d = (1.55 + 0.85 * rand()) * scale
    const elevation = s.cityLift
    const floor = -0.4 + elevation * (0.84 + 0.51 * rand())
    const tall = (order === 0 && row === 0 ? 0.54 : 1) * s.cityHeight * (industrial ? 1.71 : 1)
    const top = floor + (8.7 + row * 3.2 + rand() * (11 + row * 3)) * tall
    const band = i % 3 === 1 ? pink : tube
    const facade = [office, loft, glass, hotel][Math.floor(rand() * 4)] ?? office
    const facing = z + d
    const cap = top - (1.1 + 3.6 * rand()) * tall
    const offset = (rand() - 0.5) * w * 0.62
    box(x, (floor + cap) / 2, z, w, (cap - floor) / 2, d, facade)
    const rake = facade === glass ? 0.27 * side : 0
    box(
      x + offset,
      (cap + top) / 2,
      z,
      w * 0.66,
      (top - cap) / 2,
      d * 0.88,
      facade,
      w * (0.66 - Math.abs(rake)),
      d * 0.88,
      rake * w,
    )
    box(x, cap, z, w + 0.14, 0.11, d + 0.14, steel)
    box(x + offset + rake * w, top, z, (0.71 - Math.abs(rake)) * w, 0.146, d * 0.91, iron)
    box(x - w * 0.76, (cap + floor) / 2, facing, 0.13, (cap - floor) / 2, 0.14, iron)
    if (i % 3 !== 2) light(x - w * 0.76, (cap + floor) / 2, facing + 0.13, 0.038, (cap - floor) * 0.43, band)
    if (i % 4 === 0 || row < 2) {
      const vents = Math.max(1, Math.floor((cap - floor) / (industrial ? 8.2 : 4.8)))
      for (let j = 1; j < vents; j++) {
        const y = floor + ((cap - floor) * j) / vents
        box(x, y, z, w + 0.12, 0.079, d + 0.14, iron)
        if (j % 3 === 1) box(x, y - 0.084, facing + 0.11, w * 0.91, 0.027, 0.029, band)
      }
      box(x + 0.49 * w, top + 0.34, z, 0.23 * w, 0.34, 0.65 * d, louvre)
      box(x + offset, top + 0.77, z, 0.098, 0.77, 0.098, iron)
      box(x + offset, top + 1.58, z, 0.09, 0.1, 0.09, beacon)
      if (!preview) {
        box(x + 0.14 * w, top + 0.65, z - 0.41, 0.054, 0.65, 0.054, steel)
        box(x - 0.5 * w, cap + 0.57, z + 0.54 * d, 0.32, 0.52, 0.31, panel)
        if (row < 2 && i % 3 === 1) {
          const mast = x + offset + rake * w
          rod([mast, top + 0.16, z], [mast, top + 3.06, z], 0.058, steel, 5)
          box(mast, top + 2.13, z, 0.33, 0.46, 0.13, louvre)
          box(mast, top + 3.12, z, 0.085, 0.074, 0.09, beacon)
        }
      }
    }
    if (elevation > 0) {
      // Exposed undercrofts give the sky towers a silhouette on all sides.
      box(x, floor - 0.49, z, w * 0.48, 0.92, d * 0.48, panel, w + 0.28, d + 0.28)
      box(x, floor + 0.41, z, w + 0.31, 0.13, d + 0.31, iron)
      box(x, floor + 0.54, z, w + 0.29, 0.061, d + 0.29, band)
      box(x, floor - 1.56, z, w * 0.42, 0.14, d * 0.41, iron)
      box(x, floor - 1.7, z, w * 0.37, 0.034, d * 0.37, thrust)
      for (const edge of banks) {
        const cx = x + edge * w * 0.77
        box(cx, floor - 0.43, z, w * 0.21, 0.72, d * 0.53, iron, w * 0.35, d * 0.62)
        box(cx, floor - 1.16, z, w * 0.19, 0.048, d * 0.47, thrust)
        if (!preview && row < 3) {
          box(cx, floor - 1.81, z, 0.049, 0.63, 0.049, steel)
          box(cx, floor - 2.43, z, 0.055, 0.073, 0.055, warning)
          for (const sign of banks) {
            rod(
              [cx, floor - 0.97, z + sign * d * 0.49],
              [x + edge * w * 1.03, floor + 0.49, z + sign * d],
              0.076,
              steel,
              5,
            )
            box(cx, floor - 0.51, z + sign * d * 0.57, 0.21 * w, 0.29, 0.081, louvre)
          }
        }
      }
    }
  }
  if (!s.cityBridge || industrial) return
  const y = s.cityBridge,
    z = -7.25 - s.citySetback * 0.35
  // Two active tracks cross the gap, with separate underground-style
  // window strips and suspended power cables between support pylons.
  for (const side of banks) {
    const x = axis + side * (s.cityChannel + 1.7)
    const ground = s.cityLift > 0 ? Math.max(-1, y - 2.36) : -1
    box(x, (ground + y) / 2, z, 0.43, (y - ground) / 2, 0.79, panel)
    box(x, y - 0.57, z, 0.45, 0.4, 0.86, iron, 1.57, 1.03)
    box(x, y + 0.68, z, 0.21, 0.85, 0.78, iron)
    light(x, y + 0.85, z + 0.84, 0.11, 0.46, warning)
  }
  box(axis, y, z, 24, 0.21, 1, iron)
  box(axis, y - 0.11, z + 1.05, 24, 0.041, 0.049, pink)
  box(axis, y + 0.41, z, 24, 0.31, 0.68, transit)
  box(axis, y + 0.85, z, 24, 0.12, 0.76, panel)
  box(axis, y + 0.96, z + 0.68, 24, 0.023, 0.04, tube)
  for (let i = -9; i <= 9; i++) {
    const at = i * 2.37
    box(at, y + 0.82, z + 0.91, 0.046, 0.83, 0.047, steel)
    rod([at, y + 1.66, z + 0.91], [at + 2.37, y + 1.66, z + 0.91], 0.024, cable, 4)
    if (i % 3 === 0) box(at, y + 1.74, z + 0.91, 0.08, 0.076, 0.08, beacon)
  }
}

function quay({ box, rod, light, preview }: Yard, s: Settings, side: number) {
  const wall = axis + side * s.cityChannel
  const gate = axis + side * 3.23
  const h = 6.12 * s.cityWorks
  const under = -s.depth - 0.38
  const glow = side === -1 ? tube : pink
  if (s.cityWorks > 0) {
    // Recess the solid foundation behind the wet concrete facing.
    const from = wall + side * 2.47
    box(from, (under + 0.24) / 2, 2.44, 2.36, (0.24 - under) / 2, 5.92, footing)
    box(from, 0.04, 2.44, 2.49, 0.36, 6, crete)
    box(from, 0.41, 2.44, 2.57, 0.08, 6.04, grate)
    box(wall - side * 0.113, 0.28, 2.44, 0.039, 0.032, 6, glow)
    box(wall + side * 3.48, h * 0.5, 2.29, 2.35, h * 0.5, 5.67, crete)
    box(wall + side * 3.48, h, 2.29, 2.41, 0.16, 5.77, panel)
    // Cantilevered galleries, service stairs and illuminated soffits.
    const levels = Math.max(1, Math.floor(h / 1.93))
    for (let i = 0; i < levels; i++) {
      const y = 0.67 + (h * (i + 0.9)) / levels
      box(wall + side * 1.37, y, 2.31, 1.13, 0.095, 5.48, iron)
      box(wall + side * 0.19, y + 0.021, 2.31, 0.08, 0.08, 5.5, steel)
      for (let j = 0; j < 6; j++) {
        const z = -2.04 + 1.82 * j
        box(wall + side * 1.1, y - 0.83, z, 0.063, 0.45, 0.64, j % 3 === 0 ? louvre : loft)
        box(wall + side * 0.21, y + 0.36, z, 0.042, 0.36, 0.04, iron)
        if ((2 * i + j + side) % 4 !== 0) box(wall + side * 0.34, y - 0.097, z, 0.093, 0.021, 0.71, glow)
        if ((i + j) % 3 === 0) box(wall + side * 0.091, y + 0.021, z, 0.021, 0.081, 0.47, paint)
        if (!preview)
          rod([wall + side * 0.31, y - 0.11, z], [wall + side * 1.17, y - 0.72, z], 0.061, iron, 4)
      }
      box(wall + side * 0.21, y + 0.69, 2.24, 0.051, 0.042, 5.44, steel)
    }
    // Leave the entire crest exposed. The sill and wet backing plate
    // sit downstream of the rock, behind the falling water.
    const wide = Math.max(0.66, (s.cityChannel - 2.64) * 0.53)
    const x = axis + side * (2.63 + wide)
    box(x, 3.22, -2.94, wide, 3.2, 0.29, crete)
    box(gate, 3.31, -2.41, 0.48, 3.09, 0.31, panel)
    box(gate, 6.52, -2.48, 0.67, 0.21, 0.52, steel)
    light(gate, 3.59, -2.08, 0.091, 2.13, glow)
    for (const dx of banks) box(gate + dx * 0.35, 3.36, -2.07, 0.046, 2.92, 0.094, iron)
    for (let i = 0; i < 6; i++) {
      box(gate, 1.14 + 0.85 * i, -2.07, 0.47, 0.043, 0.062, iron)
      if (!preview) box(gate + side * 0.39, 1.14 + 0.85 * i, -1.97, 0.053, 0.068, 0.039, steel)
    }
    // Rooftop equipment and a guarded access ladder above the lip.
    const roof = wall + side * 1.54
    const ly = h * 0.51 + 5.56
    box(roof, 6.45, -4.76, 2.22, 2.34, 1.57, panel)
    box(roof, ly, -4.65, 1.93, 2.6, 1.32, office)
    box(roof, ly + 2.61, -4.65, 2.09, 0.11, 1.48, steel)
    box(roof, ly + 2.52, -3.13, 2.1, 0.06, 0.04, glow)
    box(roof, ly + 2.97, -4.38, 0.95, 0.37, 0.64, louvre)
    box(roof - side * 0.86, ly + 3.76, -4.75, 0.48, 1.04, 0.46, pipe)
    box(roof - side * 0.86, ly + 4.73, -4.75, 0.49, 0.071, 0.47, beacon)
    for (const sign of banks) box(wall + side * 0.61 + 0.24 * sign, 4.28, -1.86, 0.027, 3.76, 0.047, steel)
    for (let j = 0; j < 25; j++) box(wall + side * 0.61, 0.64 + j * 0.307, -1.84, 0.26, 0.024, 0.04, paint)
    if (side === -1) {
      box(axis, 3.12, -3.31, 2.74, 3.21, 0.32, crete)
      box(axis, 6.33, -3.25, 2.78, 0.073, 0.17, paint)
      box(axis, 6.06, -2.96, 2.74, 0.065, 0.043, soffit)
      for (let j = 0; j < 7; j++) box(axis - 2.54 + j * 0.845, 3.29, -2.89, 0.048, 2.67, 0.086, iron)
    }
  }
  // Pipe racks have independent anchors so the user can keep just the
  // plumbing on a natural rock bank.
  for (let i = 0; i < Math.round(s.cityPipes); i++) {
    const x = gate + side * (0.71 + 0.36 * i)
    const top = 6.8 + (0.77 + 0.36 * i) * s.cityWorks
    const r = i % 2 ? 0.12 : 0.19
    rod([x, 0.24, -1.82], [x, top, -1.82], r, pipe, 12, true)
    rod([x, top, -5.4], [x, top, -1.78], r, pipe, 12, true)
    for (let j = 0; j <= 4; j++) {
      const y = 0.52 + ((top - 0.52) * j) / 4
      rod([x, y - 0.057, -1.82], [x, y + 0.057, -1.82], r + 0.047, j === 3 ? paint : steel, 10, true)
    }
    if (i % 2 === 0) box(x, top + 0.06, -1.68, 0.06, 0.091, 0.08, warning)
  }
  for (let i = side < 0 ? 0 : 1; i < Math.round(s.citySigns); i += 2) {
    const row = Math.floor(i / 2)
    const z = -1.02 + 2.24 * row
    const x = wall + side * (0.23 + 0.2 * (row % 2))
    const y = 4.85 + Math.sin(i * 2.73) * 1.4 + row * 0.51
    const w = 0.41 + 0.14 * (i % 3),
      height = 1.34 + 0.45 * (i % 2)
    box(x + side * 0.49, y * 0.5, z - 0.29, 0.082, y * 0.52, 0.094, iron)
    for (const sign of banks) box(x, y + height * 0.71 * sign, z - 0.22, w + 0.19, 0.054, 0.043, steel)
    box(x, y, z, w + 0.097, height + 0.124, 0.14, iron)
    box(x, y, z + 0.16, w, height, 0.026, i % 3 === 0 ? screenB : screen)
    box(x + w * side, y, z + 0.211, 0.026, height, 0.027, glow)
    box(x, y - height, z + 0.22, w, 0.031, 0.024, glow)
    for (const sign of banks) box(x + (w + 0.081) * sign, y, z + 0.014, 0.031, height * 0.92, 0.16, steel)
    if (row === 0) {
      // Short catenaries hang between the sign mast and the service roof.
      for (let k = 0; k < 3; k++) {
        const end = gate + side * (1.04 + 0.37 * k)
        const p = (u: number): Point => [
          x + u * (end - x),
          y + height + u * (7.5 - y - height) - 4 * u * (1 - u) * (1.2 + k * 0.33),
          z - 0.28 - u * 1.86,
        ]
        for (let j = 0; j < 9; j++) rod(p(j / 9), p((j + 1) / 9), 0.022, cable, 4)
      }
    }
  }
}

// Outlet origins match outfallVS. Independent pylons support short pipes,
// while the high setting suspends the aqueduct on tension rods.
function outlets({ box, rod, preview }: Yard, s: Settings, first = 0) {
  const r = s.outfallWidth * 0.5,
    y = s.outfallHeight
  for (let i = first; i < Math.round(s.outfallCount); i++) {
    const side = i % 2 ? 1 : -1
    const x = axis + side * (s.cityChannel - 0.53)
    const z = -0.27 + Math.floor(i / 2) * 2.18
    const p = (d: number): Point => [x + side * d, y, z]
    const count = preview ? 12 : 24
    rod(p(0), p(3.41), r + 0.045, pipe, count, true)
    rod(p(-0.025), p(0.087), r + 0.093, steel, count, true)
    rod(p(-0.027), p(-0.026), r, drain, count, true)
    for (const u of [0.19, 1.26, 2.48, 3.32]) rod(p(u), p(u + 0.089), r + 0.085, paint, count, true)
    if (!preview) {
      for (let j = 0; j < 10; j++) {
        const a = (j * tau) / 10,
          dy = Math.sin(a) * (r + 0.054),
          dz = Math.cos(a) * (r + 0.054)
        box(x - 0.032 * side, y + dy, z + dz, 0.028, 0.024, 0.023, iron)
      }
    }
    if (sluice(s)) continue
    box(x + side * 2.01, y - r - 0.15, z, 1.42, 0.098, r + 0.25, panel)
    if (y < 5.7) {
      box(x + side * 2.19, y * 0.5 - 0.25, z, 0.36, y * 0.5 + 0.25, 0.41, crete)
    } else {
      box(x + side * 2.07, y + 1.57, z, 1.43, 0.168, r + 0.27, iron)
      box(x + side * 2.07, y + 1.73, z, 1.51, 0.067, r + 0.31, steel)
      box(x + side * 2.07, y - r - 0.31, z, 1.07, 0.096, r + 0.13, iron)
      for (const sign of banks) {
        box(x + side * 1.4, y + 0.58, z + sign * (r + 0.19), 0.061, 1.04 + r, 0.064, steel)
        box(x + side * 2.72, y + 0.58, z + sign * (r + 0.19), 0.061, 1.04 + r, 0.064, steel)
        const rail = z + sign * (r + 0.24)
        box(x + side * 2.06, y + 2.32, rail, 1.45, 0.038, 0.031, steel)
        for (const t of [0.67, 1.38, 2.07, 2.69, 3.43])
          box(x + side * t, y + 2.06, rail, 0.029, 0.28, 0.031, iron)
        box(x + side * 2.04, y - r - 0.37, z + sign * r, 0.86, 0.06, 0.058, thrust)
        if (!preview) {
          rod([x + side * 1.39, y - r - 0.21, rail], [x + side * 2.73, y + 1.56, rail], 0.05, steel, 5)
          rod([x + side * 2.73, y - r - 0.21, rail], [x + side * 1.39, y + 1.56, rail], 0.048, iron, 5)
          box(x + side * 3.04, y + 1.56, rail, 0.32, 0.063, 0.039, paint)
          box(x + side * 1.08, y + 1.56, rail, 0.43, 0.059, 0.039, lamp)
        }
      }
      const gate = x + side * 2.08
      box(gate, y + 2.04, z, 0.59, 0.26, r + 0.04, louvre)
      box(gate, y + 2.34, z, 0.61, 0.055, r + 0.09, iron)
      box(gate, y - r - 0.42, z, 0.84, 0.035, 0.48 * r, thrust)
    }
    box(x + side * 0.58, y + r + 0.12, z, 0.122, 0.063, 0.082, warning)
  }
}

function landings({ box, face, rod, preview }: Yard, s: Settings) {
  const k = s.barrelScale
  for (const [i, { x, y, z }] of barrelPositions(s).entries()) {
    const side = i % 2 ? 1 : -1
    const bottom = -s.depth - 0.3
    // A watertight foundation touches the wave grid. The lip, grating,
    // steel drum and hoops remain clear of the solver's height field.
    const h = Math.max(0.04, y - 0.13 * k)
    box(x, (bottom + h) / 2, z, 0.54 * k, (h - bottom) / 2, 0.49 * k, footing)
    box(x, h - 0.23 * k, z, 0.567 * k, 0.24 * k, 0.516 * k, crete)
    box(x, y - 0.098 * k, z, 0.638 * k, 0.058 * k, 0.526 * k, paint)
    box(x, y - 0.025 * k, z, 0.65 * k, 0.025 * k, 0.528 * k, grate)
    box(x, y - 0.077 * k, z + 0.527 * k, 0.09 * k, 0.025 * k, 0.015 * k, lamp)
    if (s.cityWorks > 0) {
      const to = axis + side * (s.cityChannel + 0.47)
      const half = Math.abs(x - to) * 0.5
      if (half > 0.65 * k) box((x + to) / 2, y - 0.081 * k, z, half, 0.078 * k, 0.374 * k, grate)
    }
    const f = drum + 4 * i
    const n = preview ? 16 : 32
    const profile = [
      [0, 0.291, f],
      [0.022, 0.32, f + 1],
      [0.048, 0.32, f + 1],
      [0.058, 0.305, f],
      [0.26, 0.305, f],
      [0.278, 0.32, f + 1],
      [0.307, 0.32, f + 1],
      [0.324, 0.305, f],
      [0.59, 0.305, f],
      [0.606, 0.32, f + 1],
      [0.634, 0.32, f + 1],
      [0.651, 0.305, f],
      [0.874, 0.305, f],
      [0.889, 0.32, f + 1],
      [0.92, 0.32, f + 1],
      [0.92, 0.287, f + 1],
      [0.875, 0.287, f + 2],
      [0.69, 0.285, f + 2],
    ] as const
    function point(j: number, b: number, r: number): Point {
      return [x + k * r * Math.sin((tau * j) / n), y + k * b, z + k * r * Math.cos((tau * j) / n)]
    }
    for (const [j, [a, r, m]] of profile.entries()) {
      const next = profile[j + 1]
      if (!next) break
      const [b, t] = next
      for (let u = 0; u < n; u++)
        face(point(u, a, r), point(u + 1, a, r), point(u + 1, b, t), point(u, b, t), m)
    }
    rod([x, y + 0.675 * k, z], [x, y + 0.699 * k, z], 0.286 * k, f + 3, n, true)
    if (!preview) {
      for (let j = 0; j < 6; j++) {
        const a = 2.37 * j + i
        rod(
          [x + 0.09 * k * Math.sin(a), y + 0.7 * k, z + 0.08 * k * Math.cos(a)],
          [x + 0.239 * k * Math.cos(a), y + (0.72 + (0.14 * (j % 3)) / 2) * k, z + 0.22 * k * Math.sin(a)],
          0.045 * k,
          f + 2,
          6,
          true,
        )
      }
    }
  }
}

export function foundryArchitecture(s: Settings, tri: Triangle, preview = false) {
  if (
    !s.cityBasin &&
    !s.citySluice &&
    !s.cityTowers &&
    !s.cityWorks &&
    !s.cityBridge &&
    !s.citySigns &&
    !s.cityPipes &&
    !s.outfallCount &&
    !s.barrelCount
  )
    return
  const mesh = yard(tri, preview)
  if (s.cityBasin > 0) skycity(mesh, s)
  else skyline(mesh, s)
  if (sluice(s)) floodworks(mesh, s)
  else for (const side of banks) quay(mesh, s, side)
  outlets(mesh, s, s.cityBasin > 0 ? 2 : 0)
  landings(mesh, s)
}
