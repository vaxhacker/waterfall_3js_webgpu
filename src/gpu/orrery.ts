import { indexBearing, orreryHub } from '../sim/meridian-controls'
import type { Settings } from '../sim/settings'
import {
  type Point,
  type Profile,
  type Surface,
  type Triangle,
  box,
  brass,
  copper,
  crystal,
  enamel,
  face,
  fixed,
  footing,
  globe,
  ivory,
  origin,
  polar,
  radial,
  rod,
  rotor,
  sapphire,
  stone,
  tau,
  turn,
} from './meridian-parts'

const upright = tau / 4
const dial = 21,
  inlay = 22,
  bronze = 23,
  jewel = 24,
  garnet = 25

// A dressed stone skin around the submerged collision mesh. Extend it
// below the waterline so receding waves reveal the lower moulding.
export function stoneDrum(draw: Surface, waterline: number, top: number, r: number) {
  const h = top - waterline
  turn(
    draw,
    origin,
    [
      [waterline - 0.16, r + 0.188, stone],
      [waterline + h * 0.075, r + 0.188, stone],
      [waterline + h * 0.12, r + 0.157, stone],
      [waterline + h * 0.18, r + 0.157, bronze],
      [waterline + h * 0.23, r + 0.052, stone],
      [waterline + h * 0.79, r + 0.042, bronze],
      [waterline + h * 0.82, r + 0.098, bronze],
      [waterline + h * 0.85, r + 0.098, stone],
      [top, r + 0.083, stone],
      [top, r, stone],
    ],
    24,
  )
}

// The coping overlaps the solid submerged drum. A saddle carries the
// instrument at six o'clock and a pair of curved yokes brace the casing.
function pedestal(draw: Surface, bed: number, preview: boolean) {
  turn(
    draw,
    origin,
    [
      [bed, 1.18, footing],
      [-2.38, 1.18, footing],
      [-2.38, 0, footing],
    ],
    24,
  )
  turn(
    draw,
    origin,
    [
      [-2.42, 1.18, stone],
      [-2.35, 1.23, stone],
      [-2.26, 1.23, bronze],
      [-2.24, 1.19, stone],
      [-2.24, 1.03, stone],
      [-2.06, 1.01, bronze],
      [-2.06, 1.08, bronze],
      [-1.99, 1.08, brass],
      [-1.96, 1.04, bronze],
      [-1.96, 0.67, bronze],
      [-1.88, 0.58, brass],
      [-1.86, 0.57, enamel],
      [-1.77, 0.46, copper],
      [-1.75, 0.34, bronze],
      [-1.75, 0, bronze],
    ],
    24,
  )
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20
    box(draw, polar(a, 1.02, -2.15), 0.049, 0.09, 0.042, bronze, 0, a)
  }
  for (const side of [-1, 1]) {
    turn(
      draw,
      [side * 0.88, 0, 0],
      [
        [-1.97, 0.204, bronze],
        [-1.91, 0.204, brass],
        [-1.88, 0.167, bronze],
        [-1.55, 0.129, brass],
        [-1.53, 0.155, bronze],
        [-1.44, 0.155, bronze],
        [-1.44, 0, bronze],
      ],
      12,
    )
    for (const z of [-0.117, 0.117]) {
      const link = (a: number, depth = z): Point => [side * 1.902 * Math.sin(a), -1.902 * Math.cos(a), depth]
      for (let i = 0; i < 8; i++) {
        const a = 0.46 + i * 0.12
        rod(draw, link(a), link(a + 0.12), 0.062, bronze)
        if (!preview && z > 0) rod(draw, link(a, 0.169), link(a + 0.12, 0.169), 0.019, brass, 4)
      }
    }
    for (const phase of [0.52, 0.967, 1.39]) {
      box(draw, radial(tau / 2 - side * phase, 1.829, 0), 0.085, 0.143, 0.175, bronze, tau / 2 - side * phase)
      globe(draw, radial(tau / 2 - side * phase, 1.868, 0.174), 0.066, brass, 6)
    }
  }
}

