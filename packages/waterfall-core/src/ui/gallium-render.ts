import { dropletRadius } from '@waterfallsim/studio/scene/drop-profile'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { conductorFresnel } from '@waterfallsim/studio/scene/water-light'
import { side, type Mirror } from '@waterfallsim/studio/ui/gallium-reflection'

const tau = 2 * Math.PI
type Context = CanvasRenderingContext2D
const sine = Float32Array.from({ length: 2048 }, (_, i) => Math.sin(i * tau / 2048))

/** Cross sections of two joining beads. The smoothed maximum of the two
 * squared radii gives a tangent bridge that thins continuously to zero.
 * Integrate the cross sections to normalize the volume before applying
 * the flare and fitting the result to the instrument window. */
function surface(s: Settings, w: number, h: number) {
  const wet = (s.metalSpread - .45) / 1.55
  const tension = Math.sqrt(s.tension / 500)
  const pinch = s.metalNeck / 1.5
  const t = Math.max(0, Math.min(1, (pinch - .21) / .74))
  const a = 1.12 * (.23 * pinch + .77 * t * t * (3 - 2 * t))
  const bridge = .48 + .29 * tension + .12 * wet
  const tilt = .014 * (2 - s.dropBias) * a
  const radius2 = (x: number) => 1 - a * a - x * x + Math.sqrt(bridge * bridge + 4 * a * a * x * x) - bridge + tilt * x
  let left = 0, right = 0, peak = 0, area = 0
  for (let j = -150; j <= 150; j++) {
    const x = j * .02
    const q = radius2(x)
    if (q <= 0) continue
    left = Math.min(left, x)
    right = Math.max(right, x)
    peak = Math.max(peak, q)
    area += q
  }
  const unit = Math.cbrt(4 / (3 * .02 * area))
  const aspect = s.dropAspect ** .56 * (.92 + .22 * tension - .16 * wet)
  const rx = unit / Math.sqrt(aspect) * (.95 + .21 * wet)
  const ry = unit * aspect
  const rz = unit / Math.sqrt(aspect)
  const radius = Math.sqrt(peak)
  const squash = (.09 + .09 * s.metalMouth + .09 * wet) / radius
  const span = Math.max(right, -left) + .03
  const cap = .033 + .014 * s.metalMouth
  // Fit the tilted outline even at full drag. A bead is widest near the
  // equator, where its shear is much smaller than at the two poles.
  let reach = span
  for (let x = left; x <= right; x += .02) {
    const r = Math.sqrt(Math.max(0, radius2(x))) / radius
    reach = Math.max(reach, Math.abs(x) + r * (.162 + cap * Math.abs(x) + .056 * r))
  }
  const height = ry * radius * (2 - squash * radius)
  const size = .825 + .175 * Math.sqrt(dropletRadius(s, .83) / .065)
  const scale = size * Math.min(.466 * w / (reach * rx), .78 * h / height, .57 * h)
  const sx = rx * scale, sy = ry * scale, sz = rz * scale
  const contact = h * .811 - Math.max(0, .58 * h - height * scale) * .3
  const cy = contact - sy * radius * (1 - squash * radius)
  return { a, bridge, tilt, span, cap, sx, sy, sz, squash, contact, cy, radius }
}

type Body = ReturnType<typeof surface>

