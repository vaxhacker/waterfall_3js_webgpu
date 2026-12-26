import { shapeAt, type DropProfile } from '../../../simulation/water/droplets/drop-profile'
import { blendFractions, hasMixture, mixtureProperties, shareOf } from '../../../simulation/water/liquids/liquid-mix'
import { liquids, type Settings } from '../../../simulation/settings/settings'

const side = 192
const steps = 1024
const unit = (value: number) => Math.max(0, Math.min(1, value))
const grating = (v: number) => unit(1 - 5 * Math.abs(v - Math.round(v)))
const square = (v: number) => v * v
const glow = (x: number, y: number) => 1 / (1 + x * x + y * y)

/** A pair of studio lights and a backlit horizon, indexed by the direction
 * of the surface normal. Refraction uses the two interfaces of a sphere.
 * This is deliberately independent of the scene camera and its exposure. */
export class DropOptics {
  private readonly light = new Uint32Array(side * side)
  private readonly bends = new Float32Array(steps + 1)
  private readonly attenuation = new Float32Array(steps + 1)
  private recipe = ''

  prepare(s: Settings) {
    const [a, b, c, d] = blendFractions(s)
    // Cache only the ingredients actually in the drop. A closed B does
    // not prevent C or D from changing its tint and refraction.
    const recipe = [a, a && s.liquid, a && s.ior, a && s.absorption,
      b, b && s.liquidB, c, c && s.liquidC, d, d && s.liquidD].join('/')
    if (recipe === this.recipe) return
    this.recipe = recipe
    const { ior, absorption } = hasMixture(s) ? mixtureProperties(s) : s
    const mix = (i: 0 | 1 | 2) => Math.sqrt(
      a * liquids[s.liquid].tint[i] + b * liquids[s.liquidB].tint[i]
      + c * liquids[s.liquidC].tint[i] + d * liquids[s.liquidD].tint[i],
    )
    const red = mix(0), green = mix(1), blue = mix(2)
    const metal = shareOf(s, 'Liquid metal')
    const f0 = square((ior - 1) / (ior + 1))
    // The expensive terms vary with incidence alone. Reuse them across
    // each ring, including when modulation changes the liquid every frame.
    for (let i = 0; i <= steps; i++) {
      const r = i / steps
      const angle = 2 * (Math.asin(r) - Math.asin(r / ior))
      this.bends[i] = Math.tan(Math.min(1.55, .82 * angle)) / (r || 1)
      this.attenuation[i] = Math.exp(-.21 * Math.sqrt(1 - r * r) * absorption) * (1 - metal)
    }
    const bytes = new Uint8ClampedArray(this.light.buffer)
    for (let row = 0; row < side; row++) {
      const ny = 2 * row / (side - 1) - 1
      for (let col = 0; col < side; col++) {
        const nx = (2 * col / (side - 1) - 1) * Math.sqrt(1 - ny * ny)
        const r = Math.min(1, Math.sqrt(nx * nx + ny * ny))
        const z = Math.sqrt(1 - r * r)
        const fresnel = f0 + (1 - f0) * square(square(1 - z)) * (1 - z)
        const index = Math.round(steps * r)
        const bend = this.bends[index] ?? 0
        const u = -nx * bend, v = -ny * bend
        const horizon = v + .14 + .07 * u + .34 * u * u
        const pool = glow(1.45 * u, 8 * (horizon + .116)) + .47 * glow(.91 * u, 8 * (horizon + .34))
        const grid = .18 * z * z * z * (grating(6 * u) + grating(6 * v))
        const transmission = (.074 + 1.6 * pool + .48 * glow(2.2 * u, 7 * (horizon - .37)) + grid)
          * (this.attenuation[index] ?? 0)
        const edge = glow(0, 50 * (r - .921))
        const caustic = glow((nx + .19) * 1.7, 61 * (r - .8 - .04 * nx)) * unit(ny * 6)
        const spectral = glow((nx - .38) * 3.7, 40 * (r - .735)) * unit(ny * 5)
        // The curved key panel is broken by its two narrow ribs.
        const a = nx * .8 - ny * .6, b = nx * .6 + ny * .8
        const panelY = b + .64 - .49 * a * a
        const panel = unit(4.1 - Math.abs(a + .12) * 11) * unit(3.5 - Math.abs(panelY) * 49)
          * (1 - .75 * unit(1.6 - Math.abs(a + .014) * 90))
        const diffuse = glow(a * 1.8, panelY * 6)
        const key = panel * .75 + diffuse * .32 + 3.2 * glow((a - .14) * 29, (panelY + .034) * 67)
          + .85 * glow((a - .23) * 48, (panelY + .023) * 90)
          + .62 * glow((a + .12) * 6.2, (panelY + .113) * 125)
        const fill = glow((nx - .849 + .59 * ny * ny) * 64, (ny + .16) * 4.4)
        const amber = glow((nx + .78 - .85 * ny * ny) * 68, (ny - .34) * 3.7)
        const rim = (.07 + .94 * Math.abs(nx - ny)) * (.87 * edge + 1.4 * fresnel)
        const silver = metal ? metal * (.24 + .58 * Math.sin(7 * b + .52 * a) ** 6) : 0
        const white = key + silver + .93 * caustic + .65 * fill
        const shine = 250 * (white + .45 * rim)
        const offset = (row * side + col) * 4
        bytes[offset] = 2 + shine + 230 * (red * transmission + amber + spectral)
        bytes[offset + 1] = 11 + shine + 244 * (green * transmission + .65 * amber + .31 * fill + .46 * caustic + .41 * spectral + .17 * rim)
        bytes[offset + 2] = 22 + shine + 255 * (blue * transmission + .33 * amber + .91 * fill + .68 * rim)
        bytes[offset + 3] = 255
      }
    }
  }

