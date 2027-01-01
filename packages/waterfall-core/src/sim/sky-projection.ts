import type { SkyCamera } from '@waterfallsim/studio/scene/sky-state'

const rad = Math.PI / 180
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
/** The whole sky in one disc of this radius: zero bearing down the middle,
 * the zenith at the top and the horizon straight across. */
export const skyDisc = 245
// A row cuts a chord of length 2√(R²−y²). The 15 px floor leaves bearings
// distinguishable even at the pole, where 90° still maps to x = 7.5.
const half = (y: number) => Math.max(15, Math.sqrt(Math.max(0, skyDisc ** 2 - y ** 2)))

export function toDisc(azimuth: number, altitude: number) {
  const y = -skyDisc * Math.sin(altitude * rad)
  return { x: azimuth / 180 * half(y), y }
}
export function fromDisc(x: number, y: number) {
  const h = clamp(y, -skyDisc, skyDisc)
  return { azimuth: clamp(x / half(h) * 180, -180, 180), altitude: Math.asin(clamp(-h / skyDisc, -1, 1)) / rad }
}

/** The edge of the camera's picture on the sky, `n` points to a side from
 * the upper left corner clockwise. */
export function cameraEdge({ matrixWorld: { elements: m }, projectionMatrix: { elements: p } }: SkyCamera, n: number) {
  const at = (list: ArrayLike<number>, i: number) => list[i] ?? 0
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const
  return corners.flatMap(([ax, ay], side) => {
    const [bx, by] = corners[(side + 1) % 4] as readonly [number, number]
    return Array.from({ length: n }, (_, i) => {
      // Use i/n for i = 0 … n−1. Each side includes its first corner and the next
      // side supplies the other. The resulting 4n bearings trace a closed loop
      // with each corner sampled once.
      const u = ((ax + (bx - ax) * i / n) + at(p, 8)) / at(p, 0), v = ((ay + (by - ay) * i / n) + at(p, 9)) / at(p, 5)
      const [x, y, z] = [0, 1, 2].map(k => at(m, k) * u + at(m, 4 + k) * v - at(m, 8 + k)) as [number, number, number]
      return { azimuth: Math.atan2(x, -z) / rad, altitude: Math.asin(clamp(y / Math.hypot(x, y, z), -1, 1)) / rad }
    })
  })
}
