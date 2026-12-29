import { grain } from './grain.mjs'
import * as H from './model.mjs'
import * as S from './coats.mjs'
import * as EyeStudy from './eye.mjs'
import * as MuzzleStudy from './muzzle.mjs'
const { clamp } = H
const table = grain(8143)
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j
  const a = (i & 255) + ((j & 255) << 8),
    b = ((i + 1) & 255) + ((j & 255) << 8)
  return (
    (1 - g) * ((1 - f) * table[a] + f * table[b]) +
    g * ((1 - f) * table[(a + 256) & 65535] + f * table[(b + 256) & 65535])
  )
}
const smooth = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const mix = (a, b, t) => a + (b - a) * t
const matte = { iris: 1, eye: 1, pupil: 1, glint: 1, nostril: 1, earInside: 1 }
function render(model, W, height, opts = {}) {
  const cfg = model.config,
    {
      yaw = cfg.yaw || 0,
      pitch = cfg.pitch || 0,
      crop = cfg.crop,
      water = !!cfg.water,
      mode = 'Coat',
      light = 'Day',
      quick = false,
    } = opts
  const scale = W / crop[2],
    N = W * height,
    depth = new Float32Array(N).fill(-Infinity),
    rgba = new Uint8ClampedArray(4 * N)
  const tex = new Float32Array(3 * N),
    nor = new Float32Array(3 * N),
    ix = new Uint8Array(N)
  const pr = p => {
    const [x, y, z] = H.project(p, yaw, pitch)
    return [(x - crop[0]) * scale, (y - crop[1]) * scale, z]
  }
  const dark = light === 'Dusk',
    studio = light === 'Soft'
  const [base, high, boot, hair] = S.color[cfg.coat]
  const surfaces = [null, ...model.surfaces],
    rad = (yaw * Math.PI) / 180,
    cos = Math.cos(rad),
    sin = Math.sin(rad)
  const waterY = (H.water - crop[1]) * scale,
    groundY = (H.floor - crop[1]) * scale
  const wire = mode === 'Wire',
    clay = mode === 'Clay',
    flat = mode === 'Outline'
  for (let si = 1; si < surfaces.length; si++) {
    const surface = surfaces[si],
      vs = surface.verts.map(v => [...pr(v.p), ...v.n, ...v.uv, v.p[1]])
    for (const [a, b, c] of surface.faces) {
      const A = vs[a],
        B = vs[b],
        C = vs[c],
        ax = A[0],
        ay = A[1],
        bx = B[0],
        by = B[1],
        cx = C[0],
        cy = C[1]
      const xmin = Math.max(0, Math.floor(Math.min(ax, bx, cx))),
        ymin = Math.max(0, Math.floor(Math.min(ay, by, cy)))
      const xmax = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))),
        ymax = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)))
      if (xmax < xmin || ymax < ymin) continue
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
      if (Math.abs(det) < 0.000001) continue
      const u = (by - cy) / det,
        v = (cx - bx) / det,
        q = (cy - ay) / det,
        r = (ax - cx) / det
      for (let y = ymin; y <= ymax; y++)
        for (let x = xmin; x <= xmax; x++) {
          const dx = x + 0.5 - cx,
            dy = y + 0.5 - cy,
            l = dx * u + dy * v,
            m = dx * q + dy * r,
            k = 1 - l - m
          if (l < -0.0001 || m < -0.0001 || k < -0.0001) continue
          const j = y * W + x,
            z = l * A[2] + m * B[2] + k * C[2]
          if (depth[j] >= z) continue
          if (water && l * A[9] + m * B[9] + k * C[9] < model.water) continue
          depth[j] = z
          ix[j] = si + (wire && Math.min(l, m, k) < 0.042 ? 128 : 0)
          for (let f = 0; f < 3; f++) {
            nor[j * 3 + f] = l * A[3 + f] + m * B[3 + f] + k * C[3 + f]
            tex[j * 3 + f] = l * A[6 + f] + m * B[6 + f] + k * C[6 + f]
          }
        }
    }
  }
  // Diffuse normals locally over the barrel, shoulder cap, hip and neck.
  // Refuse samples on a distant limb or an unrelated foreground object.
  const offsets = []
  for (let n = 0; n < 12; n++) {
    const a = n * 2.4,
      d = (n + 1) * 1.55
    offsets.push([Math.round(Math.cos(a) * scale * d), Math.round(Math.sin(a) * scale * d), 1 / (1 + 0.08 * d), d])
  }
  const key = H.norm(
    dark
      ? [-0.75, 0.32, 0.06]
      : studio
        ? [0.27, 0.69, 0.76]
        : cfg.fit === 'snow'
          ? [0.39, 0.81, 0.49]
          : cfg.fit === 'front'
            ? [0.33, 0.81, 0.6]
            : cfg.fit === 'stand'
              ? [-0.28, 0.74, -0.54]
              : cfg.fit === 'rear'
                ? [0.22, 0.67, 0.43]
                : [-0.32, 0.81, 0.62],
  )
  const view = [sin, 0, cos],
    half = H.norm([key[0] + view[0], key[1], key[2] + view[2]])
  for (let py = 0; py < height; py++)
    for (let px = 0; px < W; px++) {
      const j = py * W + px
      if (!ix[j]) continue
      const off = j * 4,
        id = ix[j] & 127,
        part = surfaces[id],
        name = part.name
      if (flat || ix[j] > 127) {
        rgba.set([26, 35, 33, 255], off)
        continue
      }
      const o = j * 3,
        x = tex[o],
        y = tex[o + 1],
        z = tex[o + 2],
        zz = Math.abs(z)
      let nx = nor[o],
        ny = nor[o + 1],
        nz = nor[o + 2],
        ao = 0
      const head = name === 'head',
        leg = name === 'shoulder' || name === 'haunch',
        bar = name === 'barrel',
        neck = name === 'neck',
        hoof = name === 'hoof'
      const blend =
        bar || (leg && y < 374) || neck || (head && x < 46 && ['graze', 'stand', 'rear', 'side'].includes(cfg.fit))
      if (blend && !quick) {
        for (let m = 0; m < offsets.length; m++) {
          const [dx, dy, f, d] = offsets[m]
          if (px + dx < 0 || px + dx >= W || py + dy < 0 || py + dy >= height) continue
          const n = j + dx + dy * W
          if (!ix[n]) continue
          const dz = depth[n] - depth[j]
          if (dz > d * 1.7 && dz < 105) ao += 0.015
          if (Math.abs(dz) > 9 + 1.28 * d) continue
          const w = f * ((ix[n] & 127) === id ? 1 : 1.36)
          nx += nor[3 * n] * w
          ny += nor[3 * n + 1] * w
          nz += nor[3 * n + 2] * w
        }
      }
      const inv = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
      nx *= inv
      ny *= inv
      nz *= inv
      const lit = Math.max(0, nx * key[0] + ny * key[1] + nz * key[2]),
        vn = clamp(nx * sin + nz * cos)
      const lobe = clamp(nx * half[0] + ny * half[1] + nz * half[2])
      let lambert = 0.56 + 0.59 * lit + 0.1 * vn - ao - 0.19 * Math.max(0, -ny)
      let gloss = (studio ? 13 : 24) * lobe ** 19 + 17 * (1 - vn) ** 3 * Math.max(0, ny + 0.25)
      if (dark) {
        lambert = lambert * 0.77 + 0.09
        gloss += 82 * (1 - vn) ** 3 * Math.max(0, lit + 0.14)
      }
      if (matte[name]) {
        const c = part.verts[0].c
        let shade = 0.8 + 0.22 * lit + 0.12 * noise(x * 1.1, y * 1.1),
          sky = 0
        if (name === 'eye' || name === 'iris' || name === 'pupil') {
          const v = (y + 1.4) / model.blink
          const t = Math.atan2(v * 1.6, x),
            r = Math.hypot(x, v * 1.6)
          const ring = noise(Math.cos(t) * 38 + r * 0.37, Math.sin(t) * 38 + r * 0.37)
          shade =
            (0.87 + 0.29 * ring + 0.13 * noise(x * 3, y * 3)) *
            (1 - 0.68 * smooth((r - 4.6) / 3)) *
            (1 - 0.32 * smooth((v + 0.5) / 3))
          sky =
            5 +
            smooth(0.51 + (v - 0.74 + 0.042 * x * x + noise(x * 1.4, v) * 0.55) * 2.2) *
              (25 + 18 * noise(x * 0.49, v * 0.3))
          if (name === 'eye') sky *= 0.4
          if (['stand', 'side', 'graze', 'front', 'snow', 'rear'].includes(cfg.fit)) {
            sky *= 0.48
            shade *= 0.73
          }
        } else if (name === 'glint')
          shade = ['stand', 'side', 'graze', 'rear', 'front', 'snow'].includes(cfg.fit) ? 0.49 : 1
        else if (name === 'nostril') shade += 0.28 * ny + 0.45 * smooth((Math.hypot(x, 1.42 * y) - 6) / 5)
        for (let k = 0; k < 3; k++) rgba[off + k] = c[k] * shade + sky * (0.68 + k * 0.37)
        rgba[off + 3] = 255
        continue
      }
      // Domain anchors come from each vertex's unposed location. Hair direction
      // changes on the face, hindquarter, neck and shins.
      const X = x + 0.57 * z,
        Y = y - 0.47 * z
      const broad = noise(X * 0.016, Y * 0.016),
        local = noise(X * 0.047, Y * 0.047),
        patch = noise(X * 0.099, Y * 0.099)
      const flow =
        (head ? 0.04 : leg ? 1.37 : neck ? 0.82 : bar ? 0.17 + 0.65 * Math.sin(0.012 * x) : 0.28) +
        0.64 * broad +
        0.15 * local
      const sx = Math.cos(flow),
        sy = Math.sin(flow)
      const fine = noise((X * sx + Y * sy) * 0.21, (Y * sx - X * sy) * 1.5)
      const g = noise(x * 1.72 + 0.96 * z, 1.43 * y - 0.79 * z)
      // The directions above bend at whorls. Local fibers use the tangent at the sample.
      const grain = noise((X + 5 * local) * 0.24, (Y - X * 0.19 + 2 * patch) * 1.3) * 0.48 + fine * 0.35 + g * 0.24
      const dapple = noise(X * 0.073 + 0.76 * local, Y * 0.073 + 0.8 * patch)
      const grey = cfg.coat === 'grey' || cfg.coat === 'snow'
      const flank = bar || (leg && y < 370)
      let shade = 1 + (0.16 * broad + 0.125 * local + 0.075 * patch) + (0.17 * grain + 0.055 * g)
      let tint = 0.08 + 0.13 * local + 0.16 * patch
      if (grey) tint += 0.28 + smooth((dapple - 0.02) * 4) * 0.35 + 0.51 * broad
      if (flank) {
        tint += 0.16 * ny + 0.16 * Math.sin(x * 0.021 + y * 0.009)
        const f = (u, v) => Math.exp(-u * u - v * v)
        shade +=
          0.19 * f((x - 334 + 0.28 * (y - 188)) / 62, (y - 188) / 86) -
          0.165 * f((x - 382 - 0.43 * (236 - y)) / 28, (y - 270) / 68) +
          0.17 * f((x - 695 + 0.55 * (y - 278)) / 39, (y - 284) / 54) -
          0.2 * f((x - 637 - 0.38 * (y - 259)) / 30, (y - 236) / 75) -
          0.13 * f((x - 482) / 130, (y - 339) / 24)
        gloss += Math.max(0, 23 * (0.3 + ny) + 14 * local) * (0.62 + 0.66 * g)
      }
      let soot = 0,
        white = 0,
        pink = 0
      if (leg || name === 'coronet') {
        soot = smooth((y - 275 + 41 * local + 22 * patch) / 135) * 0.94
        if (cfg.socks & (1 << part.limb))
          white = smooth((y - 505 - 21 * Math.cos(5 * part.limb) + 17 * local + 17 * patch + 8 * g) / 10)
        if (y > 382) shade += 0.07 * Math.sin(x * 0.24 + z * 0.04)
        if (z * cos < -26) lambert *= 0.73
      }
      if (head) {
        const f = (u, v) => Math.exp(-u * u - v * v)
        const orbit = f((x - 19) / 21, (y + 43) / 15),
          cheek = f((x - 7) / 24, (y - 14) / 30)
        shade +=
          0.15 * cheek -
          0.51 * orbit -
          0.21 * f((x - 47) / 15, (y - 1) / 19) +
          0.085 * Math.sin(0.15 * y + 0.06 * x)
        soot = smooth((x - 70 + 13 * local + 6 * patch) / 43) * 0.92
        if (cfg.coat === 'dune' || cfg.coat === 'gold' || cfg.coat === 'seal') {
          white +=
            smooth((x - 87 + 11 * local + 5 * patch) / 21) *
            (0.54 + 0.38 * smooth((zz - 9) / 8)) *
            (1 - 0.76 * smooth((x - 118) / 16))
          white += 0.33 * f((x - 12) / 24, (y + 33) / 18)
        }
        if (cfg.fit === 'snow' || cfg.fit === 'front') {
          const tinting = smooth((x - 58 + local * 12) / 65)
          shade +=
            0.2 * patch +
            0.25 * grain -
            0.19 * f((x - 56) / 23, (zz - 23) / 8) -
            0.23 * f((x - 15) / 32, (zz - 25) / 12)
          soot = clamp(0.22 + local * 0.32 + 0.4 * patch + 0.54 * tinting)
          white = 0.25 + 0.44 * f((x - 54) / 57, zz / 19) + 0.24 * broad
          if (cfg.fit === 'front') {
            const nose = smooth((x - 76 + 6 * local) / 28)
            white = 0.14 + 0.62 * nose * (1 - 0.86 * smooth((x - 113) / 16)) + 0.17 * patch
            soot = 0.14 + 0.63 * smooth((x - 109) / 14) + 0.12 * local
            shade += 0.21 * f((x - 24) / 20, (zz - 32) / 16) - 0.21 * f((x - 50) / 24, (zz - 31) / 7)
          }
        }
        if (cfg.blaze || cfg.star) {
          const edge = cfg.star
            ? 14 - (x - 6) ** 2 / 35
            : 12 + 6 * Math.sin(x * 0.052) + 5 * Math.sin(x * 0.108) + 0.05 * x
          white = Math.max(
            white,
            smooth((edge - Math.abs(z - 5 * Math.sin(0.11 * x)) + 5 * patch + 2 * g) / 2) * smooth((-y - 4) / 9),
          )
          if (cfg.blaze) pink = white * smooth((x - 94) / 19)
        }
        if (x > 84) {
          // Muzzle folds and the changing profile of the nostril in skull space.
          const u = (x - 117) * 0.92 + (y + 8) * 0.4,
            v = -(x - 117) * 0.4 + (y + 8) * 0.92
          const wing = Math.hypot(u / 11.6, v / 6.9),
            lip = y - (5.7 + 0.45 * (136 - x) + 2 * Math.sin((x - 102) * 0.123))
          shade += 0.37 * f((wing - 1.16) / 0.23, (v + 5) / 8) - 0.33 * f((wing - 1.49) / 0.19, (v + 7) / 6)
          shade += 0.26 * f(lip / 3 - 1.13, (x - 120) / 15) - 0.8 * f(lip / 1.03, (x - 126) / 23)
          const grainMix = smooth((x - 84) / 24)
          shade += grainMix * (0.24 * noise(X * 2.1, Y * 2.1) + 0.17 * patch)
          gloss *= 1 + grainMix * (-0.28 + 0.62 * patch)
          gloss += 21 * f((wing - 1.13) / 0.22, (v + 6) / 5) + 9 * f((lip + 2.27) / 1.45, (x - 116) / 17)
        }
        gloss *= 0.68
      }
      if (neck) {
        shade += 0.13 * Math.sin(0.07 * y + 0.015 * x + local * 0.55)
        shade -= 0.17 * smooth((210 - y) / 80)
      }
      if (head && x > 80 && zz < 22) {
        shade *= 1 - 0.25 * smooth((x - 80) / 40) * smooth((22 - zz) / 13)
      }
      if (name === 'ear') {
        soot = 0.45 + 0.44 * smooth((x - 42) / 26)
        gloss *= 0.52
      }
      if (cfg.fit) {
        if (cfg.fit === 'graze') {
          shade += 0.21 * grain + 0.15 * local
          if (leg || hoof || name === 'coronet') lambert *= part.limb % 2 ? 0.71 : 1.14
          if (bar || (leg && y < 360)) {
            lambert += 0.2 * smooth((465 - x) / 215)
            gloss *= 1.35
          }
          if (neck) lambert *= 1.06
          if (head) lambert *= 1.25
        }
        if (cfg.fit === 'side' || cfg.fit === 'blaze') lambert *= 0.78
        if (cfg.fit === 'side' && neck) lambert *= 0.84
        if (cfg.fit === 'stand' && neck) lambert *= 1.01
        if (cfg.fit === 'rear') {
          gloss += 66 * (1 - vn) ** 2 * Math.max(0, ny + 0.22)
          lambert *= 0.82
        }
        if (cfg.fit === 'snow' && name === 'ear') {
          soot = 0.96
          lambert *= 0.33
        }
        if (cfg.fit === 'hoof') {
          if (leg || name === 'coronet') {
            soot = 0.86
            white = 0.35 + 0.38 * smooth((y - 529) / 54) + 0.35 * patch + 0.19 * g
            shade +=
              0.39 * noise(x * 1.7 + z * 1.3 + 0.4 * Math.sin(0.24 * y) + 0.5 * local, y * 0.095) + 0.19 * grain
            lambert *= part.limb > 1 ? 0.69 : 0.92
          }
          if (hoof) gloss *= 0.3
          if (name === 'coronet') lambert *= 0.73
        }
        if (cfg.fit === 'side') {
          shade += 0.25 * grain + 0.15 * patch
          if (head) {
            soot = clamp(soot + 0.52 * smooth((x - 78) / 28))
            gloss *= 0.56
            if (x > 88) lambert *= 1 - 0.42 * smooth((x - 88) / 30)
          }
          if (neck) lambert *= 0.79
          if (head) {
            soot = clamp(soot + 0.48 * smooth((x - 75) / 30))
            lambert *= 0.87
            shade -= 0.35 * Math.exp(-(((x - 8) / 22) ** 2 + ((y + 36) / 16) ** 2))
          }
        }
        if (cfg.fit === 'graze' && head) {
          white *= 0.74
          if (x > 103) soot = clamp(soot + 0.13)
          gloss *= 0.52
          shade += 0.4 * grain + 0.23 * g
        }
        if (cfg.fit === 'stand') {
          gloss *= 0.34
          shade += 0.13 * grain
          lambert *= 0.94
          if (head || neck || bar || (leg && y < 410)) white = clamp(0.17 + white * 0.64 + 0.13 * local)
          if (head) {
            white += 0.08 * smooth((x + 30) / 50)
            shade += 0.09 * smooth((x + 6) / 22)
          }
          if (head) {
            white += 0.58 * Math.exp(-(((x - 2) / 33) ** 2 + ((z + 2) / 10) ** 2))
            soot *= 0.73
            shade -= 0.24 * Math.exp(-(((x - 20) / 17) ** 2 + ((y + 31) / 13) ** 2))
          }
          if (neck) shade -= 0.2 * Math.exp(-(((x - 802 + 0.33 * (y - 175)) / 16) ** 2))
          if (leg && part.limb === 3 && y > 561) white = 0.9 * smooth((y - 561 + 14 * patch) / 23)
        }
        if (cfg.fit === 'rear') {
          const rim = (1 - vn) ** 1.5 * Math.max(0, ny + 0.6)
          gloss += 132 * rim
          shade += 0.5 * grain + 0.18 * g
          lambert *= 0.86 + 0.36 * rim
        }
        if (cfg.fit === 'stand' && leg) soot *= 0.62 + 0.38 * smooth((y - 350) / 110)
        if (head && cfg.fit === 'side') soot *= 0.75
        if (cfg.fit === 'snow' && (leg || bar || neck)) lambert *= 0.78
        if (cfg.fit === 'front' || cfg.fit === 'snow') {
          if (head) shade *= 1 + 0.22 * patch + 0.16 * g
          if (leg && part.limb > 1) lambert *= 0.58
          if (cfg.fit === 'front') lambert *= head ? 1.02 : 0.92
          if (cfg.fit === 'snow') {
            if (head) {
              const mask = smooth((x - 84 + patch * 10) / 31)
              gloss *= 0.28
              white = clamp(0.3 + white + 0.24 * patch) * (1 - 0.89 * mask)
              soot = clamp(soot + 0.45 * mask)
              shade += 0.32 * grain + 0.24 * patch
            }
            if (leg || bar || neck) {
              soot = 0.5 + 0.67 * local + 0.66 * patch
              shade += 0.4 * grain + 0.14 * g
            }
          }
          if (head) {
            const muzzle = smooth((x - 88) / 22)
            white *= 1 - 0.64 * muzzle
            soot = clamp(soot + 0.29 * muzzle)
            gloss *= 1 - 0.61 * muzzle
            shade -= 0.34 * Math.exp(-(((x - 10) / 22) ** 2 + ((zz - 37) / 10) ** 2))
          }
          if (cfg.fit === 'front') {
            shade += 0.39 * grain + 0.23 * g
            if ((leg && y < 460) || bar || neck) white += 0.17 + 0.29 * patch
          }
        }
      }
      // Facial ridge, rounded masseter and the dip at the throatlatch.
      // Anchor the lighting variation to the skin so it turns with the horse.
      if (head && ['stand', 'side', 'rear', 'graze', 'front', 'snow'].includes(cfg.fit)) {
        const F = (a, b) => Math.exp(-a * a - b * b)
        const cheek = Math.hypot((x + 9) / 44, (y - 11) / 43)
        const hollow = y + 22 - 0.31 * (x - 19) + 0.004 * (x - 34) * (x - 34)
        const rim = F((cheek - 0.91) / 0.19, (x + 7) / 56)
        const turn = smooth((zz - 10) / 24)
        shade +=
          turn *
          (0.22 * F((x + 6) / 29, (y - 6) / 29) -
            0.3 * rim -
            0.24 * F((x - 43) / 22, hollow / 6) +
            0.15 * F((x - 39) / 25, (hollow + 8) / 7))
        const eyeAt = cfg.fit === 'stand' ? 18 : cfg.fit === 'side' ? 8 : 12
        shade -= turn * 0.32 * F((x - eyeAt) / 17, (y + 31) / 10)
        shade += turn * 0.14 * F((x - eyeAt + 5) / 15, (y + 44) / 6)
        shade += 0.09 * grain + 0.05 * patch
        if (cfg.fit === 'stand') {
          const stripe = Math.abs(z + 2 + 0.13 * x + 3 * local)
          white += 0.68 * smooth((12 - stripe - 2 * g) / 5) * smooth((-y - 24) / 10) * F((x - 18) / 39, 0)
          white += 0.23 * F((x - 70) / 38, (y + 40) / 11)
          white *= 1 - 0.4 * smooth((x - 90) / 19)
          soot = clamp(soot + 0.14 * smooth((x - 85) / 16))
          shade -= 0.2 * F((x + 24) / 34, (y - 35) / 20)
        }
        if (cfg.fit === 'graze') {
          white += 0.35 * F((x - 26) / 28, (y + 34) / 11)
          shade += 0.26 * F((x - 14) / 35, (y - 20) / 29)
        }
        if (cfg.fit === 'front') {
          white += 0.36 * F((x - 56) / 43, (z + 1) / 11) + 0.29 * F((x - 85) / 17, z / 25)
          shade += 0.18 * F((x - 70) / 32, z / 20)
        }
        if (cfg.fit === 'snow') white += 0.17 * F((x - 61) / 46, z / 21)
        if (cfg.fit === 'rear') gloss += 17 * (1 - vn) ** 2
      }
      if (neck && cfg.fit === 'stand') {
        const t = smooth((x - 902) / 96)
        shade -= t * 0.58 * smooth((y - 185) / 68)
        shade += 0.1 * Math.sin(0.053 * x + 0.013 * y) * smooth((x - 734) / 100)
      }
      if (neck && cfg.fit === 'side') shade -= 0.37 * smooth((x - 830) / 90) * smooth((y - 207) / 42)
      for (let k = 0; k < 3; k++) {
        let c = mix(base[k], high[k], clamp(tint))
        c = mix(c, boot[k], soot)
        c = mix(c, (cfg.fit === 'snow' ? [225, 231, 231] : [222, 211, 188])[k], clamp(white))
        c = mix(c, [201, 143, 126][k], pink)
        if (hoof)
          c =
            [80, 67, 57][k] *
            (1 + 0.18 * local + 0.21 * noise(x * 1.1 + z * 0.96, y * 0.017) + 0.06 * Math.sin(y * 0.81))
        if (hoof) c *= 1 + 0.065 * Math.sin(0.8 * y + 0.4 * local) + 0.18 * noise(x * 1.5 + z * 1.7, 0.035 * y)
        if (hoof && cfg.fit === 'hoof') {
          const u = x * 0.71 + z,
            v = y + 0.97 * local + 1.5 * Math.sin(u * 0.14)
          const stripe = noise(u * 1.1 + 0.16 * y, 0.07 * y)
          const scar = Math.max(0, noise(u * 1.73 + 0.12 * y, 0.29 * y) - 0.24)
          c =
            [48, 45, 46][k] * (1 + 0.51 * stripe + 0.35 * patch + 0.36 * grain + 0.23 * noise(u * 0.17, v * 1.42)) +
            (54 * scar + 12 * local + 17 * g) * (1 + smooth((y - 620) / 9))
        }
        if (clay) c = [201, 183, 160][k]
        rgba[off + k] =
          c * lambert * (clay ? 1 : shade) +
          gloss * (clay ? 0.43 : 1 + grain * 0.69) +
          Math.max(0, -ny) * [4, 7, 12][k]
      }
      if (cfg.fit === 'front' || cfg.fit === 'snow' || cfg.fit === 'graze') {
        const grey = 0.3 * rgba[off] + 0.54 * rgba[off + 1] + 0.16 * rgba[off + 2]
        for (let k = 0; k < 3; k++)
          rgba[off + k] = mix(rgba[off + k], grey, cfg.fit === 'snow' ? 0.56 : cfg.fit === 'front' ? 0.39 : 0.08)
      }
      rgba[off + 3] = 255
    }
  // Thin tapered curves in the same depth buffer. Widths are in model plate units.
  // Blend the skin lighting across adjoining intersecting muscle sections.
  if (!quick && !flat && !wire) {
    const seam = ['stand', 'side', 'rear', 'graze'].includes(cfg.fit)
    const radius = seam
      ? Math.min(27, Math.max(3, Math.round(9 * scale)))
      : Math.min(12, Math.max(2, Math.round(6 * scale)))
    const src = rgba.slice()
    for (let y = radius; y < height - radius; y++)
      for (let x = radius; x < W - radius; x++) {
        const j = y * W + x,
          id = ix[j]
        if (!id) continue
        const name = surfaces[id].name
        if (
          !['barrel', 'neck', 'shoulder', 'haunch'].includes(name) &&
          !(name === 'head' && tex[3 * j] < 46 && ['graze', 'stand', 'rear', 'side'].includes(cfg.fit))
        )
          continue
        if (
          ix[j - radius] === id &&
          ix[j + radius] === id &&
          ix[j - radius * W] === id &&
          ix[j + radius * W] === id
        )
          continue
        let rr = 0,
          gg = 0,
          bb = 0,
          sum = 0
        const step = Math.max(1, radius >> 2)
        for (let a = -radius; a <= radius; a += step)
          for (let b = -radius; b <= radius; b += step) {
            const v = j + a * W + b
            if (!ix[v]) continue
            const edge = seam && ['neck', 'head'].includes(name) && ['neck', 'head'].includes(surfaces[ix[v]].name)
            if (Math.abs(depth[v] - depth[j]) > (edge ? 40 : 18)) continue
            if (edge && surfaces[ix[v]].name === 'head' && tex[3 * v] > 55) continue
            const w = 1 / (1 + (3 * (a * a + b * b)) / (radius * radius))
            rr += w * src[4 * v]
            gg += w * src[4 * v + 1]
            bb += w * src[4 * v + 2]
            sum += w
          }
        if (sum > 0) {
          const noise = 0.035 * table[j & 65535]
          for (let k = 0; k < 3; k++) rgba[4 * j + k] = mix(src[4 * j + k], [rr, gg, bb][k] / sum, 0.72 + noise)
        }
      }
  }
  if (cfg.detailedEye || cfg.detailedMuzzle) {
    const lens = cfg.detailedEye ? EyeStudy : MuzzleStudy
    lens.paint(model, W, height, { rgba, depth, pr, yaw, mode, light, scale, quick })
  }
  const groom = model.strands
  for (let i = 0; i < groom.length; i++) {
    const { p, r, col, kind } = groom[i],
      locks = kind === 'mane' || kind === 'tail' || kind === 'forelock'
    if (quick && locks && i % 2) continue
    if (
      (kind === 'lid' || kind === 'lash' || kind === 'rim' || kind === 'fold' || kind === 'sheen') &&
      p[0][2] * cos < -0.049
    )
      continue
    const taper = kind === 'feather' || locks || kind === 'lash' || kind === 'hair'
    let a = pr(p[0])
    for (let k = 1; k < p.length; k++) {
      const b = pr(p[k]),
        dx = b[0] - a[0],
        dy = b[1] - a[1]
      if (
        (a[0] < -10 && b[0] < -10) ||
        (a[0] > W + 10 && b[0] > W + 10) ||
        (a[1] < -10 && b[1] < -10) ||
        (a[1] > height + 10 && b[1] > height + 10)
      ) {
        a = b
        continue
      }
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))) || 1,
        u = k / (p.length - 1),
        w = Math.max(locks ? 0.45 : 0.05, scale * r * (taper ? 1.16 - 0.99 * u : 1))
      const high = locks ? Math.max(0, Math.sin(u * 9 + col[1] * 0.36)) * 16 : 0
      const pale = (kind === 'mane' && cfg.coat === 'flax') || cfg.coat === 'snow'
      const c = flat
        ? [24, 32, 27]
        : clay && locks
          ? [146, 128, 108]
          : locks
            ? hair.map((v, j) => v * (col[0] + 0.12 * Math.cos(4 * u)) + high * (pale ? 1.4 : 1) + 0.4 * j * high)
            : col
      for (let m = 0; m <= n; m++) {
        const f = m / n,
          x = a[0] + dx * f,
          y = a[1] + dy * f,
          z = mix(a[2], b[2], f)
        if (x < -w || x > W + w || y < -w || y > height + w || (water && y > waterY)) continue
        for (let yy = Math.max(0, Math.floor(y - w)); yy <= Math.min(height - 1, y + w); yy++)
          for (let xx = Math.max(0, Math.floor(x - w)); xx <= Math.min(W - 1, x + w); xx++) {
            const j = yy * W + xx
            if (z + 0.28 < depth[j]) continue
            const d = Math.sqrt((xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2)
            const ink =
              kind === 'feather'
                ? 0.26
                : kind === 'hair'
                  ? 0.36
                  : kind === 'fold'
                    ? 0.19
                    : kind === 'rim'
                      ? 0.42
                      : kind === 'lid'
                        ? 0.72
                        : kind === 'sheen'
                          ? 0.43
                          : locks
                            ? 0.87
                            : 1
            const alpha = clamp(w + 0.52 - d) * ink
            if (alpha === 0) continue
            const h = 4 * j,
              coverage = alpha + ((1 - alpha) * rgba[h + 3]) / 255,
              t = alpha / coverage
            for (let q = 0; q < 3; q++)
              rgba[h + q] = mix(
                rgba[h + q],
                c[q] *
                  (locks ? 1.04 - (0.18 * d) / w : 1) *
                  (cfg.fit === 'stand' && kind === 'forelock'
                    ? 2.35
                    : cfg.fit === 'side' && kind === 'forelock'
                      ? 0.36
                      : cfg.fit === 'rear' && kind === 'forelock'
                        ? 4.4
                        : cfg.fit === 'front' && kind === 'forelock'
                          ? 1.48
                          : 1),
                t,
              )
            rgba[h + 3] = 255 * coverage
            if (alpha > 0.51) depth[j] = z
          }
      }
      a = b
    }
  }
  return { rgba, pr, waterY, groundY }
}
export { render }