  /** Sweep the same cross-sections as the particle shader. At a station
   * the axial normal is minus the slope of the radius and the projected
   * slope of the centre line. Only the lookup and coverage vary per pixel. */
  paint(surface: DropSurface, s: DropProfile, cx: number, cy: number, x: number, y: number) {
    this.paintProfile(surface, station => shapeAt(s, station), cx, cy, x, y)
  }

  /** A hanging drop has a neck fixed to the rim of the tube. It shares the
   * liquid optics of the free drops, with its own outline and normals. */
  paintProfile(surface: DropSurface, profile: (station: number) => { offset: number; radius: number },
    cx: number, cy: number, x: number, y: number) {
    const { pixels, image, ratio } = surface
    cx *= ratio
    cy *= ratio
    x *= ratio
    y *= ratio
    const top = Math.max(0, Math.floor(cy - y))
    const bottom = Math.min(image.height, Math.ceil(cy + y))
    for (let j = top; j < bottom; j++) {
      const station = Math.max(-.9999, Math.min(.9999, (j + .5 - cy) / y))
      const { offset, radius } = profile(station)
      const next = profile(station + .035), prev = profile(station - .035)
      const slope = -x / (.07 * y)
      const dr = (next.radius - prev.radius) * slope
      const dx = (next.offset - prev.offset) * slope
      const half = x * radius, centre = cx + offset * x
      const left = Math.max(0, Math.floor(centre - half))
      const right = Math.min(image.width, Math.ceil(centre + half))
      for (let i = left; i < right; i++) {
        const u = Math.max(-1, Math.min(1, (i + .5 - centre) / half))
        const slopeY = dr + dx * u
        const v = slopeY / Math.sqrt(1 + slopeY * slopeY)
        const row = Math.round((1 + v) * .5 * (side - 1))
        const col = Math.round((1 + u) * .5 * (side - 1))
        const dest = j * image.width + i
        pixels[dest] = this.light[row * side + col] ?? 0
        if (i === left || i === right - 1 || j === top || j === bottom - 1) {
          const coverX = Math.min(i + 1, centre + half) - Math.max(i, centre - half)
          const coverY = Math.min(j + 1, cy + y) - Math.max(j, cy - y)
          image.data[dest * 4 + 3] = 255 * coverX * coverY
        }
      }
    }
  }
}

export class DropSurface {
  private readonly context: CanvasRenderingContext2D
  image!: ImageData
  pixels!: Uint32Array
  ratio = 1
  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d')
    if (!context) throw new Error('The droplet preview requires a 2D canvas')
    this.context = context
  }
  begin(width: number, height: number) {
    const ratio = Math.min(2, Math.max(1.5, devicePixelRatio))
    const w = Math.round(width * ratio), h = Math.round(height * ratio)
    this.ratio = ratio
    if (this.image?.width === w && this.image.height === h) {
      this.pixels.fill(0)
    } else {
      this.canvas.width = w
      this.canvas.height = h
      this.image = this.context.createImageData(w, h)
      this.pixels = new Uint32Array(this.image.data.buffer)
    }
  }
  show() {
    this.context.putImageData(this.image, 0, 0)
  }
}
