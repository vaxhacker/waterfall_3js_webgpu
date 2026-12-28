import type { Settings } from '../sim/settings'
import { skiffOffset } from '../sim/waterfront'
import { rope, tau, type Point } from './waterfront-parts'
import { jetty } from './jetty'
import { lighthouse } from './lighthouse'
import { along, tube, type Mesh, type Skin } from './joinery'
import { painterRing, skiff } from './skiff'
import { mill } from './tide-mill'

/** `land` are the triangles built so far. Those from `banks` on still move apart with the opening. */
export function waterfront(
  s: Settings,
  tri: Mesh,
  preview = false,
  light = preview,
  land?: Float32Array,
  banks?: number,
) {
  const bed = -s.depth - 0.28
  if (s.signalTower > 0) lighthouse(s, tri, light, land, banks)
  if (s.tideWheel > 0) mill(tri, s, preview)
  const moving =
    (kind: number): Skin =>
    (a, b, c, f, l, m, n) =>
      tri(a, b, c, kind, f, l, m, n)
  if (s.skiff > 0) skiff(moving(5.9375), moving(5.90625), light, s.skiffLamp)
  if (s.jetty > 0) {
    jetty(tri, [s.jettyX, 0, s.jettyZ], (s.jettyYaw * tau) / 360, s.jetty, bed, light)
    if (s.skiff > 0) {
      // The painter hangs from the first pile to the stem of the boat.
      const [u, v] = skiffOffset(s)
      const pile: Point = [(0.79 - u) / s.skiff, 1.06 / s.skiff, -v / s.skiff]
      const line = Array.from({ length: 13 }, (_, i): Point => {
        const t = i / 12,
          [x, y, z] = along(pile, painterRing, t)
        return [x, y - 1.7 * t * (1 - t), z]
      })
      tube(
        moving(5.28125),
        line,
        line.map(() => 0.018 / s.skiff),
        rope + 0.4,
        6,
        [0, 1, 0],
      )
    }
  }
}
