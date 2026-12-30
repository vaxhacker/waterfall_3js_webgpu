import type { Orbit } from '@phosphor/sdk/programs'
import type { Motion } from '@phosphor/sdk/music'
import { palettes, type Scene } from '@phosphor/sdk/model'

// Cyclic palette used by both the escape contours and the trapped filaments.
// Build it once, rather than parsing a colour at each orbit.
export const ramps = palettes.map(({ colors }) => {
  const rgb = colors.map(c => [1, 3, 5].map(start => parseInt(c.slice(start, start + 2), 16)))
  const ramp = new Uint8Array(1024 * 3)
  for (let i = 0; i < 1024; i++) {
    const t = (i / 1024) * rgb.length
    const a = Math.floor(t)
    for (let k = 0; k < 3; k++)
      ramp[3 * i + k] = rgb[a]![k]! * (1 - t + a) + rgb[(a + 1) % rgb.length]![k]! * (t - a)
  }
  return ramp
})

/** Keep the same orbit, audio offsets and palette when switching renderers. */
export function orbitFrame(h: number, o: Orbit, scene: Scene, m: Motion, t: number) {
  const ramp = ramps[scene.palette]!
  const zoom = o.juliaZoom * 2 ** (o.orbitZoom + scene.depth) * (scene.zoom / 100) * (1 + m.zoom)
  // Move in units of the current view so a deep dive stays near its target.
  const depthWeight = 1 / (1 + 0.13 * scene.depth)
  const phase = t * 0.49
  const drift = scene.drift ? depthWeight : 0
  const scale = (2.6 / (h * zoom)) * (1 + 0.14 * drift * Math.sin(phase * 1.47))
  const angle = (o.orbitTurn * Math.PI) / 180 + t * 0.26 + m.angle + drift * 0.46 * Math.sin(phase)
  const co = Math.cos(angle) * scale,
    si = Math.sin(angle) * scale
  // Interpolate in screen space. Each extra stop moves halfway to
  // the chosen boundary, so fine detail stays under the same point.
  const travel = 1 - 2 ** -scene.depth
  const reach = Math.min(0.88, 1 / zoom) * depthWeight
  const centerX =
    o.orbitX +
    ((o.target?.[0] ?? o.orbitX) - o.orbitX) * travel +
    reach * (m.panX + 0.1 * m.spin + drift * (0.24 * Math.sin(phase * 1.36) + 0.077 * Math.sin(phase * 3.1)))
  const centerY =
    o.orbitY +
    ((o.target?.[1] ?? o.orbitY) - o.orbitY) * travel +
    reach * (m.panY + 0.11 * m.zoom + drift * (0.21 * Math.cos(phase * 1.08) + 0.061 * Math.sin(phase * 2.7)))
  const budget = 36 + o.orbitBudget + scene.depth * 9
  const degree = o.power ?? 2 + o.orbitCubic
  const smooth = 1 / Math.log2(degree)
  const conjugate = 1 - 2 * o.orbitConjugate
  const flip = 1 - 2 * o.orbitFold,
    axis = 1 - o.orbitPlane,
    cubic = o.orbitCubic
  const shape = o.pictureTrap
  const focus = 0.64 + m.size * 0.08 + 0.06 * Math.sin(t * 0.72 + m.angle)
  const focusY = 0.29 * Math.cos(t * 0.56 + m.twist * 0.01)
  const radius = o.orbitTrap,
    grip = 1 / o.orbitWidth
  const lens = o.orbitLens * scene.lens * 0.01 * (1 + m.lens)
  const light = o.orbitLight * (1 + m.light)
  const tint = o.orbitHue / 360 + (m.tint + t * 0.26) / (2 * Math.PI)
  const density = 0.35 * o.orbitBands * scene.detail * 0.01
  return {
    ramp,
    co,
    si,
    centerX,
    centerY,
    budget,
    smooth,
    conjugate,
    flip,
    axis,
    cubic,
    shape,
    focus,
    focusY,
    radius,
    grip,
    lens,
    light,
    tint,
    density,
    scale,
  }
}

/** JUL1A's orbit in the complex plane, with the light sculpture behind it.
 * Work one row at a time. Adjacent escape times tell us where the contour
 * is too fine to refract the image without breaking it into noise. */
