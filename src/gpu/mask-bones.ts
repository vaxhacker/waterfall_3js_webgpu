import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'
import { add, cross, curve, unit, up } from '@waterfallsim/studio/graphics/machine-kit'
import {
  bell,
  bevel,
  bone,
  carving,
  loft,
  smooth,
  type Carving,
} from '@waterfallsim/studio/graphics/mask-loft'

const ivory = 225,
  rib = 232,
  tusk = 233
const { sin, cos, PI } = Math
const caninePosition = 0.442

/** A bent shaft with a wider joint and a shallow channel along each
 * side. The guide is transverse to the entire path. */
function shaft(
  tri: Triangle<Finish>,
  point: Carving,
  path: (t: number) => Point,
  guide: Point,
  radius: (t: number) => number,
  breadth: number,
  material: number,
  preview: boolean,
) {
  loft(
    tri,
    preview ? 10 : 18,
    preview ? 14 : 28,
    t => {
      const p = path(t)
      const tangent = unit(add(path(t + 0.002), path(t - 0.002), -1))
      const u = unit(cross(tangent, guide))
      const v = cross(u, tangent)
      const r = radius(t) * sin(PI * t) ** 0.24
      const depth = material === rib ? 0.743 + 0.119 * cos(6.3 * t) : 0.21 + 0.29 * cos(5 * t)
      const offset = 0.73 * depth + 0.176 * sin(11 * t)
      const branch = material === rib ? 0.62 * smooth(0, 0.24, t) * (1 - smooth(0.57, 0.88, t)) : 0
      return angle => {
        const x = bevel(sin(angle), 0.79)
        const y = bevel(cos(angle), 0.79)
        const flute =
          bell((y - depth) / 0.193) * bell((t - 0.49) / 0.43) + branch * bell((y + offset) / 0.183)
        const [a, b, c] = add(add(p, u, breadth * r * x * (1 - 0.23 * flute)), v, r * y)
        return point(a, b, c, material + 0.36 * flute + 0.089 * (1 - smooth(0, 0.21, t)))
      }
    },
    'shaft',
  )
}

