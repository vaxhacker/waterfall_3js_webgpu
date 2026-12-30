import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { boulderShapes, type BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import { readLetters, writeLetters } from '@waterfallsim/studio/scene/letters'
import type { RockShape } from '@waterfallsim/studio/scene/rock-shapes'
import { beds } from '@waterfallsim/studio/scene/setting-options'

export { rockBlocked, rocksPlaced } from '@waterfallsim/studio/scene/rock-placement'

/** The stones a boulder can be cut from. Saved scenes hold a place in this
 * list, so only ever add to its end. All but Rubber share a stream bed. */
export const rockMaterialNames = ['Slate', 'Mossy basalt', 'Sandstone', 'Marble', 'Obsidian', 'Glacial ice', 'Copper',
  'Brushed steel', 'Clay', 'Jade', 'Lava rock', 'Rubber'] as const
export type RockMaterial = (typeof rockMaterialNames)[number]
/** The number the stone shader knows a material by. Rubber has no stream bed. */
export const rockBed = (material: RockMaterial) =>
  material === 'Rubber' ? 99 : beds.indexOf(material)

/** What stands in one place. The place decides the rest. */
export interface Boulder {
  shape: BoulderShape
  material: RockMaterial
  /** Quarter turns, 0 to 3. */
  turn: number
}
/** One entry for each place, in the order of rock-places.ts. */
export type Boulders = readonly (Boulder | null)[]
export const rockLimit = 8

/** '2', then two letters a place: 3 bits to spare, 3 of shape with 0 for an
 * empty place, 4 of stone and 2 of turn. Empty places at the end are left out. */
export function writeRocks(rocks: Boulders) {
  if (rocks.length > rockLimit) throw Error('Too many rocks')
  const slots = rocks.map(rock => {
    return writeLetters(rock ? boulderShapes.indexOf(rock.shape) + 1 << 6 | rockMaterialNames.indexOf(rock.material) << 2 | rock.turn : 0)
  })
  while (slots.at(-1) === 'AA') slots.pop()
  return slots.length ? '2' + slots.join('') : ''
}

/** Refuses anything this app would not have written. */
export function readRocks(text: unknown): (Boulder | null)[] {
  if (typeof text !== 'string') throw Error('Invalid rocks')
  const rocks = Array.from({ length: rockLimit }, (_, i): Boulder | null => {
    const n = readLetters(text, 2 * i + 1)
    const shape = boulderShapes[(n >> 6) - 1], material = rockMaterialNames[n >> 2 & 15]
    return shape && material ? { shape, material, turn: n & 3 } : null
  })
  if (writeRocks(rocks) !== text) throw Error('Invalid rocks')
  return rocks
}

export const rockSettings = settingGroup({
  lock: 'Falls & river',
  texts: { rocks: ['', 'Boulders at the foot of the falls, up to eight. The water breaks on them when Rock spray is on.', readRocks] },
})

const bins = 16
/** A boulder on its spot, in meters: its middle, half its width, the degrees it
 * is turned and how much its place stretches it across, up and out. */
export interface RockPose {
  shape: RockShape
  material: RockMaterial
  x: number
  y: number
  z: number
  size: number
  yaw: number
  form: readonly [number, number, number]
}
/** A rock as it stands: its outline from the front in sixteen columns. */
export interface PlacedRock extends RockPose {
  left: number
  right: number
  top: number
  /** Half its depth. */
  deep: number
  crown: Float32Array
  under: Float32Array
}
export function rockReach(pose: RockPose, points: ArrayLike<number>, faces: ArrayLike<number>): PlacedRock {
  let left = Infinity, right = -Infinity, near = -Infinity, far = Infinity, top = -Infinity
  for (let i = 0; i < points.length; i += 3) {
    left = Math.min(left, points[i]!)
    right = Math.max(right, points[i]!)
    top = Math.max(top, points[i + 1]!)
    near = Math.max(near, points[i + 2]!)
    far = Math.min(far, points[i + 2]!)
  }
  const crown = new Float32Array(bins).fill(-Infinity), under = new Float32Array(bins).fill(Infinity)
  const column = (right - left) / (bins - 1)
  // Sides of the faces, not only their corners. A flat rock has columns that
  // hold no corner at all.
  for (let i = 0; i < faces.length; i++) {
    const a = 3 * faces[i]!, b = 3 * faces[i % 3 === 2 ? i - 2 : i + 1]!
    const ax = (points[a]! - left) / column, bx = (points[b]! - left) / column, ay = points[a + 1]!, by = points[b + 1]!
    for (let bin = Math.ceil(Math.min(ax, bx) - 1e-3); bin <= Math.max(ax, bx) + 1e-3; bin++) {
      const f = ax === bx ? 0 : Math.min(1, Math.max(0, (bin - ax) / (bx - ax))), y = ay + (by - ay) * f
      crown[bin] = Math.max(crown[bin]!, y)
      under[bin] = Math.min(under[bin]!, y)
    }
  }
  return { ...pose, left, right, top, deep: (near - far) / 2, crown, under }
}
/** The height of an edge of the outline at x. */
export function edgeAt(rock: PlacedRock, edge: Float32Array, x: number) {
  const u = Math.min(bins - 1, Math.max(0, (x - rock.left) / (rock.right - rock.left) * (bins - 1)))
  const i = Math.min(bins - 2, Math.floor(u)), f = u - i
  return edge[i]! * (1 - f) + edge[i + 1]! * f
}
