import type { PhotoPlan } from '@waterfallsim/studio/scene/photo'
import { pasteSize } from '@waterfallsim/studio/scene/image-size'

type Area = { width: number; height: number }
export type Picture = Area & { pixels: Uint8ClampedArray<ArrayBuffer> }
export type PhotoCrop = Area & { left: number; top: number }
const linear = Float32Array.from({ length: 256 }, (_, i) => {
  const v = i / 255
  return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
})
const srgb = (v: number) => Math.round(255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))

export function cropAt(source: Area, frame: Area, x: number, y: number): PhotoCrop {
  const width = Math.min(source.width, Math.max(1, Math.round(frame.width)))
  const height = Math.min(source.height, Math.max(1, Math.round(frame.height)))
  const left = Math.max(0, Math.min(source.width - width, Math.round(x - width / 2)))
  const top = Math.max(0, Math.min(source.height - height, Math.round(y - height / 2)))
  return { width, height, left, top }
}

// Average each cell in linear light as the encoder visits the finished rows.
// The native-size view reads small slices of the very same layers afterwards.
// This avoids a 530 MB decoded image on top of 16K render and compression data.
export class PhotoProof {
  readonly overview: Picture
  private readonly sums: Float64Array
  private readonly breaks: Uint32Array
  private rows = 0
  constructor(
    readonly plan: PhotoPlan,
    private readonly layers: readonly Blob[],
  ) {
    const { width, height } = pasteSize(plan.width, plan.height)
    this.overview = { width, height, pixels: new Uint8ClampedArray(4 * width * height) }
    this.sums = new Float64Array(3 * width)
    // Round boundaries once so adjacent cells share each cut. For 6001 × 1001 the
    // overview has 3525 columns. Some take one pixel and some take two, and the
    // widths telescope to exactly 6001.
    this.breaks = Uint32Array.from({ length: width + 1 }, (_, i) => Math.round((i * plan.width) / width))
  }

  /** Each row arrives once, unfiltered, RGB. */
  scan(y: number, rgb: Uint8Array, offset: number) {
    const { width, height, pixels } = this.overview
    // y + ½ is this source row's centre. y + 1½ is the next. Once their output
    // rows differ, every pixel contributing to j has arrived.
    const j = Math.floor(((y + 0.5) * height) / this.plan.height)
    const flush = y + 1 === this.plan.height || Math.floor(((y + 1.5) * height) / this.plan.height) > j
    this.rows++
    const totals = this.sums
    for (let i = 0, p = offset; i < width; ++i) {
      const count = this.breaks[i + 1]! - this.breaks[i]!
      const k = i * 3
      let r = totals[k]!,
        g = totals[k + 1]!,
        b = totals[k + 2]!
      for (let x = 0; x < count; x++) {
        r += linear[rgb[p++]!]!
        g += linear[rgb[p++]!]!
        b += linear[rgb[p++]!]!
      }
      if (!flush) {
        totals[k] = r
        totals[k + 1] = g
        totals[k + 2] = b
      } else {
        const out = (j * width + i) * 4
        // Divide by the actual area in source pixels. A 2 × 2 patch of alternating
        // black and white has mean linear intensity .5, which encodes to 188 in
        // sRGB.
        const n = count * this.rows
        pixels[out] = srgb(r / n)
        pixels[out + 1] = srgb(g / n)
        pixels[out + 2] = srgb(b / n)
        pixels[out + 3] = 255
      }
    }
    if (flush) {
      totals.fill(0)
      this.rows = 0
    }
  }

  async detail(region: PhotoCrop, signal?: AbortSignal): Promise<Picture> {
    const { left, top, width, height } = region
    if (
      ![width, height, top, left].every(Number.isSafeInteger) ||
      left < 0 ||
      top < 0 ||
      width < 1 ||
      height < 1 ||
      width * height > 4096 * 2160 ||
      left + width > this.plan.width ||
      top + height > this.plan.height
    )
      throw RangeError('Invalid photo crop')
    signal?.throwIfAborted()
    const pixels = new Uint8ClampedArray(4 * width * height)
    const { stride, passWidth } = this.plan
    const scan = passWidth * 4
    const rows = Math.max(1, Math.floor(4194304 / (scan * stride * stride)))
    for (let start = Math.floor(top / stride); start * stride < top + height; start += rows) {
      const end = Math.min(this.plan.passHeight, start + rows)
      const band = await Promise.all(
        this.layers.map(
          async (file) => new Uint8Array(await file.slice(start * scan, end * scan).arrayBuffer()),
        ),
      )
      signal?.throwIfAborted()
      for (let y = Math.max(start * stride, top); y < Math.min(end * stride, top + height); ++y) {
        const i = (y % stride) * stride
        const line = (Math.floor(y / stride) - start) * scan
        for (let x = left, p = (y - top) * width * 4; x < left + width; x++, p += 4) {
          const data = band[i + (x % stride)]!
          const q = line + Math.floor(x / stride) * 4
          pixels[p] = data[q]!
          pixels[p + 1] = data[q + 1]!
          pixels[p + 2] = data[q + 2]!
          pixels[p + 3] = 255
        }
      }
    }
    return { width, height, pixels }
  }
}
