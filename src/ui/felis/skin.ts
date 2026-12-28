import { guide } from '../../sim/felis/fibre'
import { clamp, pigment, shade, tint, type Coat } from '../../sim/felis/coat'
import { headDirection, point, shift, turn, type Point } from '../../sim/felis/pose'
import type { Plate, Vertex } from './plate'

const { cos, sin, abs, max, min, hypot } = Math
export const views = ['Coat', 'Clay', 'Rig', 'Wire', 'Depth', 'RGB bands'] as const
export interface Study {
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
    const { x, y, z } = frame ? headDirection(frame, n.x, n.y, n.z) : n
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
    const scale = plate.scale, edge = 5 * scale
    if (a.v.x < -edge || a.v.x > plate.width + edge || a.v.y < -edge || a.v.y > plate.height + edge ||
        plate.facing(a.n) < -.52) return
    const area = hypot(a.p.x - b.p.x, a.p.y - b.p.y, a.p.z - b.p.z) *
      hypot(a.p.x - d.p.x, a.p.y - d.p.y, a.p.z - d.p.z)
    if (patchId !== undefined) {
      // Sweep over the shoulder, then fan down into the longer chest and belly hair.
      const flank = clamp((fur - .29) * 1.9)
      const ruff = clamp((a.p.x - 7) * .12) * flank
      const skirt = clamp(-a.n.y * 1.4) * clamp((fur - .29) * 3)
      const curl = .21 * sin(.52 * a.p.x - .65 * a.p.y + .3 * abs(a.p.z))
      direction = shift(direction, .35 * ruff, curl * flank - .39 * ruff - .4 * skirt,
        a.n.z * (.45 * ruff + .22 * flank))
      fur *= 1 + .19 * ruff + .35 * skirt
    }
    this.passes.push(() => this.fibres(a, b, c, d, direction, fur, area, seed))
  }
  private fibres(a: SkinPoint, b: SkinPoint, c: SkinPoint, d: SkinPoint, groom: Point, size: number, area: number, seed: number) {
    const plate = this.plate, { time, length, wet, wind } = this.study
    const cap = plate.width < 540 ? 105 : 340
    const count = min(cap, Math.ceil(area * min(cap, plate.scale ** 1.35 * .44)))
    // The random sequence is local to each patch, independent of visibility.
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const light = guide(time, a.p.x, a.p.z, size * length, wet, wind)
    const heavy = guide(time, a.p.x, a.p.z, size * length * 2.3, wet, wind)
    // Three nearby follicles share a lean and a shade. Mirror offsets at the
    // patch boundary so the roots remain evenly distributed right to the edge.
    const spread = min(.55, .21 * size / max(.01, Math.sqrt(area)))
    const gather = (.29 + .59 * wet) * min(1, length)
    const fall = length * .17 + .3 * wet
    const body = !plate.headFrame && size > .24
    const tabby = body && this.study.coat.pattern === 'Mackerel'
    const pale = tabby ? shade(tint(this.study.coat.base, 0xfff3da, .47), .62 + .55 * this.study.light) : 0
    let centerU = 0, centerV = 0, lean = 0, tone = 0
    for (let i = 0; i < count; ++i) {
      if (i % 3 === 0) {
        centerU = rand()
        centerV = rand()
        lean = (rand() - .5) * .34
        tone = (rand() - .5) * (body ? .46 : .27)
      }
      const u = 1 - abs(1 - abs(centerU + spread * (2 * rand() - 1)))
      const v = 1 - abs(1 - abs(centerV + spread * (2 * rand() - 1)))
      const kind = rand(), guard = kind > .93
      const gust = guard ? heavy : light
      const len = (guard ? 2.6 : kind > .81 ? 1.78 : 1.23) * size * length * (.65 + .47 * rand())
      const near = u + v <= 1
      const l = near ? a : c, wb = near ? u : 1 - v, wd = near ? v : 1 - u, wl = 1 - wb - wd
      const root = point(l.p.x * wl + b.p.x * wb + d.p.x * wd, l.p.y * wl + b.p.y * wb + d.p.y * wd,
        l.p.z * wl + b.p.z * wb + d.p.z * wd)
      const r = plate.project(root)
      r.z += .32
      const scatter = lean + (rand() - .5) * (.29 - .24 * wet)
      const gloss = rand()
      const lift = (.19 + .17 * rand() + .26 * lean) * (1 - .7 * wet)
      // Draw all random values before clipping. Panning past a follicle
      // must not change the positions or brightness of its neighbours.
      const margin = len * plate.scale * 1.67
      if (root.y < .56 || r.x < -margin || r.y < -margin ||
          r.x > plate.width + margin || r.y > plate.height + margin) continue
      const n = unit(l.n.x * wl + b.n.x * wb + d.n.x * wd, l.n.y * wl + b.n.y * wb + d.n.y * wd,
        l.n.z * wl + b.n.z * wb + d.n.z * wd)
      const dot = groom.x * n.x + groom.y * n.y + groom.z * n.z
      const t = unit(groom.x - dot * n.x, groom.y - dot * n.y, groom.z - dot * n.z)
      // The normal and tangent are orthonormal, so their cross is already unit length.
      const side = point(n.y * t.z - n.z * t.y, n.z * t.x - n.x * t.z, n.x * t.y - n.y * t.x)
      const du = (centerU - u) * gather, dv = (centerV - v) * gather
      const end = shift(root,
        len * (.91 * t.x + lift * n.x + scatter * side.x - .42 * gust) + du * (b.p.x - a.p.x) + dv * (d.p.x - a.p.x),
        len * (.91 * t.y + lift * n.y + scatter * side.y - fall + .18 * gust) + du * (b.p.y - a.p.y) + dv * (d.p.y - a.p.y),
        len * (.91 * t.z + lift * n.z + scatter * side.z + .3 * gust) + du * (b.p.z - a.p.z) + dv * (d.p.z - a.p.z))
      if (end.y < .07) continue
      const base = tint(tint(a.color, b.color, u), tint(d.color, c.color, u), v)
      // Pale hairs break up the dark bars in small tufts. Let the effect
      // fade where the underlying coat is already bright.
      const ticking = tabby ? clamp((tone - .06) * 4) * clamp(((pale >> 16) - (base >> 16)) / 86) : 0
      const hair = ticking ? tint(base, pale, ticking * .66) : base
      const color = shade(hair, (.75 + .48 * gloss + tone) * (1 - wet * .22))
      const tip = plate.project(end)
      const bow = .42 * lean
      const bend = plate.project(shift(root, len * (.47 * t.x + lift * n.x + bow * side.x),
        len * (.47 * t.y + lift * n.y + bow * side.y), len * (.47 * t.z + lift * n.z + bow * side.z)))
      const steps = plate.scale * len > 21 && plate.width >= 540 ? 4 : 2
      let last = r
      for (let k = 1; k <= steps; ++k) {
        const f = k / steps, g = 1 - f
        const next = { x: g * g * r.x + 2 * f * g * bend.x + f * f * tip.x,
          y: g * g * r.y + 2 * f * g * bend.y + f * f * tip.y,
          z: g * g * r.z + 2 * f * g * bend.z + f * f * tip.z, c: color }
        // A paler band below the dark tip of the longer guard hairs.
        const band = guard ? .78 + 1.74 * g * f : .91 + .21 * f
        plate.line(last, next, shade(color, band), (guard ? .69 : .56) * (1 - .59 * f))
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
