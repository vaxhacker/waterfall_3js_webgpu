import type { Settings } from '../sim/settings'
import type { Point, Triangle } from './architecture'

const bone = 220,
  socket = 221,
  enamel = 222,
  iris = 223,
  pupil = 224,
  tooth = 225,
  highlight = 226,
  crease = 227
const tau = 2 * Math.PI
type Sculpted = [Point, Point]
/** Build the mask around a free opening, with a lighter preview mesh.
 * The taper is differential, so normals keep following crooked teeth. */
export function gargoyle(s: Settings, tri: Triangle, preview = false) {
  if (!s.maskScale) return
  const size = s.maskScale,
    w = s.maskWidth
  function form(center: Point, radii: Point, finish: number, tilt = 0, taper = 0, resolution = 1) {
    const n = Math.max(6, Math.round((preview ? 12 : 26) * resolution))
    const m = Math.max(5, Math.round(n * 0.72))
    const [x, y, z] = center,
      [a, b, c] = radii
    const co = Math.cos(tilt),
      si = Math.sin(tilt)
    const ring = (j: number): Sculpted[] => {
      const t = Math.PI * (j / m - 0.5),
        v = Math.sin(t),
        scale = 1 + taper * v
      const points: Sculpted[] = []
      for (let i = 0; i < n; i++) {
        const u = (tau * i) / n
        const h = Math.cos(u) * Math.cos(t),
          k = Math.sin(u) * Math.cos(t)
        const dx = a * h * scale,
          dy = b * v,
          dz = c * k * scale
        const nx = h / (a * scale),
          ny = (v - (taper * (1 - v * v)) / scale) / b,
          nz = k / (c * scale)
        const length = Math.hypot(nx, ny, nz)
        points.push([
          [
            s.maskX + size * (x + co * dx - si * dy),
            s.maskY + size * (y + si * dx + co * dy),
            s.maskZ + size * (z + dz),
          ],
          [(co * nx - si * ny) / length, (si * nx + co * ny) / length, nz / length],
        ])
      }
      return points
    }
    let row = ring(0)
    for (let j = 0; j < m; j++) {
      const next = ring(j + 1)
      for (let i = 0; i < n; i++) {
        const right = (i + 1) % n
        const [a, na] = row[i]!,
          [b, nb] = row[right]!,
          [c, nc] = next[i]!,
          [d, nd] = next[right]!
        if (j > 0) tri(a, c, b, 5.125, finish, na, nc, nb)
        if (j < m - 1) tri(b, c, d, 5.125, finish, nb, nc, nd)
      }
      row = next
    }
  }
  // Raised skull cap, arched maxilla, bridge and split nose.
  form([0, 1.89 * s.maskCrane + 0.32, -0.38], [2.62 * w, 2.15 * s.maskCrane, 1.46], bone, 0, -0.05, 1.37)
  form([0, 0.34, 0.49], [2.22 * w, 0.62, 0.78], bone)
  form([0, 1.22, 0.84], [0.32 * w, 0.89, 0.46], bone, -0.1 * s.maskOdd)
  for (const side of [-1, 1]) {
    const jaw = s.maskJaw
    const x = side * 2.22 * w
    form([x, 0.48, 0.08], [0.92 * s.maskCheeks + 0.19, 0.93, 0.98], bone, side * 0.34, -0.19)
    if (jaw > 0) {
      form([x, -1.33 * jaw, -0.26], [0.42, 1.84 * jaw, 0.69], bone, side * 0.098, 0.28)
      form([x * 0.94, -2.84 * jaw, 0.02], [0.6, 0.44 * jaw, 0.61], bone, side * 0.38)
    }
    const ex = side * 1.06 * w,
      ey = 1.71 + 0.21 * side * s.maskOdd,
      r = 0.78 * s.maskEyes * (1 + 0.149 * side * s.maskOdd)
    form([ex, ey, 0.88], [1.29 * r, 1.21 * r, 0.46], socket, side * 0.27)
    form([ex, ey + 0.77 * r, 0.96], [1.41 * r, 0.41 * r, 0.49], bone, side * (0.19 + 0.19 * s.maskOdd))
    form([ex, ey - 0.86 * r, 1.04], [1.03 * r, 0.17 * r, 0.16], bone, -side * 0.15)
    if (s.maskPop > 0.015) {
      const pop = Math.min(1, s.maskPop * 1.63)
      const z = 0.83 + 0.76 * s.maskPop
      form([ex, ey, z], [1.02 * r * pop, 0.99 * r * pop, 0.83 * r * pop], enamel)
      const px = ex + side * s.maskLook * r * 0.41,
        py = ey - r * (0.22 + 0.074 * s.maskOdd * side)
      const front = z + r * pop * (0.792 - 0.054 * s.maskLook * s.maskLook)
      form([px, py, front], [0.45 * r * pop, 0.48 * r * pop, 0.103 * r * pop], iris, 0, 0, 0.72)
      form(
        [px, py, front + 0.094 * r * pop],
        [0.263 * r * pop, 0.27 * r * pop, 0.071 * r * pop],
        pupil,
        0,
        0,
        0.72,
      )
      form(
        [px - 0.09 * r * pop, py + 0.124 * r * pop, front + 0.158 * r * pop],
        [0.066 * r * pop, 0.081 * r * pop, 0.024 * r * pop],
        highlight,
        0,
        0,
        0.52,
      )
    }
    form(
      [side * 0.215, 0.64, 1.34],
      [0.097 + 0.21 * s.maskPop, 0.18 + 0.21 * s.maskPop, 0.26 + s.maskPop * 0.16],
      bone,
      0.32 * side,
      0.08,
    )
    form([side * 0.17, 0.535, 1.624 + s.maskPop * 0.16], [0.113, 0.21, 0.094], crease, -0.38 * side, 0, 0.65)
    for (let j = 0; j < 4; j++) {
      form(
        [side * (1.93 * w + 0.16 * j), 0.34 + 0.058 * Math.cos(j), 0.96 - 0.036 * j],
        [0.047, 0.172 - 0.018 * j, 0.049],
        crease,
        -side * 0.34,
        0,
        0.46,
      )
    }
  }
  for (let i = 0; i < s.maskFangs; i++) {
    const u = ((i + 0.5) / s.maskFangs) * 2 - 1
    const h = s.maskBite * (0.53 + 0.18 * Math.sin(i * 1.89) * s.maskOdd + 0.164 * Math.abs(u))
    form(
      [u * 2.04 * w, 0.11 - h * 0.5, 0.86 - 0.31 * u * u],
      [(1.98 * w) / s.maskFangs, h * 0.76, 0.27],
      tooth,
      s.maskOdd * 0.22 * Math.sin(7.37 * i),
      0.35,
      0.69,
    )
  }
}
