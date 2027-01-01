import type { Pigment, PourModel } from '@waterfallsim/studio/ui/pour-model'
import { opticalIndex, opticalPath, spectrum } from '@waterfallsim/studio/ui/oil-film'
import { PaceClocks } from '@waterfallsim/studio/scene/pace-clocks'

// Canvas sampling is intentionally periodic. Out-of-range coordinates
// after wrapping indicate a broken view transform or an invalid table.
export function sampleAt(table: Float32Array, i: number) {
  const value = table[i]
  if (value === undefined) throw new RangeError('Pour sample outside the profile')
  return value
}

const clamp = (x: number) => Math.max(0, Math.min(1, x))
const rgb = (v: number) => Math.round(255 * Math.sqrt(clamp(v)))

export const color = (ink: Pigment, gain = 1) =>
  'rgb(' + rgb(ink[0] * gain) + ' ' + rgb(ink[1] * gain) + ' ' + rgb(ink[2] * gain) + ')'

// A small seamless turbulence tile for the viewfinder. Bake once on the
// first marbled pour. This keeps five noise octaves out of the paint loop.
let tile: Float32Array | undefined
function turbulence() {
  if (tile) return tile
  const data = new Float32Array(256 * 256)
  let seed = 157
  for (const [i, weight] of [.51, .26, .14, .065, .025].entries()) {
    const n = 16 << i
    const noise = Float32Array.from({ length: n * n }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    })
    for (let y = 0; y < 256; y++) {
      const v = y * n / 256
      for (let x = 0; x < 256; x++) {
        const j = y * 256 + x
        data[j] = sampleAt(data, j) + weight * sample(noise, x * n / 256, v, n)
      }
    }
  }
  tile = data
  return data
}

// All octave sizes are powers of two. Wrap negative motion as well.
function sample(data: Float32Array, x: number, y: number, side = 256) {
  const mask = side - 1
  const col = Math.floor(x), row = Math.floor(y)
  const u = col & mask, v = (col + 1) & mask
  const p = (row & mask) * side, q = ((row + 1) & mask) * side
  const top = sampleAt(data, p + u), bottom = sampleAt(data, q + u)
  const a = top + (sampleAt(data, p + v) - top) * (x - col)
  const b = bottom + (sampleAt(data, q + v) - bottom) * (x - col)
  return a + (b - a) * (y - row)
}

// Same stop-corrected ratio, eddy displacement, edge transfer and foam
// weighting as stirred() in common.wgsl. The crop and noise seed are local.
export class Marbling {
  private readonly cloth = new OffscreenCanvas(144, 96)
  private readonly pen: OffscreenCanvasRenderingContext2D
  private readonly pixels: ImageData

  constructor() {
    const pen = this.cloth.getContext('2d', { alpha: false })
    if (!pen) throw new Error('Cannot draw the liquid blend texture')
    this.pen = pen
    this.pixels = pen.createImageData(this.cloth.width, this.cloth.height)
  }