export function refract(
  source: ImageData,
  out: ImageData,
  row: Float32Array,
  o: Orbit,
  scene: Scene,
  m: Motion,
  t: number,
) {
  const { width: w, height: h, data: src } = source,
    dst = out.data
  const {
    ramp,
    co,
    si,
    centerX,
    centerY,
    budget,
    smooth,
    conjugate,
    flip,
    axis,
    cubic,
    shape,
    focus,
    focusY,
    radius,
    grip,
    lens,
    light,
    tint,
    density,
  } = orbitFrame(h, o, scene, m, t)
  let at = 0
  for (let y = 0; y < h; y++) {
    const v = y + 0.5 - h * 0.5
    let a = centerX + (0.5 - w * 0.5) * co - v * si
    let b = centerY + (0.5 - w * 0.5) * si + v * co
    let left = 0
    for (let x = 0; x < w; x++, a += co, b += si, at += 4) {
      const cx = o.juliaX * axis + a * o.orbitPlane,
        cy = o.juliaY * axis + b * o.orbitPlane
      let re = a * axis,
        im = b * axis,
        hitX = a,
        hitY = b,
        nearest = 3,
        energy = 0,
        n = budget
      let lastRe = 0,
        lastIm = 0
      for (let j = 0; j < budget; j++) {
        const u = re < 0 ? re * (o.halfFold ? -1 : flip) : re,
          v = (im < 0 ? im * flip : im) * conjugate
        const p = u * u - v * v,
          q = 2 * u * v
        if (o.roots) {
          // Newton's method for z^k - 1. Colour by basin and convergence.
          const k = o.roots
          const d = k === 3 ? p : p * u - q * v,
            e = k === 3 ? q : p * v + q * u
          const inverse = 1 / Math.max(1e-22, d * d + e * e)
          re = ((k - 1) * u + d * inverse) / k
          im = ((k - 1) * v - e * inverse) / k
          const delta = (re - u) ** 2 + (im - v) ** 2
          if (delta < 1e-8) {
            n = j + 1 + (8 * Math.atan2(im, re)) / Math.PI + Math.min(1, delta * 1e8)
            break
          }
        } else if (o.magnet) {
          // Magnet I. The pole and the attracting fixed point both terminate.
          const d = 2 * u + cx - 2,
            e = 2 * v + cy
          const inv = 1 / Math.max(1e-22, d * d + e * e)
          const l = ((p + cx - 1) * d + (q + cy) * e) * inv
          const r = ((q + cy) * d - (p + cx - 1) * e) * inv
          re = l * l - r * r
          im = 2 * l * r
          if ((re - 1) ** 2 + im * im < 1e-8) {
            n = j + 5
            break
          }
        } else if (o.power) {
          const a4 = p * p - q * q,
            b4 = 2 * p * q
          re = cx + (o.power === 4 ? a4 : o.power === 5 ? a4 * u - b4 * v : a4 * a4 - b4 * b4)
          im = cy + (o.power === 4 ? b4 : o.power === 5 ? a4 * v + b4 * u : 2 * a4 * b4)
        } else {
          re = (o.realFold || o.absolute ? Math.abs(p) : p) + (cubic ? cubic * (p * u - q * v - p) : 0) + cx
          im = (o.absolute ? Math.abs(q) : q) + (cubic ? cubic * (p * v + q * u - q) : 0) + cy
          if (o.memory) {
            re += o.memory * lastRe
            im += o.memory * lastIm
            lastRe = u
            lastIm = v
          }
        }
        const r = re * re + im * im
        if (!o.roots && r > (o.magnet ? 1e5 : 64)) {
          n = j + 1 - smooth * Math.log2(0.5 * Math.log2(r))
          break
        }
        energy += Math.min(8, r)
        if (shape) {
          // Remember where the orbit came closest, not just how close
          // it came. Later visits can replace the chosen source texel.
          const ax = Math.abs(re),
            ay = Math.abs(im)
          let d: number
          switch (shape) {
            case 'point':
              d = Math.sqrt((re - focus) ** 2 + (im - focusY) ** 2)
              break
            case 'axes':
              d = Math.min(ax, ay)
              break
            case 'ring':
              d = Math.abs(Math.sqrt(r) - focus)
              break
            case 'diamond':
              d = Math.abs(ax + ay - focus)
              break
            case 'diagonal':
              d = Math.abs(ax - ay)
              break
            case 'grid':
              d = Math.min(
                Math.abs(ax - focus * Math.round(ax / focus)),
                Math.abs(ay - focus * Math.round(ay / focus)),
              )
              break
          }
          if (d < nearest) {
            nearest = d
            hitX = re
            hitY = im
          }
        } else nearest = Math.min(nearest, Math.abs(radius ? Math.sqrt(r) - radius : im))
      }
      const field = n * density + (n === budget ? energy * 0.67 : 0)
      const gradient = (x ? Math.abs(field - left) : 0) + (y ? Math.abs(field - row[x]!) : 0)
      const slope = Math.min(1, 0.49 * gradient)
      // Several bands per pixel can turn into a field of white specks.
      // Lower their contrast and keep the narrow highlights on resolved edges.
      const clarity = 1 / (1 + 0.14 * gradient)
      row[x] = left = field
      const phase = field + t * 0.29
      const trap = Math.exp(-nearest * grip)
      const bend = lens * (0.019 + 0.089 * trap) * (1 - slope)
      const sx = Math.min(w - 1, Math.max(0, Math.round(x + h * bend * Math.cos(phase))))
      const sy = Math.min(h - 1, Math.max(0, Math.round(y + h * bend * Math.sin(phase))))
      const sample = (sy * w + sx) * 4
      let picture = sample,
        weight = 0
      if (shape && lens) {
        // Mirror at the edges so adjacent branches meet without a hard
        // wrap. Refraction at zero preserves the original video coordinates.
        const u = 0.5 + ((0.48 * h) / w) * hitX
        const v = 0.5 + 0.48 * hitY
        const px = Math.round((w - 1) * Math.abs(u - 2 * Math.round(u * 0.5)))
        const py = Math.round((h - 1) * Math.abs(v - 2 * Math.round(v * 0.5)))
        picture = 4 * (py * w + px)
        weight = Math.min(1, lens * (0.51 + 0.45 * trap))
      }
      const pulse = 0.5 + 0.5 * Math.cos(phase * 3)
      const line = clarity * pulse ** 6 + (1 - clarity) * 0.12
      const index = (Math.floor(1024 * (field * 0.124 + tint + trap * 0.125)) & 1023) * 3
      const power =
        light *
        (0.018 +
          (0.53 + 0.33 * clarity) * slope +
          trap * (0.16 + 0.66 * line) +
          (0.04 + 0.2 * line) * Math.min(1, n * 0.12))
      const white = light * clarity * (slope * slope * 65 + trap ** 4 * line * 125)
      for (let c = 0; c < 3; c++)
        dst[at + c] =
          (src[sample + c]! * (1 - weight) + src[picture + c]! * weight) * o.orbitHold +
          ramp[index + c]! * power +
          white
      dst[at + 3] = 255
    }
  }
}
