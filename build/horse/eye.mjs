import { seeded, grain } from './grain.mjs'

// Horse 11. Two mirrored orbital frames in the same metre space as the skull.
// The cornea is a spherical cap. The eyelid curves slide over the cap as
// the horse blinks, while the environment moves with the reflected view ray.
const unit = 330,
  R = 14.6,
  apex = 3.55,
  chord = 10.35
const roll = 0.458,
  C = Math.cos(roll),
  S = Math.sin(roll)
const sat = x => Math.max(0, Math.min(1, x))
function step(x) {
  x = sat(x)
  return x * x * (3 - 2 * x)
}
const mix = (a, b, f) => a + (b - a) * f
const bell = x => Math.exp(-x * x)
const noiseTable = grain(12081)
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
function basis(model, side) {
  const p = model.joints.Eye
  const origin = [p[0], p[1], side * (Math.abs(p[2]) + 2.4 / unit)]
  const c = Math.cos(0.738),
    s = Math.sin(0.738),
    a = Math.cos(0.239),
    b = Math.sin(0.239)
  // Local u points toward the muzzle, v down, w away from the head.
  const U = [c, 0, -side * s],
    V = [s * b, -a, side * c * b],
    N = [s * a, b, side * c * a]
  const world = (u, v, w) => origin.map((x, i) => x + (u * U[i] + v * V[i] + w * N[i]) / unit)
  return { origin, U, V, N, world }
}
function edges(x, open) {
  const q = Math.min(1, Math.max(-1, x / chord)),
    f = 1 - q * q
  const round = f ** 0.674
  const seam = (1.45 - 0.55 * q) * round - 0.38
  return [
    seam - open * round * (8.65 + 1.46 * q - 0.7 * Math.sin(5 * q)),
    seam + open * round * (5.84 - 0.84 * q + 1.55 * bell((q - 0.07) * 3)),
  ]
}
const heightAt = (u, v) => apex - R + Math.sqrt(Math.max(0, R * R - u * u - v * v))
function landmarks(model, side = 1) {
  const { world } = basis(model, side)
  const at = (x, y) => world(C * x - S * y, S * x + C * y, heightAt(x, y))
  const [a, b] = edges(0, model.blink)
  return {
    outer: at(-chord, edges(-chord, model.blink)[0]),
    inner: at(chord, edges(chord, model.blink)[0]),
    upper: at(0, a),
    lower: at(0, b),
    pupil: world(-0.67, 0.29, heightAt(-0.67, 0.29)),
  }
}
function paint(model, W, H, state) {
  if (state.mode === 'Outline') return
  for (const side of [1, -1]) renderOrbit(model, W, H, state, side)
}
function renderOrbit(model, W, H, { rgba, depth, pr, yaw = 0, mode = 'Coat', light = 'Day', scale, quick }, side) {
  const { origin, U, V, N, world } = basis(model, side)
  const [cx, cy, cz] = pr(origin),
    sn = Math.sin((yaw * Math.PI) / 180),
    cs = Math.cos((yaw * Math.PI) / 180)
  const toward = v => sn * v[0] + cs * v[2],
    right = v => cs * v[0] - sn * v[2]
  const du = toward(U),
    dv = toward(V),
    dn = toward(N)
  if (dn < 0.05) return
  const ru = right(U),
    rv = right(V),
    rn = right(N)
  const clay = mode === 'Clay',
    wire = mode === 'Wire',
    soft = light === 'Soft',
    dark = light === 'Dusk'
  const open = model.blink,
    blend = step((dn - 0.05) / 0.35)
  const exposure = dark ? 0.68 : soft ? 0.85 : 1
  const x0 = Math.max(0, Math.floor(cx - 51 * scale)),
    x1 = Math.min(W, Math.ceil(cx + 51 * scale))
  const y0 = Math.max(0, Math.floor(cy - 43 * scale)),
    y1 = Math.min(H, Math.ceil(cy + 43 * scale))
  const texel = sat(scale * 0.125),
    aa = Math.max(0.055, 1 / scale),
    irisX = -0.67,
    irisY = 0.29
  for (let iy = y0; iy < y1; iy++) {
    const dy = (iy + 0.5 - cy) / scale
    for (let ix = x0; ix < x1; ix++) {
      const i = iy * W + ix,
        k = 4 * i,
        dz = depth[i] - cz
      if (!Number.isFinite(dz) || Math.abs(dz) > 57) continue
      const dx = (ix + 0.5 - cx) / scale
      // Reconstruct the existing skin in eye space, then intersect the camera
      // ray with the sphere. A separate shell and depth test prevent eye bleed.
      let u = dx * ru + dz * du,
        v = dx * rv - dy * V[1] + dz * dv,
        w = dx * rn - dy * N[1] + dz * dn
      if (w > 7 || w < -34 || u * u + v * v > 2550) continue
      const p = w + R - apex,
        along = u * du + v * dv + p * dn
      const discr = along * along - (u * u + v * v + p * p - R * R)
      let cap = 0
      if (discr > 0) {
        const h = Math.sqrt(discr) - along
        if (h > -0.5 && h < 18 && w + h * dn > -4.2) {
          cap = Math.max(0, h) * step((w + h * dn + 4.2) * 0.53)
          u += du * cap
          v += dv * cap
          w += dn * cap
        }
      }
      const radius = u * u + v * v
      if (radius > 2480) continue
      const lo = noise(u * 0.67, v * 0.67),
        medium = noise(2 * u, 2 * v),
        grain = noise(5.3 * u, 5.3 * v)
      const skinWeight = step((46 - Math.sqrt(radius)) / 18) * blend * step((w + 30) / 17)
      if (skinWeight <= 0) continue
      const a = C * u + S * v,
        b = C * v - S * u
      const [upper, lower] = edges(a, open),
        o = Math.max(0, Math.abs(a) - chord)
      const upperD = upper - b,
        lowerD = b - lower
      const outer = Math.max(upperD, lowerD)
      const d = o > 0 ? Math.sqrt(o * o + outer * outer) : outer
      const dupper = upperD >= lowerD
      const ball = cap > 0 ? step((0.025 - d) / aa + 0.5) * step(open * 14) : 0
      const creaseNoise = 0.29 * medium + 0.09 * grain + 0.31 * lo
      let red = rgba[k],
        green = rgba[k + 1],
        blue = rgba[k + 2]
      if (!clay && !wire) {
        // Short coat. A slowly varying growth field flows around the orbital ridge.
        const f = Math.sin(v * 0.15 + u * 0.04) + 1.7 * noise(u * 0.11, v * 0.13)
        const shaft = u + 0.07 * v - 0.003 * v * v - 1.32 * f - 0.33 * lo
        const hair = noise(7.9 * shaft, v * 1.13 - 0.74 * lo) + 0.42 * noise(4.8 * (shaft + 0.2 * lo), v * 1.83)
        const spot = noise(u * 1.8 + v * 0.25, v * 1.55 + u * 0.4)
        const fiber = (0.64 * hair + 0.74 * grain + 0.31 * medium + 0.19 * spot) * texel
        const under = step((b - 4) / 19) * step((-a + 9) / 17)
        const lit = 0.72 + 0.41 * under - 0.21 * step((12 - b) / 25) + 0.17 * lo + 0.1 * noise(a * 0.23, b * 0.23)
        const fine = 1 + 0.78 * fiber
        red *= lit * fine
        green *= lit * fine
        blue *= lit * fine
        const pore = step((spot + 0.16) * 3.1) * step((grain + 0.25) * 2.8)
        const darken = step((15 - d + creaseNoise * 1.55) / 12)
        const oxide = (0.38 * spot + 0.3 * medium + 0.31 * grain) * texel
        const glisten = step((6 - d) / 5) * Math.max(0, spot + 0.2) * step((a + 4) * 0.22)
        const skinSpec =
          88 *
          step((creaseNoise + 0.11) * 6) *
          (0.42 + 0.58 * step((b + 1) / 8)) *
          (0.4 + 0.6 * step((a - 2) / 7)) *
          glisten
        const brow = step((4.4 - d) / 2.8)
        const level = (22 + 6 * lo + 17 * oxide + 7 * pore + skinSpec) * exposure
        red = mix(red, level * 0.98 + 3, darken)
        green = mix(green, level, darken)
        blue = mix(blue, level * (0.82 + 0.15 * brow), darken)
      }
      if (d < 12) {
        const s = d + 0.18 * creaseNoise,
          margin = Math.exp(-Math.abs(s) * 1.9)
        // Soft rolled rims, a moist tear line and smaller broken creases.
        const nearNose = step((a - 4) / 7)
        const fold = s - (dupper ? 5.8 : 3.5) + 0.67 * Math.sin(0.31 * a + 0.19 * d) + 0.16 * lo
        const wrap = step((chord + 4 - Math.abs(a)) / 5)
        const long = wrap * step((10 - d) * 0.28)
        let lightness = 1 - 0.57 * margin
        lightness +=
          long *
          (0.22 * bell((s - 1.4) * 1.42) -
            0.35 * bell((s - 2.15) * 3.2) -
            0.51 * bell(fold * 2.2) +
            0.19 * bell((fold + 0.62) * 2.5) -
            0.28 * bell((fold - 1.48) * 2.6) +
            0.27 * bell((fold - 1.96) * 3.1))
        if (dupper) lightness -= 0.39 * bell((s - 1.36) * 0.67) * wrap
        else lightness += 0.15 * bell((s - 1.14) * 1.3) * wrap
        const damp = (0.9 + 1.15 * grain + 0.4 * medium + 0.56 * lo) * exposure
        const shine =
          (dupper ? 9 : 73) * bell((s - 0.24) * 8.6) * damp * wrap +
          (4 + 14 * nearNose) * bell((s - 0.6) * 2.7) * damp
        red = red * lightness + 0.61 * shine
        green = green * lightness + 0.81 * shine
        blue = blue * lightness + shine
        if (wire && Math.abs(d) < 0.2) red = green = blue = 18
      }
      if (ball > 0) {
        // Refraction through the shallow corneal dome moves the iris behind the lids.
        const xx = u - irisX + 0.97 * du,
          yy = v - irisY + 0.97 * dv
        const r = Math.sqrt(xx * xx + yy * yy)
        const phase = Math.atan2(yy, xx),
          nx = u / R,
          ny = v / R,
          nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
        const facing = sat(nx * du + ny * dv + nz * dn)
        const bottom = step((yy + 2) * 0.24)
        const radial = noise(phase * 49 + r * 0.35, r * 0.42) + 0.57 * noise(phase * 88 + lo, r * 0.81)
        const amber = step((r - 3) * 0.33) * step((6.8 - r) * 0.74)
        const ring = step((r - 6.85 + 0.17 * medium) * 3.6)
        const core = step((r - 7.45 + 0.21 * lo) * 2.4)
        const lum =
          exposure * (0.52 + 0.58 * bottom) * (0.94 + 0.32 * radial + 0.32 * lo + 0.21 * medium) * (1 - 0.76 * ring)
        const en = (0.81 + 0.44 * grain + 0.38 * medium + 0.63 * lo) * (0.11 + 0.89 * step((xx - 1.2) / 6.7))
        let R0 = mix((48 + 21 * amber) * lum, 86 * en * exposure, core)
        let G0 = mix((18 + 14 * amber) * lum, 64 * en * exposure, core)
        let B0 = mix((11 + 6 * amber) * lum, 33 * en * exposure, core)
        const ridges = Math.max(
          0,
          0.74 * noise(xx * 1.2, 1.7) + 0.71 * noise(xx * 0.58, 1.4) + 0.54 * noise(xx * 2.6, 2.1),
        )
        const slope = yy + 0.11 * xx
        const pupil = step((1 - (Math.abs(xx) / 5.28) ** 3.5 - (Math.abs(slope) / 2.11) ** 2 + 0.07 * medium) * 7)
        const fringe =
          step((2.62 - slope - 0.067 * xx * xx) * 3) *
          step((slope + 2.86 - 0.06 * xx * xx) * 4) *
          step((4.51 - Math.abs(xx)) * 3)
        const darkness = Math.max(pupil, fringe * step((ridges + 0.19) * 3))
        R0 = mix(R0, 5, darkness)
        G0 = mix(G0, 3, darkness)
        B0 = mix(B0, 6, darkness)
        // Reflected hemisphere, with an uneven horizon, an opening in the
        // foliage and broken sky highlights. The pupil remains visible below it.
        const rx = 2 * facing * nx - du,
          ry = 2 * facing * ny - dv,
          rz = 2 * facing * nz - dn
        const hx = rx + 0.22 * ry,
          horizon = ry + 0.18 * rx + 0.12 + 0.2 * (1 - rz)
        const twigs = 0.17 * noise(17 * hx, 4 * horizon) + 0.072 * noise(53 * hx, 9 * horizon)
        const tree = 0.115 + 0.22 * bell((hx - 0.56) * 7) + 0.08 * bell((hx + 0.43) * 11) + twigs
        const field = step((0.39 - horizon) * 4.2) * step((horizon + 0.32) * 5)
        const ridge =
          step((0.21 - Math.abs(horizon - 0.07 + 0.25 * twigs)) * 14) * step((0.57 - Math.abs(hx + 0.14)) * 17)
        const bough =
          step((0.029 - Math.abs(horizon - 0.062 + 0.27 * hx * hx - 0.12 * twigs)) * 47) *
          step((0.57 - Math.abs(hx + 0.14)) * 20)
        const sky = step((-horizon - tree) * 15)
        const opening = step((0.66 - Math.abs(hx + 0.19) + twigs * 1.7) * 8) * step((horizon + 0.67 + twigs) * 12)
        const patch = sky * opening
        const lightStrip =
          step((0.062 - Math.abs(horizon + 0.49) + 0.47 * twigs) * 31) * step((0.63 - Math.abs(hx + 0.15)) * 11)
        const wet = step((0.62 - Math.abs(hx + 0.12)) * 7) * bell((horizon + 0.58 + 0.06 * noise(hx * 29, 1)) * 28)
        const sparkle = step(
          (1 + 0.7 * medium + 1.3 * grain - ((hx + 0.66) * 13) ** 2 - ((horizon + 0.46 + 0.32 * twigs) * 22) ** 2) *
            2,
        )
        const reeds = step((noise(hx * 58, 2 + horizon * 4) + 0.3 * noise(hx * 119, 9) + 0.11) * 3)
        const silhouette = 0.19 + 0.81 * step((Math.abs(hx - 0.31) + 0.48 * (horizon - 0.06) + 0.24 * twigs) * 15)
        const glint =
          (wet * 122 + sparkle * 201 + (lightStrip * 76 + patch * 38) * (0.92 + 0.1 * reeds) * silhouette) *
          exposure *
          (soft ? 0.72 : 1)
        const sheen = 21 * (1 - facing) ** 2 + 8 * sky
        const shadow = step(-upperD * 0.46) * (0.45 + 0.55 * step(-d * 0.79))
        const bounce =
          step(-d * 1.26) * (0.52 + 0.48 * silhouette) * step((0.98 - Math.abs(rx)) * 4) * step((rz + 0.18) * 2.1)
        let cr = R0 * 0.63 * shadow + bounce * (glint * 0.92 + field * 9 + sheen * 0.55 + ridge * 6 - bough * 9)
        let cg = G0 * 0.7 * shadow + bounce * (glint * 1.09 + field * 19 + sheen * 0.88 + ridge * 8 - bough * 19)
        let cb = B0 * 0.77 * shadow + bounce * (glint * 1.27 + field * 18 + sheen * 1.43 + ridge * 5 - bough * 12)
        const edge = bell((r - 6.84) * 4.4) * step((xx - 0.6) * 0.27) * 24 * exposure
        cr += edge * 0.26 + 4
        cg += edge * 0.57 + 4
        cb += edge + 7
        if (clay) {
          cr = 117 * facing
          cg = 99 * facing
          cb = 82 * facing
        }
        if (wire) {
          const line = Math.min(Math.abs(r - 6.52), Math.abs(pupil - 0.5) * 0.55, Math.abs(u % 2), Math.abs(v % 2))
          cr = cg = cb = line < 0.12 ? 24 : 132
        }
        red = mix(red, cr, ball)
        green = mix(green, cg, ball)
        blue = mix(blue, cb, ball)
      }
      rgba[k] = mix(rgba[k], red, skinWeight)
      rgba[k + 1] = mix(rgba[k + 1], green, skinWeight)
      rgba[k + 2] = mix(rgba[k + 2], blue, skinWeight)
      depth[i] += cap + Math.max(0, 0.55 * bell(d * 0.65) * dn)
    }
  }
  if (dn > 0.25) lashes({ world, side, open, exposure, blend }, W, H, { rgba, depth, pr, scale, clay, quick })
}
function lashes({ world, open, exposure, blend }, W, H, { rgba, depth, pr, scale, clay, quick }) {
  const random = seeded(49541)
  for (let i = 0; i < 154; i++) {
    const x = -10 + 18.2 * random(),
      e = edges(x, open)
    const g = 0.7 * random(),
      y = e[0] - 0.61 - g,
      rootW = heightAt(x, y) + 0.85 + g
    const u = C * x - S * y,
      v = S * x + C * y
    const L = (4.2 + random() * 6.03) * (0.46 + 0.57 * step((7 - x) / 9))
    const slope = 0.34 + random() * 0.63 + 0.18 * Math.sin(1.6 * x)
    const tone = (10 + random() ** 7 * 48) * exposure
    let p = pr(world(u, v, rootW)),
      radius = 0.021 + random() * 0.038
    if (quick && i % 2) continue
    for (let j = 1; j <= 8; j++) {
      const t = j / 8
      const q = pr(world(u - L * t, v + L * t * (slope - 0.21 * t), rootW + L * t * (1.48 - 0.67 * t)))
      const steps = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]))),
        r = scale * radius * (1 - t * 0.82)
      for (let m = 0; m < steps; m++) {
        const f = m / steps,
          x = mix(p[0], q[0], f),
          y = mix(p[1], q[1], f),
          z = mix(p[2], q[2], f)
        for (let a = Math.max(0, Math.floor(x - r - 0.5)); a <= Math.min(W - 1, x + r + 0.5); a++)
          for (let b = Math.max(0, Math.floor(y - r - 0.5)); b <= Math.min(H - 1, y + r + 0.5); b++) {
            const idx = b * W + a
            if (depth[idx] > z + 0.19) continue
            const dist = Math.hypot(a + 0.5 - x, b + 0.5 - y)
            const alpha = blend * 0.72 * sat(0.51 + r - dist) * sat(r * 2.3)
            if (alpha <= 0) continue
            for (let h = 0; h < 3; h++)
              rgba[4 * idx + h] = mix(rgba[4 * idx + h], clay ? 79 : tone * (1.2 - h * 0.14), alpha)
            rgba[4 * idx + 3] = Math.max(rgba[4 * idx + 3], alpha * 255)
          }
      }
      p = q
    }
  }
}
export { paint, landmarks }