  /** The threads and the film go on from where they are when their speeds move. */
  private readonly clocks = new PaceClocks((s) => ({ stir: s.mixSpeed, film: s.slickRate }), Infinity)
  private stationary: PourModel | undefined
  paint(model: PourModel, time: number, film = false) {
    // The sample spans the flight. Its midpoint already has half a
    // transit of travel on the first frame, even with motion reduced.
    const age = time + model.flight * .5
    this.clocks.follow(model.s, age)
    if (this.stationary === model) return this.cloth
    const apart = this.clocks.apart(model.s, age)
    const { s, w, a, b, c, d, materials, shares } = model
    const palette = film ? spectrum() : undefined
    const oilA = Number(materials[0] === 'Oil')
    const oilB = Number(materials[1] === 'Oil')
    const oilC = Number(materials[2] === 'Oil')
    const oilD = Number(materials[3] === 'Oil')
    // Add C to the 100 mL base first, then add D to that result.
    const doseC = shares[2] / (1 - shares[3]), doseD = shares[3]
    const drift = age * s.slickRate + apart.film
    this.stationary = (model.separated && s.mixSpeed) || (film && s.slickRate) ? undefined : model
    const data = turbulence()
    const { width, height, data: target } = this.pixels
    const t = model.separated ? age * s.mixSpeed + apart.stir : 0
    const dx = 36 / (width * s.mixScale)
    const dy = 62 / (height * s.mixScale * s.mixStretch)
    const twist = 16 * s.mixSwirl * 2.06
    const delta = model.separated ? 2.32 * 4 * w * (1 - w) : 0
    const boundary = 1 / (2 * s.mixBoundary)
    const { mixPattern, slickScale, slickBreak, slickEdge, slickMirror, oilShine } = s
    const join = (share: number, f: number, swing = 2.32 * 4 * share * (1 - share)) => {
      const r = clamp(.5 + (share - .5 + (.49 - f) * swing) * boundary)
      return share + (r * r * (3 - 2 * r) - share) * mixPattern
    }
    // Keep the film's high-order fringes wider than the thumbnail texels.
    const density = 1.59 * s.slickBands, curlScale = s.slickCurl * 13, specular = 1 / s.slickRough
    const foam = s.mixFoam * mixPattern * 4
    const r0 = a[0], g0 = a[1], b0 = a[2]
    const dr = b[0] - r0, dg = b[1] - g0, db = b[2] - b0
    const txDrift = t * .928, tyDrift = 112 - t * .656
    let index = 0
    for (let row = 0; row < height; row++) {
      const y = row * dy - (t * .43 * 16) / (s.mixScale * s.mixStretch)
      const v = row * .19 * slickScale - 4.6 * drift
      const path = film ? opticalPath(s.ior, s.filmNm, .36 + .56 * row / height) : 0
      const y1 = .78 * y + txDrift, y2 = .71 * y + tyDrift
      for (let col = 0; col < width; col++) {
        const x = col * dx
        let r = w, rc = doseC, rd = doseD, froth = 0
        if (model.separated) {
          const tx = sample(data, x * .78 + txDrift, y1) - .5
          const ty = sample(data, x * .71 + tyDrift, y2) - .5
          const u = x + tx * twist, v = y + ty * twist
          if (delta) r = join(w, sample(data, u, v), delta)
          if (doseC) rc = join(doseC, sample(data, u + 87, v + 19))
          if (doseD) rd = join(doseD, sample(data, u - 44, v + 72))
          froth = foam * Math.max(r * (1 - r), rc * (1 - rc), rd * (1 - rd)) * clamp((tx + ty - .07) * 3)
        }
        const base = (1 - rc) * (1 - rd), wc = rc * (1 - rd)
        let red = (r0 + r * dr) * base + wc * c[0] + rd * d[0] + froth
        let green = (g0 + r * dg) * base + wc * c[1] + rd * d[1] + froth
        let blue = (b0 + r * db) * base + wc * c[2] + rd * d[2] + froth
        const oil = (oilA * (1 - r) + oilB * r) * base + wc * oilC + rd * oilD
        if (palette && oil > 0) {
          // A local crop of the pool film. Weight each fringe by the
          // actual oil in this patch, including separated A and B.
          const u = col * .25 * slickScale + 2.8 * drift
          const curl = (sample(data, u, v) - .5) * curlScale
          const body = sample(data, u + curl, v - curl)
          const edge = slickEdge / (1 + Math.abs(body - slickBreak) * 18)
          const mask = clamp((body - slickBreak + .06) / .106)
          const depth = Math.max(.06, 1 + (body - .46) * density - .18 * edge)
          const i = opticalIndex(path * depth)
          const glint = oil * slickMirror * (.045 + .44 * Math.max(0, 1 - Math.abs(body - .67) * specular) ** 2)
          const color = oil * mask * oilShine * (.31 + .17 * edge)
          red += color * sampleAt(palette, i) + glint
          green += color * sampleAt(palette, i + 1) + glint * .86
          blue += color * sampleAt(palette, i + 2) + glint * .61
        }
        target[index++] = rgb(red)
        target[index++] = rgb(green)
        target[index++] = rgb(blue)
        target[index++] = 255
      }
    }
    this.pen.putImageData(this.pixels, 0, 0)
    return this.cloth
  }
}
