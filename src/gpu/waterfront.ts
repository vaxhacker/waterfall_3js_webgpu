import type { Settings } from '../sim/settings'
import { skiffOffset } from '../sim/waterfront'
import {
  type Point,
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
  glass,
  rope,
  fixed,
  polar,
  turn,
  globe,
  box,
  rod,
} from './waterfront-parts'
import { jetty } from './jetty'
import { along, tube, type Mesh, type Skin } from './joinery'
import { painterRing, skiff } from './skiff'
import { mill } from './tide-mill'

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

export function waterfront(s: Settings, tri: Mesh, preview = false, light = preview) {
  const bed = -s.depth - 0.28
  if (s.signalTower > 0)
    lighthouse(fixed(tri, [s.towerX, 0, s.towerZ], 0, s.signalTower), bed / s.signalTower, preview)
  if (s.tideWheel > 0) mill(tri, s, preview)
  const moving = (kind: number): Skin => (a, b, c, f, l, m, n) => tri(a, b, c, kind, f, l, m, n)
  if (s.skiff > 0) skiff(moving(5.9375), moving(5.90625), light, s.skiffLamp)
  if (s.jetty > 0) {
    jetty(tri, [s.jettyX, 0, s.jettyZ], (s.jettyYaw * tau) / 360, s.jetty, bed, light)
    if (s.skiff > 0) {
      // The painter hangs from the first pile to the stem of the boat.
      const [u, v] = skiffOffset(s)
      const pile: Point = [(0.79 - u) / s.skiff, 1.06 / s.skiff, -v / s.skiff]
      const line = Array.from({ length: 13 }, (_, i): Point => {
        const t = i / 12, [x, y, z] = along(pile, painterRing, t)
        return [x, y - 1.7 * t * (1 - t), z]
      })
      tube(moving(5.28125), line, line.map(() => 0.018 / s.skiff), rope + 0.4, 6, [0, 1, 0])
    }
  }
}
