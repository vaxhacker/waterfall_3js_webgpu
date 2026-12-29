import { seeded, grain } from './grain.mjs'
import * as Studies from './coats.mjs'
// Close-up muzzle. The section coordinates are shared with the skull builder.
// The cavity, movable nostril wing and both lips are part of the same mesh.
const unit = 330
const sat = x => Math.max(0, Math.min(1, x))
const step = x => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x))
const mix = (a, b, f) => a + (b - a) * f
const G = x => Math.exp(-x * x)
const seam = u => 1.55 + 0.475 * Math.max(0, 145 - u) + 5.4 * G((u - 103) / 4.7) + 5.43 * G((u - 119) / 10)
function nasal(u, v) {
  const y = u - 115.45,
    x = v + 5.85 + 0.16 * y - 0.008 * y * y
  const r = Math.sqrt((x / 11.35) ** 2 + (y / 10.1) ** 2)
  const fold = x + 1.65 + 0.54 * y + 0.013 * y * y
  const wing = G((r - 1.19) / 0.33)
  const well = step((1.04 - r) / 0.58) * step((fold + 1.1) / 4.3)
  const septum = G((fold + 3.3) / 3.2) * G((y + 0.7) / 8.2)
  return { x, y, r, fold, wing, well, septum }
}
function sculpt(u, v, z) {
  if (u < 70) return [u, v, z]
  const side = z < 0 ? -1 : 1,
    inside = Math.abs(z),
    weight = step((inside - 1) / 12)
  const { x, r, wing, well, septum } = nasal(u, v)
  const older = v - (5.7 + 0.45 * (136 - u) + 2 * Math.sin((u - 102) * 0.123))
  u += 1.52 * step((u - 93) / 15) * G(older / 1.66)
  const split = step((u - 99) / 9)
  const plane = 4.4 * wing - 11.2 * well + 5.6 * septum - 1.62 * G((r - 1.74) / 0.19) * step((x + 7) / 12)
  const tip = step((u - 114) / 21)
  const bridge = G((u - 116) / 12) * step((-v - 29) / 10)
  const roll = 7.7 + G((v + 9) / 13) * 2.59 + G((v - 14) / 12) * 1.47
  const arc = u + tip * roll + 1.55 * bridge
  const mouth = v - seam(arc)
  const groove = G(mouth / 2.72)
  const mouthHeight = 1.7 * G((mouth + 4.6) / 4) + 0.8 * G((mouth - 4.3) / 3) - 6.2 * groove
  const rear = 2.2 * G((u - 121) / 16) * step((v - 14) / 9)
  const depth = inside + weight * (plane + split * mouthHeight * step((inside - 9) / 11) + 1.4 * G((u - 119) / 21))
  const length = arc - 6.35 * step((u - 127) / 9) * groove + 1.55 * tip * G((v + 20) / 7.3) - 2.1 * tip * G(v / 3.8)
  const flare = 3 * G((u - 128) / 10) * step((-v - 12) / 8)
  const narrow = 2.7 * G((u - 115) / 15) * step((v - 13) / 10)
  return [length, v - 4.8 * bridge + rear - flare - narrow, side * depth]
}
function basis(model) {
  const [, , A] = model.config.head,
    c = Math.cos((A * Math.PI) / 180),
    s = Math.sin((A * Math.PI) / 180)
  const origin = model.joints.Cheek
  const world = (u, v, z) => [origin[0] + (u * c - v * s) / unit, origin[1] - (v * c + u * s) / unit, z / unit]
  const local = p => {
    const x = (p[0] - origin[0]) * unit,
      y = (origin[1] - p[1]) * unit
    return [x * c + y * s, y * c - x * s, p[2] * unit]
  }
  return { world, local, origin, c, s }
}
function landmarks(model, side = -1) {
  const { local } = basis(model),
    surface = model.surfaces.find(s => s.name === 'head')
  const points = {
    noseLeft: [117.1, -17.4],
    noseRight: [117.2, 5.65],
    noseTop: [105.1, -4.3],
    noseBase: [125.8, -7],
    nostril: [115.4, -4.8],
    wing: [113.7, 2.5],
    bridge: [103, -7.5],
    flap: [116, -9],
    corner: [102, 25.6],
    upper: [146, -8],
    lower: [145, 10],
    mouth: [121, seam(121)],
  }
  const gaps = {},
    result = {}
  for (const { p } of surface.verts) {
    const [u, v, z] = local(p)
    if (u < 83 || z * side < 0) continue
    for (const key in points) {
      const [a, b] = points[key],
        d = (u - a) ** 2 + (v - b) ** 2
      if (!result[key] || d < gaps[key]) {
        result[key] = p
        gaps[key] = d
      }
    }
  }
  return result
}
const noiseTable = grain(8743)
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const a = (i & 255) + (j & 255) * 256,
    b = ((i + 1) & 255) + (j & 255) * 256
  return mix(
    mix(noiseTable[a], noiseTable[b], x - i),
    mix(noiseTable[(a + 256) & 65535], noiseTable[(b + 256) & 65535], x - i),
    y - j,
  )
}
function paint(model, W, H, state) {
  const { rgba, depth, pr, yaw = 0, mode = 'Coat', light = 'Day', scale } = state
  if (mode === 'Outline' || mode === 'Wire') return
  const { origin, c, s } = basis(model),
    [cx, cy, cz] = pr(origin)
  const sn = Math.sin((yaw * Math.PI) / 180),
    cs = Math.cos((yaw * Math.PI) / 180)
  const clay = mode === 'Clay',
    soft = light === 'Soft',
    dark = light === 'Dusk'
  const exposure = dark ? 0.61 : soft ? 0.91 : 1
  const texel = sat(scale / 6.7)
  const coat = model.config.coat
  const [coatBase] = Studies.color[coat]
  for (let iy = 0; iy < H; iy++) {
    const dy = (iy + 0.5 - cy) / scale
    for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix,
        k = i * 4,
        dz = depth[i] - cz
      if (!Number.isFinite(dz)) continue
      const dx = (ix + 0.5 - cx) / scale,
        cameraX = cs * dx + sn * dz
      const u = c * cameraX + s * dy,
        v = c * dy - s * cameraX,
        z = Math.abs(cs * dz - sn * dx)
      if (u < 58 || u > 160 || z > 48 || v < -54 || v > 49) continue
      // The same coordinates as the sculpture, reconstructed from projected depth.
      const weight = step((u - 58) / 30)
      const { x, r, fold, wing, well } = nasal(u, v)
      const tip = step((u - 135) / 7)
      const mouth = v - seam(u) + tip * 1.2
      const split = step((u - 99) / 6) * Math.max(tip, step((z - 4) / 8))
      const mid = noise(u * 0.46 + z * 0.11, v * 0.44 - z * 0.18),
        fine = noise(u * 2.6 + z * 1.4, v * 2.2 - z * 0.75)
      const grain = noise(u * 7.3 + z * 2.7, v * 6.7 - z * 1.95)
      const flow = 0.08 * v - 0.026 * u - 0.17 * z + mid * 0.83
      const silk = noise(v * 6.3 + flow * 1.8 + fine * 0.49, u * 1.73 + z * 0.7 + fine * 0.81)
      const skin = step((u - 78 + mid * 2 + fine * 2) / 30)
      const hair = (0.63 * grain + 0.52 * silk + 0.27 * fine) * texel
      const oxide = 0.34 * mid + 0.42 * fine + 0.63 * grain
      const snip = step((27 - z + 1.6 * mid + fine + grain) / 1.35) * step((-v - 17 + 2 * mid) / 12)
      const jawSide = step((mouth + 0.5) / 2.4)
      const pink =
        step(
          (u -
            139 +
            mid * 1.45 +
            fine +
            0.55 * grain +
            1.1 * Math.sin(0.53 * v + mid) +
            (0.27 * (v - 12) ** 2) / 5) /
            1.7,
        ) * jawSide
      const pale = step((u - 134 + mid * 4 + fine * 1.5 + grain) / 9) * (1 - jawSide)
      const shadow = step((-u + 101) / 22) * step((-v + 5) / 38)
      let red = mix(147 + 35 * shadow, 48, skin),
        green = mix(160 + 34 * shadow, 61, skin),
        blue = mix(180 + 32 * shadow, 81, skin)
      const lightPatch = step(0.35 + (0.2 * mid + 0.14 * fine + 0.4 * grain) * texel)
      const tint = step((u - 93) / 28)
      const patch = sat(snip + pink)
      red = mix(red, 199 + 22 * lightPatch, patch) + 75 * pale
      green = mix(green, 186 + 8 * lightPatch - 32 * tint, patch) + 69 * pale
      blue = mix(blue, 195 + 7 * lightPatch - 41 * tint, patch) + 35 * pale
      const bodyShade =
        0.94 + 0.063 * mid + 0.087 * noise(u * 0.27, v * 0.21) + (0.57 - 0.3 * patch) * hair + 0.17 * oxide
      const contact = 1 - 0.87 * split * G(mouth / 1.05) - 0.8 * well
      const sideWall = step((z - 4) / 14)
      const ridge = G((r - 1.16) / 0.34)
      const creases = G((r - 1.76 - mid * 0.045) / 0.083) * step((x + 4) / 9) * step((3.1 - r) / 2)
      const dip = step((1.07 - r) / 0.59) * step((fold + 0.5) / 4) * sideWall
      const deep = G((u - 103) / 1.9) * G((mouth - 0.3) / 5.2)
      const corner = G((u - 102) / 1.2) * G((mouth - 1.6) / 4.1) * step((z - 2) / 7)
      const naris = step((fold + 1) / 3.2) * step((1 - r) / 0.49) * sideWall
      const crinkle = G((u - 105) / 10) * G((mouth + 3) / 3.9)
      const wrinkle = Math.cos(u * 1.97 + v * 0.94 + mid * 0.92)
      let shadowing =
        (1 - 0.39 * creases + 0.35 * ridge - 0.41 * deep - 0.15 * crinkle * wrinkle - 0.25 * corner) * bodyShade
      shadowing *= 1 - 0.13 * split * G((mouth + 4.7 + 0.52 * mid) / 0.54)
      shadowing *= 1 - 0.13 * G((u - 101 + v * 0.084 + mid) * 1.3) * step((v - 13) / 7)
      const pores = step((noise(2.5 * u, 2.7 * v) + 0.7 * noise(3 * u, 2.9 * z) - 0.45) * 6)
      shadowing *= 1 - 0.26 * pores * skin
      shadowing *= 1 - 0.47 * naris
      // Dark follicles in the short hair above the soft parts.
      const dotted = step((noise(0.85 * u + 0.11 * z + 0.067 * grain, 0.76 * v + 0.24 * z) - 0.33) * 6)
      shadowing *= 1 - 0.38 * dotted * step((110 - u) / 9)
      // Depth gradients follow the actual raised wing, recessed nasal opening and split lip.
      const h = Math.max(1, Math.round(0.29 * scale)),
        l = i - Math.min(ix, h),
        rt = i + Math.min(W - 1 - ix, h)
      const top = i - W * Math.min(iy, h),
        bot = i + W * Math.min(H - 1 - iy, h)
      let dxz = ((depth[l] - depth[rt]) * scale) / (2 * h),
        dyz = ((depth[top] - depth[bot]) * scale) / (2 * h)
      if (!Number.isFinite(dxz)) dxz = 0
      if (!Number.isFinite(dyz)) dyz = 0
      const inv = 1 / Math.sqrt(1 + dxz * dxz + dyz * dyz)
      const nx = dxz * inv,
        ny = dyz * inv
      const lambert = 0.61 + 0.15 * inv + 0.37 * sat(-0.44 * nx - 0.66 * ny + 0.62 * inv)
      const wet = step((u - 86) / 24)
      const rough = 0.43 + 0.27 * mid + 0.33 * fine + 0.59 * grain
      const glint = Math.max(0, -0.22 * nx - 0.37 * ny + 0.88 * inv + 0.035 * oxide)
      const sheen = (23 * G((mouth + 0.63) / 0.45) * split + 29 * wing + 23 * glint ** 13) * wet * rough
      const fleck = step((noise(u * 1.13, v * 1.6) + 0.53 * mediumNoise(u, v) - 0.21) * 5)
      const salt = G((mouth - 1.28) / 0.82) * step((u - 108) / 7) * step((131 - u) / 10) * fleck
      const bristle = step((1 - r) / 0.41) * G((fold + 2.1) / 4.2) * sideWall
      const lipFold = 1 - 0.48 * tip * G(mouth / 2.26)
      const diffuse =
        exposure *
        lambert *
        (clay ? 1 - 0.42 * dip - 0.3 * split * G(mouth / 1.29) : shadowing * lipFold * Math.max(0.03, contact))
      const highlight = clay
        ? 0
        : exposure * (sheen * step((1 - dip) * 1.4) + 126 * salt + bristle * (37 + 41 * silk))
      for (let j = 0; j < 3; j++) {
        let pigment = clay ? 201 - 19 * j : j === 0 ? red : j === 1 ? green : blue
        if (!clay && coat !== 'grey') {
          if (coat === 'snow') pigment *= 1 + 0.34 * (1 - skin)
          else pigment = mix(coatBase[j], 47 - 3 * j, skin) + 29 * pale
        }
        const color = pigment * diffuse + highlight * (0.88 + 0.08 * j)
        rgba[k + j] = mix(rgba[k + j], color, weight)
      }
    }
  }
  if (!clay) whiskers(model, W, H, state, exposure)
}
// Follicle roots follow the actual deformed vertices. Every curve is in
// skull space, sampled into the same depth buffer as the surrounding skin.
function whiskers(model, W, H, { rgba, depth, pr, scale, quick }, exposure) {
  const { local, world } = basis(model)
  const surface = model.surfaces.find(s => s.name === 'head')
  const random = seeded(317791)
  function curve(from, du, dv, dz, bend, width, tone, opacity) {
    const [u, v, z] = from
    let p = pr(world(u, v, z))
    if (p[0] < -35 * scale || p[0] > W + 35 * scale || p[1] < -35 * scale || p[1] > H + 35 * scale) return
    const seg = quick ? 3 : 6
    for (let j = 1; j <= seg; j++) {
      const t = j / seg,
        f = t * (1 - t)
      const q = pr(world(u + du * t + bend * f, v + dv * t + bend * 0.48 * f, z + dz * t * (1.39 - 0.39 * t)))
      const count = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1])))
      const radius = scale * width * (1 - 0.79 * t)
      for (let n = 0; n < count; n++) {
        const r = n / count,
          x = mix(p[0], q[0], r),
          y = mix(p[1], q[1], r),
          d = mix(p[2], q[2], r)
        if (x < -radius || x > W + radius || y < -radius || y > H + radius) continue
        for (let a = Math.max(0, Math.floor(x - radius - 0.5)); a <= Math.min(W - 1, x + radius + 0.5); a++)
          for (let b = Math.max(0, Math.floor(y - radius - 0.5)); b <= Math.min(H - 1, y + radius + 0.5); b++) {
            const idx = b * W + a
            if (depth[idx] > d + 0.21) continue
            const dist = Math.hypot(a + 0.5 - x, b + 0.5 - y)
            const alpha = opacity * sat(radius + 0.51 - dist) * sat(radius * 2.25)
            if (alpha === 0) continue
            const previous = rgba[idx * 4 + 3] / 255,
              coverage = alpha + (1 - alpha) * previous
            for (let k = 0; k < 3; k++)
              rgba[4 * idx + k] = mix(rgba[4 * idx + k], tone * (0.92 + 0.062 * k) * exposure, alpha / coverage)
            rgba[idx * 4 + 3] = coverage * 255
          }
      }
      p = q
    }
  }
  for (const vertex of surface.verts) {
    const [u, v, z] = local(vertex.p),
      side = Math.sign(z)
    if (u < 80 || !side) continue
    const { y, r, fold } = nasal(u, v)
    const mouth = v - seam(u)
    if (r < 1.22 && fold < -0.14 && Math.abs(z) > 14) {
      // Pale guard hairs form a short brush on the inner lip of the nostril.
      const bristles = quick ? 3 : 17
      for (let n = 0; n < bristles; n++) {
        const l = 0.55 + random(),
          q = step((fold + 6) / 6)
        const base = [u + 0.96 * (random() - 0.5), v + 2.45 * (random() - 0.5), z + side * 0.23]
        const tipU = l * (-1.45 - 0.93 * q + 0.16 * y + 0.95 * random()),
          tipV = l * (1.7 + q + 1.28 * random())
        const tone = 61 + random() * 116
        curve(
          base,
          tipU,
          tipV,
          side * (1.85 + random() * 1.74),
          1.1 + 1.25 * random(),
          0.031 + random() * 0.033,
          tone,
          0.47 + 0.19 * random(),
        )
      }
    }
    if (quick && random() < 0.42) continue
    if (u > 97 && u < 142 && v > 4 && r > 1.54 && mouth < -0.75 && Math.abs(z) > 17 && random() < 0.116) {
      const long = 6 + random() * 15
      curve(
        [u, v, z],
        long * (0.16 + 0.89 * random()),
        long * (0.67 + 0.56 * random()),
        side * long * (0.55 + random() * 0.39),
        random() * 13 - 6,
        0.047 + random() * 0.042,
        126 + random() * 104,
        0.42,
      )
    } else if (u > 106 && u < 144 && mouth > 2 && v > 12 && random() < 0.071) {
      const long = 8 + random() * 15
      curve(
        [u, v, z],
        long * (0.17 + 0.73 * random()),
        long * (0.83 + 0.33 * random()),
        side * long * 0.48,
        random() * 16 - 9,
        0.048 + random() * 0.047,
        137 + random() * 95,
        0.35,
      )
    } else if (u < 131 && v < -28 && random() < 0.025) {
      curve(
        [u, v, z],
        random() * 21 - 13,
        -8 - random() * 17,
        side * 9,
        random() * 21 - 9,
        0.048 + random() * 0.032,
        127 + random() * 98,
        0.45,
      )
    } else if (u > 131 && random() < 0.088) {
      curve(
        [u, v, z],
        1.6 + random() * 3.1,
        random() * 4.4 - 2.2,
        side * (1.8 + random() * 0.58),
        random() * 2 - 1,
        0.029 + random() * 0.035,
        112 + random() * 118,
        0.35,
      )
    }
  }
}
function mediumNoise(u, v) {
  return noise(u * 4, v * 4)
}
export { sculpt, paint, landmarks }
