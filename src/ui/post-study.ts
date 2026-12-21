import type { Settings } from '../sim/settings'
import { airNoise } from '../sim/optics'
import { orbitUniforms } from '../sim/orbits'
import { controls } from '../sim/settings'

const tau = 2 * Math.PI
const fract = (v: number) => v - Math.floor(v)
const wrap = (v: number) => 1 - Math.abs(2 * fract(v * .5) - 1)
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => v * v * (3 - 2 * v)
const hue = [.2, 2.23, 4.27] as const

export const orbitZoom = (s: Settings) => s.juliaZoom * 2 ** s.orbitZoom
export const orbitAngle = (s: Settings, t: number) => t * s.detailDrift + s.orbitTurn * Math.PI / 180
export const budget = (s: Settings) => 12 + 6 * Math.trunc(s.detailLayers) + Math.trunc(s.orbitBudget)

// Move the picture under the pointer in the same rotated complex plane
// used by post.wgsl. Coordinates are relative to the image height.
export function dragScreen(s: Settings, orbit: boolean, time: number, x: number, y: number): Partial<Settings> {
  const dial = (key: 'demoScale' | 'demoRate' | 'orbitX' | 'orbitY', next: number) => {
    const [, min, max, step] = controls[key]
    if (next === s[key]) return next
    // At 11 stops a whole screen can fit between two ordinary dial ticks.
    // Exact entry and capture already retain sub-step coordinates.
    const digits = orbit ? 4 + Math.max(0, Math.ceil(Math.log10(orbitZoom(s)))) : String(step).split('.')[1]?.length ?? 0
    return Math.max(min, Math.min(max, Number(next.toFixed(digits)))) || 0
  }
  if (!orbit) return {
    demoScale: dial('demoScale', s.demoScale + x * 2),
    demoRate: dial('demoRate', s.demoRate - y * 4),
  }
  const theta = orbitAngle(s, time), scale = 2.6 / orbitZoom(s)
  const c = Math.cos(theta) * scale, d = Math.sin(theta) * scale
  return { orbitX: dial('orbitX', s.orbitX - c * x + d * y), orbitY: dial('orbitY', s.orbitY - d * x - c * y) }
}

// Sample the real repeating 512² grain and the same ridges() recurrence
// used for lichen and foam in common.wgsl, at an independent world patch.
export function ridge(s: Settings, x: number, y: number, time: number) {
  if (s.detailGain < .001) return .5
  let a = s.detailScale * x + s.detailDrift * time
  let b = s.detailScale * y + s.detailDrift * time
  let total = 0, amp = .54
  for (let i = 0; i < Math.trunc(s.detailLayers); i++) {
    const r = 1 - Math.abs(2 * airNoise(a, b))
    total += amp * r * r
    const next = 1.65 * a - 1.25 * b + 1.1 * r
    b = 1.25 * a + 1.65 * b + 8.1
    a = next
    amp *= .49
  }
  return .5 + (total - .5) * s.detailGain
}

// The live screen borrows the existing GPU stage. For a bypassed effect,
// draw a single isolated study from the same reference used by the picker.
// Its display-referred source has already been through the camera and grade.
// It has no scene depth or per-material coverage.
export class ScreenStudy {
  private curl?: Float32Array
  private trap?: Float32Array

  constructor(private readonly width: number, private readonly height: number,
    private readonly source: Uint8ClampedArray) {}

  private sample(out: Uint8ClampedArray, dest: number, u: number, v: number) {
    const { width, height, source } = this
    const x = Math.max(0, Math.min(width - 1, u * width - .5))
    const y = Math.max(0, Math.min(height - 1, v * height - .5))
    const x0 = Math.floor(x), y0 = Math.floor(y)
    const a = x - x0, b = y - y0
    const p = 4 * (x0 + width * y0), dx = x0 + 1 === width ? 0 : 4, dy = y0 + 1 === height ? 0 : 4 * width
    for (let i = 0; i < 3; i++) {
      const top = (1 - a) * (source[p + i] ?? 0) + a * (source[p + i + dx] ?? 0)
      const bottom = (1 - a) * (source[p + i + dy] ?? 0) + a * (source[p + i + dx + dy] ?? 0)
      out[dest + i] = (1 - b) * top + b * bottom
    }
    out[dest + 3] = 255
  }