// Raised Roman numerals on the enamel chapter ring. Strokes are built
// in the plane of each hour and rotated as a group about the centre.
function numerals(draw: Surface) {
  const hours = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (const [hour, letters] of hours.entries()) {
    const angle = (tau * hour) / 12,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const width = (letter: string) => (letter === 'I' ? 0.081 : 0.135)
    let x = -[...letters].reduce((w, letter) => w + width(letter), 0) * 0.5
    const at = (u: number, v: number): Point => [s * (1.437 + v) + c * u, c * (1.437 + v) - s * u, 0.131]
    for (const letter of letters) {
      const mid = x + 0.5 * width(letter)
      if (letter === 'I') box(draw, at(mid, 0), 0.017, 0.085, 0.011, inlay, angle)
      else {
        for (const side of [-1, 1])
          box(
            draw,
            at(mid + (letter === 'V' ? side * 0.023 : 0), 0),
            0.017,
            0.091,
            0.011,
            inlay,
            angle + side * (letter === 'V' ? 0.24 : 0.41),
          )
      }
      x += width(letter)
    }
  }
}

function chapterRing(draw: Surface, preview: boolean) {
  turn(
    draw,
    origin,
    [
      [-0.298, 0, bronze],
      [-0.298, 1.64, bronze],
      [-0.256, 1.735, brass],
      [-0.219, 1.78, bronze],
      [0.098, 1.78, brass],
      [0.148, 1.73, bronze],
      [0.148, 1.689, bronze],
      [0.12, 1.672, enamel],
      [0.12, 1.58, brass],
      [0.137, 1.57, brass],
      [0.137, 1.556, dial],
      [0.121, 1.544, dial],
      [0.121, 1.327, brass],
      [0.143, 1.313, brass],
      [0.143, 1.287, bronze],
      [0.124, 1.268, bronze],
      [0.124, 1.18, brass],
      [0.102, 1.151, bronze],
      [0.102, 1.119, bronze],
      [-0.186, 1.119, dial],
      [-0.186, 0, dial],
    ],
    preview ? 48 : 72,
    upright,
  )
  numerals(draw)
  for (let i = 0; i < 60; i++) {
    const a = (tau * i) / 60
    const major = i % 5 === 0
    box(
      draw,
      radial(a, 1.626, 0.131),
      major ? 0.027 : 0.013,
      major ? 0.045 : 0.029,
      0.012,
      major ? inlay : brass,
      a,
    )
    if (major) {
      box(draw, radial(a + tau / 24, 1.438, 0.134), 0.029, 0.029, 0.012, brass, a + tau / 24 + tau / 8)
      if (!preview) globe(draw, radial(a, 1.708, 0.15), 0.037, bronze, 6)
    }
  }
  // A cut jewel at the actual unlocking bearing. Its point sits just
  // beyond the hand, which is carried by the smaller movable bezel.
  const angle = (indexBearing * tau) / 360
  box(draw, radial(angle, 1.808, 0), 0.14, 0.145, 0.084, bronze, angle)
  turn(
    draw,
    radial(angle, 1.997, 0),
    [
      [-0.086, 0, bronze],
      [-0.086, 0.213, bronze],
      [-0.035, 0.267, bronze],
      [0.128, 0.267, brass],
      [0.182, 0.241, brass],
      [0.182, 0.209, enamel],
      [0.153, 0.192, enamel],
      [0.153, 0.169, jewel],
      [0.237, 0.106, jewel],
      [0.247, 0, jewel],
    ],
    4,
    upright,
  )
}