function shade(layer: ImageData, mirror: Mirror, s: Settings, shape: Body, drag: number) {
  const { width: w, height: h, data } = layer
  const { a, bridge, tilt, span, cap, sx, sy, sz, cy, squash } = shape
  const gloss = (s.metalRough - .04) / .61
  const satin = gloss > .28
  const sharp = mirror[satin ? 1 : 0], soft = mirror[satin ? 2 : 1]
  const rough = satin ? (gloss - .28) / .72 : (gloss / .28) ** 2
  const fresnel = new Float32Array(256)
  for (let i = 0; i < fresnel.length; i++) {
    fresnel[i] = Math.sqrt(1.63 * s.metalReflect * conductorFresnel((i + .5) / 256, s.ior, s.metalK))
  }
  const wobble = s.metalWobble
  const wave = 1024 * s.metalCords / span
  const freq = 5.7 * sine.length / tau
  const radiusBase = 1 - a * a - bridge
  const aa = 4 * a * a
  data.fill(0)
  const low = Math.max(0, Math.floor(cy - shape.radius * sy))
  const high = Math.min(h, Math.ceil(shape.contact))
  for (let row = low; row < high; row++) {
    const py = (cy - row - .5) / sy
    const jac = py < 0 ? Math.sqrt(Math.max(.01, 1 + 4 * squash * py)) : 1
    const y = 2 * py / (1 + jac)
    const v = y / shape.radius
    const taper = 1 - cap * v
    const lean = .056 * v * v + (.12 * drag - .042) * v
    const left = Math.max(0, Math.floor(w / 2 + sx * (lean - span * taper)))
    const right = Math.min(w, Math.ceil(w / 2 + sx * (lean + span * taper)))
    const rowBase = radiusBase - y * y
    const phase = (a + drag + 2 * y) * sine.length / tau
    const curl = (2.1 + 1.4 * y * y) * sine.length / tau
    const bend = wobble * y * (.021 - .11 * y * y)
    for (let col = left, i = 4 * (row * w + left); col < right; col++, i += 4) {
      const x = ((col + .5 - w * .5) / sx - lean) / taper
      const d = Math.sqrt(bridge * bridge + aa * x * x)
      const z2 = rowBase - x * x + d + tilt * x
      if (z2 < -.05) continue
      // Gradient of z² + y² - q(x), corrected for stretch and foot flare.
      const slope = (x - .5 * aa * x / d - tilt * .5) / taper
      const gx = slope / sx
      const gy = (y - slope * (.112 * v + .12 * drag - .042 - cap * x) / shape.radius) / (sy * jac)
      const edge = z2 < .05 ? Math.sqrt(gx * gx + gy * gy) : 0
      if (z2 <= -edge) continue
      const gz = Math.sqrt(Math.max(0, z2)) / sz
      const swell = .039 * wobble * (sine[(freq * x + phase) & 2047] ?? 0) + .07 * drag
      const cord = (.004 + .007 * wobble) * (sine[(wave * x + curl) & 2047] ?? 0)
      const dx = gx + gz * (swell + cord * (1 - y))
      const dy = gy + gz * (bend + .051 * drag * x + cord)
      const norm = 1 / Math.sqrt(dx * dx + dy * dy + gz * gz + 1e-16)
      const nz = gz * norm
      const u = Math.min(side - 1, Math.floor((1 + dx * norm) * side * .5))
      const ty = Math.min(side - 1, Math.floor((1 - dy * norm) * side * .5))
      const p = 4 * (ty * side + u)
      const light = fresnel[Math.floor(nz * 255)] ?? 0
      const fill = 4 + (1 - Math.min(1, light)) * (20 + 14 * dy * norm) + gloss * 18
      const rim = Math.max(0, 1 - nz * 3.5)
      const base = fill + rim * rim * 102
      const r = sharp[p] ?? 0, g = sharp[p + 1] ?? 0, b = sharp[p + 2] ?? 0
      data[i] = (r + rough * ((soft[p] ?? 0) - r)) * light + base
      data[i + 1] = (g + rough * ((soft[p + 1] ?? 0) - g)) * light + base * 1.08
      data[i + 2] = (b + rough * ((soft[p + 2] ?? 0) - b)) * light + base * 1.18
      data[i + 3] = edge > 0 ? 127.5 * (1 + z2 / edge) : 255
    }
  }
}

