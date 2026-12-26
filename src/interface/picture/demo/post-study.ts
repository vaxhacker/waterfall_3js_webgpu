import type { Settings } from '../../../simulation/settings/settings'
import { airNoise } from '../../../simulation/camera/lens/optics'
import { orbitUniforms } from '../../../simulation/picture/demo/orbits'
import { PaceClocks } from '../../../simulation/core/pace-clocks'
import { controls } from '../../../simulation/settings/settings'

const tau = 2 * Math.PI
const fract = (v: number) => v - Math.floor(v)
const wrap = (v: number) => 1 - Math.abs(2 * fract(v * .5) - 1)
const clamp = (v: number) => Math.max(0, Math.min(1, v))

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

// The Julia constant lives in parameter space. Panning instead moves the
// rotated viewing plane, so neither edit should change the other pair.
export function reshape(s: Settings, x: number, y: number) {
  function shift(key: 'juliaX' | 'juliaY', delta: number) {
    if (!delta) return s[key]
    const [, min, max] = controls[key]
    return Math.min(max, Math.max(min, Number((s[key] + delta).toFixed(4)))) || 0
  }
  return { juliaX: shift('juliaX', x), juliaY: shift('juliaY', -y) }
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

// A fixed graticule replaces the stage in the isolated orbit display.
// Its bent lines make refraction and scene hold visible even with no
// orbit light. Pitch is one ninth of the picture height at every scale.
// A worker runs the text of this function too.
export function orbitGrid(width: number, height: number) {
  const grid = new Uint8ClampedArray(4 * width * height)
  const tick = (p: number) => {
    const line = 9 * (p + .5) / height
    return Math.max(0, 1 - 16 * Math.abs(line - Math.floor(line) - .5))
  }
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const level = Math.max(tick(y), tick(x))
    grid[i++] = 7 + 28 * level
    grid[i++] = 9 + 52 * level
    grid[i++] = 27 + 76 * level
    grid[i++] = 255
  }
  return grid
}

/** Both studies read their source through this. A worker runs its text too. */
export function bilinear(source: Uint8ClampedArray, width: number, height: number,
  out: Uint8ClampedArray, dest: number, u: number, v: number) {
  const x = Math.max(0, Math.min(width - 1, u * width - .5))
  const y = Math.max(0, Math.min(height - 1, v * height - .5))
  const x0 = Math.floor(x), y0 = Math.floor(y)
  const a = x - x0, b = y - y0
  const p = 4 * (x0 + width * y0), dx = x0 + 1 === width ? 0 : 4, dy = y0 + 1 === height ? 0 : 4 * width
  // Clamping the coordinates and repeating the last texel at an
  // edge keeps all four samples inside the fixed RGBA raster.
  for (let i = 0; i < 3; i++) {
    const top = (1 - a) * source[p + i]! + a * source[p + i + dx]!
    const bottom = (1 - a) * source[p + i + dy]! + a * source[p + i + dx + dy]!
    out[dest + i] = (1 - b) * top + b * bottom
  }
  out[dest + 3] = 255
}

// Screen and orbit studies share the same bilinear sampler. Only
// SCENE.EXE uses the example waterfall from the illustrated picker.
export class ScreenStudy {
  private polar?: Float64Array
  private columns?: Float64Array
  /** An effect goes on from where it is when its speed moves. */
  private readonly clocks = new PaceClocks((s) => ({ demo: s.demoRate }), Infinity)

  constructor(private readonly width: number, private readonly height: number,
    private readonly source: Uint8ClampedArray) {}

  private sample(out: Uint8ClampedArray, dest: number, u: number, v: number) {
    bilinear(this.source, this.width, this.height, out, dest, u, v)
  }