function hand(draw: Surface, preview: boolean) {
  turn(
    draw,
    origin,
    [
      [0.118, 1.178, bronze],
      [0.118, 1.25, bronze],
      [0.168, 1.25, brass],
      [0.187, 1.228, brass],
      [0.187, 1.201, bronze],
      [0.172, 1.178, bronze],
      [0.118, 1.178, bronze],
    ],
    preview ? 40 : 60,
    upright,
  )
  for (const side of [-1, 1]) {
    const tip: Point = [0, 1.803, 0.205],
      root: Point = [0, 0.973, 0.208]
    const ridge: Point = [0, 1.255, 0.318],
      wing: Point = [side * 0.148, 1.246, 0.207]
    if (side < 0) {
      draw(wing, ridge, tip, inlay)
      draw(wing, root, ridge, brass)
    } else {
      draw(wing, tip, ridge, brass)
      draw(wing, ridge, root, bronze)
    }
  }
  turn(
    draw,
    [0, 1.237, 0],
    [
      [0.162, 0.113, bronze],
      [0.266, 0.113, brass],
      [0.289, 0.087, jewel],
      [0.331, 0, jewel],
    ],
    12,
    upright,
  )
  turn(
    draw,
    [0, -1.222, 0],
    [
      [0.164, 0.107, bronze],
      [0.2, 0.107, brass],
      [0.224, 0.089, bronze],
      [0.235, 0, bronze],
    ],
    12,
    upright,
  )
}

// All four wheels use one module. Their pitch circles touch at .54 and
// 1.08 m. The pinions start half a tooth out of phase with both neighbours.
function teeth(draw: Surface, count: number, finish: number) {
  const pitch = count * 0.0225,
    internal = count === 48
  const low = pitch - (internal ? 0.031 : 0.042),
    high = pitch + (internal ? 0.042 : 0.031)
  for (let i = 0; i < count; i++) {
    const a = (tau * (i + (count === 12 ? 0.5 : 0))) / count,
      c = Math.cos(a),
      s = Math.sin(a)
    function corner(i: number, z: number): Point {
      const outer = i >= 2
      const x = (i === 1 || i === 2 ? 1 : -1) * (outer === internal ? 0.047 : 0.021)
      const y = outer ? high : low
      return [s * y + c * x, c * y - s * x, z]
    }
    for (let j = 0; j < 4; j++) {
      if (j === (internal ? 2 : 0)) continue // buried in the rim
      const k = (j + 1) % 4
      face(draw, corner(j, -0.027), corner(k, -0.027), corner(k, 0.048), corner(j, 0.048), bronze)
    }
    face(draw, corner(0, 0.048), corner(1, 0.048), corner(2, 0.048), corner(3, 0.048), finish)
    face(draw, corner(3, -0.027), corner(2, -0.027), corner(1, -0.027), corner(0, -0.027), bronze)
  }
}

function wheel(draw: Surface, count: number, preview: boolean) {
  const sun = count === 24,
    finish = sun ? brass : copper
  const r = count * 0.0225 - 0.034,
    hole = r - (sun ? 0.075 : 0.06)
  turn(
    draw,
    origin,
    [
      [-0.035, hole, bronze],
      [-0.035, r, bronze],
      [0.05, r, finish],
      [0.05, hole + 0.022, brass],
      [0.069, hole + 0.017, brass],
      [0.069, hole, bronze],
      [-0.035, hole, bronze],
    ],
    preview ? count : count * 2,
    upright,
  )
  teeth(draw, count, finish)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    box(draw, radial(a, hole * 0.56, 0.006), sun ? 0.024 : 0.017, hole * 0.47, 0.027, finish, a)
    if (!preview && sun) globe(draw, radial(a, r - 0.035, 0.058), 0.019, bronze, 6)
  }
  turn(
    draw,
    origin,
    [
      [-0.071, 0, bronze],
      [-0.071, 0.086, bronze],
      [0.071, 0.086, brass],
      [0.098, 0.069, bronze],
      [0.098, 0, bronze],
    ],
    10,
    upright,
  )
}

