import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'

/** Resolve the land an edit would create, without changing the active scene. */
export type PrepareTerrain = (s: Settings, current: () => boolean) => Promise<Terrain | undefined>

export interface Point { x: number, z: number }
export interface Footprint { wide: number, deep: number }
export interface Bounds extends Footprint { high: number }
export interface Occupant extends Point { radius: number, bottom: number, top: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const cm = (n: number) => Math.round(n * 100) / 100

/** Axis-aligned envelope after a turn about the vertical axis. */
export function rotatedBounds(box: Bounds, yaw: number): Bounds {
  const c = Math.abs(Math.cos(yaw)), d = Math.abs(Math.sin(yaw))
  return { wide: c * box.wide + d * box.deep, deep: c * box.deep + d * box.wide, high: box.high }
}

/** Horizontal half-extents in world metres. Structures without a known roof
 * stay solid at all heights. The channel provides its own ground. */
export function floorAt(terrain: Terrain | undefined, x: number, z: number, box: Footprint, channel = false, objects: readonly Occupant[] = []) {
  if (!terrain) return -Infinity
  const { wide, deep } = box
  let floor = terrain.footprint(x, z, wide, deep, channel)
  for (const rock of terrain.rocks ?? []) {
    if (x + wide >= rock.left && x - wide <= rock.right && Math.abs(z - rock.z) <= deep + rock.deep) floor = Math.max(floor, rock.top)
  }
  for (const object of objects) if (overlaps({ x, z }, box, object)) floor = Math.max(object.top, floor)
  return floor
}

/** Circle vs horizontal box, with separate vertical limits. */
export function overlaps(p: Point, box: Footprint, other: Occupant) {
  return Math.hypot(Math.max(0, Math.abs(p.x - other.x) - box.wide),
    Math.max(0, Math.abs(p.z - other.z) - box.deep)) < other.radius
}

export class World {
  constructor(readonly terrain: Terrain, readonly water: number, readonly objects: readonly Occupant[] = []) {}
  sample({ x, z }: Point) {
    const t = this.terrain, d = t.spacing, ground = t.at(x, z)
    const dx = (t.at(x + d, z) - t.at(x - d, z)) / (2 * d)
    const dz = (t.at(x, z + d) - t.at(x, z - d)) / (2 * d)
    const length = Math.hypot(dx, 1, dz)
    return { ground, depth: Math.max(0, this.water - ground), slope: Math.hypot(dx, dz),
      normal: { x: -dx / length, y: 1 / length, z: -dz / length } }
  }
  floor(p: Point, box: Footprint) {
    return floorAt(this.terrain, p.x, p.z, box, false, this.objects)
  }
  free(p: Point, y: number, box: Bounds) {
    return floorAt(this.terrain, p.x, p.z, box) <= y - box.high &&
      !this.objects.some(o => o.top > y - box.high && o.bottom < y + box.high && overlaps(p, box, o))
  }
}