  demo(out: Uint8ClampedArray, s: Settings, t: number) {
    const { width, height, source } = this
    const { demoScale: scale, demoFolds: folds, demoMix: mix, demo } = s
    this.clocks.follow(s, t)
    const phase = t * s.demoRate + this.clocks.apart(s, t).demo, aspect = width / height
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
    if (demo === 'Liquid glass') {
      // Horizontal and vertical wave terms change with the dials and
      // clock, but only once per column or row, not per pixel.
      this.columns ??= new Float64Array(2 * width)
      const columns = this.columns
      for (let x = 0; x < width; x++) {
        const px = 11 * (((x + .5) / width - .5) * aspect) * scale
        columns[2 * x] = px
        columns[2 * x + 1] = Math.cos(px - phase)
      }
      for (let y = 0; y < height; y++) {
        const v = (y + .5) / height, py = 11 * (v - .5) * scale
        const offset = .8 * Math.cos(py + phase)
        for (let x = 0; x < width; x++) {
          const u = (x + .5) / width
          const tx = u + .061 * Math.sin(phase * 2 + py + columns[2 * x + 1]!)
          const ty = v + .061 * Math.sin(columns[2 * x]! + offset - phase)
          this.sample(out, 4 * (y * width + x), u + (wrap(tx) - u) * mix, v + (wrap(ty) - v) * mix)
        }
      }
      return
    }
    // The polar coordinates depend only on the fixed study raster.
    // Fill them alongside the first draw. Keep doubles to preserve the
    // bilinear sample even at a fold boundary or a high zoom.
    const first = !this.polar
    this.polar ??= new Float64Array(3 * width * height)
    const polar = this.polar
    const slice = tau / folds
    for (let y = 0, i = 0; y < height; y++) {
      const v = (y + .5) / height
      for (let x = 0; x < width; x++, i += 3) {
        const u = (x + .5) / width
        if (first) {
          const a = (u - .5) * aspect, b = v - .5
          const r = Math.max(.001, Math.sqrt(a * a + b * b))
          polar[i] = Math.atan2(b, a + .00001)
          polar[i + 1] = r
          polar[i + 2] = -Math.log(r)
        }
        const angle = polar[i]!
        let tx: number, ty: number
        if (demo === 'Tunnel') {
          const theta = angle + .21 * Math.sin(2 * angle + phase) + phase * .25
          tx = theta * folds / tau
          ty = (polar[i + 2]! * scale + phase) * .76 + .27 * Math.sin(3 * theta + phase)
        } else {
          const r = polar[i + 1]!
          const theta = Math.abs(fract((angle + phase * .27) / slice + .5) - .5) * slice + phase * .18
          tx = .5 + r * scale * Math.sin(theta) / aspect
          ty = .5 - r * scale * Math.cos(theta)
        }
        this.sample(out, 4 * (y * width + x), u + (wrap(tx) - u) * mix, v + (wrap(ty) - v) * mix)
      }
    }
  }

  orbit(out: Uint8ClampedArray, s: Settings, time: number) {
    orbitPicture(bilinear, out, this.source, this.width, this.height, orbitPlan(s, time))
  }
}

/** The numbers behind one orbit picture. */
export function orbitPlan(s: Settings, time: number) {
  const { orbitX, orbitY, juliaX, juliaY, orbitPlane, orbitBands, julia, orbitLight, orbitHold, orbitLens } = s
  const offset = orbitUniforms(s)
  return {
    orbitX, orbitY, juliaX, juliaY, orbitPlane, orbitBands, julia, orbitLight, orbitHold, orbitLens,
    fold: s.orbitFold, conjugate: s.orbitConjugate, cubic: s.orbitCubic, radius: s.orbitTrap,
    grip: offset[10], tint: offset[12], angle: orbitAngle(s, time), zoom: orbitZoom(s), count: budget(s),
  }
}
export type OrbitPlan = ReturnType<typeof orbitPlan>

/** Draw one orbit picture over `source`. A worker runs the text of this
 * function, so it may use nothing outside itself. */
