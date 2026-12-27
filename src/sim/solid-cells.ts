import { coverWater, waterMaterial, waterSpans } from './water-boundary'
import { fixedObstacle, POOL, type Terrain } from './terrain'

/** Metres over the ground: past a low step, and up to the antlers of a large stag. */
const low = .1, high = 2.4
/** At this height a wall is all around whoever stands inside it. */
const waist = .5

/** The cells of a terrain that something solid stands in and that its heights
 * leave out: columns, walls, ice, machines and the banks of the river. An arch
 * overhead does not count. `vertices` are triangles of eight numbers a corner,
 * `count` corners in all. Nothing in a scene without any. */
export function solidCells(terrain: Terrain, vertices: Float32Array, count: number) {
  const { heights, spacing } = terrain, cells = new Uint8Array(heights.length), walls = new Int16Array(heights.length)
  const across = spacing * Math.sqrt(heights.length)
  let any = false, structural = false
  // Reuse the exact samples of the collision pass, including sub-cell
  // uprights. Unlike the walking mask, keep both ends of every column.
  let spans: Float32Array<ArrayBuffer> | undefined
  const mark = (cell: number, y: number) => {
    if (structural && cell >= 0) {
      spans ??= waterSpans()
      coverWater(spans, cell, y, y)
    }
    const up = cell < 0 ? 0 : y - heights[cell]!
    if (up > low && up < high) { cells[cell] = 1; any = true }
  }
  for (let i = 0; i < 8 * count; i += 24) {
    const material = vertices[i + 6]!
    if (!fixedObstacle(material)) continue
    structural = waterMaterial(material) === 'solid'
    const ax = vertices[i]!, ay = vertices[i + 1]!, az = vertices[i + 2]!
    const ux = vertices[i + 8]! - ax, uy = vertices[i + 9]! - ay, uz = vertices[i + 10]! - az
    const vx = vertices[i + 16]! - ax, vy = vertices[i + 17]! - ay, vz = vertices[i + 18]! - az
    const back = Math.max(-POOL / 2, az + Math.min(0, uz, vz)), front = Math.min(across - POOL / 2, az + Math.max(0, uz, vz))
    if (back > front) continue
    const area = uz * vx - ux * vz, long = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz)), wide = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz))
    // The upright side of something thin falls between the middles of the cells, so it is marked by points along it.
    // The river has none: below 1 is the rock of its bed and banks.
    if (material > 1 && Math.abs(area) < spacing * Math.max(long, wide)) {
      const m = Math.ceil(long / (.6 * spacing)), n = Math.ceil(wide / (.6 * spacing))
      for (let j = 0; j <= m; j++) for (let k = 0; k <= n * (1 - j / m); k++) {
        const u = j / m, v = k / n
        mark(terrain.cell(ax + u * ux + v * vx, az + u * uz + v * vz), ay + u * uy + v * vy)
      }
    }
    if (Math.abs(area) < 1e-9) continue
    // Whoever stands inside has more faces overhead that look up than down.
    const way = Math.sign(vertices[i + 4]! + vertices[i + 12]! + vertices[i + 20]!)
    const start = terrain.samplePosition(Math.max(-across / 2, ax + Math.min(0, ux, vx)), back), right = Math.min(across / 2, ax + Math.max(0, ux, vx))
    for (let z = start.z; z <= front; z += spacing) for (let x = start.x; x <= right; x += spacing) {
      // A little off the middle, where no edge of a building runs.
      const dx = x + .0137 * spacing - ax, dz = z + .0071 * spacing - az, u = (dz * vx - dx * vz) / area, v = (dx * uz - dz * ux) / area
      if (u < 0 || v < 0 || u + v > 1) continue
      const cell = terrain.cell(x, z), y = ay + u * uy + v * vy
      mark(cell, y)
      if (cell >= 0 && y > heights[cell]! + waist) walls[cell]! += way
    }
  }
  terrain.spans = spans
  if (!any) return
  for (const [cell, faces] of walls.entries()) if (faces > 0) cells[cell] = 1
  return cells
}
