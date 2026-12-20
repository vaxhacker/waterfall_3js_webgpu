import type { Settings } from '../sim/settings'
import type { Finish, Point, Triangle } from './architecture'
import { headdress } from './mask-cast'

// The fractional parts are interpolated by the built material pass. They
// describe the occlusion inside an aperture or the depth of an inlay.
const bone = 220,
  eye = 222,
  ivory = 225,
  catchlight = 226
const tau = 2 * Math.PI
const bell = (u: number) => Math.exp(-u * u)
const bevel = (x: number, power: number) => Math.sign(x) * Math.abs(x) ** power
function smooth(low: number, high: number, value: number) {
  const u = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return u * u * (3 - 2 * u)
}

// Horizontal sections, from the underside of the palate to the crown.
// Shallow temples turn out again to form the zygomatic arches.
type Section = readonly [height: number, halfWidth: number, front: number, back: number]
const skull: Section[] = [
  [0.16, 0, -0.52, -0.52],
  [0.16, 1.26, 0.78, -1.41],
  [0.22, 1.45, 1.08, -1.69],
  [0.49, 1.57, 1.12, -1.96],
  [0.76, 1.92, 0.992, -2.17],
  [1.02, 2.21, 0.91, -2.32],
  [1.31, 2.23, 0.94, -2.51],
  [1.64, 2.02, 1.01, -2.65],
  [1.95, 1.99, 1.1, -2.72],
  [2.26, 2.09, 1.18, -2.74],
  [2.57, 2.23, 1.2, -2.65],
  [2.93, 2.31, 1.16, -2.53],
  [3.4, 2.19, 1.04, -2.27],
  [3.86, 1.84, 0.73, -1.81],
  [4.2, 1.23, 0.33, -1.36],
  [4.37, 0.56, -0.094, -0.87],
  [4.41, 0, -0.48, -0.48],
]
function section(t: number): Section {
  const f = t * (skull.length - 1)
  const i = Math.min(Math.floor(f), skull.length - 2)
  const u = f - i
  const p = skull[Math.max(0, i - 1)]!,
    a = skull[i]!,
    b = skull[i + 1]!,
    q = skull[Math.min(i + 2, skull.length - 1)]!
  function sample(k: 0 | 1 | 2 | 3) {
    const d = b[k] - a[k],
      left = (b[k] - p[k]) * 0.5,
      right = (q[k] - a[k]) * 0.5
    return a[k] + u * (left + u * (3 * d - 2 * left - right + u * (left + right - 2 * d)))
  }
  return [sample(0), sample(1), sample(2), sample(3)]
}

interface Vertex {
  p: Point
  n: Point
  finish: number
}

/** Join the two poles of a closed ring surface. Compute both tangents on
 * the displaced surface so a carved socket or a crooked fang casts and
 * receives light with the same silhouette in the pool and on the bank. */
function loft(
  tri: Triangle<Finish>,
  count: number,
  rows: number,
  ring: (t: number) => (u: number) => Vertex,
  face = false,
) {
  const angles = Array.from({ length: count }, (_, i) => {
    const a = (tau * i) / count
    return face ? a - 0.62 * Math.sin(a) : a
  })
  const points = Array.from({ length: rows + 1 }, (_, j) => {
    const sample = ring(j / rows)
    if (j > 0 && j < rows) return angles.map(sample)
    const pole = sample(0)
    pole.n[1] = j === 0 ? -1 : 1
    return Array<Vertex>(count).fill(pole)
  })
  for (let j = 1; j < rows; j++) {
    const row = points[j]!
    for (let i = 0; i < count; i++) {
      const v = row[i]!
      const a = row[(i + count - 1) % count]!.p,
        b = row[(i + 1) % count]!.p
      const c = points[j - 1]![i]!.p,
        d = points[j + 1]![i]!.p
      const x = b[0] - a[0],
        y = b[1] - a[1],
        z = b[2] - a[2]
      const dx = d[0] - c[0],
        dy = d[1] - c[1],
        dz = d[2] - c[2]
      const nx = y * dz - z * dy,
        ny = z * dx - x * dz,
        nz = x * dy - y * dx
      const norm = Math.sqrt(nx * nx + ny * ny + nz * nz)
      v.n[0] = nx / norm
      v.n[1] = ny / norm
      v.n[2] = nz / norm
    }
  }
  function facet(a: Vertex, b: Vertex, c: Vertex) {
    const finish: Finish =
      a.finish === b.finish && a.finish === c.finish ? a.finish : [a.finish, b.finish, c.finish]
    tri(a.p, b.p, c.p, 5.125, finish, a.n, b.n, c.n)
  }
  for (let j = 0; j < rows; j++) {
    const row = points[j]!,
      next = points[j + 1]!
    for (let i = 0; i < count; i++) {
      const right = (i + 1) % count
      if (j > 0) facet(row[i]!, row[right]!, next[i]!)
      if (j < rows - 1) facet(row[right]!, next[right]!, next[i]!)
    }
  }
}

