import type { Pigment, PourModel } from './pour-model'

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

export const blend = (a: Pigment, b: Pigment, w: number): Pigment => [
  a[0] + w * (b[0] - a[0]),
  a[1] + w * (b[1] - a[1]),
  a[2] + w * (b[2] - a[2]),
]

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
  private readonly cloth = new OffscreenCanvas(112, 88)
  private readonly pen: OffscreenCanvasRenderingContext2D
  private readonly pixels: ImageData

  constructor() {
    const pen = this.cloth.getContext('2d', { alpha: false })
    if (!pen) throw new Error('Cannot draw the liquid blend texture')
    this.pen = pen
    this.pixels = pen.createImageData(this.cloth.width, this.cloth.height)
  }

  private stationary: PourModel | undefined
  paint(model: PourModel, time: number) {
    if (this.stationary === model) return this.cloth
    const { s, w, a, b } = model
    this.stationary = s.mixSpeed ? undefined : model
    const data = turbulence()
    const { width, height, data: target } = this.pixels
    const t = time * s.mixSpeed
    const dx = 36 / (width * s.mixScale)
    const dy = 62 / (height * s.mixScale * s.mixStretch)
    const twist = 16 * s.mixSwirl * 2.06
    const delta = 2.32 * 4 * w * (1 - w)
    const boundary = 1 / (2 * s.mixBoundary)
    let index = 0
    for (let row = 0; row < height; row++) {
      const y = row * dy - (t * .43 * 16) / (s.mixScale * s.mixStretch)
      for (let col = 0; col < width; col++) {
        const x = col * dx
        const tx = sample(data, x * .78 + t * .928, y * .78 + t * .928) - .5
        const ty = sample(data, x * .71 - t * .656 + 112, y * .71 - t * .656 + 112) - .5
        const f = sample(data, x + tx * twist, y + ty * twist)
        const join = clamp(.5 + (w - .5 + (.49 - f) * delta) * boundary)
        const r = w + (join * join * (3 - 2 * join) - w) * s.mixPattern
        const froth = s.mixFoam * s.mixPattern * 4 * r * (1 - r) * clamp((tx + ty - .07) * 3)
        target[index++] = rgb(a[0] + r * (b[0] - a[0]) + froth)
        target[index++] = rgb(a[1] + r * (b[1] - a[1]) + froth)
        target[index++] = rgb(a[2] + r * (b[2] - a[2]) + froth)
        target[index++] = 255
      }
    }
    this.pen.putImageData(this.pixels, 0, 0)
    return this.cloth
  }
}