function pool(c: Context, w: number, h: number, s: Settings, shape: Body) {
  const { sx, radius, contact, a, bridge, span } = shape
  c.save()
  c.translate(w / 2, contact)
  const shadow = sx * span
  const wet = sx * radius * (.37 + .31 * s.metalSpread)
  const rise = h * (.007 + s.metalRise * .13)
  const r = Math.max(.7 * w, shadow * 1.5)
  c.save()
  c.scale(1, .185)
  const ground = c.createRadialGradient(0, 0, 0, 0, 0, r)
  ground.addColorStop(0, '#03060b')
  ground.addColorStop(.32, '#142030')
  ground.addColorStop(.63, '#0d1620')
  ground.addColorStop(1, '#00000000')
  c.fillStyle = ground
  c.fillRect(-r, -r, r * 2, r * 2)
  c.restore()
  const sheen = c.createLinearGradient(-r, 0, r, 0)
  sheen.addColorStop(0, '#73849300')
  sheen.addColorStop(.17, '#758fae')
  sheen.addColorStop(.27, '#fafcff')
  sheen.addColorStop(.39, '#384854')
  sheen.addColorStop(.56, '#0f1927')
  sheen.addColorStop(.71, '#b4cfda')
  sheen.addColorStop(.78, '#ffbe96')
  sheen.addColorStop(1, '#b7643100')
  for (let i = 0; i < 6; i++) {
    const reach = shadow * .54 + (.045 + .021 * i + .025 * s.metalWake) * w * i
    const echo = Math.min(1, s.metalWake * .61) * (1 - i / 6)
    c.beginPath()
    c.ellipse(0, 0, reach, .156 * reach, 0, 0, tau)
    c.globalAlpha = echo
    c.strokeStyle = '#020716'
    c.lineWidth = .014 * h
    c.stroke()
    c.strokeStyle = sheen
    c.lineWidth = .0037 * h
    c.stroke()
  }
  c.globalAlpha = 1
  // The maxima in the liquid profile locate the feet. Accumulate light in a
  // shallow meniscus there, broadening from a single contact as the neck parts.
  const feet = !a ? 0 : Math.sqrt(Math.max(0, a * a - bridge * bridge / (4 * a * a))) * sx
  const lip = c.createLinearGradient(0, -rise, 0, rise)
  lip.addColorStop(0, '#263545')
  lip.addColorStop(.16, '#b3c7d4')
  lip.addColorStop(.32, '#172131')
  lip.addColorStop(.7, '#030913')
  lip.addColorStop(.91, '#678398')
  lip.addColorStop(1, '#131e2a')
  for (const x of feet ? [-feet, feet] : [0]) {
    c.beginPath()
    c.ellipse(x, 0, wet * 1.12, rise, 0, 0, tau)
    c.fillStyle = lip
    c.fill()
    c.strokeStyle = sheen
    c.lineWidth = h * .003
    c.stroke()
    c.beginPath()
    c.ellipse(x, 0, wet * .87, .74 * rise, 0, 0, tau)
    c.fillStyle = sheen
    c.fill()
  }
  c.restore()
}

export class GalliumRender {
  private layer = new OffscreenCanvas(1, 1)
  private context = this.layer.getContext('2d')
  private frame: ImageData | undefined

  draw(c: Context, mirror: Mirror, s: Settings, drag = 0) {
    if (!this.context) return
    const { width: w, height: h } = c.canvas
    if (this.layer.width !== w || this.layer.height !== h || !this.frame) {
      this.layer.width = w
      this.layer.height = h
      this.frame = this.context.createImageData(w, h)
    }
    const shape = surface(s, w, h)
    shade(this.frame, mirror, s, shape, drag)
    this.context.putImageData(this.frame, 0, 0)
    c.clearRect(0, 0, w, h)
    pool(c, w, h, s, shape)

    // Read the underside back from the same shaded surface. Short horizontal
    // strips refract the reflection as it retreats across the wake.
    const y = shape.contact
    const depth = h - y
    const rows = Math.min(32, Math.ceil(depth / 2))
    for (let i = 0; i < rows; i++) {
      const t = i / rows
      const wave = s.metalWake * Math.sin(t * (19 + t * 14)) * t
      const src = y - t * h * .48 + wave * h * .026
      const shift = wave * w * .026
      c.globalAlpha = .53 * (1 - t) ** 2
      c.drawImage(this.layer, 0, src - h * .48 / rows, w, h * .48 / rows, shift, y + t * depth, w, depth / rows + 1)
    }
    c.globalAlpha = 1
    c.drawImage(this.layer, 0, 0)
  }
}
