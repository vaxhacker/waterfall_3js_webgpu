import type { Terrain } from '../land/terrain/terrain'

/** Where the vertices of buildings start and end, eight numbers each and three to a triangle. */
export interface BuildingParts {
  parts: readonly (readonly [start: number, end: number])[]
  /** Walls and decks over the whole land. */
  city: boolean
  /** A place far from everything would be out of the picture. */
  close: boolean
}
/** Height is kept in 32 slices, one bit each, from under the water to over the tallest palm. */
const lowest = -1.2, slice = .4
const slices = (low: number, high: number) => {
  const a = Math.max(0, Math.floor((low - lowest) / slice)), b = Math.min(31, Math.floor((high - lowest) / slice))
  return a > b ? 0 : (-1 << a) & (-1 >>> (31 - b))
}

/** Nobody asks for a place farther out than this. */
const reach = 14.5
const beyond = (a: number, b: number, c: number, low: number, high: number) => Math.max(a, b, c) < low || Math.min(a, b, c) > high

/** What is built on a terrain, with everything overhead: for each of its cells the slices
 * of height with a wall, a step, a column, a beam or an arch in them. The heights leave
 * these out. Nothing on land without a building. */
export function builtSpace(terrain: Terrain, vertices: Float32Array, { parts }: Pick<BuildingParts, 'parts'>) {
  const built = new Uint32Array(terrain.heights.length), step = .9 * terrain.spacing
  /** Points it takes along an edge to miss no cell and no slice. */
  const along = (x: number, y: number, z: number) => Math.max(Math.sqrt(x * x + z * z) / step, Math.abs(y) / (.9 * slice))
  let any = false
  const fill = (x: number, y: number, z: number) => {
    const cell = terrain.cell(x, z), up = Math.floor((y - lowest) / slice)
    if (cell < 0 || up < 0 || up > 31) return
    built[cell]! |= 1 << up
    any = true
  }
  /** Large faces are halved first, so that the part out of reach costs nothing. */
  const mark = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    if (beyond(ax, bx, cx, -reach, reach) || beyond(az, bz, cz, -reach, reach) || beyond(ay, by, cy, lowest, lowest + 32 * slice)) return
    const wide = Math.max(ax, bx, cx) - Math.min(ax, bx, cx), deep = Math.max(az, bz, cz) - Math.min(az, bz, cz)
    // Most faces are smaller than a cell, and their corners say it all.
    if (wide * wide + deep * deep < step * step && Math.max(ay, by, cy) - Math.min(ay, by, cy) < .9 * slice) {
      fill(ax, ay, az)
      fill(bx, by, bz)
      return fill(cx, cy, cz)
    }
    const ab = along(bx - ax, by - ay, bz - az), bc = along(cx - bx, cy - by, cz - bz), ca = along(ax - cx, ay - cy, az - cz)
    // Go by the two shorter edges.
    if (ab > bc || ca > bc) return mark(bx, by, bz, cx, cy, cz, ax, ay, az)
    if (bc > 24) {
      const x = (bx + cx) / 2, y = (by + cy) / 2, z = (bz + cz) / 2
      mark(ax, ay, az, bx, by, bz, x, y, z)
      mark(ax, ay, az, x, y, z, cx, cy, cz)
      return
    }
    const m = Math.ceil(ab) || 1, n = Math.ceil(ca) || 1
    for (let j = 0; j <= m; j++) for (let k = 0; k <= n * (1 - j / m); k++) {
      const u = j / m, v = k / n
      fill(ax + u * (bx - ax) + v * (cx - ax), ay + u * (by - ay) + v * (cy - ay), az + u * (bz - az) + v * (cz - az))
    }
  }
  for (const [start, end] of parts) for (let i = 8 * start; i < 8 * end; i += 24) {
    // These two are the ground itself.
    const material = vertices[i + 6]!
    if (material === 0 || material === 4) continue
    mark(vertices[i]!, vertices[i + 1]!, vertices[i + 2]!, vertices[i + 8]!, vertices[i + 9]!, vertices[i + 10]!, vertices[i + 16]!, vertices[i + 17]!, vertices[i + 18]!)
  }
  return any ? built : undefined
}

type Cells = { cells: ReturnType<typeof builtSpace> }
/** The same, worked out when somebody asks for it. Most scenes have no palm that would.
 * Until then it holds on to the vertices, so a phone gives the cells right away. */
export class Buildings {
  constructor(private readonly parts: Pick<BuildingParts, 'city' | 'close'>, private known: Cells | (() => Cells['cells'])) {}
  get city() {
    return this.parts.city
  }
  get close() {
    return this.parts.close
  }
  get space() {
    if (typeof this.known === 'function') this.known = { cells: this.known() }
    return this.known.cells
  }
}

/** Whether no building reaches into this ball. */
export function freeOfBuildings(terrain: Terrain, x: number, y: number, z: number, radius: number) {
  const { spacing } = terrain, built = terrain.buildings?.space, n = Math.ceil(radius / spacing)
  if (!built) return true
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const up = radius ** 2 - (i ** 2 + j ** 2) * spacing ** 2, cell = up < 0 ? -1 : terrain.cell(x + i * spacing, z + j * spacing)
    if (cell >= 0 && built[cell]! & slices(y - Math.sqrt(up), y + Math.sqrt(up))) return false
  }
  return true
}