export function jaw(s: Settings, tri: Triangle<Finish>, point: Carving, side: number, preview: boolean) {
  const cheeks = s.maskCheeks - 0.45
  // Sweep a bony bridge from the outer orbital rim back to the hinge.
  // The narrow middle stands clear of the temple in a three-quarter view.
  const root = 1.946 + 0.16 * cheeks
  const arch = curve(
    [side * 1.16, 1.19, 0.52],
    [side * (root + 0.32), 1.44, 0.884],
    [side * (root + 0.29), 1.049, -0.91],
    [side * 1.49, 1.29, -1.82],
  )
  shaft(
    tri,
    point,
    arch,
    up,
    t => 0.147 + 0.221 * bell((t - 0.109) / 0.197) + 0.106 * bell((t - 0.82) / 0.147) + 0.058 * cheeks,
    1.084,
    bone,
    preview,
  )

  if (!s.maskJaw) return
  // A split mandible. The ramus dives behind the arch. At the angle
  // the two arms swing forwards and curl in under the last molars.
  const length = s.maskJaw
  loft(tri, preview ? 20 : 40, preview ? 18 : 34, t => {
    const y = 1.365 * t - 2.19 * length * (1 - t)
    const turn = bell((t - 0.19) / 0.215)
    const x = 1.731 - 0.086 * turn + 0.213 * bell((t - 0.61) / 0.341)
    const taper = sin(PI * t) ** 0.32
    const w =
      (0.302 + 0.193 * turn + 0.038 * cos(t * 6) + 0.066 * bell((t - 0.82) / 0.112) + 0.059 * cheeks) * taper
    const depth = taper * (1.215 + 0.946 * turn + 0.064 * t)
    return u => {
      const X = bevel(sin(u), 0.79)
      const Z = bevel(cos(u), 0.69)
      const notch = bell((t - 0.61) / 0.24) * bell((Z - 0.47 * t + 0.17) / 0.46)
      const spur = bell((t - 0.244) / 0.132) * bell((Z - 0.742) / 0.183)
      const tangent = bell((Z + 0.45 - 0.461 * t) / 0.139) * bell((t - 0.63) / 0.249)
      const joint = bell((t - 0.782 - 0.073 * Z) / 0.044)
      const foramen = bell((t - 0.227) / 0.041) * bell((Z - 0.606) / 0.081) * smooth(0.21, 0.63, side * X)
      const z = -0.641 + depth * Z + 0.191 * turn - 0.332 * t
      return point(
        side * (x - 0.363 * turn * Z) +
          w * X * (1 - 0.38 * notch - 0.227 * spur + 0.183 * tangent - 0.114 * joint - 0.313 * foramen),
        y + length * (0.21 * turn * Z + 0.111 * turn * side * X + 0.109 * turn * Z * Z),
        z,
        bone +
          0.323 * notch +
          0.26 * spur +
          0.201 * joint +
          0.311 * foramen +
          0.231 * (1 - smooth(0, 0.21, t)),
      )
    }
  })

  // The broken front of the mandible exposes one hooked lower canine
  // and two grinding teeth behind it. The jaw rises at the back, so
  // each successive molar sits a little higher in its socket.
  if (!s.maskTusks) return
  const scale = Math.min(1, 1.19 * length) * s.maskTusks
  for (let i = 0; i < 3; ++i) {
    const canine = i === 0
    const z = 1.046 - 0.346 * i
    const x = 1.367 + i * 0.061
    const y = 0.264 - length * (1.524 - 0.036 * i)
    const height = 0.218 + scale * (canine ? 1.096 + 0.057 * s.maskOdd * side : 0.813 - 0.069 * i)
    loft(tri, preview ? 10 : 16, preview ? 8 : 14, t => {
      const r = sin(t * PI) ** (canine ? 0.503 : 0.226)
      const w = (canine ? 0.243 * (1 - 0.711 * t) : 0.132) * r
      const hook = scale * t * (canine ? 0.056 + 0.342 * t : 0.178)
      const bow = scale * t * (1 - 0.96 * t) * (canine ? 0.52 : 0.134)
      return u => {
        const X = bevel(sin(u), 0.73)
        const Z = bevel(cos(u), 0.764)
        const groove = bell((X + 0.083 * Z) / 0.26) * (canine ? 0.24 : 1)
        return point(
          side * (x - hook) + w * X,
          y + height * t - 0.071 * groove * t * r,
          z + 1.227 * w * Z * (1 - 0.18 * groove) + bow,
          tusk + Math.min(0.477, 0.431 * (1 - smooth(0.136, 0.568, t)) + 0.109 * groove),
        )
      }
    })
  }
}

export function ribs(s: Settings, tri: Triangle<Finish>, point: Carving, side: number, preview: boolean) {
  const count = Math.round(s.maskRibs)
  for (let i = 0; i < count; ++i) {
    const turn = 0.085 * s.maskOdd * side * cos(1.8 * i)
    const span = s.maskRibSpan * (1.91 + 1.01 * i + turn)
    const path = curve(
      [side * 1.47, 0.41 - 0.279 * i, -1.36],
      [side * (2.61 + span), 0.221 - 0.142 * i, 0.36 + 0.61 * i],
      [side * (2.34 + 0.63 * span), -2.73 - 0.79 * i + turn, 2.738 + 0.76 * i],
      [side * (1.24 + 0.53 * i), -3.06 - 0.91 * i, 0.86 + 0.21 * i],
    )
    shaft(
      tri,
      point,
      path,
      [0, 0, 1],
      t =>
        (0.172 +
          0.29 * (1 - t) ** 5 +
          0.085 * bell((t - 0.23) / 0.116) +
          0.059 * bell((t - 0.391) / 0.058) -
          0.032 * bell((t - 0.46) / 0.053) -
          0.081 * t ** 4) /
        (1 + 0.086 * i),
      1.32,
      rib,
      preview,
    )
  }
}

