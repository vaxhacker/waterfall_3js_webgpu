import type { Settings } from '../sim/settings'
import {
  indexBearing,
  jettyStart,
  orreryHub,
  skiffOffset,
} from '../sim/meridian-controls'

import {
  type Point,
  type Triangle,
  type Surface,
  type Profile,
  tau,
  origin,
  footing,
  stone,
  brass,
  copper,
  enamel,
  oak,
  iron,
  glass,
  crystal,
  rope,
  ivory,
  sapphire,
  fixed,
  rotor,
  face,
  polar,
  radial,
  turn,
  globe,
  box,
  rod,
} from './meridian-parts'
import { mill } from './tide-mill'
import { astronomicalClock, stoneDrum } from './orrery'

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
      [-0.15, 2.06, stone],
      [0.45, 2.02, stone],
      [0.5, 2.08, stone],
      [0.63, 2.08, copper],
      [0.68, 1.98, stone],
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
  // The keeper can land under the lower gallery. The landing and its
  // braces bear against the stonework above the high water mark.
  box(draw, [0, 1.709, 1.88], 0.51, 0.73, 0.12, enamel)
  for (const side of [-1, 1]) {
    box(draw, [0.218 * side, 1.72, 2.006], 0.21, 0.643, 0.029, oak)
    box(draw, [0.45 * side, 1.72, 2.013], 0.018, 0.67, 0.021, brass)
    box(draw, [0.23 * side, 1.822, 2.041], 0.19, 0.026, 0.009, copper)
    rod(draw, [side * 0.608, 0.48, 1.86], [side * 0.608, 0.986, 2.506], 0.061, copper)
  }
  turn(
    draw,
    [0, 2.094, 2.034],
    [[0, 0.218, brass], [0.039, 0.216, brass], [0.047, 0.163, glass], [0.053, 0, glass]],
    16,
    tau / 4,
  )
  box(draw, [0, 1.013, 2.219], 0.723, 0.055, 0.418, oak)
  box(draw, [0, 1.01, 2.642], 0.73, 0.058, 0.027, copper)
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
        box(draw, polar(a, r + 0.053, y - 0.5), 0.237, 0.05, 0.11, copper, 0, a)
        box(draw, polar(a, r + 0.045, y + 0.501), 0.219, 0.04, 0.095, stone, 0, a)
      }
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = 1.99 + (i * tau) / 24
    rod(draw, polar(a, 1.683, 6), polar(a, 1.683, 6.73), 0.022, iron, 4)
    if (i < 21) {
      for (const y of [6.41, 6.725])
        rod(draw, polar(a, 1.683, y), polar(a + tau / 24, 1.683, y), 0.023, brass, 4)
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

function armillary(tri: Triangle, s: Settings, preview: boolean) {
  if (s.orreryClock) return astronomicalClock(tri, s, preview)
  const k = s.orrery,
    hub = orreryHub(s)
  const draw = fixed(tri, hub, (s.jettyYaw * tau) / 360, k)
  const n = preview ? 36 : 72,
    upright = tau / 4
  if (s.orreryLift) stoneDrum(draw, -hub[1] / k, -2.28, 1.05)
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
          [-0.14, 0.114, oak],
          [0.075, 0.114, iron],
          [0.118, 0.114, oak],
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
function skiff(tri: Triangle, preview: boolean, lamp: number) {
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
      if (a[1]) draw(left, end ? right : upperRight, end ? upperRight : right, a[2])
      if (b[1]) draw(left, end ? upperRight : upperLeft, end ? upperLeft : upperRight, a[2])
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
  // A short foredeck follows the inside of the bow. Both the lamp
  // socket and the mooring cleat are fastened to this level surface.
  const deck = (t: number, side: number): Point => {
    const [x, , z] = section(t, side, [0, 0.935, oak])
    return [x, 0.518, z]
  }
  for (let i = 0; i < 6; i++) {
    const t = 0.032 * i,
      u = t + 0.032
    face(draw, deck(t, -1), deck(u, -1), deck(u, 1), deck(t, 1), oak)
  }
  box(draw, [0, 0.49, -1.166], 0.406, 0.029, 0.023, copper)
  for (const x of [-0.28, 0.28]) {
    box(draw, [x, 0.548, -1.34], 0.025, 0.031, 0.035, copper)
    box(draw, [x, 0.586, -1.34], 0.023, 0.014, 0.085, brass)
  }
  if (lamp > 0) {
    const at = ([x, y, z]: Point): Point => [x * lamp, 0.518 + y * lamp, z * lamp - 1.34]
    const light: Surface = (a, b, c, finish) => draw(at(a), at(b), at(c), finish)
    turn(light, origin, [[0, 0.16, copper], [0.038, 0.16, brass], [0.045, 0, brass]], 12)
    lantern(light, 0, 0.037, 0)
  }
}

export function islandMachinery(s: Settings, tri: Triangle, preview = false) {
  const bed = -s.depth - 0.28
  if (s.signalTower > 0)
    lighthouse(fixed(tri, [s.towerX, 0, s.towerZ], 0, s.signalTower), bed / s.signalTower, preview)
  if (s.tideWheel > 0) mill(tri, s, preview)
  if (s.orrery > 0) armillary(tri, s, preview)
  if (s.skiff > 0) skiff(tri, preview, s.skiffLamp)
  if (s.jetty > 0) {
    const draw = fixed(tri, [s.jettyX, 0, s.jettyZ], (s.jettyYaw * tau) / 360, 1)
    const start = jettyStart(s)
    walkway(draw, bed, start, s.jetty, preview)
    if (s.skiff > 0) {
      const [u, v] = skiffOffset(s)
      const line = rotor(tri, 5.28125)
      const at = (t: number): Point => [
        (1 - t) * (0.79 - u) / s.skiff - 0.28 * t,
        (1 - t) * 1.07 / s.skiff + 0.555 * t - 0.69 * t * (1 - t),
        (1 - t) * (start - v) / s.skiff - 1.34 * t,
      ]
      for (let i = 0; i < 8; i++) rod(line, at(i / 8), at((i + 1) / 8), 0.021 / s.skiff, rope)
    }
  }
}
