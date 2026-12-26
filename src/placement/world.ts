import type { Terrain } from '../simulation/land/terrain/terrain'

export interface Point { x: number, z: number }
export interface Footprint { wide: number, deep: number }
export interface Bounds extends Footprint { high: number }
export interface Occupant extends Point { radius: number, bottom: number, top: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const cm = (n: number) => Math.round(n * 100) / 100

/** Horizontal half-extents in world metres. Structures without a known roof
 * stay solid at all heights. The channel provides its own ground. */
export function floorAt(terrain: Terrain | undefined, x: number, z: number, { wide, deep }: Footprint, channel = false) {
  if (!terrain) return -Infinity
  let floor = terrain.footprint(x, z, wide, deep, channel)
  for (const rock of terrain.rocks ?? []) {
    if (x + wide >= rock.left && x - wide <= rock.right && Math.abs(z - rock.z) <= deep + rock.deep) floor = Math.max(floor, rock.top)
  }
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
    let top = floorAt(this.terrain, p.x, p.z, box)
    for (const object of this.objects) if (overlaps(p, box, object)) top = Math.max(object.top, top)
    return top
  }
  free(p: Point, y: number, box: Bounds) {
    return floorAt(this.terrain, p.x, p.z, box) <= y - box.high &&
      !this.objects.some(o => o.top > y - box.high && o.bottom < y + box.high && overlaps(p, box, o))
  }
}
