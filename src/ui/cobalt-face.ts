/** Measurements and small tools shared by the drawing of the WHITEWATER face.
 * All positions are CSS pixels, for a face between 390 and 640 wide. */
export const tau = 2 * Math.PI
export const mix = (a: number, b: number, n: number) => a + (b - a) * n
export const limit = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
export function fade(a: number, b: number, x: number) {
  const s = limit((x - a) / (b - a))
  return s * s * (3 - 2 * s)
}

/** A repeatable stream, so a drop keeps its place when a picture is redrawn. */
export function scatter(seed: number) {
  const next = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  return Object.assign(next, { range: (a: number, b: number) => mix(a, b, next()) })
}

let grains: Float32Array | undefined
/** 512 × 512 values between -1 and 1. The shader reads the same table. */
export function grainTable() {
  if (grains) return grains
  const next = scatter(33)
  grains = Float32Array.from({ length: 512 * 512 }, () => next() * 2 - 1)
  return grains
}
export function noise(x: number, y: number) {
  const table = grainTable()
  const X = Math.floor(x), Y = Math.floor(y)
  const at = (i: number, j: number) => table[((j & 511) << 9) | (i & 511)] ?? 0
  const a = fade(0, 1, x - X), b = fade(0, 1, y - Y)
  return mix(mix(at(X, Y), at(X + 1, Y), a), mix(at(X, Y + 1), at(X + 1, Y + 1), a), b)
}

/** The face for one width: the panels, and the curve of the falling sheet. */
export function cobaltFace(width: number) {
  const k = limit((width - 390) / 250)
  const lerp = (a: number, b: number) => mix(a, b, k)
  const height = Math.round(lerp(656, 756))
  const lipX = lerp(39, 67), lipY = lerp(67, 75)
  const root = lerp(3.48, 5.5), slope = lerp(.85, .67)
  const foot = lerp(276, 463), base = height - lerp(92, 103)
  const run = (foot - lipX - root * Math.sqrt(base - lipY)) / (base - lipY)
  const flow = foot - lipX + slope * (base - lipY)
  // Height fallen after a distance along the sheet.
  const axis = (d: number) => {
    const s = run + slope
    const u = d <= 0 ? 0 : (Math.sqrt(root * root + 4 * s * d) - root) / (2 * s)
    return u * u
  }
  const span = (d: number) => lerp(33, 46) + lerp(10, 27) * fade(-22, lerp(167, 233), d) + lerp(6, 12) * fade(.35, 1, d / flow)
  /** A point on the sheet: distance along it, and across it from -1 to 1. */
  const jet = (d: number, across: number): readonly [x: number, y: number] => {
    const y = lipY + axis(d) - span(d) * across
    return [lipX + d - slope * (y - lipY), y]
  }
  return { width, height, compact: width < 520, k, lerp, lipX, lipY, root, slope, foot, base, run, flow, jet }
}
export type CobaltFace = ReturnType<typeof cobaltFace>

export type Grip = 'airPath' | 'fallChunks' | 'plumeHeight' | 'plumeSpread'
/** Where a grip stands on the picture, for a value from 0 at its lowest to 1. */
export function gripAt(key: Grip, n: number, { flow, foot, base, lerp, jet }: CobaltFace): readonly [x: number, y: number] {
  if (key === 'airPath') return jet(flow * (.178 + .203 * n), .94)
  if (key === 'plumeHeight') return [foot + lerp(50, 85), base - lerp(128, 177) - (3 * n - 1.09) * lerp(25, 27)]
  if (key === 'plumeSpread') return [foot - lerp(26, 72) - lerp(29, 79) * n, base - lerp(53, 69)]
  // Out of the sheet, the way its arrow points.
  const [x, y] = jet(flow * .39, -.95), out = lerp(62, 108) * (n - .45)
  return [x - .875 * out, y + .485 * out]
}
/** The part of its range that a movement of the hand is worth, so that the
 * grip stays under it. Every path is straight, or close to it. */
export function gripPull(key: Grip, dx: number, dy: number, face: CobaltFace) {
  const [x, y] = gripAt(key, 0, face), [u, v] = gripAt(key, 1, face), across = u - x, down = v - y
  return (dx * across + dy * down) / (across ** 2 + down ** 2)
}