function mechanism(tri: Triangle, draw: Surface, preview: boolean) {
  teeth(draw, 48, brass)
  wheel(rotor(tri, 5.3125), 24, preview)
  const carrier = rotor(tri, 5.4375)
  const planets = [sapphire, ivory, garnet] as const
  for (const [i, material] of planets.entries()) {
    const angle = (i * tau) / 3
    box(carrier, radial(angle, 0.41, -0.112), 0.049, 0.42, 0.034, bronze, angle)
    const bearing = radial(angle, 0.81, 0)
    turn(
      carrier,
      bearing,
      [
        [-0.15, 0, bronze],
        [-0.15, 0.068, bronze],
        [-0.083, 0.068, brass],
        [-0.078, 0.048, brass],
        [0.102, 0.048, bronze],
        [0.114, 0.103, brass],
        [0.135, 0.109, brass],
        [0.135, 0, brass],
      ],
      12,
      upright,
    )
    const pinion = rotor(tri, 5.5625 + i / 64)
    wheel(pinion, 12, preview)
    const centre: Point = [0, 0, 0.205]
    globe(pinion, centre, 0.115, material, preview ? 10 : 14)
    if (i === 0)
      turn(
        pinion,
        centre,
        [
          [-0.007, 0.111, brass],
          [0, 0.168, brass],
          [0.007, 0.111, brass],
        ],
        24,
        0.41,
      )
  }
  // A stepped arbor carries the glass sun in front of the moving plate.
  // Two telescoping slides guide the shells when the diamond unlocks.
  turn(
    draw,
    origin,
    [
      [-0.19, 0.065, bronze],
      [0.111, 0.065, bronze],
      [0.11, 0.143, brass],
      [0.143, 0.162, bronze],
      [0.19, 0.146, bronze],
      [0.21, 0.111, brass],
      [0.344, 0.111, brass],
      [0.344, 0, brass],
    ],
    16,
    upright,
  )
  globe(draw, [0, 0, 0.437], 0.192, crystal, preview ? 16 : 22)
  const shell: Profile = [
    [0.021, 0.196, bronze],
    [0.021, 0.246, brass],
    [0.043, 0.246, bronze],
    [0.119, 0.22, copper],
    [0.179, 0.175, bronze],
    [0.226, 0.108, bronze],
    [0.228, 0.092, brass],
    [0.247, 0.109, brass],
    [0.265, 0.069, bronze],
    [0.315, 0, brass],
  ]
  for (const side of [-1, 1]) {
    const moving = rotor(tri, side > 0 ? 5.75 : 5.875)
    turn(moving, [0, 0, 0.437], shell, preview ? 16 : 24, side > 0 ? 0 : tau / 2)
    // Gilded ribs on a pair of fluted covers. Each cover slides as a unit.
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      const point = (h: number, r: number): Point => [r * Math.sin(a), side * h, 0.437 + r * Math.cos(a)]
      rod(moving, point(0.034, 0.246), point(0.128, 0.223), 0.016, brass, 4)
      rod(moving, point(0.128, 0.223), point(0.234, 0.11), 0.016, brass, 4)
    }
    rod(draw, [0, side * 0.066, 0.176], [0, side * 0.512, 0.176], 0.026, bronze)
    rod(moving, [0, side * 0.111, 0.176], [0, side * 0.218, 0.176], 0.045, brass)
    rod(moving, [0, side * 0.171, 0.176], [0, side * 0.171, 0.321], 0.034, bronze)
  }
}

export function astronomicalClock(tri: Triangle, s: Settings, preview: boolean) {
  const hub = orreryHub(s)
  const draw = fixed(tri, hub, (s.jettyYaw * tau) / 360, s.orrery)
  stoneDrum(draw, -hub[1] / s.orrery, -2.42, 1.18)
  pedestal(draw, (-s.depth - 0.19 - hub[1]) / s.orrery, preview)
  chapterRing(draw, preview)
  hand(rotor(tri, 5.625), preview)
  mechanism(tri, draw, preview)
}
