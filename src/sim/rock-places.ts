import { boulderShapes, type BoulderShape } from './boulder-shapes'
import type { RockMaterial, RockPose } from './placed-rocks'
import { rockMesh, type RockShape } from './rock-shapes'

/** A place for one boulder at the foot of the falls. Every boulder stands in
 * the pool, so one alone looks as settled as all eight. In metres, for falls
 * 5.4 m wide. */
interface Place {
  /** From the middle of the falls to the middle of the boulder. */
  x: number
  /** Half its width at the waterline, and its top above the pool. */
  wide: number; top: number
  /** How far it stands out from the falling water. */
  out: number
  /** The way a boulder faces here before it is turned, in degrees. */
  yaw: number
}

/** From the front row to the back. No two are the same size, no two tops are
 * level, the tallest stands off the middle, and each one behind shows between
 * two in front of it, as in a dry stone wall. */
export const places: readonly Place[] = [
  { x: -.62, wide: 1.15, top: 1.35, out: .20, yaw: 20 },
  { x: 1.08, wide: .90, top: .85, out: .35, yaw: 100 },
  { x: -1.88, wide: .62, top: .60, out: .36, yaw: 200 },
  { x: 1.90, wide: .54, top: .52, out: .42, yaw: 300 },
  { x: .40, wide: .78, top: 1.95, out: -.15, yaw: 60 },
  { x: -1.46, wide: .72, top: 1.65, out: -.05, yaw: 160 },
  { x: -.46, wide: .95, top: 3.10, out: -.45, yaw: 340 },
  { x: 1.60, wide: .66, top: 1.28, out: .12, yaw: 250 },
]
export const placeCount = places.length

/** What stands in a place. */
export interface Boulder {
  shape: BoulderShape
  material: RockMaterial
  /** Quarter turns, 0 to 3. */
  turn: number
}

/** How each shape fills its place: across, up and out. */
const fill: Record<BoulderShape, readonly [number, number, number]> = {
  Round: [1, 1, .95], Dome: [1.10, .84, 1], Block: [.98, .94, .92], Wedge: [1.03, 1, .92], Tooth: [.98, 1.10, .92],
}

type Box = readonly [low: readonly [number, number, number], high: readonly [number, number, number]]
const boxes = new Map<string, Box>()
function turnedBox(shape: RockShape, yaw: number) {
  const key = shape + yaw
  let box = boxes.get(key)
  if (!box) {
    const { vertices } = rockMesh(shape), c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180)
    const low: [number, number, number] = [Infinity, Infinity, Infinity], high: [number, number, number] = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < vertices.length; i += 8) {
      const x = vertices[i]!, y = vertices[i + 1]!, z = vertices[i + 2]!
      for (const [n, v] of [c * x + s * z, y, c * z - s * x].entries()) {
        low[n as 0] = Math.min(low[n as 0], v)
        high[n as 0] = Math.max(high[n as 0], v)
      }
    }
    box = [low, high]
    boxes.set(key, box)
  }
  return box
}

type Falls = (y: number) => { x: number; z: number }[]
/** The falls the places are fitted to: middle and width at chest height. */
export function footing(falls: Falls) {
  const across = falls(1.2).map(p => p.x), left = Math.min(...across), right = Math.max(...across), width = right - left
  const size = Math.min(1.15, Math.max(.62, width / 5.4))
  // Narrow falls bring the places closer together than they shrink them.
  return { middle: (left + right) / 2, width, size, spread: Math.min(1.12, Math.max(.5, width / 5.4)) }
}

/** Where a boulder stands. Nothing here is up to the user. */
export function stand(falls: Falls, index: number, { shape, material, turn }: Boulder): RockPose & { place: number } {
  const place = places[index]!, { middle, size: k, spread } = footing(falls), [across, up, deep] = fill[shape]
  const cut = place.top / place.wide > 1.7 ? 'tall' : 'low', mesh = `${cut} ${shape}` as const
  const yaw = (place.yaw + 90 * turn) % 360, [low, high] = turnedBox(mesh, yaw)
  // The mesh stands with this share of its height under the pool.
  const down = cut === 'tall' ? .6 / 3.35 : .6 / 1.9
  const wide = k * place.wide * across, top = k * place.top * up, height = top / (1 - down)
  const size = 2 * wide / (high[0] - low[0]), tall = height / (size * (high[1] - low[1]))
  // A small one is as long into the falls as a big one, as in a dry stone
  // wall, so that every strand that comes down on it finds it.
  const thick = 2 * k * Math.max(.66, place.wide * .92 * deep) / (size * (high[2] - low[2]))
  const x = middle + spread * place.x
  // Strands lie in two layers. Stand between them.
  const strands = falls(Math.max(.2, .6 * top)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))
  const at = { z: (strands[0]!.z + strands[1]!.z) / 2 }
  const round = (v: number) => Number(v.toFixed(3))
  return {
    shape: mesh, material, tilt: 0, yaw, place: index, size: round(size), form: [1, round(tall), round(thick)],
    x: round(x - size * (low[0] + high[0]) / 2), y: round(top - size * tall * high[1]),
    z: round(at.z + k * place.out - size * thick * (low[2] + high[2]) / 2),
  }
}

export { boulderShapes }
