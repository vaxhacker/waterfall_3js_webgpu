export type SheetContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

// This factory is also sent to the dedicated raster worker. Keep it free
// of module bindings so the single-file build uses exactly the same code.
export function createFilaments() {
  // The lit sheet has three sets of overlapping filaments. Stroking each
  // set three times makes the canvas rasterizer intersect thousands of wide
  // gradient strokes per tick. Record distance to the nearest strand once,
  // then look up all three beam widths together at the actual canvas DPI.
  const stops = [
    [0, 0x47, 0xa3, 0xbb],
    [0.12, 0x8a, 0xff, 0xea],
    [0.39, 0x3e, 0xe6, 0xee],
    [0.7, 0x54, 0x82, 0xfc],
    [0.95, 0x7f, 0xff, 0xf5],
    [1, 0x2d, 0xad, 0xf9],
  ] as const

  // The gradient runs from 7% to 91% of the glass. Sample pixel centres.
  function gradient(height: number) {
    const colors = new Float32Array(height * 3)
    let a: (typeof stops)[number] = stops[0]
    let y = 0
    for (const b of stops.slice(1)) {
      while (y < height) {
        const t = Math.max(0, Math.min(1, ((y + 0.5) / height - 0.07) / 0.84))
        if (t > b[0]) break
        const u = (t - a[0]) / (b[0] - a[0])
        colors[3 * y] = a[1] + (b[1] - a[1]) * u
        colors[3 * y + 1] = a[2] + (b[2] - a[2]) * u
        colors[3 * y + 2] = a[3] + (b[3] - a[3]) * u
        y++
      }
      a = b
    }
    return colors
  }

  const coverage = (distance: number, radius: number) => Math.max(0, Math.min(1, radius + 0.5 - distance))

  function groups(size: number) {
    const group = (power: number) => ({
      power, mask: new Uint8Array(size),
      ink: new Float32Array(256), halo: new Float32Array(256),
    })
    return [group(0.47), group(0.92), group(1.41)] as const
  }

  class FilamentLayer {
    private readonly groups: ReturnType<typeof groups>
    private readonly colors: Float32Array
    private readonly radius: number
    private readonly rate: number
    private mask: Uint8Array
    private x = 0
    private y = 0
    private direction = 0
    private left = 0
    private top = 0
    private right = 0
    private bottom = 0

    constructor(
      readonly width: number,
      readonly height: number,
      readonly sx: number,
      readonly sy: number,
      private readonly pixels: ImageData,
    ) {
      this.groups = groups(width * height)
      this.mask = this.groups[0].mask
      this.colors = gradient(height)
      this.radius = 5 * sx + 0.5
      this.rate = 255 / this.radius
    }

    begin(glow: number) {
      for (const { power, mask, ink, halo } of this.groups) {
        mask.fill(0)
        const gain = glow * power
        // Radius is half the stroke width plus half a pixel for antialiasing.
        for (let i = 1; i < 256; ++i) {
          const distance = (255 - i) / this.rate
          ink[i] = Math.min(1, 0.48 * gain) * coverage(distance, 0.41 * this.sx) +
            0.087 * gain * coverage(distance, 1.6 * this.sx)
          halo[i] = 0.019 * gain * coverage(distance, 5 * this.sx)
        }
      }
      this.left = this.width
      this.top = this.height
      this.right = this.bottom = this.direction = 0
      return this
    }

    group(index: 0 | 1 | 2) {
      this.mask = this.groups[index].mask
      return this
    }

    moveTo(x: number, y: number) {
      this.x = x * this.sx - 0.5
      this.y = y * this.sy - 0.5
    }

    end() {
      if (this.direction) this.cap(this.x, this.y)
      this.direction = 0
    }

    private cap(x: number, y: number) {
      const { mask, width, height, radius, rate } = this
      const start = Math.max(0, Math.ceil(x - radius)), stop = Math.min(width, Math.ceil(x + radius))
      for (let j = Math.max(0, Math.ceil(y - radius)); j < Math.min(height, y + radius); ++j) {
        const dy = (j - y) ** 2
        for (let i = start; i < stop; ++i) {
          const p = j * width + i
          const value = 255.5 - Math.sqrt((i - x) ** 2 + dy) * rate
          if (value > (mask[p] ?? 0)) mask[p] = value
        }
      }
    }

    lineTo(toX: number, toY: number) {
      const x = this.x, y = this.y
      this.moveTo(toX, toY)
      this.left = Math.min(this.left, x, this.x)
      this.right = Math.max(this.right, x, this.x)
      this.top = Math.min(this.top, y, this.y)
      this.bottom = Math.max(this.bottom, y, this.y)

      // Follow the longer axis, swapping rows and columns for shallow
      // segments. A round join fills the corner where the scan turns.
      const vertical = Math.abs(this.y - y) >= Math.abs(this.x - x)
      const from = vertical ? y : x, to = vertical ? this.y : this.x
      const start = vertical ? x : y, end = vertical ? this.x : this.y
      const direction = (to > from ? 1 : -1) * (vertical ? 1 : 2)
      if (direction !== this.direction) this.cap(x, y)
      this.direction = direction
      if (from === to) return

      const slope = (end - start) / (to - from)
      const radius = this.radius * Math.sqrt(1 + slope * slope)
      const scale = 255 / radius
      const first = Math.max(0, Math.ceil(Math.min(from, to)))
      const last = Math.min(vertical ? this.height : this.width, Math.ceil(Math.max(from, to)))
      const stride = vertical ? 1 : this.width
      const pitch = vertical ? this.width : 1
      const limit = vertical ? this.width : this.height
      const mask = this.mask
      for (let row = first; row < last; ++row) {
        const middle = start + slope * (row - from)
        const low = Math.max(0, Math.ceil(middle - radius))
        const high = Math.min(limit, Math.ceil(middle + radius))
        // Union within a group. An overlap adds light only across groups.
        let p = row * pitch + low * stride
        for (let i = low; i < high; ++i, p += stride) {
          const value = 255.5 - Math.abs(i - middle) * scale
          if (value > (mask[p] ?? 0)) mask[p] = value
        }
      }
    }

    paint(ctx: SheetContext) {
      // A diagonal span can reach sqrt(2) times the beam radius.
      const padding = this.radius * Math.SQRT2
      const left = Math.max(0, Math.floor(this.left - padding))
      const top = Math.max(0, Math.floor(this.top - padding))
      const right = Math.min(this.width, Math.ceil(this.right + padding))
      const bottom = Math.min(this.height, Math.ceil(this.bottom + padding))
      if (left >= right || top >= bottom) return
      const data = this.pixels.data
      const [dim, mid, bright] = this.groups
      for (let y = top; y < bottom; ++y) {
        const red = this.colors[3 * y] ?? 0, green = this.colors[3 * y + 1] ?? 0, blue = this.colors[3 * y + 2] ?? 0
        for (let i = y * this.width + left; i < y * this.width + right; ++i) {
          const a = dim.mask[i] ?? 0, b = mid.mask[i] ?? 0, c = bright.mask[i] ?? 0, p = 4 * i
          if (!(a | b | c)) {
            data[p + 3] = 0
            continue
          }
          // Combine the gradient core and the blue outer halo additively,
          // then convert premultiplied colour to straight RGBA for ImageData.
          const ink = (dim.ink[a] ?? 0) + (mid.ink[b] ?? 0) + (bright.ink[c] ?? 0)
          const halo = (dim.halo[a] ?? 0) + (mid.halo[b] ?? 0) + (bright.halo[c] ?? 0)
          const alpha = Math.min(1, ink + halo)
          data[p] = ink * red / alpha
          data[p + 1] = (ink * green + halo * 0x8e) / alpha
          data[p + 2] = (ink * blue + halo * 0xd3) / alpha
          data[p + 3] = 255 * alpha
        }
      }
      ctx.putImageData(this.pixels, 0, 0, left, top, right - left, bottom - top)
    }
  }

  const layers = new WeakMap<SheetContext, FilamentLayer>()
  return function filaments(ctx: SheetContext, width: number, height: number, glow: number) {
    const w = ctx.canvas.width, h = ctx.canvas.height
    const sx = w / width, sy = h / height
    let layer = layers.get(ctx)
    if (!layer || layer.width !== w || layer.height !== h || layer.sx !== sx || layer.sy !== sy) {
      layer = new FilamentLayer(w, h, sx, sy, ctx.createImageData(w, h))
      layers.set(ctx, layer)
    }
    return layer.begin(glow)
  }
}

export const filaments = createFilaments()