export function gargoyle(s: Settings, tri: Triangle<Finish>, preview = false) {
  if (!s.maskScale) return
  const size = s.maskScale,
    width = s.maskWidth,
    odd = s.maskOdd,
    cheeks = s.maskCheeks - 0.45
  const stretch = 0.74 + 0.26 * s.maskCrane
  const armor = s.maskRegalia > 0 ? 1 : 0
  const teeth = Math.round(s.maskFangs)
  function point(x: number, y: number, z: number, finish: number = bone): Vertex {
    return {
      p: [s.maskX + size * width * x, s.maskY + size * stretch * y, s.maskZ + size * z],
      n: [0, 0, 0],
      finish,
    }
  }
  function orbit(side: number) {
    const scale = (s.maskEyes - 0.62 * Math.max(0, s.maskEyes - 1)) * (1 + 0.106 * odd * side)
    return {
      x: 1.04 + 0.05 * odd * side,
      y: 1.96 + 0.178 * odd * side,
      rx: 0.766 * scale,
      ry: 0.64 * scale,
    }
  }
  const left = orbit(-1),
    right = orbit(1)
  loft(
    tri,
    preview ? 72 : 136,
    preview ? 40 : 72,
    (t) => {
      const [v, w, front, back] = section(t)
      return (u) => {
        const radial = Math.cos(u)
        const x = Math.sin(u) * (w + 0.27 * cheeks * bell((v - 1.16) / 0.46) * smooth(0, 0.8, v))
        const y = v + Math.max(0, v - 2.67) * (s.maskCrane - 1) * 0.68 + odd * x * 0.05 * smooth(2.15, 3.8, v)
        const a = Math.abs(x)
        let z = (front + back + (front - back) * radial) * 0.5
        if (radial <= 0 || !t || t === 1) return point(x, y, z)
        const o = x < 0 ? left : right
        const dx = (a - o.x) / o.rx,
          dy = (v - o.y - 0.176 * (a - o.x)) / o.ry
        const rim = (Math.abs(dx - 0.085 * dy) ** 2.45 + Math.abs(dy) ** 2.45) ** (1 / 2.45)
        const arch = bell((v - o.y - 0.61 - 0.22 * (a - o.x)) / 0.212) * bell((a - 1.03) / 0.89)
        const cavity = 1 - smooth(0.48, 1.026, rim)
        const noseY = (v - 1.033) / 0.522
        const noseX = a / Math.max(0.11, 0.315 - 0.129 * noseY)
        const split = 0.54 * bell(a / 0.096) * (1 - smooth(-0.69, -0.21, noseY))
        const aperture = (noseX ** 2.18 + Math.abs(noseY - split) ** 2.6) ** 0.43
        const hollow = 1 - smooth(0.46, 1.06, aperture)
        // Leave the bridge, brows and malar ridge proud of the cut sockets.
        const bridge = 0.224 * bell(a / 0.34) * bell((v - 1.44) / 0.76)
        const cheek = bell((v - 1.09 - 0.17 * (a - 1.47)) / 0.309) * bell((a - 1.67) / 0.55)
        const gums = bell((v - 0.26) / 0.295) * (1 - smooth(1.26, 1.47, a))
        const brow = bell((a - 0.32 - 0.47 * (v - 2.64)) / 0.098) * bell((v - 2.78) / 0.34)
        const temple = bell((a - 1.78 + 0.37 * (v - 2.88)) / 0.17) * bell((v - 3.14) / 0.6)
        const maxilla = bell((a - 0.71 - 0.12 * Math.cos(5.7 * v)) / 0.13) * bell((v - 0.68) / 0.35)
        const suture =
          bell((x - 0.36 - 0.29 * (v - 3.4) + 0.065 * Math.sin(v * 18)) / 0.052) * smooth(3, 3.55, v)
        const groove = 0.08 * brow + 0.118 * temple + 0.064 * maxilla + 0.077 * suture
        const recess = Math.max(cavity, hollow)
        const sculpt = smooth(0, 0.51, radial) * smooth(0, 0.15, t) * (1 - smooth(0.78, 1, t))
        z +=
          sculpt *
          (0.32 * arch +
            0.139 * bell((rim - 1.09) / 0.173) -
            1.19 * cavity +
            bridge +
            0.088 * bell((aperture - 1.12) / 0.21) -
            0.71 * hollow +
            (0.44 + 0.19 * cheeks) * cheek -
            0.3 * bell((a - 1.44) / 0.25) * bell((v - 0.69) / 0.27) -
            groove +
            gums * (0.085 - 0.045 * Math.cos(Math.PI * ((teeth % 2) + (a * teeth) / 1.43))))
        return point(x, y, z, bone + sculpt * Math.max(recess, 3.1 * groove, 0.64 * suture))
      }
    },
    true,
  )

  for (const side of [-1, 1]) {
    // The back of each curved jaw enters the rock. Keep the front open
    // so water passes between the two branches even from a low camera.
    if (s.maskJaw > 0)
      loft(tri, preview ? 16 : 28, preview ? 14 : 26, (t) => {
        const y = 1.28 * t - 2.29 * s.maskJaw * (1 - t)
        const turn = bell((t - 0.18) / 0.24)
        const x = 1.96 - 0.24 * turn + 0.03 * t
        const w = (0.368 + 0.34 * turn + 0.074 * t + 0.074 * cheeks) * bevel(Math.sin(t * Math.PI), 0.31)
        return (u) => {
          const X = bevel(Math.sin(u), 0.79)
          const Z = bevel(Math.cos(u), 0.74)
          const depth = (1.62 + 0.36 * turn) * bevel(Math.sin(t * Math.PI), 0.33)
          const joint = bell((t - 0.49) / 0.28) * bell((X * side - 0.88 * t + 0.13) / 0.41)
          const z = -1.13 + depth * Z + 0.18 * t - 0.22 * joint - 0.84 * bell(t / 0.28)
          return point(
            side * x + w * X,
            y + 0.46 * w * turn * X * side,
            z,
            bone + 0.27 * joint + 0.46 * (1 - smooth(0, 0.38, t)),
          )
        }
      })
    if (s.maskPop <= 0.015) continue

    // Paint the iris and pupil directly on the eyeball. Even a strongly
    // divergent stare keeps its iris tangent to the enamel.
    const o = side < 0 ? left : right
    const rx = 0.93 * o.rx * Math.min(1, s.maskPop * 1.68),
      ry = (0.968 - 0.52 * armor) * rx,
      rz = (0.9 - 0.24 * armor) * rx
    const ex = o.x * side,
      z = 0.39 + 0.568 * s.maskPop
    const gx = side * s.maskLook * 0.364,
      gy = -0.18 - 0.059 * odd * side
    const lid = side * armor * 0.2 * rx
    loft(
      tri,
      preview ? 24 : 40,
      preview ? 14 : 28,
      (t) => {
        const v = Math.PI * (t - 0.5),
          Y = Math.sin(v),
          radius = Math.cos(v)
        return (u) => {
          const X = Math.sin(u) * radius,
            Z = Math.cos(u) * radius
          const distance = Math.hypot(X - gx, Y - gy)
          const pigment =
            (Z > 0 ? 2 * (1 - smooth(0.094, 0.587, distance)) : 0) - 0.38 * (1 - smooth(0, 0.42, Z))
          // Extend the back into the floor of the cavity at every stare.
          const depth = Z < 0 ? Math.max(rz, z + 0.48) : rz
          return point(ex + rx * X, o.y + ry * Y + lid * X, z + depth * Z, eye + pigment)
        }
      },
      true,
    )
    const x = gx - 0.105,
      y = gy + 0.138
    const glint = z + rz * Math.sqrt(1 - x * x - y * y)
    loft(
      tri,
      preview ? 8 : 12,
      preview ? 5 : 8,
      (t) => (u) =>
        point(
          ex + rx * (x + 0.073 * Math.sin(t * Math.PI) * Math.sin(u)),
          o.y + ry * (y - 0.08 * Math.cos(t * Math.PI)) + lid * x,
          glint + rz * 0.037 * Math.sin(t * Math.PI) * Math.cos(u),
          catchlight,
        ),
    )
  }
  headdress(s, tri, preview)

  for (let i = 0; i < teeth; i++) {
    const u = (2 * (i + 0.5)) / teeth - 1,
      a = Math.abs(u)
    const fang = bell((a - 0.62) / 0.104)
    const tilt = odd * Math.sin(i * 8.17)
    const length = s.maskBite * (0.602 + 0.328 * fang + 0.189 * tilt + 0.141 * bell(a / 0.19))
    const root = 0.174 + 0.097 * u * u,
      x = u * 1.42,
      // Follow the receding dental arch, especially at the last molars.
      z = 0.962 - 0.57 * u * u - 0.27 * u ** 6
    const width = Math.min(0.36, 1.33 / teeth)
    loft(tri, preview ? 10 : 16, preview ? 6 : 10, (t) => {
      const r = bevel(Math.sin(t * Math.PI), 0.268 + 0.16 * fang)
      const y = root - length + (length + 0.235) * t
      const w = width * r * (0.86 + 0.25 * t - 0.36 * fang * (1 - t))
      return (v) => {
        const X = bevel(Math.sin(v), 0.56)
        return point(
          x + w * X + width * (1 - t) * (0.38 * tilt - 0.32 * u),
          y + 0.036 * tilt * r * X,
          z + 0.174 * r * bevel(Math.cos(v), 0.63) - 0.61 * u * w * X + 0.08 * (1 - t),
          ivory + 0.44 * smooth(0.35, 0.95, t),
        )
      }
    })
  }
}
