// Each digit is a row of three bits, most significant bit on the left.
const glyphs: Record<string, string> = {
  ' ': '00000',
  '-': '00700',
  '+': '02720',
  '=': '07070',
  '.': '00002',
  ',': '00021',
  ':': '02020',
  '/': '11244',
  '!': '22202',
  '?': '71202',
  '%': '51245',
  '#': '57575',
  '(': '24442',
  ')': '21112',
  '[': '64446',
  ']': '31113',
  '<': '12421',
  '>': '42124',
  '0': '75557',
  '1': '26227',
  '2': '71747',
  '3': '71717',
  '4': '55711',
  '5': '74717',
  '6': '74757',
  '7': '71111',
  '8': '75757',
  '9': '75717',
  A: '25755',
  B: '65656',
  C: '34443',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34553',
  H: '55755',
  I: '72227',
  J: '11152',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '57775',
  O: '25552',
  P: '65644',
  Q: '25573',
  R: '65655',
  S: '34216',
  T: '72222',
  U: '55557',
  V: '55552',
  W: '55775',
  X: '55255',
  Y: '55222',
  Z: '71247',
}

/** One byte per dot, row-major. Zero is the unlit palette entry.
 * A frame owns its storage and has no DOM, animation or audio dependencies. */
export class DotFrame {
  readonly pixels: Uint8Array
  readonly width: number
  readonly height: number

  constructor(width: number, height: number) {
    if (![width, height].every(n => Number.isInteger(n) && n >= 1 && n <= 4096) || width * height > 1_048_576)
      throw new RangeError('Invalid dot matrix dimensions')
    this.width = width
    this.height = height
    this.pixels = new Uint8Array(width * height)
  }

  clear(ink = 0) {
    this.pixels.fill(ink)
    return this
  }

  dot(x: number, y: number, ink = 1) {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.pixels[y * this.width + x] = ink
  }

  /** Compact uppercase labels, counters and marquees on the same grid as
   * the signal. A 3 × 5 glyph advances four cells, newlines advance six. */
  text(x: number, y: number, value: string, ink = 1, scale = 1) {
    if (!Number.isInteger(scale) || scale < 1 || scale > 32) throw RangeError('Invalid text scale')
    const origin = Math.round(x)
    x = origin
    y = Math.round(y)
    for (const ch of value.toUpperCase()) {
      if (ch === '\n') {
        y += 6 * scale
        x = origin
        continue
      }
      if (y >= this.height) break
      if (x < this.width && x + 3 * scale > 0 && y + 5 * scale > 0) {
        const glyph = glyphs[ch] ?? glyphs['?']!
        for (let row = 0; row < 5; row++)
          for (let col = 0; col < 3; col++)
            if (Number(glyph[row]) & (4 >> col)) {
              for (let j = 0; j < scale; j++)
                for (let i = 0; i < scale; i++) this.dot(x + scale * col + i, y + scale * row + j, ink)
            }
      }
      x += 4 * scale
    }
  }

  /** Clip before stepping. A plot near a pole may have enormous endpoints. */
  line(x: number, y: number, endX: number, endY: number, ink = 1) {
    const dx = endX - x
    const dy = endY - y
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
    let start = 0
    let end = 1
    for (const [a, delta, size] of [
      [x, dx, this.width],
      [y, dy, this.height],
    ] as const) {
      if (!delta) {
        if (a < 0 || a > size - 1) return
        continue
      }
      const p = -a / delta
      const q = (size - 1 - a) / delta
      start = Math.max(start, Math.min(p, q))
      end = Math.min(end, Math.max(p, q))
      if (start > end) return
    }
    const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * (end - start)))
    for (let i = 0; i <= count; i++) {
      const t = start + ((end - start) * i) / count
      this.dot(x + dx * t, y + dy * t, ink)
    }
  }

  /** Preserve the peaks of a long, normalized time-domain signal. */
  waveform(samples: ArrayLike<number>, ink = 1) {
    if (!samples.length) return
    const mid = (this.height - 1) / 2
    let previous = Number.NaN
    for (let x = 0; x < this.width; x++) {
      const first = Math.floor((x * samples.length) / this.width)
      const limit = Math.max(first + 1, Math.floor(((x + 1) * samples.length) / this.width))
      let low = Infinity
      let high = -Infinity
      for (let i = first; i < limit; i++) {
        const value = samples[i]!
        if (!Number.isFinite(value)) continue
        const y = mid * (1 - Math.min(1, Math.max(-1, value)))
        if (i === first && Number.isFinite(previous)) this.line(x - 1, previous, x, y, ink)
        previous = y
        low = Math.min(low, y)
        high = Math.max(high, y)
      }
      if (low <= high) this.line(x, low, x, high, ink)
      else previous = Number.NaN
    }
  }

  /** Plot synchronized normalized X/Y channels, for example a stereo scope. */
  xy(left: ArrayLike<number>, right: ArrayLike<number>, ink = 1) {
    let lastX = NaN,
      lastY = NaN
    for (let i = 0; i < Math.min(left.length, right.length); i++) {
      const x = ((1 + left[i]!) * (this.width - 1)) / 2
      const y = ((1 - right[i]!) * (this.height - 1)) / 2
      if (Number.isFinite(lastX) && Number.isFinite(lastY)) this.line(lastX, lastY, x, y, ink)
      else this.dot(x, y, ink)
      lastX = x
      lastY = y
    }
  }

  /** One vertical meter per normalized bin. Adjacent bins share a column
   * on smaller displays. The ramp runs from bottom to top. */
  bars(bins: ArrayLike<number>, ramp: ArrayLike<number>, gap = 1) {
    if (!bins.length || !ramp.length) return
    const stride = this.width / bins.length
    const gutter = Math.min(Math.max(0, Math.floor(stride) - 1), Math.max(0, Math.round(gap)))
    for (let i = 0; i < bins.length; i++) {
      const value = bins[i]!
      if (!Number.isFinite(value)) continue
      const level = Math.round(Math.min(1, value) * this.height)
      const first = Math.floor(i * stride),
        end = Math.max(first + 1, Math.floor((i + 1) * stride) - gutter)
      for (let j = 0; j < level; j++) {
        const ink = ramp[Math.floor((j * ramp.length) / this.height)]!
        for (let x = first; x < end; x++) this.pixels[(this.height - 1 - j) * this.width + x] = ink
      }
    }
  }

  /** Sample an ImageData-like RGBA surface into an ordered dark-to-light ramp.
   * Pass a reusable Uint8Array of palette indices for false color. */
  image(source: { width: number; height: number; data: ArrayLike<number> }, ramp: ArrayLike<number>) {
    const { width, height, data } = source
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 1 ||
      height < 1 ||
      data.length !== width * height * 4 ||
      !ramp.length ||
      ramp.length > 256
    )
      throw new RangeError('Invalid RGBA surface or palette ramp')
    for (let y = 0; y < this.height; y++) {
      const row = Math.floor(((y + 0.5) * height) / this.height) * width
      for (let x = 0; x < this.width; x++) {
        const i = (row + Math.floor(((x + 0.5) * width) / this.width)) * 4
        const luma = (54 * data[i]! + 183 * data[i + 1]! + 19 * data[i + 2]!) / 256
        this.pixels[y * this.width + x] = ramp[Math.round((luma * data[i + 3]! * (ramp.length - 1)) / 65025)]!
      }
    }
  }
}

