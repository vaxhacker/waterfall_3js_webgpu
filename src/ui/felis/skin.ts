import { guide } from '@waterfallsim/studio/scene/felis/fibre'
import { clamp, pigment, shade, tint, type Coat } from '@waterfallsim/studio/scene/felis/coat'
import { headDirection, headNormal, point, shift, turn, type Point } from '@waterfallsim/studio/scene/felis/pose'
import type { Plate, Vertex } from '@waterfallsim/studio/ui/felis/plate'

const { cos, sin, abs, max, min, hypot } = Math
export const views = ['Coat', 'Clay', 'Rig', 'Wire', 'Depth', 'RGB bands'] as const
export type Whiskers = { length: number, spread: number, angle: number, bend: number, width: number }
export const naturalFan = (): Whiskers => ({ length: 1, spread: 1, angle: 0, bend: 1, width: 1 })
export interface Study {
  whiskers?: Whiskers
  coat: Coat
  view: (typeof views)[number]
  time: number
  wind: number
  length: number
  wet: number
  light: number
  claws: number
  close: number
  gaze: number
  eyes: number
  jaw?: number
  water?: number
}
export type Ring = [Point, number, number]
export type SkinPoint = { v: Vertex, p: Point, n: Point, color: number }
type Paint = number | ((u: number, a: number, p: Point) => number)
const comb = point(-1, -.38)
export function unit(x: number, y: number, z: number) {
  const d = hypot(x, y, z) || 1
  return point(x / d, y / d, z / d)
}
function cross(a: Point, b: Point) {
  return unit(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
}
function triangleArea(a: Point, b: Point, d: Point) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z
  const u = d.x - a.x, v = d.y - a.y, w = d.z - a.z
  return .5 * hypot(y * w - z * v, z * u - x * w, x * v - y * u)
}
// At high magnification a guard hair spans several samples. Keep its
// centre line sharp and blend in the softer edges behind it.
function shaftEdges(plate: Plate, a: Point, b: Point, color: number, opacity: number, width: number) {
  const x = b.y - a.y, y = a.x - b.x
  const spacing = 1 / max(.5, Math.sqrt(x * x + y * y))
  for (let i = 1; i < (width + 1) * .5; ++i) {
    const coverage = opacity * clamp((width + 1) * .5 - i) * .83
    const dx = x * spacing * i, dy = y * spacing * i
    plate.line(shift(a, dx, dy, -.06 * i), shift(b, dx, dy, -.06 * i), color, coverage)
    plate.line(shift(a, -dx, -dy, -.06 * i), shift(b, -dx, -dy, -.06 * i), color, coverage)
  }
}
export class Skin {
  private seed = 0
  // Finish opaque surfaces before partially covered fibres can claim depth.
  private readonly passes: (() => void)[] = []
  finish() { for (const pass of this.passes) pass() }
  readonly wire: boolean
  constructor(readonly plate: Plate, readonly study: Study) { this.wire = study.view === 'Wire' }
  color(p: Point) { return pigment(this.study.coat, p) }
  light(c: number, n: Point, v: Point) {
    const { view, light } = this.study
    if (view === 'Depth') return tint(0x183451, 0xffde86, clamp(.5 + v.z / (this.plate.scale * 42)))
    if (view === 'RGB bands') {
      const k = (c >> 16) * .25 + ((c >> 8) & 255) * .65 + (c & 255) * .1
      return k < 112 ? tint(0x23154c, 0x25c7c2, k / 112) : tint(0x25c7c2, 0xffbb59, (k - 112) / 143)
    }
    const frame = this.plate.headFrame
    const { x, y, z } = frame ? headNormal(frame, n) : n
    const key = max(0, x * .51 + y * .81 + z * .29)
    const rim = (1 - abs(this.plate.facing(n))) ** 3 * (.12 + .11 * y)
    if (view === 'Rig') {
      const fill = .74 + .26 * clamp(.46 + v.z / (this.plate.scale * 8))
      return shade(c, fill * (.62 + .42 * key + .12 * y + rim) * (.77 + .31 * light))
    }
    // Scattered light in the undercoat softens the transition into shadow,
    // especially on the lower ribs and the sides of the legs.
    if (view === 'Coat') return shade(c, (.78 + .062 * y + .31 * key + .77 * rim) * (.62 + .55 * light))
    return shade(view === 'Clay' ? 0xb5ab98 : c,
      (.6 + .11 * y + .46 * key + rim) * (.62 + .55 * light))
  }
  stroke(a: Point, b: Point, color: number, width = 1, alpha = 1) {
    this.plate.line(this.plate.project(a), this.plate.project(b), color, alpha, width)
  }
  // Parallel transport avoids sudden roll around a bent tail. Explicit axes
  // keep a face or chest cross-section stable when its centre shifts.
  loft(rings: Ring[], axis: 'x' | 'y' | 'path', paint: Paint, fur = 0, segments = 16, groom = comb) {
    const plate = this.plate
    let last: SkinPoint[] | undefined
    let depth = point(0, 0, 1)
    for (let i = 0; i < rings.length; ++i) {
      const [o, r, w] = rings[i]!, u = i / (rings.length - 1)
      const [a, ar] = rings[max(0, i - 1)]!, [b, br] = rings[min(rings.length - 1, i + 1)]!
      const tangent = unit(b.x - a.x, b.y - a.y, b.z - a.z)
      const up = axis === 'path' ? cross(depth, tangent) : axis === 'x' ? point(0, 1) : point(1, 0)
      if (axis === 'path') depth = cross(tangent, up)
      const slope = (ar - br) / max(.01, hypot(b.x - a.x, b.y - a.y, b.z - a.z))
      const row: SkinPoint[] = []
      for (let j = 0; j < segments; ++j) {
        const theta = turn * j / segments, h = cos(theta), k = sin(theta)
        const p = shift(o, up.x * h * r + depth.x * k * w, up.y * h * r + depth.y * k * w,
          up.z * h * r + depth.z * k * w)
        const n = unit(up.x * h + depth.x * k + tangent.x * slope,
          up.y * h + depth.y * k + tangent.y * slope, up.z * h + depth.z * k + tangent.z * slope)
        const v = plate.project(p)
        const raw = typeof paint === 'number' ? paint : paint(u, theta, p)
        v.c = this.light(raw, n, v)
        row.push({ p, n, v, color: v.c })
      }
      if (last) for (let j = 0; j < segments; ++j) {
        const next = (j + 1) % segments
        const a = last[j]!, b = row[j]!, c = row[next]!, d = last[next]!
        this.patch(a, b, c, d, axis === 'path' ? tangent : groom, fur)
      }
      last = row
    }
  }
  patch(a: SkinPoint, b: SkinPoint, c: SkinPoint, d: SkinPoint, direction: Point, fur: number, patchId?: number) {
    const plate = this.plate
    const seed = patchId ?? (fur ? ++this.seed : 0)
    if (this.wire) {
      plate.line(a.v, b.v, 0x82e1ce, .7)
      plate.line(b.v, c.v, 0x82e1ce, .7)
      return
    }
    plate.triangle(a.v, b.v, d.v)
    plate.triangle(c.v, b.v, d.v)
    if (!fur || this.study.view !== 'Coat' || this.study.length <= 0) return
    if (plate.facing(a.n) < -.52 && plate.facing(c.n) < -.52) return
    if (patchId !== undefined && !plate.headFrame) {
      // Sweep over the shoulder, then fan down into the longer chest and belly hair.
      const flank = clamp((fur - .29) * 1.9)
      const ruff = clamp((a.p.x - 7) * .12) * flank
      const skirt = clamp(-a.n.y * 1.4) * clamp((fur - .29) * 3)
      const curl = .21 * sin(.52 * a.p.x - .65 * a.p.y + .3 * abs(a.p.z))
      const thigh = clamp((-a.p.x - 6) * .14) * clamp((21 - a.p.y) * .16) * flank
      direction = shift(direction, .35 * ruff + .4 * thigh, curl * flank - .39 * ruff - .4 * skirt - .38 * thigh,
        a.n.z * (.45 * ruff + .22 * flank))
      fur *= 1 + .19 * ruff + .35 * skirt + .18 * thigh
    }
    // Bound the whole patch plus the longest guard, including the head transform.
    const edge = 1 + 3.6 * fur * this.study.length * plate.scale * (plate.headFrame?.skull ?? 1)
    if (max(a.v.x, b.v.x, c.v.x, d.v.x) < -edge || min(a.v.x, b.v.x, c.v.x, d.v.x) > plate.width + edge ||
      max(a.v.y, b.v.y, c.v.y, d.v.y) < -edge || min(a.v.y, b.v.y, c.v.y, d.v.y) > plate.height + edge) return
    this.passes.push(() => this.fibres(a, b, c, d, direction, fur, seed))
  }
  private fibres(a: SkinPoint, b: SkinPoint, c: SkinPoint, d: SkinPoint, groom: Point, size: number, seed: number) {
    const plate = this.plate, { time, length, wet, wind } = this.study
    const first = triangleArea(a.p, b.p, d.p), area = first + triangleArea(c.p, b.p, d.p)
    if (area < 1e-8) return
    const split = first / area, scale = plate.scale * (plate.headFrame?.skull ?? 1)
    const detail = clamp((scale - 9) / 42)
    // A short muzzle hair covers fewer samples than a long flank hair. Add
    // roots as the camera approaches until their combined length fills the crop.
    const density = scale * (1 + detail * (1.42 / max(.14, size * length) - 1))
    const cap = plate.width < 540 ? 150 : 720
    const count = min(cap, max(1, area * density))
    // Adjacent loft patches have consecutive IDs. Decorrelate their first roots.
    seed = Math.imul(seed ^ (seed >>> 16), 0x7feb352d)
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const light = guide(time, a.p.x, a.p.z, size * length, wet, wind)
    const heavy = guide(time, a.p.x, a.p.z, size * length * 2.3, wet, wind)
    const spread = min(.48, .19 * size / Math.sqrt(area))
    const gather = (.24 + .61 * wet) * min(1, length)
    const body = !plate.headFrame && size > .24
    const tabby = body && this.study.coat.pattern === 'Mackerel'
    const pale = tabby ? shade(tint(this.study.coat.base, 0xfff3da, .47), .62 + .55 * this.study.light) : 0
    let centerU = rand(), centerV = rand(), lean = 0, tone = 0, tuft = 0
    let anchor = a.p
    for (let i = 0; i < count; ++i) {
      // A progressive low-discrepancy sequence fills gaps without reseeding
      // existing tufts when zoom adds more roots. Keep one central guide.
      const central = i % 3 === 0
      if (central) {
        centerU = (centerU + .754877666) % 1
        centerV = (centerV + .569840291) % 1
        lean = (rand() - .5) * (.22 + .1 * length)
        tone = (rand() - .5) * (body ? .37 : .31)
        tuft = rand()
      }
      const u = central ? centerU : 1 - abs(1 - abs(centerU + spread * (2 * rand() - 1)))
      const v = central ? centerV : 1 - abs(1 - abs(centerV + spread * (2 * rand() - 1)))
      const kind = rand(), guard = kind > .93, awn = !guard && kind > .81
      const len = (guard ? 2.6 : awn ? 1.78 : 1.23) * size * length * (.64 + .26 * tuft + .22 * rand())
      // Sample both triangles by area, meeting continuously along b–d.
      // A tapered ring can collapse one triangle almost to a point.
      const near = u < split, l = near ? a : c
      const along = Math.sqrt(near ? u / split : (1 - u) / (1 - split))
      const wb = along * (1 - v), wd = along * v, wl = 1 - along
      const root = point(l.p.x * wl + b.p.x * wb + d.p.x * wd, l.p.y * wl + b.p.y * wb + d.p.y * wd,
        l.p.z * wl + b.p.z * wb + d.p.z * wd)
      if (central) anchor = root
      const r = { x: l.v.x * wl + b.v.x * wb + d.v.x * wd, y: l.v.y * wl + b.v.y * wb + d.v.y * wd,
        z: l.v.z * wl + b.v.z * wb + d.v.z * wd + .22 }
      const scatter = lean + (rand() - .5) * (.21 - .18 * wet)
      const gloss = rand()
      const lift = (.16 + .11 * tuft + .09 * rand() + .065 * length) * (1 - .72 * wet)
      // Draw all random values before clipping. Panning past a follicle
      // must not change the positions or brightness of its neighbours.
      const margin = 1 + len * scale * 1.22
      if (root.y < .065 || r.x < -margin || r.y < -margin ||
          r.x > plate.width + margin || r.y > plate.height + margin) continue
      const n = unit(l.n.x * wl + b.n.x * wb + d.n.x * wd, l.n.y * wl + b.n.y * wb + d.n.y * wd,
        l.n.z * wl + b.n.z * wb + d.n.z * wd)
      const dot = groom.x * n.x + groom.y * n.y + groom.z * n.z
      const t = unit(groom.x - dot * n.x, groom.y - dot * n.y, groom.z - dot * n.z)
      // The normal and tangent are orthonormal, so their cross is already unit length.
      const side = point(n.y * t.z - n.z * t.y, n.z * t.x - n.x * t.z, n.x * t.y - n.y * t.x)
      // Pull a wet bundle together across the lay. Sliding along the lay
      // would shorten some shafts and stretch others as the bundle closes.
      const offset = side.x * (anchor.x - root.x) + side.y * (anchor.y - root.y) + side.z * (anchor.z - root.z)
      const fan = scatter + min(.32, max(-.32, offset * gather / len))
      const compliance = clamp(len * .84)
      const gust = (light + (heavy - light) * (guard ? 1 : awn ? .55 : .22 * tuft)) * compliance
      const fall = (.13 + .21 * wet) * compliance + .12 * max(0, len - 1)
      let dx = .91 * t.x + lift * n.x + fan * side.x - .42 * gust
      let dy = .91 * t.y + lift * n.y + fan * side.y - fall + .18 * gust
      let dz = .91 * t.z + lift * n.z + fan * side.z + .3 * gust
      // A tip can be pressed flat but cannot blow back through its root.
      const push = max(0, .15 * lift - dx * n.x - dy * n.y - dz * n.z)
      dx += push * n.x
      dy += push * n.y
      dz += push * n.z
      const reach = len * .97 / max(.01, Math.sqrt(dx * dx + dy * dy + dz * dz))
      const end = shift(root, reach * dx, max(.05 - root.y, reach * dy), reach * dz)
      const base = tint(l.color, tint(b.color, d.color, v), along)
      const ticking = tabby ? clamp((tone - .066) * 4) * clamp(((pale >> 16) - (base >> 16)) / 86) : 0
      const hair = ticking ? tint(base, pale, ticking * .4) : base
      const value = .98 + (.42 + .11 * detail) * (gloss - .5) + tone
      let color = shade(hair, value * (1 - wet * .22))
      const tip = plate.project(end)
      // Broad cylindrical reflection on the outer hairs. The key and the
      // camera are in world space even when a cheek turns with the skull.
      if (guard || awn) {
        const axis = plate.headFrame ? headDirection(plate.headFrame, dx * plate.headFrame.faceDepth, dy, dz) : point(dx, dy, dz)
        const key = axis.x * .51 + axis.y * .81 + axis.z * .29
        const half = (key * reach + (tip.z - r.z) / scale) / len
        const shine = clamp(1 - abs(half) * (1.66 + 1.1 * wet))
        color = tint(color, 0xfff1dd, shine * shine * (.06 + .13 * wet) * this.study.light)
      }
      const pixels = scale * len
      const opacity = ((guard ? .77 : awn ? .63 : .54) + .15 * detail) * min(1, count - i)
      // On the indexed plate, a two-pixel hair is a single coverage sample
      // along its length. Repeated endpoints would leave bright pinpricks.
      if (pixels < 2.5) {
        plate.line(r, tip, color, opacity * .68 * clamp(pixels))
        continue
      }
      const bow = .49 * lean
      const bend = plate.project(shift(root, len * (.47 * t.x + .81 * lift * n.x + bow * side.x),
        max(.05 - root.y, len * (.47 * t.y + .81 * lift * n.y + bow * side.y)),
        len * (.47 * t.z + .81 * lift * n.z + bow * side.z)))
      const steps = pixels > 53 ? 6 : pixels > 17 ? 4 : 2
      // Only the down has fine crimp. Fade it in as individual bends resolve.
      const crimp = guard || awn ? 0 : clamp((pixels - 17) / 27) * (gloss - .5) * (1 - wet)
      const wave = crimp ? plate.project(shift(root, side.x * len, side.y * len, side.z * len)) : r
      const width = min(5, scale * (guard ? .0055 : awn ? .0035 : .0015))
      let last = r
      for (let k = 1; k <= steps; ++k) {
        const f = k / steps, g = 1 - f
        const ripple = .26 * crimp * f * g * (1 - 2 * f)
        const next = { x: g * g * r.x + 2 * f * g * bend.x + f * f * tip.x + ripple * (wave.x - r.x),
          y: g * g * r.y + 2 * f * g * bend.y + f * f * tip.y + ripple * (wave.y - r.y),
          z: g * g * r.z + 2 * f * g * bend.z + f * f * tip.z + ripple * (wave.z - r.z) }
        // Awn swells just below the tip. Guard hairs carry a brighter
        // subterminal band, subdued when it occupies less than a few pixels.
        const band = guard ? 1 + clamp(pixels / 12) * (1.62 * f * g - .22) : .86 + .23 * f
        const taper = awn ? .75 + 1.23 * f * g - .47 * f : 1 - .66 * f * f
        const segment = shade(color, band)
        plate.line(last, next, segment, opacity * taper)
        if (width * taper > 1) shaftEdges(plate, last, next, segment, opacity, width * taper)
        last = next
      }
    }
  }
  oval(o: Point, rx: number, ry: number, rz: number, color: Paint, fur = 0, seg = 14, groom = comb) {
    const list: Ring[] = []
    const steps = max(6, Math.round(seg * .5))
    for (let i = 0; i <= steps; ++i) {
      const a = Math.PI * i / steps
      list.push([shift(o, -rx * cos(a), 0), ry * sin(a), rz * sin(a)])
    }
    this.loft(list, 'x', color, fur, seg, groom)
  }
}
