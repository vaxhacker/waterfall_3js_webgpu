import { orbitScale } from '@waterfallsim/studio/scene/mask'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Triangle } from '@waterfallsim/studio/graphics/architecture'
import { loft, bell, bone, carving, smooth } from '@waterfallsim/studio/graphics/mask-loft'
import { jaw, ribs, teeth } from '@waterfallsim/studio/graphics/mask-bones'
import { headdress } from '@waterfallsim/studio/graphics/mask-cast'

// The fractional parts are interpolated by the built material pass. They
// describe the occlusion inside an aperture or the depth of an inlay.
const eye = 222,
  catchlight = 226

// Horizontal sections, from the underside of the palate to the crown.
// The face narrows under the separate cheek arches before the crown expands.
type Section = readonly [height: number, halfWidth: number, front: number, back: number]
const skull: Section[] = [
  [0.18, 0, -0.42, -0.42],
  [0.18, 1.14, 1.05, -1.03],
  [0.25, 1.31, 1.34, -1.26],
  [0.43, 1.35, 1.36, -1.52],
  [0.68, 1.33, 1.25, -1.91],
  [0.96, 1.53, 1.09, -2.33],
  [1.21, 1.86, 1.02, -2.71],
  [1.47, 1.93, 1.03, -2.96],
  [1.81, 1.83, 1.08, -3.12],
  [2.16, 1.93, 1.12, -3.25],
  [2.51, 2.05, 1.21, -3.29],
  [2.86, 2.12, 1.24, -3.22],
  [3.15, 2.2, 1.18, -3.12],
  [3.48, 2.23, 1.11, -2.99],
  [3.95, 2.06, 0.85, -2.67],
  [4.31, 1.69, 0.44, -2.29],
  [4.59, 1.16, -0.05, -1.81],
  [4.735, 0.53, -0.53, -1.28],
  [4.77, 0, -0.88, -0.88],
]
function section(t: number): Section {
  const f = t * (skull.length - 1)
  const i = Math.min(Math.floor(f), skull.length - 2)
  const u = f - i
  const p = skull[Math.max(0, i - 1)],
    a = skull[i],
    b = skull[i + 1],
    q = skull[Math.min(i + 2, skull.length - 1)]
  if (!p || !a || !b || !q) throw new RangeError('Height outside the skull profile')
  const sample = (k: 0 | 1 | 2 | 3) => {
    const d = b[k] - a[k],
      left = (b[k] - p[k]) * 0.5,
      right = (q[k] - a[k]) * 0.5
    return a[k] + u * (left + u * (3 * d - 2 * left - right + u * (left + right - 2 * d)))
  }
  return [sample(0), sample(1), sample(2), sample(3)]
}

/** The middle and the half axes of the eye socket on one side, before the carving is stretched. */
export function orbit(s: Settings, side: number) {
  const scale = orbitScale(s, side)
  return {
    x: 0.996 + 0.05 * s.maskOdd * side,
    y: 2.04 + 0.178 * s.maskOdd * side,
    rx: 0.743 * scale,
    ry: 0.668 * scale,
  }
}

