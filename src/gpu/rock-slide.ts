import { rockOut, type RockProfile } from '../sim/rock-profile'
import { maxRows, slideFloats, slideLanes, slideRows, SlideFlow } from '../sim/slide-flow'
import { SlideLevels } from '../sim/slide-levels'
import { slideFront } from '../sim/rock-slide'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Support } from './moss-strands'

/** Columns of the sheet, as in slide-water.wgsl: three a lane, and more in each
 * of the two gaps, where the sheet lies over the stone that parts it. */
const columns = 3 * (slideLanes - 1) + 1 + 2 * 13

/** Places across the rock, closer together at the stone that stands out of it. */
function slideColumns(p: RockProfile, cell: number) {
  const reach = p.half + p.fade,
    end = p.x + reach,
    places = [p.x - reach],
    stone = p.x + (p.boss?.across ?? 0),
    size = p.boss?.size ?? 0
  for (let x = places[0]!; x < end - 0.3 * cell; ) {
    const near = size && Math.abs(x + 0.5 * cell - stone) < 1.35 * size
    x = Math.min(end, x + (near ? Math.min(cell, 0.025) : cell))
    places.push(x)
  }
  places[places.length - 1] = end
  return places
}

/** Triangles over the front of the rock. Its rows follow the ledges. */
export function slideMesh(p: RockProfile) {
  const { rows } = slideRows(p)
  let cell = 0.08,
    places = slideColumns(p, cell)
  while (rows.count * places.length > 30000) {
    cell *= 1.1
    places = slideColumns(p, cell)
  }
  const wide = places.length,
    across = wide - 1
  const vertices = new Float32Array(rows.count * wide * 8),
    indices = new Uint32Array((rows.count - 1) * across * 6)
  for (let r = 0, k = 0; r < rows.count; r++)
    for (let c = 0; c < wide; c++, k += 8) {
      const x = places[c]!,
        y = rows.height(r, x)
      vertices[k] = x
      vertices[k + 1] = y
      vertices[k + 2] = rockOut(p, x, y)
    }
  for (let r = 0, k = 0; r < rows.count; r++)
    for (let c = 0; c < wide; c++, k += 8) {
      const left = k - (c ? 8 : 0),
        right = k + (c < across ? 8 : 0)
      const up = k - (r ? 8 * wide : 0),
        down = k + (r < rows.count - 1 ? 8 * wide : 0)
      const ax = vertices[right]! - vertices[left]!,
        ay = vertices[right + 1]! - vertices[left + 1]!,
        az = vertices[right + 2]! - vertices[left + 2]!
      const bx = vertices[up]! - vertices[down]!,
        by = vertices[up + 1]! - vertices[down + 1]!,
        bz = vertices[up + 2]! - vertices[down + 2]!
      const x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx,
        n = Math.hypot(x, y, z) || 1
      vertices.set([x / n, y / n, z / n, 0, 9], k + 3)
    }
  for (let r = 0, k = 0; r < rows.count - 1; r++)
    for (let c = 0; c < across; c++, k += 6) {
      const a = r * wide + c,
        b = a + wide
      indices.set([a, b, a + 1, a + 1, b, b + 1], k)
    }
  return { vertices, indices }
}

/** The rock under the falls, the water on it, and the table both the water and
 * its spray read. A renderer makes one with its first slide. */
export class RockSlide {
  /** What the shaders read of the water and the shape of the stone. */
  readonly table: GPUBuffer
  readonly flow: SlideFlow
  readonly levels: SlideLevels
  /** Counts the shapes that the rock has had. */
  revision = 0
  private stone: GPUBuffer | undefined
  private faces: GPUBuffer | undefined
  private readonly sheet: GPUBuffer
  private mesh: ReturnType<typeof slideMesh>
  private soaked = -1
  constructor(
    private readonly device: GPUDevice,
    s: Settings,
  ) {
    const p = slideFront(s)
    this.flow = new SlideFlow(p)
    this.mesh = slideMesh(p)
    this.levels = new SlideLevels(this.flow, this.mesh.vertices)
    this.table = device.createBuffer({
      label: 'Water on the rock',
      size: slideFloats * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    const indices = new Uint32Array((maxRows - 1) * (columns - 1) * 6)
    for (let r = 0, k = 0; r < maxRows - 1; r++)
      for (let c = 0; c < columns - 1; c++, k += 6) {
        const a = r * columns + c,
          b = a + columns
        indices.set([a, b, a + 1, a + 1, b, b + 1], k)
      }
    this.sheet = this.upload('Water on the rock, faces', indices, GPUBufferUsage.INDEX)
    this.build()
  }
  private upload(label: string, data: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>, usage: number) {
    const buffer = this.device.createBuffer({
      label,
      size: data.byteLength,
      usage: usage | GPUBufferUsage.COPY_DST,
    })
    this.device.queue.writeBuffer(buffer, 0, data)
    return buffer
  }
  private build() {
    this.stone?.destroy()
    this.faces?.destroy()
    this.stone = this.upload(
      'Rock under the falls',
      this.mesh.vertices,
      GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE,
    )
    this.faces = this.upload(
      'Rock under the falls, faces',
      this.mesh.indices,
      GPUBufferUsage.INDEX | GPUBufferUsage.STORAGE,
    )
    this.soaked = -1
    this.revision++
  }
  shape(s: Settings) {
    const p = slideFront(s)
    this.flow.shape(p)
    this.mesh = slideMesh(p)
    this.levels.reset(this.mesh.vertices)
    this.build()
  }
  /** The land with this rock in it, for the pool, its waves and whatever falls. */
  ground(land: Terrain) {
    const terrain = land.copy(),
      { vertices, indices } = this.mesh,
      coords = new Float32Array((vertices.length / 8) * 3)
    for (let i = 0, k = 0; i < coords.length; i += 3, k += 8) coords.set(vertices.subarray(k, k + 3), i)
    terrain.addIndexed(coords, indices, 0, 0, indices.length)
    terrain.face = undefined
    terrain.behind = land.face
    terrain.bare = land
    return terrain
  }
  update(flow: number, seconds: number) {
    const {
      levels,
      mesh: { vertices },
    } = this
    if (levels.follow(flow, seconds)) this.device.queue.writeBuffer(this.table, 0, levels.data)
    // Stone dries and soaks slowly.
    if (Math.abs(levels.place - this.soaked) < 0.04 && this.soaked >= 0) return
    this.soaked = levels.place
    levels.wet(vertices)
    this.device.queue.writeBuffer(this.stone!, 0, vertices)
  }
  /** The rock for moss to stand on. */
  get support(): Support {
    return {
      vertices: this.stone!,
      indices: { buffer: this.faces!, format: 'uint32' },
      triangles: this.mesh.indices.length / 3,
      slide: true,
    }
  }
  drawStone(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline, layers = 1) {
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, this.stone!)
    pass.setIndexBuffer(this.faces!, 'uint32')
    pass.drawIndexed(this.mesh.indices.length, layers)
  }
  drawWater(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline) {
    pass.setPipeline(pipeline)
    pass.setIndexBuffer(this.sheet, 'uint32')
    pass.drawIndexed((this.flow.rows - 1) * (columns - 1) * 6)
  }
  destroy() {
    for (const buffer of [this.table, this.sheet, this.stone, this.faces]) buffer?.destroy()
  }
}