export function orbitPicture(sample: typeof bilinear, out: Uint8ClampedArray, source: Uint8ClampedArray,
  width: number, height: number, plan: OrbitPlan) {
  const { orbitX, orbitY, juliaX, juliaY, orbitPlane, orbitBands, julia, orbitLight, orbitHold, orbitLens,
    fold, conjugate, cubic, radius, grip, tint, angle, zoom, count } = plan
  if (!julia) return out.set(source)
  const hue = [.2, 2.23, 4.27]
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  const smooth = (v: number) => v * v * (3 - 2 * v)
  const curl = new Float32Array(2 * width), trap = new Float32Array(2 * width), interior = new Float32Array(2 * width)
  const scale = 2.6 / (height * zoom)
  const cos = Math.cos(angle) * scale, sin = Math.sin(angle) * scale
  const axis = 1 - orbitPlane, reflect = 1 - 2 * conjugate, flip = 1 - 2 * fold
  for (let row = 0; row < height; row++) {
    const y = row + .5 - height / 2
    for (let col = 0; col < width; col++) {
      const x = col + .5 - width / 2
      const a = orbitX + x * cos - y * sin
      const b = orbitY + x * sin + y * cos
      const cx = juliaX * axis + a * orbitPlane, cy = juliaY * axis + b * orbitPlane
      let re = a * axis, im = b * axis, near = 2, n = count, energy = 0
      for (let j = 0; j < count; j++) {
        const f = re < 0 ? re * flip : re, g = (im < 0 ? im * flip : im) * reflect
        const p = f * f - g * g, q = 2 * f * g
        re = (cubic ? p + cubic * (p * f - q * g - p) : p) + cx
        im = (cubic ? q + cubic * (p * g + q * f - q) : q) + cy
        const r2 = re * re + im * im
        energy += r2
        near = Math.min(near, Math.abs(radius ? Math.sqrt(r2) - radius : im))
        if (r2 > 64) {
          n = j + 1 - Math.log2(.5 * Math.log2(r2))
          break
        }
      }
      const index = (row & 1) * width + col
      curl[index] = n * .35 * orbitBands + angle
      // Bounded orbits all share the same iteration count. Their
      // accumulated radius reveals structure inside that solid colour.
      interior[index] = n === count ? energy : 0
      trap[index] = Math.exp(-grip * near)
    }
    if (!(row & 1)) continue
    for (let y = row - 1; y <= row; y++) for (let x = 0; x < width; x++) {
      const i = (y & 1) * width + x, j = (y * width + x) * 4, theta = (curl[i] ?? 0)
      // The preview raster is even, so xor selects the neighbouring
      // lane of the same 2 × 2 quad for both partial derivatives.
      const slope = Math.abs(theta - (curl[i ^ 1] ?? 0)) + Math.abs(theta - (curl[(1 - (y & 1)) * width + x] ?? 0))
      const level = 1 - smooth(clamp((slope - .9) / 3.9))
      const bend = julia * orbitLens * (.016 + .084 * (trap[i] ?? 0)) * level
      sample(source, width, height, out, j, (x + .5) / width + bend * Math.cos(theta), (y + .5) / height + bend * Math.sin(theta))
      // Display the escape field itself with a high contrast transfer
      // curve. Use the shader's hue, trap, bend and contour count. Edge
      // highlights expose fine filaments otherwise lost to the grade.
      const proximity = trap[i] ?? 0
      const edge = Math.min(1, slope * .6)
      const field = theta + (interior[i] ?? 0)
      const contours = .5 + .5 * Math.cos(field * 3) * level
      const paper = (1 - julia + julia * orbitHold) * (1 + 2 * Math.max(0, 1 - orbitLight))
      const gain = (.45 + .55 * julia) * Math.sqrt(orbitLight) *
        (22 + (68 + 187 * contours) * proximity + 130 * edge + 30 * contours)
      for (let c = 0; c < 3; c++) {
        const palette = .5 + (.36 + .14 * level) * Math.cos(field + tint + (hue[c] ?? 0))
        out[j + c] = paper * (out[j + c] ?? 0) +
          gain * (.08 + palette * palette) + 36 * edge * orbitLight
      }
    }
  }
}
