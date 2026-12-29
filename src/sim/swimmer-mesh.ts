import { Vector3 as V } from 'three'
import type { DiverPose } from './diver'

const palette = [0xff492d, 0x11bec0, 0xffb321, 0x9956c6]
const skins = [0xc57950, 0x87482f, 0xe8a279, 0xa8603f]
const ink = 0x132635,
  ivory = 0xfff4cc
const side = new V(0, 0, 1)
type Ring = [along: number, depth: number, width: number, offset?: number, paint?: number]
const circles = new Map<number, number[]>()
function circle(n: number) {
  let cs = circles.get(n)
  if (!cs) {
    cs = Array.from({ length: 2 * n }, (_, i) =>
      i % 2 ? Math.sin((Math.PI * (i - 1)) / n) : Math.cos((Math.PI * i) / n),
    )
    circles.set(n, cs)
  }
  return cs
}

/** Swept asymmetric sections. Each triangle has a constant paint code, but the normals
 * follow the longitudinal taper. The study camera and the falls share this vertex stream. */
export class SwimmerMesh {
  data = new Float32Array(8 * 3 * 4608)
  count = 0
  private readonly rings = new Float32Array(2 * 6 * 32)
  private readonly along = new V()
  private readonly front = new V()
  private readonly across = new V()
  private slices = 10
  private shell(
    start: V,
    end: V,
    span: V,
    paint: number,
    profile: Ring[],
    n = this.slices,
    torso?: DiverPose,
  ) {
    const v = this.along.subVectors(end, start)
    const length = Math.max(0.00001, v.length())
    v.divideScalar(length)
    const f = this.front.crossVectors(v, span)
    if (f.lengthSq() < 0.00001) f.crossVectors(v, Math.abs(v.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0))
    f.normalize()
    const s = this.across.crossVectors(f, v)
    // Bend around the waist and twist the suit from the hips to the shoulder
    // girdle. Sweep a single surface so there is no seam at the ribs.
    const bow = torso?.waist.clone().sub(start.clone().lerp(end, 0.5))
    const origin = start.clone()
    const cross = span.clone()
    const r = this.rings,
      cs = circle(n)
    const need = (this.count + 6 * n * (profile.length - 1)) * 8
    if (need > this.data.length) {
      const next = new Float32Array(Math.max(need, this.data.length * 2))
      next.set(this.data)
      this.data = next
    }
    const data = this.data
    let pos = this.count * 8
    const emit = (j: number, color: number) => {
      for (let h = 0; h < 6; h++) data[pos++] = r[j + h]!
      data[pos++] = 32
      data[pos++] = color
    }
    for (let k = 0; k < profile.length; k++) {
      const [u, d, w, shift = 0, color = paint] = profile[k]!
      origin.lerpVectors(start, end, u)
      if (torso && bow) {
        origin.addScaledVector(bow, 4 * u * (1 - u))
        v.subVectors(end, start)
          .addScaledVector(bow, 4 - 8 * u)
          .normalize()
        cross.lerpVectors(torso.hips, span, Math.min(1, Math.max(0, u)))
        f.crossVectors(v, cross).normalize()
        s.crossVectors(f, v)
      }
      const a = profile[Math.max(0, k - 1)]!,
        b = profile[Math.min(profile.length - 1, k + 1)]!
      const ds = (b[0] - a[0]) * length
      const first = (k % 2) * n * 6,
        last = (1 - (k % 2)) * n * 6
      for (let i = 0; i < n; i++) {
        const cos = cs[2 * i]!,
          sin = cs[2 * i + 1]!,
          x = d * cos + shift,
          z = w * sin
        const nf = cos * w,
          ns = sin * d
        const ny = -(nf * (cos * (b[1] - a[1]) + (b[3] ?? 0) - (a[3] ?? 0)) + ns * sin * (b[2] - a[2])) / ds
        const inv = 1 / Math.sqrt(nf * nf + ns * ns + ny * ny)
        let j = first + i * 6
        r[j++] = origin.x + f.x * x + s.x * z
        r[j++] = origin.y + f.y * x + s.y * z
        r[j++] = origin.z + f.z * x + s.z * z
        r[j++] = (f.x * nf + s.x * ns + v.x * ny) * inv
        r[j++] = (f.y * nf + s.y * ns + v.y * ny) * inv
        r[j] = (f.z * nf + s.z * ns + v.z * ny) * inv
      }
      if (!k) continue
      for (let i = 0; i < n; i++) {
        const j = i * 6,
          h = ((i + 1) % n) * 6
        emit(last + j, color)
        emit(first + j, color)
        emit(first + h, color)
        emit(last + j, color)
        emit(first + h, color)
        emit(last + h, color)
      }
    }
    this.count = pos / 8
  }

