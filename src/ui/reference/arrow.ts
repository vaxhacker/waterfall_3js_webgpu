import { fade, shadow, shape, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'

/** Points along a smooth curve through the given ones. */
export function smoothLine(points: readonly Point[], each = 12): Point[] {
  const out: Point[] = []
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))]!
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < each; k++) {
      const t = k / each
      const mix = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)
      out.push([mix(0), mix(1)])
    }
  }
  out.push(at(points.length - 1))
  return out
}

/** A thick shaded arrow that swells toward its head and casts a shadow, the
 * way printed plates of the time showed movement. */
export function arrow(c: Ink, points: readonly Point[], width: number, light: string, dark: string, alpha = 1) {
  const path = points.length > 24 ? points : smoothLine(points)
  const total = path.length - 1
  if (total < 2) return
  const left: Point[] = []
  const right: Point[] = []
  const [ex, ey] = path[total]!
  // Stop the shaft where the head begins.
  let cut = total
  while (cut > 1 && Math.hypot(path[cut]![0] - ex, path[cut]![1] - ey) < width * 1.5) cut--
  for (let i = 0; i <= cut; i++) {
    const a = path[Math.max(0, i - 1)]!
    const b = path[Math.min(total, i + 1)]!
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const half = (width / 2) * (0.35 + 0.65 * (i / cut))
    const [nx, ny] = [(-(b[1] - a[1]) / length) * half, ((b[0] - a[0]) / length) * half]
    left.push([path[i]![0] + nx, path[i]![1] + ny])
    right.unshift([path[i]![0] - nx, path[i]![1] - ny])
  }
  const [bx, by] = path[cut]!
  const length = Math.hypot(ex - bx, ey - by) || 1
  const [nx, ny] = [(-(ey - by) / length) * width * 1.15, ((ex - bx) / length) * width * 1.15]
  const outline = shape([...left, [bx + nx, by + ny], [ex, ey], [bx - nx, by - ny], ...right])
  const [sx, sy] = path[0]!
  c.save()
  c.globalAlpha = alpha
  shadow(c, outline, '#0008', 5, 2, 3)
  c.fillStyle = fade(c, [sx, sy], [ex, ey], [[0, light], [1, dark]])
  c.fill(outline)
  c.lineWidth = 1
  c.lineJoin = 'round'
  c.strokeStyle = '#ffffff9e'
  c.stroke(outline)
  c.restore()
}
