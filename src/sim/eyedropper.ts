import { DataUtils } from 'three'
import { stops } from '@waterfallsim/studio/scene/zones'

export interface ProbePoint {
  x: number
  y: number
}
export interface ProbeRequest extends ProbePoint {
  from?: ProbePoint
  commit?: boolean
}
export const sources = ['Display', 'Scene'] as const
export type Source = (typeof sources)[number]
export const areas = [1, 3, 5, 9] as const
export type Area = (typeof areas)[number]
export const tileSide = 11
const half = (tileSide - 1) / 2
export const tilePitch = 256 // a WebGPU texture-to-buffer copy needs aligned rows
export const tileBytes = tileSide * tilePitch

/** Pixels outside an edge are absent. Keeping the center at (5,5) gives
 * the magnifier a stationary reticle even when the copy is clipped. */
export function tileAt(p: ProbePoint, image: { width: number; height: number }) {
  const pixel = (u: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(u * n)))
  const { width, height } = image
  const x = pixel(p.x, width)
  const y = pixel(p.y, height)
  const left = Math.max(0, x - half)
  const top = Math.max(0, y - half)
  const columns = Math.min(width, x + half + 1) - left
  const rows = Math.min(height, y + half + 1) - top
  return { width, height, x, y, left, top, columns, rows }
}
type TileBounds = ReturnType<typeof tileAt>
export interface ProbeTile extends TileBounds {
  source: Source
  linear: Float32Array
}
export type ProbeImage = Record<Source, ProbeTile[]>

/** Endpoints belong to the drag. Sample the entire line from the same
 * submitted frame, even if it took seconds to move across the water. */
export function alongRamp({ x, y, from }: ProbeRequest): ProbePoint[] {
  if (!from) return [{ x, y }]
  return stops.map((_, i) => {
    const t = i / (stops.length - 1)
    return { x: (1 - t) * from.x + t * x, y: (1 - t) * from.y + t * y }
  })
}

// Both the 8-bit canvas and the extended float canvas hold encoded sRGB.
// Scene uses linear Rec.709. Average light before encoding either source.
const toLinear = (x: number) => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
const toByte = (x: number) => {
  const srgb = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
  return Math.max(0, Math.min(255, Math.round(255 * srgb)))
}
const light = Float32Array.from({ length: 256 }, (_, x) => toLinear(x / 255))
type RGB = [number, number, number]

/** Only bounded copies survive unmapping. Alpha is reserved for scene
 * tags, so valid pixels use their own coverage bit in this local image. */
export function unpackTile(
  data: ArrayBuffer,
  offset: number,
  format: GPUTextureFormat,
  source: Source,
  bounds: TileBounds,
): ProbeTile {
  const extended = format === 'rgba16float'
  const bgra = format === 'bgra8unorm'
  const raw = extended ? new Uint16Array(data, offset) : new Uint8Array(data, offset)
  const linear = new Float32Array(tileSide * tileSide * 4)
  const { x, y, left, top, rows, columns } = bounds
  for (let j = 0; j < rows; j++) {
    let input = (j * tilePitch) / raw.BYTES_PER_ELEMENT
    let output = 4 * ((half + top - y + j) * tileSide + half + left - x)
    for (let i = 0; i < columns; i++, input += 4, output += 4) {
      for (let c = 0; c < 3; c++) {
        const value = raw[input + (bgra ? 2 - c : c)]!
        if (extended) {
          const f = DataUtils.fromHalfFloat(value)
          linear[output + c] = Number.isFinite(f) ? source === 'Scene' ? f : toLinear(f) : 0
        } else linear[output + c] = light[value]!
      }
      linear[output + 3] = 1
    }
  }
  return { ...bounds, source, linear }
}

// Match gradeHSV for HDR scene samples. A common scale preserves the
// hue of highlights. Display HEX clips at the SDR limit like CSS colors.
function encoded(source: Source, r: number, g: number, b: number): RGB {
  const level = source === 'Scene' ? Math.max(1, r, g, b) : 1
  return [toByte(r / level), toByte(g / level), toByte(b / level)]
}
export function loupePixels({ linear, source }: ProbeTile) {
  const output = new Uint8ClampedArray(linear.length)
  for (let i = 0; i < output.length; i += 4) {
    if (!linear[i + 3]) continue
    output.set(encoded(source, linear[i]!, linear[i + 1]!, linear[i + 2]!), i)
    output[i + 3] = 255
  }
  return output
}
export function measure({ source, linear }: ProbeTile, area: Area) {
  const edge = (tileSide - area) / 2
  let count = 0, r = 0, g = 0, b = 0
  for (let y = edge; y < edge + area; y++) {
    for (let x = edge; x < edge + area; x++) {
      const i = 4 * (y * tileSide + x)
      if (!linear[i + 3]) continue
      r += linear[i]!
      g += linear[i + 1]!
      b += linear[i + 2]!
      count++
    }
  }
  const rgb: RGB = [r / count, g / count, b / count]
  const hex = '#' + encoded(source, ...rgb).map((x) => x.toString(16).padStart(2, '0')).join('')
  return { hex, rgb, count, peak: Math.max(...rgb) }
}
