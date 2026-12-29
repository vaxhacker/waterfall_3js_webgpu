import { clamp, shade, tint } from '@waterfallsim/studio/scene/felis/coat'
import { headDirection, type Point } from '@waterfallsim/studio/scene/felis/pose'
import type { Plate, Vertex } from '@waterfallsim/studio/ui/felis/plate'
import { unit, type Skin } from '@waterfallsim/studio/ui/felis/skin'

const { abs, ceil, exp, floor, hypot, max, min, sin, sqrt } = Math
type Sample = Vertex & { width: number, opacity: number, tx: number, ty: number }

function strandSegment(plate: Plate, a: Sample, b: Sample) {
  const dx = b.x - a.x, dy = b.y - a.y, length = hypot(dx, dy)
  if (length < 1e-6) return
  const margin = 1 + .5 * max(a.width, b.width)
  const x0 = max(0, ceil(min(a.x, b.x) - margin)), x1 = min(plate.width - 1, floor(max(a.x, b.x) + margin))
  const y0 = max(0, ceil(min(a.y, b.y) - margin)), y1 = min(plate.height - 1, floor(max(a.y, b.y) + margin))
  if (x0 > x1 || y0 > y1) return
  for (let y = y0; y <= y1; ++y) for (let x = x0; x <= x1; ++x) {
    // Neighbours share the same cut across the shaft. Include each joint
    // only once so translucent segments never leave a bright bead.
    const u = x - a.x, v = y - a.y
    if (u * a.tx + v * a.ty < 0 || (x - b.x) * b.tx + (y - b.y) * b.ty >= 0) continue
    const t = clamp((u * dx + v * dy) / (length * length))
    const width = a.width + (b.width - a.width) * t
    const distance = abs(u * dy - v * dx) / length
    // Transfer the taper into coverage below a pixel. At macro scale the
    // shaft resolves into a rounded core with two slightly darker margins.
    const coverage = width < 1 ? width * (1 - distance) : clamp(.5 * (width + 1) - distance)
    if (coverage < .02) continue
    const edge = clamp((width - 1) * .5) * clamp(2 * distance / width) ** 2
    const color = shade(tint(a.c, b.c, t), 1 - .23 * edge)
    plate.dot(x, y, a.z + (b.z - a.z) * t, color, coverage * (a.opacity + (b.opacity - a.opacity) * t))
  }
}

export function drawWhisker(s: Skin, points: Point[], side: number, index: number, brow: boolean): void {
  const { plate, study } = s
  const { wet, light, coat } = study
  const last = points.length - 1
  if (last < 1) return
  // Bind thickness and root pigment to the follicle, independent of motion,
  // clipping and tessellation. A few hairs retain pigment farther up the shaft.
  const seed = index * 8.68 + side * 2.13 + (brow ? 12 : 0)
  const gauge = (brow ? .76 : 1) * (1 + .21 * sin(seed * 2.7))
  const scale = plate.scale * (plate.headFrame?.skull ?? 1)
  const diameter = (study.whiskers?.width ?? 1) * gauge * hypot(.026 * scale, .31 + .36 * clamp(scale / 13))
  const pigment = clamp(1.16 * sin(seed) - .4)
  const root = tint(0xe7cda9, coat.ink, .23 + .75 * pigment)
  const ivory = tint(0xfff2da, 0xf6fbff, .52 + .35 * sin(5 * seed))
  const samples: Sample[] = points.map((p, i) => {
    const t = i / last
    const a = points[max(0, i - 1)]!, b = points[min(last, i + 1)]!
    const frame = plate.headFrame
    const tangent = unit((b.x - a.x) * (frame?.faceDepth ?? 1), b.y - a.y, b.z - a.z)
    const d = frame ? headDirection(frame, tangent.x, tangent.y, tangent.z) : tangent
    // The coat's key light reflected by a cylinder. The highlight travels
    // along the arc as the tangent turns through the light/view half-plane.
    const key = .51 * d.x + .81 * d.y + .29 * d.z
    const diffuse = sqrt(max(0, 1 - key * key))
    const glint = exp(-(14 + 13 * wet) * (key + plate.worldFacing(d)) ** 2)
    const base = tint(root, ivory, clamp(t / (.08 + .19 * pigment)))
    const color = shade(tint(base, 0xffffff, glint * (.42 + .23 * wet)),
      (.62 + .55 * light) * (.83 + .17 * diffuse + .08 * glint - .055 * wet))
    const width = diameter * (1 - t) ** .62
    const opacity = .81 + .08 * sin(seed * 3.4) + .11 * glint
    return { ...plate.project(p, s.wire ? 0x82e1ce : color), width, opacity, tx: 0, ty: 0 }
  })
  for (let i = 0; i <= last; ++i) {
    const a = samples[max(0, i - 1)]!, b = samples[min(last, i + 1)]!
    samples[i]!.tx = b.x - a.x
    samples[i]!.ty = b.y - a.y
    if (i) strandSegment(plate, samples[i - 1]!, samples[i]!)
  }
}