  demo(out: Uint8ClampedArray, s: Settings, t: number) {
    const { width, height, source } = this
    const { demoScale: scale, demoFolds: folds, demoMix: mix, demo } = s
    const phase = t * s.demoRate, aspect = width / height
    if (demo === 'Off' || !mix) return out.set(source)
    if (demo === 'Copper bars') {
      out.set(source)
      for (let i = 0; i < 6; i++) {
        const ink = [0, 2, 4].map(c => .54 + .46 * Math.cos(2 * i + phase + c))
        for (let x = 0; x < width; x++) {
          const u = (x + .5) / width
          const centre = .5 + .39 * Math.sin(phase * 1.8 + i * 1.6 + .62 * Math.sin(u * 5 * scale + phase + i))
          const end = Math.min(height, Math.ceil((centre + scale / 22) * height))
          for (let y = Math.max(0, Math.floor((centre - scale / 22) * height)); y < end; y++) {
            const k = clamp(1 - Math.abs(centre - (y + .5) / height) * 22 / scale)
            const index = 4 * (y * width + x), bright = .82 * k ** 8
            for (let c = 0; c < 3; c++) {
              const bar = ((ink[c] ?? 0) * (.33 + .98 * k) + bright) * 255
              out[index + c] = (1 - k * mix) * (out[index + c] ?? 0) + k * mix * bar
            }
          }
        }
      }
      return
    }
    for (let y = 0; y < height; y++) {
      const v = (y + .5) / height
      for (let x = 0; x < width; x++) {
        const u = (x + .5) / width
        const a = (u - .5) * aspect, b = v - .5
        let tx: number, ty: number
        if (demo === 'Liquid glass') {
          const px = 11 * a * scale, py = 11 * b * scale
          tx = u + .061 * Math.sin(phase * 2 + py + Math.cos(px - phase))
          ty = v + .061 * Math.sin(px + .8 * Math.cos(py + phase) - phase)
        } else {
          const r = Math.max(.001, Math.sqrt(a * a + b * b))
          const angle = Math.atan2(b, a + .00001)
          if (demo === 'Tunnel') {
            const theta = angle + .21 * Math.sin(2 * angle + phase) + phase * .25
            tx = theta * folds / tau
            ty = (-Math.log(r) * scale + phase) * .76 + .27 * Math.sin(3 * theta + phase)
          } else {
            const slice = tau / folds
            const theta = Math.abs(fract((angle + phase * .27) / slice + .5) - .5) * slice + phase * .18
            tx = .5 + r * scale * Math.sin(theta) / aspect
            ty = .5 - r * scale * Math.cos(theta)
          }
        }
        this.sample(out, 4 * (y * width + x), u + (wrap(tx) - u) * mix, v + (wrap(ty) - v) * mix)
      }
    }
  }

  *orbitRows(out: Uint8ClampedArray, s: Settings, time: number) {
    if (!s.julia) return out.set(this.source)
    const { width, height } = this
    this.curl ??= new Float32Array(2 * width)
    const curl = this.curl
    this.trap ??= new Float32Array(2 * width)
    const trap = this.trap
    const offset = orbitUniforms(s)
    const angle = orbitAngle(s, time), scale = 2.6 / (height * orbitZoom(s))
    const cos = Math.cos(angle) * scale, sin = Math.sin(angle) * scale
    const count = budget(s), axis = 1 - s.orbitPlane, reflect = 1 - 2 * s.orbitConjugate
    const flip = 1 - 2 * s.orbitFold, cubic = s.orbitCubic, radius = s.orbitTrap
    const { orbitX, orbitY, juliaX, juliaY, orbitPlane, orbitBands, julia, orbitLight, orbitHold, orbitLens } = s
    for (let row = 0; row < height; row++) {
      const y = row + .5 - height / 2
      for (let col = 0; col < width; col++) {
        const x = col + .5 - width / 2
        const a = orbitX + x * cos - y * sin
        const b = orbitY + x * sin + y * cos
        const cx = juliaX * axis + a * orbitPlane, cy = juliaY * axis + b * orbitPlane
        let re = a * axis, im = b * axis, near = 2, n = count
        for (let j = 0; j < count; j++) {
          const f = re < 0 ? re * flip : re, g = (im < 0 ? im * flip : im) * reflect
          const p = f * f - g * g, q = 2 * f * g
          re = (cubic ? p + cubic * (p * f - q * g - p) : p) + cx
          im = (cubic ? q + cubic * (p * g + q * f - q) : q) + cy
          const r2 = re * re + im * im
          near = Math.min(near, Math.abs(radius ? Math.sqrt(r2) - radius : im))
          if (r2 > 64) {
            n = j + 1 - Math.log2(.5 * Math.log2(r2))
            break
          }
        }
        const index = (row & 1) * width + col
        curl[index] = n * .35 * orbitBands + angle
        trap[index] = Math.exp(-offset[10] * near)
      }
      if (!(row & 1)) continue
      for (let y = row - 1; y <= row; y++) for (let x = 0; x < width; x++) {
        const i = (y & 1) * width + x, j = (y * width + x) * 4, theta = (curl[i] ?? 0)
        // The preview raster is even, so xor selects the neighbouring
        // lane of the same 2 × 2 quad for both partial derivatives.
        const slope = Math.abs(theta - (curl[i ^ 1] ?? 0)) + Math.abs(theta - (curl[(1 - (y & 1)) * width + x] ?? 0))
        const level = 1 - smooth(clamp((slope - .9) / 3.9))
        const bend = julia * orbitLens * (.016 + .084 * (trap[i] ?? 0)) * level
        this.sample(out, j, (x + .5) / width + bend * Math.cos(theta), (y + .5) / height + bend * Math.sin(theta))
        const light = .28 * 255 + 1.35 * (.2126 * (out[j] ?? 0) + .7152 * (out[j + 1] ?? 0) + .0722 * (out[j + 2] ?? 0))
        const gain = light * (.34 + .66 * (trap[i] ?? 0)) * orbitLight
        for (let c = 0; c < 3; c++) {
          const palette = .5 + .5 * level * Math.cos(theta + offset[12] + (hue[c] ?? 0))
          out[j + c] = (1 - julia + julia * orbitHold) * (out[j + c] ?? 0) + julia * gain * palette
        }
      }
      yield
    }
  }
}