/** One of the upper teeth. Its surface runs from the tip at 0 up into the gum at 1, and once around. */
export function tooth(s: Settings, point: Carving, count: number, i: number) {
  // Follow a rounded dental arch. The central incisors present a
  // broad blade to the stream and the molars turn to face the banks.
  const u = (2 * i + 1) / count - 1
  const a = Math.abs(u)
  const tilt = s.maskOdd * sin(i * 8.17 + 0.52)
  const wear = s.maskOdd * cos(i * 3.713 - 0.32)
  const canine = bell((a - caninePosition) / 0.084)
  const incisor = bell(a / 0.228)
  const molar = smooth(0.51, 0.76, a)
  const premolar = bell((a - 0.62) / 0.114)
  const angle = u * 1.172
  const root = 0.182 + 0.019 * a * a
  const wearEdge = (0.114 * tilt - 0.131 * wear) / (1 + 0.52 * s.maskOdd ** 2)
  const length =
    s.maskBite *
    Math.max(0.17, 0.517 + 0.481 * canine + wearEdge + 0.169 * incisor - 0.126 * premolar - 0.082 * molar)
  const width = Math.min(0.32, (1.383 + 0.142 * incisor - 0.114 * canine) / count)
  const x = 1.402 * sin(angle)
  const z = 1.199 - 1.569 * (1 - cos(angle)) - 0.466 * a ** 6
  return (t: number) => {
    const r = sin(PI * t) ** (0.211 + 0.26 * canine + 0.056 * molar)
    const shoulder = bell((t - 0.63) / 0.156)
    const w = width * r * (1.013 + 0.113 * shoulder - (0.616 * canine + 0.125 * molar) * (1 - t))
    const depth = (0.181 + 0.048 * molar - 0.076 * incisor * (1 - t) ** 2) * r
    // Flatten the worn edge on a blade, keep the full taper of a fang.
    const seat = 0.5 - 0.5 * cos(PI * t)
    const row = seat + (t - seat) * (0.31 + 0.69 * canine)
    const y = root - length + (length + 0.332) * row
    const lean = width * (1 - t) * (0.481 * tilt + 0.191 * u + (0.31 * tilt + 0.096 * wear) * t)
    const twist = angle + (1 - t) * 0.157 * tilt
    const reach =
      s.maskBite *
      (1 - t) *
      (0.132 + 0.081 * tilt + 0.025 * wear + 0.112 * incisor + 0.404 * canine * (t - 0.223))
    return (v: number) => {
      const X = bevel(sin(v), 0.685)
      const Z = bevel(cos(v), 0.788)
      const split = bell((X + 0.113 * wear) / 0.279) * molar
      const chip = bell((X + 0.618 * wear) / 0.296) * Math.max(0, tilt)
      const ridge = bell((X - 0.279 + 0.046 * wear) / 0.151) * (1 - canine)
      const scar = bell((X + 0.51 * wear + 0.122 * sin(t * 16)) / 0.122) * bell((t - 0.123) / 0.22)
      const A = lean + w * X * (1 + 0.074 * wear * X - 0.112 * chip * bell(t / 0.22))
      const B = depth * Z * (1 - 0.113 * ridge - 0.069 * scar) + reach
      const line =
        0.423 * Math.abs(X) ** 6 + 0.127 * ridge * r + 0.39 * scar + 0.511 * smooth(0.417, 0.811, t)
      return point(
        x + A * cos(twist) + B * sin(twist),
        y + r * (0.058 * tilt * X + (0.098 * split + 0.115 * chip) * bell(t / 0.168)),
        z - A * sin(twist) + B * cos(twist),
        ivory + Math.min(0.477, line),
      )
    }
  }
}

export function teeth(s: Settings, tri: Triangle<Finish>, point: Carving, preview: boolean) {
  const count = Math.round(s.maskFangs)
  for (let i = 0; i < count; i++) {
    loft(tri, preview ? 12 : 24, preview ? 10 : 16, tooth(s, point, count, i))
  }
}

// Four possible outlets, at the tips of the canines and the adjacent
// incisors. The shader pairs a large bead with a smaller trailing drop.
// The fourth value is the higher of the pool surface and the riverbed.
const dry = new Array<number>(16).fill(0)
export function fangUniforms(s: Settings, terrain: Pick<Terrain, 'at'>) {
  const count = Math.round(s.maskFangs)
  if (!s.maskScale || !s.maskDrips || !count) return dry
  const point = carving(s)
  // Pick the tooth nearest each canine. On short rows leave room
  // for one neighbour towards the centre before mirroring the pair.
  const nearest = Math.floor(0.5 * (1 - caninePosition) * count)
  const outer = Math.min(nearest, Math.max(0, Math.floor(count / 2) - 2))
  const inner = Math.min(outer + 1, Math.floor((count - 1) / 2))
  const slots = [outer, count - 1 - inner, inner, count - 1 - outer]
  return slots.flatMap((i, slot) => {
    if (slots.indexOf(i) !== slot) return [0, 0, 0, 0]
    const [x, y, z] = tooth(s, point, count, i)(0)(0).p
    return [x, y, z, Math.max(0, terrain.at(x, z))]
  })
}
