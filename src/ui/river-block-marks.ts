import { type Brush, clamp, mix, type Point } from '@waterfallsim/studio/ui/plate-brush'
import type { Block, Stop } from '@waterfallsim/studio/ui/river-block-map'

type Place = (point: Point) => Point
const paper = '#fff9e9'

/** White arrows on the current. They turn with a reversed river and rest with a still one. */
export function paintCurrent({ c, shape }: Brush, { reach, cutY, bedY, end, speed, narrow }: Block, place: Place, on: boolean) {
  if (on && Math.abs(speed) < .005) return
  const arrow = (points: Point[], width: number) => {
    // A bend too tight for an arrow goes without one.
    const [a, m, z] = [points[0], points[points.length >> 1], points[points.length - 1]] as [Point, Point, Point]
    const across = Math.hypot(z[0] - a[0], z[1] - a[1])
    if (across < 22 || Math.hypot(m[0] - (a[0] + z[0]) / 2, m[1] - (a[1] + z[1]) / 2) > across * .22) return
    const pts = on && speed < 0 ? [...points].reverse() : points
    const p = pts[pts.length - 1] as Point, q = pts[pts.length - 3] as Point, head = narrow ? 7 : 9
    const angle = Math.atan2(p[1] - q[1], p[0] - q[0]), dx = Math.cos(angle), dy = Math.sin(angle)
    const shaft = pts.slice(0, -2)
    while (shaft.length > 1) {
      const s = shaft[shaft.length - 1] as Point
      if (Math.hypot(p[0] - s[0], p[1] - s[1]) >= head) break
      shaft.pop()
    }
    shaft.push([p[0] - dx * head, p[1] - dy * head])
    const top: Point[] = [], bottom: Point[] = []
    for (const [i, a] of shaft.entries()) {
      const next = shaft[Math.min(i + 1, shaft.length - 1)] as Point, before = shaft[Math.max(i - 1, 0)] as Point
      const turn = Math.atan2(next[1] - before[1], next[0] - before[0]), v = width * (.24 + .92 * (i / (shaft.length - 1)) ** .68)
      top.push([a[0] - v * Math.sin(turn), a[1] + v * Math.cos(turn)])
      bottom.push([a[0] + v * Math.sin(turn), a[1] - v * Math.cos(turn)])
    }
    const X = p[0] - dx * head * 1.34, Y = p[1] - dy * head * 1.34, w = width * 3.25
    shape([...top, [X - dy * w, Y + dx * w], p, [X + dy * w, Y - dx * w], ...bottom.reverse()], '#fffef0', '#103d50', narrow ? .98 : 1.15)
  }
  c.globalAlpha = on ? 1 : .5
  const strength = clamp(.82 + .18 * Math.abs(speed || 4.32) / 4.32, .8, 1.19)
  for (const [from, to, across, width] of [[.41, .71, .52, 1.24], [1.145, 1.324, .46, 1.48], [1.426, 1.625, .54, 1.65],
    [1.664, 1.852, .28, 1.35], [2.25, 2.81, .59, 1.67], [2.97, 3.35, .42, 1.7], [3.48, 3.86, .58, 1.92]] as const) {
    if (narrow && from === 1.664) continue
    arrow(reach(from, mix(from, to, strength), across, 31).map(place), width * (narrow ? .79 : 1))
  }
  const start = mix(end, 406, .69), depth = bedY(368) - cutY(368)
  if (depth > 14) arrow(Array.from({ length: 25 }, (_, i) => {
    const x = mix(start, 393, i / 24)
    return place([x, cutY(x) + depth * .5])
  }), narrow ? 1.24 : 1.61)
  c.globalAlpha = 1
}

/** Leader lines from each printed measurement, and red dimension arrows at the stops. */
export function paintLeaders({ c, shape, line, segment }: Brush, { stops, cutY, bedY, tail, narrow }: Block, place: Place,
  label: (name: Stop) => DOMRect) {
  const nib = narrow ? .85 : 1
  const leader = (points: Point[]) => { line(points, '#fff9e9f2', nib + 1.6); line(points, '#392e23', nib) }
  const lead = (name: Stop, side: -1 | 0 | 1, bend: number) => {
    const box = label(name), point = place(stops[name]), middle = box.top + box.height * .5
    // A far stop on another line gets a straight slant, clear of the other leaders.
    const reach = Math.abs(point[0] - box.left - box.width / 2)
    const d = bend * (narrow ? .65 : 1) + (name === 'riverWidth' || name === 'meander' ? Math.max(0, reach - 200) : 0)
    if (!side) {
      const x = (box.left + box.right) / 2
      return leader([[x, box.top - 2], [point[0], box.top - 2 - d], point])
    }
    const x = side > 0 ? box.right : box.left
    leader([[x + side * 5, middle], [side > 0 ? Math.max(x + 11, point[0] - d) : Math.min(x - 11, point[0] + d), middle], point])
  }
  lead('riverLength', 1, 48)
  lead('meander', -1, 44)
  lead('riverWidth', 1, 54)
  lead('riverGrade', 1, 74)
  lead('riverDepth', 0, 14)
  const span = (a: Point, b: Point, both = true, dashed = false) => {
    const long = Math.hypot(a[0] - b[0], a[1] - b[1]), size = narrow ? .86 : 1, f = Math.min(7.3 * size, long * .36)
    c.save()
    c.translate(a[0], a[1])
    c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
    segment(0, 0, long, 0, paper, 3.45)
    if (dashed) c.setLineDash([3.5, 2])
    segment(0, 0, long, 0, '#772414', 1.55)
    c.setLineDash([])
    const head = (x: number, k: number) =>
      shape([[x, 0], [x + f * k, 3.5 * size], [x + f * .82 * k, 0], [x + f * k, -3.5 * size]], '#8f2a19', paper, .69)
    if (both) head(0, 1)
    head(long, -1)
    c.restore()
  }
  const at = (name: Stop) => place(stops[name]), arm = narrow ? 19 : 24
  const source = at('riverLength'), bend = at('meander'), near = at('riverWidth'), far = at('far'), depth = at('riverDepth')
  span([source[0], source[1] - arm], [source[0], source[1] + arm])
  span([bend[0] - arm, bend[1]], [bend[0] + arm, bend[1]])
  span([near[0] + 6, near[1]], [far[0] - 6, far[1]])
  span(place([stops.riverDepth[0], cutY(stops.riverDepth[0]) + 1]), [depth[0], depth[1] - 5])
  span(at('riverGrade'), place([tail, bedY(tail) + 3]), false, true)
}
