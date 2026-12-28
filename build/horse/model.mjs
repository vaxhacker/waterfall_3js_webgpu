import { seeded } from './grain.mjs'
import * as MuzzleStudy from './muzzle.mjs'
/* Horse rig. Control points below are in the half-resolution plate
   with Y down. Mesh and joints leave the builder as XYZ metres, +Y up. */
const pi = Math.PI,
  rad = pi / 180,
  unit = 330,
  water = 524,
  floor = 631
const V = (x, y, z) => [(x - 500) / unit, (floor - y) / unit, z / unit]
const sub = (a, b) => a.map((x, i) => x - b[i])
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
const norm = a => {
  const r = Math.hypot(...a) || 1
  return a.map(x => x / r)
}
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x))
function curve(keys, j, t) {
  const a = keys[Math.max(0, j - 1)],
    b = keys[j],
    c = keys[j + 1],
    d = keys[Math.min(keys.length - 1, j + 2)]
  return b.map(
    (v, i) =>
      v + 0.5 * t * (c[i] - a[i] + t * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + t * (3 * (v - c[i]) + d[i] - a[i]))),
  )
}
const ease = x => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x))
function phase(t) {
  return ease((t - 0.65) / 2.6) - ease((t - 4.95) / 2.55)
}
// Cubic spline controls from the measured sections. All measurements used
// the same original photographs. Independent of the live camera and zoom.
// Rows are axial shift, dorsal shift, profile radius change at 50 units,
// half-width change at 50 units and small lateral bend, in rig coordinates.
const fits = {
  stand: [
    [-3.005, -3.107, -3.224, -3.326, -3.256, -2.851, -2.045, -0.848, 0.656, 2.361, 4.219, 6.233, 8.325],
    [6.508, 3.846, 0.44, -4.251, -8.844, -12.31, -10.665, -7.022, -5.226, -4.877, -5.058, -4.693, -3.696],
    [0.217, -1.2, -3.025, -6.289, -11.841, -16.148, -17.0, -17.0, -12.705, -9.661, -10.581, -13.632, -16.049],
    [-0.537, 2.366, 6.437, 11.986, 16.69, 14.774, 8.492, 3.495, 1.116, 0.153, -0.456, -0.648, -0.167],
    [-0.085, -0.128, -0.146, -0.084, 0.012, 0.171, 0.017, -0.187, -0.162, -0.024, 0.171, 0.401, 0.674],
  ],
  graze: [
    [-0.194, -0.157, -0.104, -0.008, 0.186, 0.653, 1.502, 2.594, 3.664, 4.531, 5.234, 5.843, 6.388],
    [-5.222, -3.195, -0.587, 3.427, 9.561, 16.244, 20.244, 21.0, 21.0, 21.0, 21.0, 18.741, 12.207],
    [-2.756, -3.377, -3.966, -4.234, -3.662, -3.063, -1.885, -0.196, -0.663, -4.775, -8.878, -10.826, -11.63],
    [0.022, -0.523, -1.249, -2.14, -2.67, -2.245, -1.129, 0.106, 0.153, -1.488, -2.442, -2.154, -1.621],
    [-0.085, -0.167, -0.24, -0.205, 0.114, 0.554, 0.62, 0.633, 0.639, 0.639, 0.796, 0.515, -0.101],
  ],
  front: [
    [-0.955, -1.061, -1.202, -1.365, -1.428, -1.297, -1.103, -0.952, -0.982, -1.374, -2.008, -2.693, -3.394],
    [1.208, 0.774, 0.217, -0.267, 0.022, 1.006, 2.1, 3.262, 4.13, 3.829, 2.511, 0.559, -1.614],
    [-0.719, -1.033, -1.38, -1.671, -1.696, -1.627, -1.656, -1.872, -2.261, -2.757, -3.363, -4.069, -4.85],
    [1.155, -0.971, -3.629, -5.055, -3.164, -0.635, 2.428, 6.927, 8.201, 1.285, -7.485, -10.03, -9.484],
    [3.975, 3.134, 1.555, -0.213, 0.283, 1.09, 0.006, -1.859, -2.92, -3.766, -4.67, -5.246, -5.403],
  ],
  side: [
    [-0.007, -0.051, -0.113, -0.219, -0.427, -0.845, -1.539, -2.572, -4.106, -5.928, -7.913, -9.762, -11.127],
    [-2.528, -3.528, -4.568, -5.519, -5.507, -3.365, 1.799, 6.024, 5.887, 6.797, 13.153, 17.685, 18.854],
    [2.382, 1.259, -0.349, -3.133, -4.876, -0.319, 4.1, 6.291, 4.2, 1.847, 1.781, -2.247, -9.134],
    [-0.003, 0.514, 1.194, 2.004, 2.423, 1.875, 0.998, 0.305, -0.08, -0.149, 0.095, 0.262, 0.391],
    [0.011, -0.002, -0.025, -0.073, -0.126, -0.137, -0.054, 0.002, -0.05, -0.04, 0.208, 0.376, 0.338],
  ],
  rear: [
    [-3142e-3, -3.17, -3.182, -3.125, -2.886, -2.263, -1.269, -0.104, 1.078, 2.176, 3.138, 4.028, 4.834],
    [-7.934, -8.367, -8.487, -7.53, -4.401, -0.157, 1.899, 3.67, 4.924, 5.596, 6.706, 6.841, 5.335],
    [-1.188, -2.702, -4.548, -6.947, -9.728, -10.077, -5.822, -1.716, -0.846, -3.151, -6.978, -7.674, -6.915],
    [-0.0, 0.037, 0.087, 0.146, 0.177, 0.125, 0.069, 0.028, -0.002, -0.021, -0.015, 0.061, 0.156],
    [0.009, 0.013, 0.014, 0.001, -0.041, -0.077, -0.047, -0.019, 0.003, 0.021, 0.015, 0.028, 0.073],
  ],
  snow: [
    [-3.392, -3.44, -3.477, -3.45, -3.265, -2.879, -2.329, -1.755, -1.357, -1.254, -1.365, -1.585, -1.876],
    [-3.556, -3.916, -4.165, -4.051, -3.247, -1.501, 1.074, 3.791, 5.582, 5.931, 5.185, 3.816, 2.18],
    [-3.237, -4.554, -5.997, -7.396, -8.158, -7.555, -6.299, -5.158, -4.405, -4.1, -4.227, -4.715, -5.388],
    [-4.731, -4.649, -4.254, -3.299, -0.966, -0.845, 1.074, 5.189, 4.979, -1.317, -7.7, -8.371, -6.655],
    [-3.923, -4.524, -4.946, -5.015, -4.885, -4.278, -3.587, -3.403, -3.98, -4.958, -5.548, -5.111, -4.143],
  ],
}
function section(rows, u, v, z) {
  const t = clamp((u + 55) / 16, 0, 12),
    i = Math.floor(t),
    f = t - i,
    a = 1 - f
  const w = [
    (a * a * a) / 6,
    (4 - 6 * f * f + 3 * f * f * f) / 6,
    (4 - 6 * a * a + 3 * a * a * a) / 6,
    (f * f * f) / 6,
  ]
  function field(r) {
    const q = rows[r]
    let h = 0
    for (let j = 0; j < 4; j++) h += w[j] * q[clamp(i + j - 1, 0, 12)]
    return h
  }
  return [u + field(0), v * (1 + 0.02 * field(2)) + field(1), z * (1 + 0.02 * field(3)) + field(4)]
}
function build(config = {}) {
  const { t = 4, detail = 1, pts, slim = 0, legs = [0, 0, 0, 0], head, tail = 0.95 } = config
  const strands = []
  const { fit } = config,
    stand = fit === 'stand',
    grazing = fit === 'graze',
    frontal = fit === 'front' || fit === 'snow' || fit === 'blaze',
    sideView = fit === 'side'
  // Rest-shape changes precede the 3D camera so depth, skin and joints move together.
  const fore = fit === 'front',
    snow = fit === 'snow',
    feetStudy = fit === 'hoof',
    rear = fit === 'rear'
  const portrait = fore || snow,
    refined = portrait || grazing || stand || sideView || rear
  const conform = ([x, y, z]) => {
    if (feetStudy || fore) {
      const h = ease((y - 276) / 185),
        sign = Math.sign(z),
        rearLeg = x < 450
      if (feetStudy) {
        z += h * sign * (rearLeg ? -46 : 1.4)
        if (!rearLeg)
          z += h * sign * (-6 * ease((y - 480) / 70) - 2 * ease((y - 560) / 38) + 7 * ease((y - 600) / 26))
        else x += h * (z > 0 ? 16 : -39)
      } else {
        z += h * (rearLeg ? 1 - 23 * sign : sign * (-17 + 7 * ease((y - 490) / 100)))
        if (y < 381) z *= 1 + 0.1 * ease((y - 96) / 120) * ease((381 - y) / 75)
      }
    }
    if (rear) {
      const h = ease((y - 230) / 235)
      const fore = ease((x - 390) / 260)
      x -= 39 + 87 * fore
      x += h * mix(z > 0 ? 40 : -9, 14, fore)
      z *= mix(1.16, 1 - 0.42 * h, fore)
      y += fore * 18 * (1 - h) - 32 * ease((y - 240) / 140) * (1 - ease((y - 380) / 110))
    }
    if (stand) {
      const shoulder = ease((x - 342) / 336),
        lower = ease((y - 250) / 205)
      x -= shoulder * (58 + 38 * ease((x - 680) / 123) + 25 * lower)
      x -= (1 - shoulder) * (75 + 18 * lower) + shoulder * 24 * lower
      y += 25 * (1 - shoulder) * (1 - lower)
      y += 16 * shoulder * (1 - ease((y - 120) / 70))
      y += 17 * ease((y - 190) / 119) * (1 - ease((y - 330) / 74)) * (1 - shoulder)
      y += 8 * ease((y - 290) / 57) * (1 - ease((y - 390) / 53)) * shoulder
      y += 11 * ease((y - 280) / 64) * (1 - ease((y - 360) / 80)) * shoulder
    }
    if (grazing) {
      x -= 25 * ease((x - 355) / 330)
      y += 19 * ease((y - 230) / 121) * (1 - ease((y - 376) / 70))
      z *= 1 + 0.12 * (1 - ease((y - 290) / 115))
    }
    if (frontal) {
      const h = ease((y - 276) / 110)
      z *= 1 - (snow ? 0.27 : fore ? 0.04 : 0.07) * (1 - h)
      if (fit === 'front') z += Math.sign(z) * 5 * h
    }
    return [x, y, z]
  }
  let limb = -1,
    deform = null
  const shift = config.shift ?? 0
  function torso(x, y, z) {
    const tuck = slim * ease((y - 156) / 210)
    return [
      x + shift * ease((647 - x) / 350),
      y - 32 * tuck + slim * 8 * ease((185 - y) / 85),
      z * (1 - 0.15 * slim),
    ]
  }
  function strand(kind, pts, r, col) {
    strands.push({ kind, p: pts.map(v => V(...v)), r, col })
  }

  const dip = phase(t),
    up = 1 - dip
  const surfaces = [],
    joints = {},
    bones = [],
    feet = []
  const at = (name, x, y, z = 0) => (joints[name] = V(x, y, z))
  function loft(name, keys, col, n = 18, count = 3, warp = null, tx = null) {
    // Each circular section stores x,y,z, silhouette radius, depth radius and tangent degrees.
    const rings = [],
      verts = [],
      sides = Math.max(5, Math.round(n * detail)),
      steps = Math.max(2, Math.round(count * detail))
    for (let j = 0; j < keys.length - 1; j++)
      for (let k = 0; k < steps + (j === keys.length - 2); k++) {
        const [x, y, z, r, depth, angle] = curve(keys, j, k / steps)
        const a = angle * rad,
          row = []
        for (let i = 0; i < sides; i++) {
          const u = (i * 2 * pi) / sides,
            b = Math.cos(u) * Math.max(0.1, r)
          let p = [x - Math.sin(a) * b, y + Math.cos(a) * b, z + Math.sin(u) * Math.max(0.1, depth)]
          if (warp) p = warp(p, u, j + k / steps)
          let uv = p
          if (name === 'neck') uv = [(j + k / steps) * 73 + 630, 220 + b, Math.sin(u) * depth]
          if (tx) p = tx(...p)
          if (deform) p = deform(...p, name, y, x)
          if (name === 'barrel') p = torso(...p)
          if (stand && limb >= 2) {
            const f = Math.exp(-(((y - 324) / 74) ** 2))
            p[0] += f * (14 - 0.39 * b)
          }
          if (stand && limb < 2 && limb >= 0 && y > 290) {
            const f = ease((y - 290) / 61) * (1 - ease((y - 396) / 52))
            p[0] += f * 4
          }
          if (feetStudy && limb >= 0) {
            const sign = limb % 2 ? -1 : 1,
              back = limb >= 2
            const f = ease((y - 431) / 81)
            const root = sign * 64
            const depthFactor = back ? 0.78 : 1 + 0.28 * f + 0.12 * Math.exp(-(((y - 562) / 26) ** 2))
            p[2] = root + (p[2] - root) * depthFactor
            if (!back) {
              p[2] += sign * (6 * ease((y - 580) / 52) - 5 * Math.exp(-(((y - 552) / 23) ** 2)))
              if (name === 'coronet') {
                p[1] += 0.65
                p[2] = root + (p[2] - root) * 1.035
                p[0] += 1.3
              }
              if (name === 'hoof') {
                const spread = ease((y - 598) / 27)
                p[0] += 2.5 * spread
                // The outer quarter flares below the coronet, then rolls under
                // the toe. The inside edge turns under a little sooner.
                const outer = ease(((p[2] - root) * sign + 15) / 30)
                const roll = ease((y - 615) / 15)
                p[2] +=
                  sign *
                  mix(
                    0.35 + roll * 1.25 + 3 * ease((y - 626) / 5),
                    -2 + 3 * ease((y - 597) / 14) - 3.5 * roll,
                    outer,
                  )
                p[2] += -sign * 3.68 * spread + (p[2] - root) * 0.062 * spread
              }
            }
          }
          if (fit && (limb !== -1 || name === 'barrel')) p = conform(p)
          row.push(verts.length)
          verts.push({ p: V(...p), uv, c: typeof col === 'function' ? col(p) : col })
        }
        rings.push(row)
      }
    const faces = []
    for (let k = 0; k < rings.length; k++)
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides,
          prev = rings[Math.max(0, k - 1)],
          next = rings[Math.min(k + 1, rings.length - 1)],
          row = rings[k]
        const p = verts[row[i]]
        const along = sub(verts[next[i]].p, verts[prev[i]].p)
        const around = sub(verts[row[j]].p, verts[row[(i + sides - 1) % sides]].p)
        p.n = norm(cross(along, around))
        if (k < rings.length - 1) faces.push([row[i], row[j], next[i]], [row[j], next[j], next[i]])
      }
    for (const r of [rings[0], rings[rings.length - 1]])
      for (let i = 1; i < sides - 1; i++) faces.push([r[0], r[i], r[i + 1]])
    surfaces.push({ verts, faces, name, limb })
  }
  function bead(name, x, y, z, rx, ry, rz, color, tx = null, angle = 0) {
    const pts = []
    for (let i = 0; i < 9; i++) {
      const t = (i / 8 - 0.5) * pi,
        k = Math.sin(t) * rx
      pts.push([
        x + k * Math.cos(angle * rad),
        y + k * Math.sin(angle * rad),
        z,
        Math.cos(t) * ry,
        Math.cos(t) * rz,
        angle,
      ])
    }
    loft(name, pts, color, 12, 1, null, tx)
  }
  const coat = ([x, y]) => {
    const dark = ease((y - 315) / 170),
      shade =
        1 -
        0.28 * dark +
        0.1 * Math.cos((x - 340) / 62) +
        0.07 * Math.sin(y / 35) +
        0.035 * Math.sin(x / 15 + y / 24)
    return [166 * shade + 10, 105 * shade + 8, 63 * shade + 4]
  }
  const sheen = [85, 56, 38],
    black = [43, 32, 30],
    foot = [66, 56, 49]
  const legColor = p => {
    const v = ease((p[1] - 305) / 110),
      c = coat(p)
    return c.map((a, i) => mix(a, black[i] + 12, v))
  }
  // Broad rib section, slight hollow behind the shoulder and tuck in front of the stifle.
  loft(
    'barrel',
    [
      [198, 203, 0, 2, 3, 0],
      [209, 204, 0, 65, 56, 0],
      [252, 211, 0, 100, 96, 0],
      [324, 202, 0, 106, 108, 0],
      [398, 226, 0, 117, 112, 0],
      [502, 253, 0, 123, 116, 0],
      [558, 251, 0, 123, 120, 0],
      [626, 237, 0, 131, 109, 0],
      [688, 230, 0, 130, 97, 0],
      [738, 233, 0, 119, 83, 0],
      [780, 242, 0, 80, 67, 0],
      [795, 248, 0, 4, 4, 0],
    ],
    coat,
    32,
    4,
    (p, u, i) => {
      const [x, y, z] = p
      const flank = 1 - 0.085 * Math.exp(-(((x - 395) / 47) ** 2 + ((y - 280) / 88) ** 2))
      return [x, y + 4 * Math.sin(u) ** 2 * Math.sin(i), z * (1 - 0.09 * Math.cos(u)) * flank]
    },
  )
  for (const [name, x, y] of [
    ['Dock', 211, 145],
    ['Croup', 324, 96],
    ['Back', 516, 130],
    ['Withers', 688, 100],
    ['Belly', 502, 376],
  ])
    at(name, ...conform(torso(x, y, 0)))
  bones.push(['Dock', 'Croup', 'Back', 'Withers'])
  for (const side of [-1, 1]) {
    const prefix = side === 1 ? 'Near ' : 'Far ',
      z = side * 64,
      dx = side === 1 ? 0 : 62
    const H = (y, f = 1) => dx * ease((y - 240) / 180) * f
    const fx = side === 1 ? 0 : 19
    const mapLeg = hind => {
      const near = side === 1

      const leg = (hind ? 2 : 0) + (near ? 0 : 1),
        j = 3 * leg
      const base = hind ? 250 + dx : 679 + fx,
        manual = legs[leg]
      const ini = hind ? 234 + dx : 660 + fx,
        ankle = hind ? 222 + dx : 650 + fx
      const align = hind ? shift : 0,
        root = hind ? 305 : 679
      const kn = grazing
        ? [
            [648, 464],
            [700, 451],
            [298, 441],
            [221, 429],
          ][leg]
        : stand
          ? [
              [681, 451],
              [702, 454],
              [213, 442],
              [231, 443],
            ][leg]
          : pts
            ? pts[j]
            : [ini + manual * 0.54, hind ? 428 : 469]
      const observed = grazing
        ? [
            [637, 565],
            [710, 559],
            [328, 564],
            [195, 564],
          ][leg]
        : stand
          ? [
              [672, 565],
              [689, 563],
              [218, 566],
              [254, 564],
            ][leg]
          : pts
            ? pts[j + 1]
            : [ankle + manual * 0.89, hind ? 563 : 564]
      const sole = grazing
        ? [
            [664, 631],
            [748, 631],
            [358, 631],
            [203, 631],
          ][leg]
        : stand
          ? [
              [681, 631],
              [701, 631],
              [225, 631],
              [265, 631],
            ][leg]
          : pts
            ? pts[j + 2]
            : [base + manual, 631]
      const mid = hind ? 428 : 469,
        low = hind ? 563 : 564
      const top = hind ? [295 + align, 245] : [684, 278]
      const midUpper = hind
        ? [0.69 * top[0] + 0.31 * kn[0] + 6, 318 - slim * 21]
        : [0.76 * top[0] + 0.24 * kn[0] - 13, 345 - slim * 20]
      const rot = config.roll
        ? config.roll[leg]
        : pts
          ? clamp(Math.atan2(observed[0] - sole[0] + 22, sole[1] - observed[1]), -0.16, 0.63)
          : 0
      // A rotated shoe touches the plane at the toe or heel, never through the wall.
      const baseY = Math.min(sole[1], floor) - (rot > 0 ? 27 : 24) * Math.abs(Math.sin(rot)) * (1 - 0.19 * slim)
      const cr = Math.cos(rot),
        sr = Math.sin(rot)
      const tip = (x, y) => [sole[0] + cr * x - sr * y, baseY + sr * x + cr * y]
      const pas = tip(-8, -33)
      // Bound the pastern relative to the rotating shoe
      // so the fetlock stays above the hoof during swing.
      const an = pts
        ? [pas[0] + clamp(observed[0] - pas[0], -32, 29), pas[1] - clamp(pas[1] - observed[1], 23, 43)]
        : observed
      const lines = [
        [100, root + align, 100],
        [235, top[0], 235],
        [hind ? 318 : 345, ...midUpper],
        [mid, ...kn],
        [low, ...an],
        [598, ...pas],
        [650, ...tip(0, 19)],
      ]
      const map = (x, y, z, name = '', y0 = y, x0 = x) => {
        const size = 1 - slim * (0.11 + 0.08 * ease((y0 - 335) / 100))
        if (name === 'hoof' || name === 'coronet') {
          const Q = tip((x - base) * size, y - 631)
          return [...Q, z * size]
        }
        let i = 0
        while (i < lines.length - 2 && y0 > lines[i + 1][0]) i++
        const L = lines[i],
          R = lines[i + 1],
          q = clamp((y0 - L[0]) / (R[0] - L[0]))
        const d = Math.atan2(R[2] - L[2], R[1] - L[1]) - Math.PI / 2
        const X = mix(L[1], R[1], q),
          Y = mix(L[2], R[2], q)
        if (y0 <= 235) return [x + align, y, z * size]
        if (y0 >= low) {
          const f = clamp((y0 - low) / 35),
            d = Math.atan2(pas[1] - an[1], pas[0] - an[0]) - Math.PI / 2
          const a = mix(d, rot, ease((f - 0.5) * 2)),
            r = (x - x0) * size
          return [mix(an[0], pas[0], f) + r * Math.cos(a), mix(an[1], pas[1], f) + r * Math.sin(a), z * size]
        }
        const influence = ease((y0 - 235) / 100)
        const diffX = x - x0,
          diffY = y - y0
        const offset = Math.hypot(diffX, diffY) * Math.sign(diffX) * size
        let ang = d * (y0 < mid ? 0.65 : 1)
        if (y0 > low - 21)
          ang = mix(ang, Math.atan2(pas[1] - an[1], pas[0] - an[0]) - Math.PI / 2, ease((y0 - low + 21) / 21))
        const xo = X + offset * Math.cos(ang),
          yo = Y + offset * Math.sin(ang)
        return [mix(x + align, xo, influence), mix(y, yo, influence), z * size]
      }
      return map
    }
    const hindPose = mapLeg(true),
      forePose = mapLeg(false)
    limb = side === 1 ? 2 : 3
    deform = hindPose
    const hind = (x, y, r, d, ofs = 0, tilt = 90) => [x + H(y), y, z + ofs * side, r, d, tilt]
    loft(
      'haunch',
      [
        hind(308, 110, 4, 4, -25),
        hind(300, 141, 62, 37, -15),
        hind(298, 189, 91, 57, -6),
        hind(293, 241, 89, 63),
        hind(282, 292, 62, 48, 1, 104),
        hind(264, 343, 40, 33, 1, 110),
        hind(244, 390, 27, 24, 0, 106),
        hind(234, 427, 25, 20),
        hind(230, 451, 22, 19),
        hind(228, 485, 15, 15),
        hind(225, 538, 14, 14),
        hind(222, 563, 18, 16),
        hind(226, 579, 15, 15, 0, 70),
        hind(237, 596, 14, 15, 0, 66),
        hind(241, 606, 9, 9),
      ],
      legColor,
      22,
      3,
    )
    limb = side === 1 ? 0 : 1
    deform = forePose
    const front = (x, y, r, d, ofs = 0, tilt = 90) => [
      x + fx * ease((y - 270) / 185),
      y,
      z + ofs * side,
      r,
      d,
      tilt,
    ]
    loft(
      'shoulder',
      [
        front(670, 125, 4, 5, -20),
        front(678, 166, 52, 32, -13),
        front(683, 221, 79, 45, -4),
        front(684, 278, 77, 51),
        front(678, 334, 54, 39),
        front(672, 371, 32, 29),
        front(666, 408, 26, 22),
        front(661, 449, 20, 17),
        front(660, 469, 22, 19),
        front(657, 489, 19, 17),
        front(655, 516, 15, 14),
        front(651, 552, 14, 14),
        front(650, 564, 18, 17),
        front(655, 579, 15, 14, 0, 66),
        front(664, 595, 15, 14, 0, 66),
        front(670, 606, 9, 10),
      ],
      legColor,
      22,
      3,
    )
    for (const [x, name] of [
      [241 + dx, 'hind'],
      [670 + fx, 'front'],
    ]) {
      const id = prefix + name
      limb = (name === 'hind' ? 2 : 0) + (side === 1 ? 0 : 1)
      deform = name === 'hind' ? hindPose : forePose
      loft(
        'hoof',
        [
          [x - 3, 586, z, 9, 11, 90],
          [x - 1, 593, z, 19, 18, 90],
          [x + 1, 600, z, 21, 19, 90],
          [x + 5, 612, z, 23, 21, 90],
          [x + 10, 626, z, 26, 23, 90],
          [x + 10, 630, z, 26, 23, 90],
          [x + 10, 631, z, 24, 21, 90],
        ],
        foot,
        20,
        2,
      )
      loft(
        'coronet',
        [
          [x - 1, 587, z, 12, 14, 90],
          [x, 593, z, 20, 19, 90],
          [x + 1, 598, z, 21, 20, 90],
          [x + 2, 601, z, 19, 19, 90],
        ],
        legColor,
        18,
        2,
      )
      const wall = surfaces[surfaces.length - 2].verts
      const lowest = wall.reduce((l, v) => (v.p[1] < l.p[1] ? v : l))
      const onPlane = !pts || config.support?.[limb]
      if (onPlane) {
        const lift = lowest.p[1]
        for (const surface of surfaces.slice(-2)) for (const v of surface.verts) v.p[1] -= lift
      }
      const sole = deform(x + 9, floor, z, 'hoof')
      joints[id + ' sole'] = V(...conform([sole[0], floor - lowest.p[1] * unit, sole[2]]))
      feet.push(joints[id + ' sole'])
    }
    for (const [name, x, y] of [
      ['hip', 303, 171],
      ['stifle', 309 + H(311), 311],
      ['hock', 234 + dx, 428],
      ['hind fetlock', 222 + dx, 563],
      ['shoulder', 723, 243],
      ['elbow', 661, 352],
      ['carpus', 660 + fx, 469],
      ['front fetlock', 650 + fx, 564],
    ])
      at(
        prefix + name,
        ...conform(
          (name === 'hip' || name === 'stifle' || name === 'hock' || name === 'hind fetlock' ? hindPose : forePose)(
            x,
            y,
            z,
          ),
        ),
      )
    bones.push(
      ['Croup', prefix + 'hip', prefix + 'stifle', prefix + 'hock', prefix + 'hind fetlock', prefix + 'hind sole'],
      [
        'Withers',
        prefix + 'shoulder',
        prefix + 'elbow',
        prefix + 'carpus',
        prefix + 'front fetlock',
        prefix + 'front sole',
      ],
    )
  }
  deform = null
  limb = -1
  // The poll moves through an arc. The skull remains rigid below it.
  const blink = 1 - 0.98 * ease(Math.max(0, 1.25 - Math.abs(t - 1.35) * 6, 1.25 - Math.abs(t - 5.85) * 6))
  const X = head ? head[0] : 939 - 19 * up + 32 * Math.sin(pi * dip),
    Y = head ? head[1] : 385 - 283 * up
  const A = (head ? head[2] : 82 - 35 * up) * rad,
    cs = Math.cos(A),
    sn = Math.sin(A)
  const rise = clamp((385 - Y) / 283, -0.4, 1.6)
  const controls = fits[fit]
  const face = (u, v, z) => {
    if (controls) [u, v, z] = section(controls, u, v, z)
    if (portrait) {
      const bridge = ease((u - 25) / 66)
      const width = (fore ? 1.06 : 0.915) * (1 - 0.29 * bridge + 0.15 * ease((u - 82) / 29))
      z *= width
      u *= fore ? 1.15 : 1.17
      v *= 0.92
      return [X + u * cs - v * sn, Y + u * sn + v * cs, z]
    }
    if (frontal) {
      const bridge = ease((u - 24) / 62)
      z *= (fit === 'front' ? 1.32 : fit === 'snow' ? 1.23 : 1.17) - 0.29 * bridge + 0.07 * ease((u - 82) / 31)
      u *= 1.15 + (fit === 'blaze' ? 0.12 : 0.02) * bridge
      v *= 0.95
    }
    if (sideView) {
      u *= 1.36
      v *= 1.01
    }
    if (stand) {
      u *= 0.99
      v *= 0.98
    }
    if (grazing) {
      u *= 1.047
      v *= 1.13
      z *= 1.08
    }
    if (config.turn) {
      const a = config.turn * rad,
        dx = u * cs - v * sn
      return [X + dx * Math.cos(a) - z * Math.sin(a), Y + u * sn + v * cs, z * Math.cos(a) + dx * Math.sin(a)]
    }
    return [X + u * cs - v * sn, Y + u * sn + v * cs, z]
  }
  const neck = [
    [627, 224, 0, 103, 75, -6],
    [692, 218 - 30 * rise, 0, 117, 98, 0],
    [750 + (X - 939) * 0.14, 219 - 62 * rise, 0, 105, 84, 7 - 26 * rise],
    [803 + (X - 939) * 0.39, 243 - 119 * rise, 0, 89, 71, 20 - 44 * rise],
    [855 + (X - 939) * 0.62, 271 - 178 * rise, 0, 75, 61, 32 - 50 * rise],
    [X - 39, Y - 75 + 35 * rise, 0, 62, 48, 44 - 42 * rise],
    [X - 10, Y - 44, 0, 44, 30, 61 - 37 * rise],
    [X, Y - 22, 0, 18, 15, 70 - 40 * rise],
  ]
  // Broaden the underside at a feeding reach and keep a continuous attachment to the poll.
  if (rise < 0) {
    neck[3][1] -= 39 * rise
    neck[4][1] -= 70 * rise
  }
  if (slim)
    for (const p of neck) {
      p[3] *= 0.91
      p[4] *= 0.88
    }
  // Broad overlapping sections begin inside the withers. Each section follows
  // the local direction of travel, tapering through the throatlatch into the poll.
  if (stand)
    neck.splice(
      0,
      8,
      [518, 240, 0, 67, 76, -28],
      [596, 190, 0, 86, 85, -66],
      [634, 146, 0, 82, 78, -70],
      [659, 105, 0, 80, 72, -72],
      [681, 54, 0, 67, 63, -70],
      [703, 2, -3, 54, 52, -75],
      [725, -24, -5, 44, 38, -57],
      [743, -29, -4, 25, 27, -42],
    )
  if (sideView)
    neck.splice(
      0,
      8,
      [689, 237, 0, 86, 76, -39],
      [742, 185, 0, 101, 84, -53],
      [787, 133, 0, 89, 75, -60],
      [820, 85, 0, 68, 62, -66],
      [838, 43, 0, 55, 53, -71],
      [854, 6, 0, 46, 45, -61],
      [875, -19, 0, 38, 34, -37],
      [890, -27, 0, 19, 22, -13],
    )
  if (grazing)
    neck.splice(
      0,
      8,
      [552, 206, 0, 72, 79, 5],
      [606, 207, 0, 108, 96, 15],
      [668, 223, 1, 110, 90, 35],
      [713, 254, 3, 94, 83, 49],
      [748, 315, 7, 81, 72, 66],
      [775, 378, 13, 70, 65, 73],
      [792, 433, 13, 63, 57, 83],
      [794, 479, 6, 43, 42, 85],
    )
  if (rear)
    neck.splice(
      0,
      8,
      [521, 211, 0, 73, 78, -10],
      [585, 194, 0, 93, 83, -12],
      [645, 172, 1, 82, 71, -21],
      [712, 156, 1, 75, 66, -17],
      [769, 131, 1, 72, 60, -20],
      [829, 112, -7, 62, 49, -13],
      [871, 92, -19, 47, 44, -21],
      [905, 92, -22, 29, 33, -10],
    )
  if (frontal)
    for (const p of neck) {
      p[4] *= portrait ? 0.74 : 0.85
      p[3] *= 0.95
    }
  loft('neck', neck, coat, refined ? 38 : 26, refined ? 6 : 4)
  for (const j of [2, 3, 4, 5]) {
    const [x, y, z, r, , deg] = neck[j],
      q = deg * rad
    at('Crest ' + j, x + Math.sin(q) * r, y - Math.cos(q) * r, z)
    at('Throat ' + j, x - Math.sin(q) * r, y + Math.cos(q) * r, z)
  }
  at('Neck', ...neck[3].slice(0, 3))
  at('Poll', ...face(-51, -6, 0))
  at('Cheek', ...face(0, 0, 0))
  bones.push(['Withers', 'Neck', 'Poll', 'Cheek', 'Lip'])
  const skull = [
    [-67, 0, 0, 2, 4, 0],
    [-52, 0, 0, 38, 37, 0],
    [-28, 3, 0, 53, 47, 0],
    [0, 3, 0, 58, 50, 0],
    [22, 1, 0, 53, 46, 0],
    [46, -4, 0, 44, 39, 0],
    [73, -8, 0, 39, 33, 0],
    [91, -9, 0, 35, 32, 0],
    [106, -7, 0, 34, 35, 0],
    [120, -5, 0, 31, 33, 0],
    [130, -3, 0, 23, 27, 0],
    [135, 0, 0, 13, 19, 0],
    [136, 1, 0, 0.3, 2, 0],
  ]
  if (refined) {
    const jaw = sideView ? 1.24 : grazing ? 1.07 : 0.99
    for (const ring of skull) {
      const u = ring[0],
        f = Math.exp(-(((u + 4) / 33) ** 2))
      ring[1] += f * 5
      ring[3] *= 1 + (jaw - 1) * f
      if (u > 46 && u < 96) ring[3] *= 0.93
      if (u >= 91 && u < 134) {
        ring[1] -= 1.5
        ring[4] *= 1.065
      }
    }
  }
  const sculpt = ([u, v, z]) => {
    const field = (a, b, c, d) => Math.exp(-(((u - a) / c) ** 2 + ((v - b) / d) ** 2))
    const line = v - (5.7 + 0.45 * (136 - u) + 2 * Math.sin((u - 102) * 0.123))
    const chin = ease((u - 93) / 15) * Math.exp(-((line * line) / 2.6))
    return [
      u - 1.6 * chin,
      v - 6 * field(17, -52, 24, 12),
      z *
        (1 -
          0.05 * chin +
          0.15 * field(19, -42, 16, 15) +
          0.085 * field(-8, 22, 23, 27) -
          0.13 * field(40, 14, 27, 13) +
          0.075 * field(109, -20, 15, 14)),
    ]
  }
  if (config.detailedMuzzle) {
    const noseModel = MuzzleStudy
    loft('head', skull, coat, 96, 10, p => noseModel.sculpt(...sculpt(p)), face)
  } else loft('head', skull, coat, 50, 5, sculpt, face)
  at('Lip', ...face(136, 1, 0))
  at('Eye', ...face(19, -45, 29))
  at('Nostril', ...face(117, -8, 33.6))
  at('Ear root', ...face(-53, -33, 33))
  const random = seeded(1228)
  for (const s of [-1, 1]) {
    const flank = s === 1 ? 'Near ' : 'Far '
    at(flank + 'eye', ...face(19, -45, 29 * s))
    at(flank + 'nostril', ...face(117, -8, 33.6 * s))
    if (!config.detailedEye) {
      // A recessed almond with a lid margin. Coordinates follow the rigid face.
      const eye = (u, v, z) => {
        if (portrait) {
          const q = v + 1.4,
            a = 11 - q * 0.85 + u * 0.38,
            b = -30 - u * 0.98 - q * 0.32 - z * 0.42
          return face(a, b, s * (40.2 + z * 0.43 + 0.99 * (b + 30) + 0.09 * u - 0.017 * (b + 30) ** 2))
        }
        if (grazing || stand || rear) {
          const a = (stand ? 18 : 13) + u * 0.57 - (v + 1.4) * 0.82,
            b = (stand ? -30 : -33) - u * 0.82 - (v + 1.4) * 0.57
          return face(a, b, s * (39 + z + (b + 33) * 0.72 - (a - 13) * 0.14 - 0.018 * (b + 33) ** 2))
        }
        if (sideView) {
          const a = 8 + 0.64 * u - 0.76 * (v + 1.4),
            b = -31 - 0.76 * u - 0.64 * (v + 1.4)
          return face(a, b, s * (43.3 + z + (b + 31) * 0.68 - (a - 8) * 0.15 - 0.018 * (b + 31) ** 2))
        }
        if (frontal) {
          u *= 0.82
          v = (v + 1.4) * 0.94 - 1.4
        }
        const a = 19 + u * 0.55 - (v + 1.4) * 0.84,
          b = -45 - u * 0.84 - (v + 1.4) * 0.55
        return face(a, b, s * (29 + z + (b + 45) * 1.35 - (a - 19) * 0.23 - 0.046 * (b + 45) ** 2))
      }
      if (refined) {
        at(flank + 'eye', ...eye(0, -1.4, 0))
        if (s > 0) at('Eye', ...eye(0, -1.4, 0))
      }
      for (let f = 0; f < 2; f++) {
        const rim = [],
          edge = []
        for (let j = 0; j <= 16; j++) {
          const a = j / 16,
            h = Math.sin(Math.PI * a)
          const v = -1.4 + (f ? 6.2 : -5) * h * blink
          rim.push(eye(-10 + 20 * a, v, 1 + h * 4.4))
          edge.push(eye(-11 + 22 * a, v + (f ? 2.3 : -1.75), h * 1.45))
          if (f && j > 1 && j < 15) {
            const b = 4 + random() * 3
            strand(
              'lash',
              [
                rim[j],
                eye(-10 + 20 * a + b * 0.36, v + 1.7, h * 4.4 + 3),
                eye(-10 + 20 * a + b * 0.7, v + 1.1, h * 4.4 + 7),
              ],
              0.23,
              [32, 22, 16],
            )
          }
        }
        strand('fold', edge, 0.64, [72, 48, 39])
        strand('lid', rim, 0.78, [34, 24, 22])
      }
      bead('eye', 0, -1.4, 1, 10, 6 * blink, 4.2, [36, 20, 15], eye)
      bead('iris', 0, -1.5, 4.1, 7.1, 4.05 * blink, 1.4, [83, 48, 28], eye)
      bead('pupil', 0, -1.3, 5.3, 6.4, 2.1 * blink, 0.8, [9, 10, 12], eye)
      if (blink > 0.46) {
        bead('glint', -2.6, 0.7, 6.1, 0.97, 0.56, 0.71, [216, 235, 242], eye)
        bead('glint', -0.48, 0.58, 6.08, 0.43, 0.35, 0.45, [221, 247, 255], eye)
        const reflection = []
        for (let i = -6; i <= 6; i++) reflection.push(eye(i, 1.6 - 0.023 * i * i, 5.8 - 0.016 * i * i))
        strand('sheen', reflection, 0.22, [123, 147, 159])
      }
    }
    // Nostril wing rolls around the dark opening. The lower lip is a distinct volume.
    const nose = (x, y, z) => {
      if (refined) {
        // The outer wing is fuller high on the opening. Pinch the lower
        // commissure and carry the nostril lip over the curved cheek plane.
        const t = clamp(x / 12, -1, 1)
        y = y * (0.93 - 0.24 * t) + 1.85 * (1 - t * t)
        z += 0.4 - 0.35 * t
      }
      return portrait
        ? face(
            (snow ? 119 : 114) + x * 0.88 - y * 0.23,
            (snow ? -26.5 : -31) + x * 0.27 + y * 0.58 - z * 0.74,
            s * ((snow ? 28.8 : 25.7) + z * 0.52 - 0.26 * x + 0.82 * y - 0.015 * x * x),
          )
        : grazing || stand || rear || sideView
          ? face(
              116 + x * 0.86 - y * 0.36,
              -14 + x * 0.35 + y * 0.97,
              s * (34.8 + z - 0.29 * x + 0.48 * y - 0.016 * x * x),
            )
          : frontal
            ? face(
                114 + x * 0.96 - y * 0.26,
                -20 + x * 0.26 + y * 0.96,
                s * (29 + z - 0.22 * x + 0.54 * y - 0.018 * x * x),
              )
            : face(
                117 + x * 0.92 - y * 0.4,
                -8 + x * 0.4 + y * 0.92,
                s * (33.6 + z - 0.22 * x + 0.03 * y - 0.019 * x * x),
              )
    }
    at(flank + 'nostril', ...nose(0, 0, 0))
    if (refined && s > 0) at('Nostril', ...nose(0, 0, 0))
    if (!config.detailedMuzzle) {
      bead('nostril', 0, 0, 0, 11.6, 6.9, 3.6, [21, 17, 21], nose)
      if (refined) {
        const rim = [],
          fold = []
        for (let j = 0; j <= 22; j++) {
          const t = Math.PI * (1.09 + j * 0.057),
            cx = 12.5 * Math.cos(t),
            cy = 7.7 * Math.sin(t)
          rim.push(nose(cx, cy, 1.6))
          fold.push(nose(cx * 1.13, cy * 1.24, 0.8))
        }
        strand('rim', rim, 1.65, snow ? [66, 66, 71] : [69, 46, 37])
        strand('fold', fold, 1.1, [28, 22, 25])
      }
      for (let i = 0; i < 18; i++) {
        const k = random(),
          a = 105 + k * 23,
          b = -3 + random() * 24
        strand(
          'hair',
          [
            face(a, b, s * 23),
            face(a + 5, b + 3, s * 31),
            face(a + 6 + random() * 8, b + 10, s * (36 + random() * 14)),
          ],
          0.14,
          [131, 107, 90],
        )
      }
    }
    const turn = 4 * Math.sin(2.2 * t + s) + s * 5
    const ear = (u, v, z) => {
      const r = u / 70
      if (grazing)
        return face(-31 - 0.88 * u + 0.6 * v, -24 - (s > 0 ? 0.03 : 0.63) * u - 0.96 * v, s * (24 + 22 * r + z))
      if (portrait)
        return face(
          -42 - (snow ? 0.66 : 0.65) * u + 0.36 * v,
          -20 - 0.28 * u - 0.63 * v - z,
          s * (29 + 15 * r + 0.94 * v + z * 0.39 + 3 * Math.sin(pi * r)),
        )
      if (stand) return face(-32 - 0.67 * u + 0.55 * v, -19 - 0.55 * u - 0.62 * v, s * (24 + 19 * r + 0.88 * z))
      if (rear)
        return face(
          -35 - 0.6 * u + 0.72 * v + (s < 0 ? 2 * r : 17 * r),
          -21 - (s < 0 ? 0.6 : 0.85) * u - 0.63 * v,
          s * (23 + 13 * r + z),
        )
      if (sideView) {
        const t = u / 70,
          f = s < 0 ? 1 : 0
        return face(
          -35 + 1.5 * t + v * 0.68 + f * 14,
          -30 - 85 * t + v * 0.17 + f * 6 * t,
          s * (24 + t * 14 + z + 0.25 * v),
        )
      }
      if (frontal || sideView || stand) {
        const t = u / 70,
          side = s === 1,
          back = sideView || stand
        const yaw = back ? (side ? 0.48 : 0.13) : fit === 'blaze' ? (side ? 0.82 : 0.24) : 0.29
        if (fit === 'blaze' && side) {
          return face(-34 - 0.74 * u + v * 0.8, -19 - 1.06 * u - v * 0.68, 25 - 21 * t + z + 0.35 * v)
        }
        const spread = frontal ? (fit === 'blaze' ? (side ? -6 : 18) : 8) : 17
        const a = back ? -0.68 : -0.78,
          b = back ? -0.82 : -0.58
        return face(
          -34 + u * a + v * 0.62 + (side ? 0 : 15) * t,
          -19 + u * b - v * 0.78 - turn * t * 0.44 - yaw * u * 0.39,
          s * (25 + spread * t + z + 0.45 * v + 5 * Math.sin(Math.PI * t)),
        )
      }
      return face(-34 - u * 0.77 + v * 0.62, -19 - u * 0.75 - v * 0.78 - (turn * u) / 57, s * (26 + u * 0.32 + z))
    }
    at(flank + 'ear tip', ...ear(70, -2, 0))
    loft(
      'ear',
      [
        [0, 0, 0, 5, 6, 0],
        [16, -2, 0, 14, 11, 0],
        [34, 0, 0, 14, 9, 0],
        [54, 1, 0, 10, 6, 0],
        [70, -2, 0, 0.7, 1, 0],
      ],
      sheen,
      16,
      4,
      null,
      ear,
    )
    loft(
      'earInside',
      [
        [11, 0, 8, 1, 1, 0],
        [24, 0, 10, 9, 2, 0],
        [43, 1, 8, 8, 1.7, 0],
        [64, -1, 3, 0.2, 0.5, 0],
      ],
      [51, 30, 24],
      14,
      3,
      null,
      ear,
    )
    for (let j = 0; j < 22; j++) {
      const x = 16 + random() * 36,
        sign = j % 2 ? 1 : -1
      strand(
        'hair',
        [ear(x, sign * 8, 9), ear(x + 4, sign * 7, 11), ear(x + 7, sign * 3, 10)],
        0.45,
        [188, 141, 92],
      )
    }
  }
  // Guide the roots along the neck sections, then let the ends drop or sweep backwards.
  const hairCount = detail > 0.7 ? 1280 : 380
  for (let i = 0; i < hairCount; i++) {
    const q = i / hairCount,
      k = 0.45 + 5.32 * q,
      sign = i % 5 === 0 ? -1 : 1
    const len = ease((k - 0.45) / 1.7) * (0.75 + 0.18 * Math.sin(6 * k) + random() * 0.56) + 0.26
    const phase = k * 12.74 + 0.8 * random(),
      length = 0.8 + random() * 0.36
    const pts = []
    for (let j = 0; j <= 11; j++) {
      const f = j / 11,
        a = k + f * (-0.14 + 0.18 * Math.sin(k * 3.1) * f) + 0.035 * Math.sin(phase + f * 5)
      const h = Math.min(6, Math.floor(a)),
        [x, y, z, r, d, deg] = curve(neck, h, a - h),
        axis = deg * rad
      const angle = clamp(f * len * length, 0, 1.6)
      const offset = (j === 0 ? -3 : 3) + 3 * Math.sin(phase + f * 6) + random() * 1.4 + 4 * Math.sin(f * pi)
      const root = [
        x + Math.sin(axis) * (r + offset) * Math.cos(angle),
        y - Math.cos(axis) * (r + offset) * Math.cos(angle),
        sign * (d + offset) * Math.sin(angle),
      ]
      if (config.swept) {
        root[0] = x + Math.sin(axis) * r - 57 * f * length + Math.sin(phase * 4) * f * 9
        root[1] = y - Math.cos(axis) * r - 31 * f * length + 19 * f * f + 10 * Math.sin(phase + f * 3) * f
        root[2] = sign * (d * 0.3 * f + 4 * Math.sin(f * 4) + 5 * Math.sin(phase * 6 + f * 3))
      } else {
        root[0] += Math.sin(phase + f * 9) * f * 7 - 12 * f + 3 * Math.sin(2.2 * t) * f * f
        root[1] += 15 * f * f * f * length
        root[2] += sign * 7 * f * f
      }
      if (refined) {
        if (stand || sideView || rear) {
          const fall = stand ? 0.18 : sideView ? 0.73 : 0.93
          const crown = axis,
            angle2 = angle * fall,
            over = r + offset * 0.65
          root[0] = x + Math.sin(crown) * over * Math.cos(angle2) - 13 * f * f + 2 * f * Math.sin(phase + 4 * f)
          root[1] = y - Math.cos(crown) * over * Math.cos(angle2) + (stand ? 14 : 21) * f * f * length
          root[2] = z + sign * (d + offset) * Math.sin(angle2)
        } else if (grazing) {
          root[0] += 12 * f + 6 * length * f
          root[1] += 32 * f * f + 8 * f * Math.sin(phase)
          root[2] += z
        } else if (portrait && k > 4) {
          root[1] += ease((k - 4) / 1.6) * 25
        }
      }
      pts.push(root)
    }
    strand('mane', pts, (grazing ? 0.49 : 1) * (i % 5 === 0 ? 0.92 : 0.49) * (0.6 + 0.75 * random()), [
      0.58 + 0.61 * random(),
      phase,
      0,
    ])
  }
  for (let i = 0; i < (detail > 0.7 ? 640 : 240); i++) {
    const a = random() * 2 - 1,
      b = random() * 2 - 1,
      len = 0.83 + 0.28 * random(),
      phi = random() * 6.28,
      path = []
    for (let j = 0; j <= 17; j++) {
      const v = j / 17,
        u = v * len,
        m = Math.sin(Math.min(1, 1.18 * u) * 1.57)
      const x =
        232 +
        shift -
        (65 + 100 * tail) * m ** 0.68 +
        9 * Math.sin(pi * 2 * u) * m +
        23 * a * Math.sin(u * 2.28) +
        7 * Math.sin(7 * u + phi) * m +
        10 * Math.sin(u * 5.9 + 1.2) * m
      const y = 150 + (428 - 156 * tail) * u - 30 * Math.sin(3 * u) + 12 * a + 4 * Math.cos(12 * u + phi)
      const z = b * (9 + 19 * m) + 8 * m * Math.sin(phi + 4 * u) + 23 * m * m * Math.sin(t * 1.44)
      if (feetStudy) {
        path.push([x, y - 159 * u, z])
        continue
      }
      if (rear) {
        path.push([x - 88 - 67 * m, y + 90 * m, z + 32 * m])
        continue
      }
      path.push(stand ? [x - 82 + 18 * m - 9 * m * m, y + 25 - 63 * u, z] : [x, y, z])
    }
    strand('tail', path, (i % 4 ? 0.84 : 1.67) * (0.6 + random() * 0.52), [0.48 + 0.79 * random(), phi, 0])
  }
  for (let i = 0; i < (detail > 0.7 ? (portrait ? 700 : 280) : 100); i++) {
    const z = random() * 58 - 29,
      n = 39 + random() * 45 + 17 * Math.sin(z * 0.13)
    const a = []
    for (let j = 0; j <= 9; j++) {
      const f = j / 9
      a.push(
        face(
          -64 + n * f,
          -24 - 39 * Math.sin((Math.min(f * 2.2, 1) * pi) / 2) + f * f * 9 + 0.009 * z * z,
          z + 10 * f * Math.sin(z * 0.085 + f * 5) + 11 * f * f,
        ),
      )
    }
    if (frontal || grazing || sideView) {
      const length = frontal ? (fit === 'blaze' ? 107 : fit === 'front' ? 73 : 84) : grazing ? 115 : 62
      const direction = fit === 'snow' ? -1 : 1
      for (let j = 0; j < a.length; j++) {
        const f = j / 9,
          k = -61 + length * f * (0.88 + 0.19 * Math.sin(z * 0.095) + 0.45 * (n / 100 - 0.5)),
          strandZ = z * 0.86 + direction * (9 + 12 * Math.sin(z * 0.07)) * f * f + 4 * Math.sin(z * 0.29 + 5 * f)
        a[j] = face(
          k,
          -37 -
            26 * Math.sin((Math.min(f * 2.9, 1) * pi) / 2) +
            0.009 * strandZ ** 2 +
            6 * ease((k - 3) / 29) +
            3 * Math.sin(4 * f + z * 0.12),
          strandZ + (fit === 'snow' ? -16 * f ** 3 * Math.sin(z * 2.7) - 0.29 * z * f : 0),
        )
      }
    }
    if (portrait || stand || grazing || sideView || rear) {
      for (let j = 0; j < a.length; j++) {
        const f = j / 9,
          spread = portrait ? 0.83 : 0.84,
          k = -61 + f * ((portrait ? 77 : grazing ? 93 : 65) + 0.43 * (n - 62) + 8 * Math.sin(z * 0.24))
        const zz =
          spread * z + f * (3 * Math.sin(6 * f + z * 0.29) + 4 * Math.sin(z * 0.14)) + (snow ? -12 * f * f : 0)
        a[j] = face(
          k,
          -27 - 35 * Math.sin((Math.min(f * 2.7, 1) * pi) / 2) + 0.009 * zz * zz + 2 * Math.sin(4 * f + z * 0.17),
          zz,
        )
      }
    }
    if (stand || sideView || rear || grazing) {
      for (let j = 0; j < a.length; j++) {
        const f = j / 9,
          k =
            (sideView ? -44 : stand ? -54 : -62) +
            f * ((grazing ? 99 : sideView ? 45 : stand ? 39 : 64) + 0.72 * (n - 62) + 11 * Math.sin(z * 0.61))
        const zz =
          0.75 * z +
          f * (6 * Math.sin(7 * f + z * 0.18) + 5 * Math.sin(z * 0.65)) +
          f * (grazing ? 9 : stand ? -9 : rear ? 30 : 28)
        a[j] = face(
          k,
          -27 -
            (sideView ? 26 : 34) * ease(f / 0.39) +
            0.009 * zz * zz +
            5 * Math.sin(6 * f + z * 0.17) +
            f * (n - 62) * 0.32,
          zz,
        )
      }
    }
    if (portrait) {
      const fan = Math.sin(3.2 * z + 1.5 * n),
        length = 63 + 0.58 * (n - 48) + 8 * Math.sin(z * 0.27) + 8 * fan
      for (let j = 0; j < a.length; j++) {
        const f = j / 9,
          k = -74 - 6 * fan + (length + 6) * f,
          wave = Math.sin(4 * f + z * 0.24) + 0.44 * Math.sin(n + 8 * f)
        const fly = snow && fan < -0.24 ? -f * f * (28 - 35 * fan) : 0
        const zz = z * 0.91 + wave * (3 + 5 * f) + fly - 5 * f + fan * 6 * f
        a[j] = face(k, -35 - 30 * ease(f / 0.31) + 0.006 * z * z + 4 * wave + 8 * fan * f, zz)
      }
    }
    if (!config.detailedEye)
      strand('forelock', a, (stand ? 0.46 : 1) * (0.2 + 0.49 * random()), [0.55 + random() * 0.8, random() * 6, 0])
  }
  // Grow tapered hair from the skinned leg and coronet rings. This follows the posed legs in depth.
  if (feetStudy) {
    for (const surface of surfaces) {
      const { name, verts, limb } = surface,
        band = name === 'coronet'
      if (!band && name !== 'shoulder' && name !== 'haunch') continue
      const sides = Math.max(5, Math.round((band ? 18 : 22) * detail)),
        rings = verts.length / sides
      const sample = (q, a) => {
        const r = Math.floor(q),
          k = Math.floor(a)
        const row = j => {
          const p = verts[sides * j + k].p,
            v = verts[sides * j + ((k + 1) % sides)].p
          return p.map((x, i) => mix(x, v[i], a - k))
        }
        const first = row(r),
          second = row(Math.min(r + 1, rings - 1))
        return first.map((x, i) => mix(x, second[i], q - r))
      }
      for (let i = 0; i < (band ? 1750 : 3700) * detail; i++) {
        const a = random() * sides,
          t = (a / sides) * 2 * pi,
          q = (band ? 0.03 + 0.87 * random() : 0.45 + 0.54 * random()) * (rings - 1)
        const pos = sample(q, a),
          h = pos[1] * unit
        if (h > 168) continue
        const shade =
          (limb < 2 ? 1 : 0.72) *
          ((band ? 128 : 88) + 71 * random() + 17 * Math.sin(8 * t + q * 0.5) + 16 * Math.cos(h * 0.15))
        const drift = Math.sin(6 * t + 0.1 * h) + 0.55 * Math.sin(2.5 * t + q) + random() - 0.5
        const length = band ? 6 + 8 * random() : 12 + 14 * random(),
          curl = random(),
          line = []
        for (let j = 0; j <= 6; j++) {
          const f = j / 6,
            l = length * f,
            puff = 0.25 + f * (1 + 2.4 * curl) + 2.1 * Math.sin(f * pi)
          line.push([
            pos[0] + (-puff * Math.cos(t) + l * (band ? 0.48 : 0.58)) / unit,
            pos[1] - (l + (band ? (curl - 0.5) * 7 : 0)) / unit,
            pos[2] + (puff * Math.sin(t) + drift * f * 2.8) / unit,
          ])
        }
        strands.push({
          kind: 'feather',
          p: line,
          r: 0.14 + 0.24 * random(),
          col: [shade, shade * 0.985, shade * 0.96],
        })
      }
    }
  }
  return { surfaces, joints, bones, feet, strands, water: (floor - water) / unit, config, blink }
}
function project(p, yaw = 0, pitch = 0) {
  const c = Math.cos(yaw * rad),
    s = Math.sin(yaw * rad),
    a = Math.sin(pitch * rad),
    b = Math.cos(pitch * rad)
  const [x, y, z] = p,
    depth = s * x + c * z
  return [
    500 + unit * (x * c - z * s),
    floor - unit * ((y - 1) * b - a * depth + 1),
    unit * ((y - 1) * a + depth * b),
  ]
}
export { build, project, phase, unit, water, floor, norm, dot, clamp }