  private oval(at: V, axis: V, span: V, d: number, h: number, w: number, paint: number, n = 8) {
    this.shell(
      at,
      at.clone().addScaledVector(axis, h),
      span,
      paint,
      [
        [-1, 0.001, 0.001],
        [-0.71, d * 0.71, w * 0.71],
        [0, d, w],
        [0.71, d * 0.71, w * 0.71],
        [1, 0.001, 0.001],
      ],
      n,
    )
  }

  build(p: DiverPose, suit = 0, detail = false) {
    this.count = 0
    this.slices = detail ? 16 : 8
    const skin = skins[suit]!,
      cloth = palette[suit]!
    const { pelvis, chest, neck, head, axis, face, shoulders } = p
    const lateral = face.clone().cross(axis).normalize()
    const point = (x: number, y: number, z: number) =>
      head.clone().addScaledVector(face, x).addScaledVector(axis, y).addScaledVector(lateral, z)
    // Raglan racing top with rib taper, contrast yoke, hip band and high collar.
    this.shell(
      pelvis,
      chest,
      shoulders,
      ink,
      [
        [-0.18, 0.048, 0.091, -0.015],
        [-0.09, 0.107, 0.151, -0.021],
        [0.035, 0.122, 0.164, -0.014],
        [0.135, 0.115, 0.159, -0.01],
        [0.168, 0.116, 0.157, -0.01, ivory],
        [0.21, 0.109, 0.15, -0.009, cloth],
        [0.34, 0.101, 0.139, 0, cloth],
        [0.51, 0.111, 0.153, 0.007, cloth],
        [0.69, 0.127, 0.18, 0.009, cloth],
        [0.806, 0.131, 0.196, 0.01, cloth],
        [0.849, 0.13, 0.2, 0.011, ivory],
        [0.888, 0.126, 0.206, 0.01, ink],
        [0.99, 0.106, 0.211, 0.0, cloth],
        [1.057, 0.082, 0.167, -0.005, cloth],
        [1.132, 0.071, 0.079, 0.002, cloth],
        [1.142, 0.069, 0.071, 0, ink],
      ],
      detail ? 28 : 12,
      p,
    )
    this.shell(chest, neck.clone().lerp(head, 0.62), lateral, skin, [
      [0.19, 0.066, 0.073],
      [0.56, 0.063, 0.06],
      [1, 0.067, 0.06],
    ])
    this.shell(
      head,
      head.clone().addScaledVector(axis, 0.124),
      lateral,
      skin,
      [
        [-1, 0.009, 0.013, 0.06],
        [-0.93, 0.046, 0.041, 0.047],
        [-0.76, 0.069, 0.058, 0.021],
        [-0.48, 0.086, 0.071, 0.003],
        [-0.22, 0.094, 0.078],
        [0.046, 0.098, 0.08, -0.003],
        [0.31, 0.094, 0.08, -0.005],
        [0.66, 0.077, 0.064, -0.011],
        [0.86, 0.045, 0.043, -0.01],
        [0.95, 0.001, 0.001, -0.014],
      ],
      detail ? 28 : 12,
    )
    // Silicone cap, lower edge behind the ears, goggle strap, bridge and nose.
    this.shell(
      head,
      head.clone().addScaledVector(axis, 0.13),
      lateral,
      cloth,
      [
        [0.06, 0.103, 0.082, -0.007],
        [0.14, 0.105, 0.084, -0.007, ink],
        [0.23, 0.105, 0.085, -0.007, ivory],
        [0.49, 0.098, 0.083, -0.008],
        [0.74, 0.08, 0.068, -0.01],
        [0.93, 0.046, 0.04, -0.01],
        [1.017, 0.001, 0.001, -0.01],
      ],
      detail ? 24 : 12,
    )
    this.shell(
      point(0.089, -0.049, 0),
      point(0.093, -0.005, 0),
      lateral,
      skin,
      [
        [-0.18, 0.003, 0.006, 0.005],
        [0.03, 0.022, 0.017, 0.005],
        [0.23, 0.026, 0.014, 0.005],
        [0.65, 0.017, 0.011, 0.002],
        [1, 0.012, 0.009],
      ],
      detail ? 14 : 6,
    )
    this.oval(point(0.097, -0.006, 0), axis, lateral, 0.01, 0.009, 0.027, ink)
    this.oval(point(-0.007, -0.003, 0), axis, lateral, 0.105, 0.012, 0.084, ink, detail ? 22 : 10)
    if (detail) {
      this.oval(point(0.079, -0.095, 0), axis, lateral, 0.018, 0.019, 0.032, skin)
      this.oval(point(0.093, -0.063, 0), axis, lateral, 0.006, 0.004, 0.024, 0x733727)
      this.oval(point(0.092, -0.07, 0), axis, lateral, 0.004, 0.003, 0.019, 0xbe684b)
    }

    for (const sign of [-1, 1]) {
      const { hip, knee, ankle, heel, toe, shoulder, elbow, wrist, hand, thumb } = sign === 1 ? p.near : p.far
      this.oval(point(0.088, -0.006, 0.038 * sign), axis, lateral, 0.019, 0.027, 0.037, ink, detail ? 16 : 8)
      this.oval(point(0.101, -0.006, 0.038 * sign), axis, lateral, 0.011, 0.018, 0.029, 0x247d8d)
      if (detail) {
        this.oval(point(0.08, -0.044, 0.016 * sign), axis, lateral, 0.022, 0.011, 0.009, skin)
        this.oval(point(0.098, -0.047, 0.015 * sign), axis, lateral, 0.005, 0.003, 0.004, 0x653324)
        this.oval(point(0.112, -0.001, 0.032 * sign), axis, lateral, 0.002, 0.003, 0.017, 0xacf3dc)
        this.oval(point(-0.014, -0.018, 0.076 * sign), axis, lateral, 0.016, 0.029, 0.011, skin)
        this.oval(point(-0.015, -0.017, 0.085 * sign), axis, lateral, 0.009, 0.02, 0.005, 0x8e4735)
        this.oval(point(-0.011, -0.021, 0.088 * sign), axis, lateral, 0.005, 0.011, 0.004, skin)
      }
      this.shell(hip, knee, side, ink, [
        [-0.18, 0.026, 0.044],
        [0, 0.102, 0.089, 0.017],
        [0.16, 0.111, 0.092, 0.006],
        [0.38, 0.102, 0.086, -0.004],
        [0.53, 0.091, 0.079, -0.006],
        [0.565, 0.09, 0.079, -0.006, cloth],
        [0.59, 0.086, 0.076, -0.006, ivory],
        [0.74, 0.075, 0.061, -0.011, skin],
        [0.89, 0.062, 0.054, -0.008, skin],
        [1, 0.057, 0.05, -0.004, skin],
        [1.08, 0.034, 0.039, 0, skin],
        [1.12, 0.002, 0.003, 0, skin],
      ])
      this.shell(knee, ankle, side, skin, [
        [-0.11, 0.01, 0.012],
        [-0.035, 0.052, 0.048],
        [0.11, 0.057, 0.049, 0.005],
        [0.28, 0.067, 0.056, 0.016],
        [0.4, 0.062, 0.052, 0.015],
        [0.59, 0.051, 0.042, 0.009],
        [0.8, 0.036, 0.031, 0.004],
        [0.94, 0.035, 0.032],
        [1.053, 0.037, 0.033],
        [1.1, 0.004, 0.005],
      ])
      this.shell(heel, toe, side, skin, [
        [-0.1, 0.002, 0.002],
        [-0.04, 0.031, 0.029],
        [0.1, 0.039, 0.034, -0.006],
        [0.32, 0.046, 0.039, -0.018],
        [0.52, 0.035, 0.041, -0.011],
        [0.78, 0.027, 0.05, -0.002],
        [0.96, 0.021, 0.044],
        [1.06, 0.004, 0.014],
      ])
      this.shell(shoulder, elbow, shoulders, skin, [
        [-0.24, 0.002, 0.002],
        [-0.15, 0.056, 0.048, 0, cloth],
        [0.013, 0.077, 0.068, 0, cloth],
        [0.19, 0.07, 0.066, 0, cloth],
        [0.31, 0.062, 0.059, 0, ink],
        [0.37, 0.059, 0.057, 0, ivory],
        [0.5, 0.06, 0.053, -0.005],
        [0.68, 0.055, 0.047],
        [0.84, 0.045, 0.04, 0.004],
        [1, 0.044, 0.038, 0.007],
        [1.118, 0.006, 0.009],
      ])
      this.shell(elbow, wrist, side, skin, [
        [-0.13, 0.004, 0.005],
        [0, 0.041, 0.038],
        [0.19, 0.049, 0.044],
        [0.34, 0.048, 0.043, -0.002],
        [0.68, 0.036, 0.033],
        [0.94, 0.028, 0.026],
        [1.06, 0.029, 0.024],
      ])
      const digit = hand.clone().sub(wrist).normalize()
      const breadth = wrist.clone().lerp(hand, 0.36).sub(thumb).normalize()
      const plane = breadth.clone().cross(digit).normalize()
      this.shell(wrist, hand, plane, skin, [
        [-0.06, 0.025, 0.021],
        [0.22, 0.038, 0.022],
        [0.46, 0.043, 0.016],
        [0.57, 0.039, 0.014],
        [detail ? 0.62 : 0.89, detail ? 0.024 : 0.032, 0.011],
        [detail ? 0.68 : 1, 0.006, 0.004],
      ])
      if (detail) {
        for (let j = 0; j < 4; j++) {
          const base = wrist
            .clone()
            .lerp(hand, 0.49)
            .addScaledVector(breadth, (j - 1.5) * 0.019)
          const tip = base
            .clone()
            .addScaledVector(digit, [0.071, 0.087, 0.09, 0.077][j]!)
            .addScaledVector(breadth, (j - 1.5) * 0.003)
          this.shell(
            base,
            tip,
            plane,
            skin,
            [
              [0, 0.011, 0.013],
              [0.54, 0.009, 0.009],
              [0.92, 0.008, 0.008],
              [1, 0.003, 0.004],
            ],
            6,
          )
        }
        this.oval(thumb, digit, plane, 0.014, 0.042, 0.014, skin)
        const foot = toe.clone().sub(heel).normalize()
        for (let j = 0; j < 5; j++) {
          this.oval(
            toe
              .clone()
              .addScaledVector(foot, 0.014 - j * 0.005)
              .addScaledVector(side, sign * (j - 2) * 0.018),
            foot,
            side,
            0.013,
            0.025 - j * 0.001,
            0.013 - j * 0.001,
            skin,
            6,
          )
        }
      }
    }
    return this
  }
}
