import type { Terrain } from '../sim/terrain'

export interface Point { x: number, z: number }
export interface Footprint { wide: number, deep: number }
export interface Bounds extends Footprint { high: number }
export interface Occupant extends Point { layer?: string, box?: Footprint, radius: number, bottom: number, top: number }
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
  if (other.box) return Math.abs(p.x-other.x) < box.wide+other.box.wide && Math.abs(p.z-other.z) < box.deep+other.box.deep
  return Math.hypot(Math.max(0, Math.abs(p.x - other.x) - box.wide),
    Math.max(0, Math.abs(p.z - other.z) - box.deep)) < other.radius
}

/** A scene-local snapshot. Apps opt into layers and can add their own volumes.
 * No mutable global state survives a change of scene or an undo. */
export class Registry {
  private readonly entries: Occupant[] = []
  add(layer: string, volume: Occupant) {
    this.entries.push({ ...volume, layer })
    return this
  }
  select(layers?: readonly string[]) {
    return this.entries.filter(v => !layers || layers.includes(v.layer!))
  }
  blocker(p: Point, radius: number, bottom: number, top: number) {
    return this.entries.find(o => o.bottom <= top && o.top > bottom &&
      (o.box ? overlaps(o, o.box, { ...p, bottom, top, radius }) : distance(o, p) < o.radius + radius))
  }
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
  floor(p: Point, box: Footprint, channel = false) {
    let top = floorAt(this.terrain, p.x, p.z, box, channel)
    for (const object of this.objects) if (overlaps(p, box, object)) top = Math.max(object.top, top)
    return top
  }
  blocker(p: Point, y: number, box: Bounds, channel = false): Occupant | undefined {
    const bottom = y - box.high
    if (floorAt(this.terrain, p.x, p.z, box, channel) > bottom + 1e-8) {
      const rock = this.terrain.rocks?.find(r => r.top > bottom && p.x + box.wide >= r.left &&
        p.x - box.wide <= r.right && Math.abs(p.z - r.z) <= box.deep + r.deep)
      return rock ? { layer: 'rock', x: (rock.left + rock.right) / 2, z: rock.z,
        radius: Math.max((rock.right - rock.left) / 2, rock.deep), top: rock.top, bottom } :
        { ...p, layer: 'ground', radius: Math.max(box.wide, box.deep), bottom, top: y }
    }
    return this.objects.find(o => o.top > bottom && o.bottom < y + box.high && overlaps(p, box, o))
  }
  free(p: Point, y: number, box: Bounds, channel = false) {
    return !this.blocker(p, y, box, channel)
  }
}
