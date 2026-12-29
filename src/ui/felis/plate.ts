import { clamp, tint } from '@waterfallsim/studio/scene/felis/coat'
import { headNormal, headPoint, point, type Cat, type Point } from '@waterfallsim/studio/scene/felis/pose'

export type Vertex = Point & { c: number }
const { min, max, ceil, floor, abs, sin, cos, round } = Math

// Orthographic reference plate. The same depth buffer serves triangles,
// strand segments and diagnostic traces, including behind the near-side legs.
export class Plate {
  readonly pixels: Uint8ClampedArray<ArrayBuffer>
  readonly width: number
  readonly height: number
  private readonly depth: Float32Array
  headFrame: Cat | undefined
  scale = 1
  origin = point(0, 0)
  private cy = 1
  private sy = 0
  private cp = 1
  private sp = 0
  constructor(width: number, height: number, private readonly transparent = false) {
    this.width = width
    this.height = height
    this.depth = new Float32Array(width * height)
    this.pixels = new Uint8ClampedArray(width * height * 4)
  }
  begin(origin: Point, yaw: number, pitch: number, scale: number) {
    this.origin = origin
    this.scale = scale
    this.cy = cos(yaw)
    this.sy = sin(yaw)
    this.cp = cos(pitch)
    this.sp = sin(pitch)
    this.depth.fill(-Infinity)
    for (let y = 0, k = 0; y < this.height; ++y) {
      const bg = tint(0x26343a, 0x10191e, y / this.height)
      for (let x = 0; x < this.width; ++x) {
        this.pixels[k++] = bg >> 16
        this.pixels[k++] = (bg >> 8) & 255
        this.pixels[k++] = bg & 255
        this.pixels[k++] = this.transparent ? 0 : 255
      }
    }
  }
  project(p: Point, c = 0): Vertex {
    if (this.headFrame) p = headPoint(this.headFrame, p)
    const x = p.x - this.origin.x, y = p.y - this.origin.y, z = p.z - this.origin.z
    const d = x * this.sy + z * this.cy
    return { x: this.width / 2 + this.scale * (x * this.cy - z * this.sy),
      y: this.height / 2 - this.scale * (y * this.cp - d * this.sp),
      z: this.scale * (d * this.cp + y * this.sp), c }
  }
  facing(p: Point) {
    return this.worldFacing(this.headFrame ? headNormal(this.headFrame, p) : p)
  }
  worldFacing(p: Point) {
    return (p.x * this.sy + p.z * this.cy) * this.cp + p.y * this.sp
  }
  dot(x: number, y: number, z: number, c: number, coverage = 1) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || coverage < .02) return
    const i = y * this.width + x
    if (z < this.depth[i]! - .03) return
    if (coverage > .32) this.depth[i] = z
    const k = i * 4, p = this.pixels
    // Keep subpixel hair coverage when the photo viewer composites the
    // subject over a new background. Depth alone cuts off translucent tips.
    if (this.transparent) {
      const alpha = coverage + (1 - coverage) * p[k + 3]! / 255
      p[k + 3] = alpha * 255
      coverage /= alpha
    }
    const s = 1 - coverage
    p[k] = (c >> 16) * coverage + p[k]! * s
    p[k + 1] = ((c >> 8) & 255) * coverage + p[k + 1]! * s
    p[k + 2] = (c & 255) * coverage + p[k + 2]! * s
  }
  line(a: Point, b: Point, c: number, strength = 1, weight = 1) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
    if (max(a.x, b.x) < -weight || min(a.x, b.x) >= this.width + weight ||
        max(a.y, b.y) < -weight || min(a.y, b.y) >= this.height + weight) return
    const n = max(1, ceil(max(abs(dx), abs(dy))))
    for (let i = 0; i <= n; ++i) {
      const t = i / n, x = a.x + t * dx, y = a.y + t * dy, z = a.z + t * dz
      if (weight > 1) {
        const r = weight * .5
        for (let j = ceil(y - r); j <= y + r; ++j)
          for (let k = ceil(x - r); k <= x + r; ++k) this.dot(k, j, z, c, strength)
      } else if (abs(dx) < abs(dy)) {
        const f = x - floor(x)
        this.dot(floor(x), round(y), z, c, strength * (1 - f))
        this.dot(ceil(x), round(y), z, c, strength * f)
      } else {
        const f = y - floor(y)
        this.dot(round(x), floor(y), z, c, strength * (1 - f))
        this.dot(round(x), ceil(y), z, c, strength * f)
      }
    }
  }
  triangle(a: Vertex, b: Vertex, c: Vertex) {
    const x0 = max(0, ceil(min(a.x, b.x, c.x))), x1 = min(this.width - 1, floor(max(a.x, b.x, c.x)))
    const y0 = max(0, ceil(min(a.y, b.y, c.y))), y1 = min(this.height - 1, floor(max(a.y, b.y, c.y)))
    if (x0 > x1 || y0 > y1) return
    const bx = b.x - a.x, by = b.y - a.y, cx = c.x - a.x, cy = c.y - a.y
    const det = bx * cy - by * cx
    if (abs(det) < 1e-7) return
    const p = this.pixels
    for (let y = y0; y <= y1; ++y) for (let x = x0; x <= x1; ++x) {
      const v = ((x - a.x) * cy - (y - a.y) * cx) / det
      const w = ((y - a.y) * bx - (x - a.x) * by) / det
      const u = 1 - v - w
      if (min(u, v, w) < -1e-6) continue
      const i = y * this.width + x, z = a.z * u + b.z * v + c.z * w
      if (z < this.depth[i]!) continue
      this.depth[i] = z
      const k = i * 4
      p[k] = (a.c >> 16) * u + (b.c >> 16) * v + (c.c >> 16) * w
      p[k + 1] = ((a.c >> 8) & 255) * u + ((b.c >> 8) & 255) * v + ((c.c >> 8) & 255) * w
      if (this.transparent) p[k + 3] = 255
      p[k + 2] = (a.c & 255) * u + (b.c & 255) * v + (c.c & 255) * w
    }
  }
  shadow(center: Point, length: number, breadth: number, amount: number) {
    if (this.transparent || this.sp < .025) return
    const o = this.project(center)
    const w = length * this.scale, h = breadth * this.sp * this.scale
    for (let y = max(0, ceil(o.y - h)); y <= min(this.height - 1, o.y + h); ++y)
      for (let x = max(0, ceil(o.x - w)); x <= min(this.width - 1, o.x + w); ++x) {
        const t = clamp(1 - ((x - o.x) / w) ** 2 - ((y - o.y) / h) ** 2)
        this.dot(x, y, -1e5, 0x02080a, amount * t * t)
      }
  }
  // Small screen-space creases at occluding edges. Keep strand coverage,
  // silhouette and the diagnostic color channels independent of this pass.
  contactShade(amount: number) {
    const { width, height, depth, pixels, scale } = this
    const radius = min(15, max(1, round(scale * .39)))
    const directions = [1, width, -1, -width, width + 1, width - 1, 1 - width, -width - 1]
    const limit = scale * 5
    for (let y = radius; y < height - radius; ++y) {
      const end = (y + 1) * width - radius
      for (let i = y * width + radius; i < end; ++i) {
        const z = depth[i]!
        if (z < -90000) continue
        let w = 0
        for (let j = 0; j < 8; ++j) {
          const delta = depth[i + directions[j]! * radius]! - z
          if (delta > radius && delta < limit) w += min(1, delta / radius - 1) * (1 - delta / limit)
        }
        const a = 1 - amount * w / 5
        const o = 4 * i
        pixels[o] = pixels[o]! * a
        pixels[o + 1] = pixels[o + 1]! * a
        pixels[o + 2] = pixels[o + 2]! * a
      }
    }
  }
  // Geometry measurements use the original depth criterion even on a
  // transparent plate. Accumulated low-opacity strands can change alpha.
  hasSurface(i: number) { return this.depth[i]! >= -90000 }
  // Separate the subject from the matte and ground shadows for registration.
  isolate() {
    if (this.transparent) return
    for (let i = 0; i < this.depth.length; i++) {
      if (this.depth[i]! < -90000) this.pixels[4 * i + 3] = 0
    }
  }
  finish(pixel: boolean) {
    if (!pixel) return
    // 216 colour cube entries, 24 warm fur tones and 16 cool greys for
    // the matte. Fixed ramps avoid jumps as the animal moves in frame.
    const p = this.pixels
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i]!, g = p[i + 1]!, b = p[i + 2]!
      if (this.depth[i >> 2]! < -90000) {
        const v = Math.min(15, round(g / 3.5))
        p[i] = v * 2.42
        p[i + 1] = v * 3.5
        p[i + 2] = v * 3.94
        continue
      }
      const rr = round(r / 51) * 51, gg = round(g / 51) * 51, bb = round(b / 51) * 51
      let red = rr, green = gg, blue = bb
      if (r > g && g >= b) {
        const v = Math.min(11, round((r - 39) / 19.5))
        const warm = Math.max(0, v)
        const pale = b > .51 * r
        const x = 39 + 19.5 * warm, y = x * (pale ? .79 : .64), z = x * (pale ? .59 : .34)
        if ((r-x)**2 + (g-y)**2 + (b-z)**2 < (r-rr)**2 + (g-gg)**2 + (b-bb)**2) {
          red = x
          green = y
          blue = z
        }
      }
      p[i] = red
      p[i + 1] = green
      p[i + 2] = blue
    }
  }
}