export const dotShapes = ['round', 'square', 'diamond', 'hex', 'bar', 'slot', 'cross', 'ring'] as const
export type DotShape = (typeof dotShapes)[number]

export const skins = ['Aurora', 'Amber', 'Ice', 'Game LCD', 'Paper', 'Violet', 'Red LED', 'Midnight'] as const
export const backgrounds = ['Plain', 'Stars', 'Contours', 'Horizon', 'Circuit', 'Waves', 'Checker'] as const

export interface MatrixAppearance {
  shape: DotShape
  pitch: number
  size: number
  glow: number
  lines: number
  skin: (typeof skins)[number]
  background: (typeof backgrounds)[number]
}

/** Ink ramps from the unlit surface to the brightest foreground. */
export const schemes = {
  Aurora: [0x192725, 0x354b45, 0x60766f, 0xa5bcb3, 0xf8ffed],
  Amber: [0x291c0e, 0x584322, 0xa67332, 0xffc052, 0xffec9d],
  Ice: [0x102436, 0x244465, 0x5588aa, 0x86d1ff, 0xc7faff],
  'Game LCD': [0xaebd75, 0x8f9e57, 0x5a7339, 0x38491f, 0x142d13],
  Paper: [0xf3f2e8, 0xd3d8d8, 0x939ea5, 0x5d7378, 0x242e31],
  Violet: [0x25182e, 0x432c53, 0x8d5aa6, 0xc689ef, 0xffdafa],
  'Red LED': [0x250d0a, 0x541910, 0x91271d, 0xe34c33, 0xff7e54],
  Midnight: [0x101930, 0x283558, 0x53628d, 0x8299c7, 0xdce7ff],
}

export function backdrop(f: DotFrame, pattern: (typeof backgrounds)[number], ink = 1) {
  const { width: w, height: h } = f
  if (pattern === 'Plain') return
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      const u = x / w,
        v = y / h
      const hash = ((x * 2654435761) ^ (y * 805459861)) >>> 0
      let mark = false
      switch (pattern) {
        case 'Stars':
          mark = hash % 69 === 0
          break
        case 'Contours':
          mark = Math.abs(Math.sin(25 * v + 5 * Math.sin(u * 7 + v * 3) + 4 * Math.cos(v * 9 - u * 4))) < 0.11
          break
        case 'Waves':
          mark = (y + Math.floor(7 * Math.sin(u * 12 + v * 5))) % 10 === 0
          break
        case 'Horizon':
          mark =
            v > 0.53
              ? Math.floor(20 / (v - 0.35)) % 10 === 0 ||
                Math.abs(Math.sin(((u - 0.5) * 15) / (v - 0.39))) < 0.07
              : y === Math.round(h * (0.44 + 0.06 * Math.sin(u * 14) + 0.02 * Math.cos(u * 47)))
          break
        case 'Checker':
          mark = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0
          break
        case 'Circuit':
          mark =
            (x % 16 === 0 && y % 30 < 19) || (y % 30 === 18 && x % 16 < 9) || (x % 16 === 8 && y % 30 >= 18)
          break
      }
      if (mark) f.dot(x, y, ink)
    }
}