export function gargoyle(s: Settings, tri: Triangle<Finish>, preview = false) {
  if (!s.maskScale) return
  const odd = s.maskOdd,
    cheeks = s.maskCheeks - 0.45
  const armor = s.maskRegalia > 0 ? 1 : 0
  const count = Math.round(s.maskFangs)
  const point = carving(s)
  const left = orbit(s, -1),
    right = orbit(s, 1)

  // A pear-shaped aperture cleaves the front below a projecting nasal
  // spine. Each orbit sits inside a broad, keyed shelf of bone. The top
  // of the shelf breaks at the supraorbital notch, above the inner rim.
  loft(
    tri,
    preview ? 94 : 176,
    preview ? 54 : 99,
    t => {
      const [v, w, front, back] = section(t)
      const mid = 0.5 * (front + back)
      const radius = w + 0.24 * cheeks * bell((v - 1.24) / 0.42) * smooth(0, 0.9, v)
      const slope = odd * 0.056 * smooth(2.67, 3.88, v)
      const level = v + Math.max(0, v - 2.67) * (s.maskCrane - 1) * 0.68
      const plate = smooth(0, 0.126, t) * (1 - smooth(0.814, 1, t))
      return u => {
        const radial = Math.cos(u)
        const x = Math.sin(u) * radius
        const a = Math.abs(x)
        let y = level + x * slope
        const base = mid + (front - mid) * radial
        if (!t || t === 1) return point(x, y, base)

        // Leave a real space behind the cheek arch. A low ridge turns
        // around the temple and meets the ear just behind the hinge.
        let lateral = x
        let shadow = 0
        if (a > 1.09 && base < 0.08 && v < 3.72) {
          const flank = smooth(1.09, 1.62, a) * (1 - smooth(-0.49, 0.08, base))
          const temporal = Math.hypot(
            (base + 0.919 + 0.219 * (v - 2.22)) / 1.118,
            (v - 2.087 + 0.106 * base) / 0.89,
          )
          const fossa = 1 - smooth(0.436, 1.136, temporal)
          const line = bell((temporal - 1.136) / 0.174) * smooth(1.49, 2.07, v)
          const meatus = Math.hypot((base + 2.093 + 0.27 * (v - 1.45)) / 0.167, (v - 1.45) / 0.205)
          const canal = 1 - smooth(0.237, 1.148, meatus)
          const rim = bell((meatus - 1.189) / 0.416)
          const mastoid = bell((v - 1.057) / 0.288) * bell((base + 2.242) / 0.267)
          lateral +=
            Math.sign(x) *
            flank *
            (0.103 * line - 0.36 * fossa + 0.086 * rim - 0.196 * canal + 0.189 * mastoid)
          y -= flank * 0.165 * mastoid
          shadow = flank * Math.max(0.23 * fossa, 0.509 * canal)
        }
        if (radial <= 0) return point(lateral, y, base, bone + shadow)
        const o = x < 0 ? left : right
        const dx = (a - o.x) / o.rx
        const dy = (v - o.y - 0.096 * (a - o.x)) / o.ry
        // Slant the inner wall, flatten the outer plane and tuck the
        // floor up at the temple. The cut turns back under the brow.
        const corner = dx - 0.094 * dy + 0.106 * dy * dy
        const rim = (Math.abs(corner) ** 2.42 + Math.abs(dy + 0.092 * dx * dx) ** 2.5) ** 0.406
        const orbitCut = (1 - smooth(0.58, 1.01, rim)) * (1 + 0.22 * bell(rim / 0.56))
        const vault = bell((rim - 1.098) / 0.171)
        const post = bell((a - 1.766) / 0.261) * bell((v - 1.902) / 0.733)
        const brow = bell((v - o.y - o.ry - 0.21 * (a - o.x)) / 0.216) * bell((a - 0.86) / 0.77)
        const notch = bell((a - 0.62) / 0.089) * bell((v - o.y - o.ry + 0.06) / 0.21)
        const nasal = (v - 1.14) / 0.55
        const side = a / Math.max(0.15, 0.331 - 0.157 * nasal)
        const split = 0.545 * bell(a / 0.082) * (1 - smooth(-0.69, -0.21, nasal))
        const aperture = (side ** 2.45 + Math.abs(nasal - split) ** 2.71) ** 0.395
        const hollow = 1 - smooth(0.59, 1.015, aperture)
        const bridge = bell(a / 0.305) * bell((v - 1.57) / 0.604)
        const tip = bell(a / 0.183) * bell((v - 1.7) / 0.226)
        const socket = bell((v - 1.22 - 0.21 * (a - 1.35)) / 0.295)
        const malar = socket * bell((a - 1.57) / 0.57)
        const foramen = bell((a - 0.878) / 0.088) * bell((v - o.y + o.ry + 0.267) / 0.091)
        const antrum = bell((a - 1.057 + 0.23 * (v - 0.93)) / 0.3) * bell((v - 0.82) / 0.33)
        const canine = bell((a - 0.68 - 0.09 * Math.sin(5.1 * v)) / 0.19) * bell((v - 0.65) / 0.406)
        const skin = bell((a - 0.475) / 0.46) * bell((v - 3.49) / 0.641)
        const furrow = bell((a - 0.184 - 0.32 * (v - 2.62)) / 0.105) * bell((v - 2.84) / 0.453)
        const temple = bell((a - 1.84 + 0.416 * (v - 2.77)) / 0.206) * bell((v - 3.14) / 0.74)
        const palate = bell((v - 0.27) / 0.329) * (1 - smooth(1.14, 1.36, a))
        const grooves = 0.138 * furrow + 0.192 * temple + 0.164 * notch + 0.214 * antrum + 0.221 * foramen
        // Flatten the facial plate before cutting into it. It turns sharply
        // back into the temporal fossa beneath the separate cheek arch.
        const mask = smooth(0.095, 0.63, radial) * plate
        const plane = Math.min(0.56, 0.224 * a * a) * (1 - smooth(2.52, 3.58, v))
        const texture = count
          ? Math.cos(Math.PI * ((count % 2) + count * 0.853 * Math.asin(Math.min(1, a / 1.402))))
          : 0
        const septum = bell(a / 0.064) * bell((v - 1.065) / 0.246)
        const recess = Math.max(orbitCut, hollow - 0.612 * septum)
        const orbitRelief = 0.864 * post + 0.171 * vault + 0.276 * brow - 1.286 * orbitCut
        const spine = 0.386 * bridge + 0.205 * tip + 0.414 * septum
        const nose = spine + 0.113 * bell((aperture - 1.07) / 0.164) - 1.116 * hollow
        const maxilla = (0.423 + 0.25 * cheeks) * malar + 0.135 * canine - 0.044 * palate * texture
        let z = base + mask * (plane + orbitRelief + 0.12 * skin + nose + maxilla - grooves)
        y += mask * palate * 0.028 * texture
        if (armor) z = Math.min(z, 1.34 - 0.19 * a)
        // Sockets taper towards the optic canals. The back of each
        // cavity turns inwards so the outer wall shows in profile.
        const convergence = 0.344 * Math.sign(x) * mask * orbitCut * smooth(0.719, 1.674, a)
        const cavity = mask * Math.min(1, Math.max(recess, 1.42 * grooves, 0.276 * palate * texture))
        return point(lateral - convergence, y, z, bone + Math.max(shadow, cavity))
      }
    },
    'face',
  )

  for (const side of [-1, 1]) {
    jaw(s, tri, point, side, preview)
    ribs(s, tri, point, side, preview)
    if (s.maskPop <= 0.015) continue

    // Paint the iris and pupil directly on the eyeball. Even a strongly
    // divergent stare keeps its iris tangent to the enamel.
    const o = side < 0 ? left : right
    const rx = 0.93 * o.rx * Math.min(1, s.maskPop * 1.68),
      ry = (0.968 - 0.52 * armor) * rx,
      rz = (0.9 - 0.24 * armor) * rx
    const ex = o.x * side,
      z = 0.44 + 0.568 * s.maskPop
    const gx = side * s.maskLook * 0.364,
      gy = -0.18 - 0.059 * odd * side
    const lid = side * armor * 0.2 * rx
    loft(
      tri,
      preview ? 24 : 40,
      preview ? 14 : 28,
      t => {
        const v = Math.PI * (t - 0.5),
          Y = Math.sin(v),
          radius = Math.cos(v)
        return u => {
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
      'face',
    )
    const x = gx - 0.105,
      y = gy + 0.138
    const glint = z + rz * Math.sqrt(1 - x * x - y * y)
    loft(
      tri,
      preview ? 8 : 12,
      preview ? 5 : 8,
      t => u =>
        point(
          ex + rx * (x + 0.073 * Math.sin(t * Math.PI) * Math.sin(u)),
          o.y + ry * (y - 0.08 * Math.cos(t * Math.PI)) + lid * x,
          glint + rz * 0.037 * Math.sin(t * Math.PI) * Math.cos(u),
          catchlight,
        ),
    )
  }
  headdress(s, tri, preview)

  teeth(s, tri, point, preview)
}
