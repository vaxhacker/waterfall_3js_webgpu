import type { RockProfile } from '@waterfallsim/studio/scene/rock-profile'
import { slideFront } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { maxRows, SlideFlow, slideFloats, slideLanes, slideRows } from '@waterfallsim/studio/scene/slide-flow'
import { SlideLevels } from '@waterfallsim/studio/scene/slide-levels'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Support } from '@waterfallsim/studio/graphics/mesh-survey'
import { allocateTogether, type ResourceGroup } from '@waterfallsim/studio/graphics/resources'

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
  for (const [c, x] of places.entries()) {
    const column = rows.column(x)
    for (let r = 0, k = c * 8; r < rows.count; r++, k += wide * 8) {
      const y = column.height(r)
      vertices[k] = x
      vertices[k + 1] = y
      vertices[k + 2] = column.out(y)
    }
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

function waterFaces() {
  const indices = new Uint32Array((maxRows - 1) * (columns - 1) * 6)
  for (let r = 0, k = 0; r < maxRows - 1; r++)
    for (let c = 0; c < columns - 1; c++, k += 6) {
      const a = r * columns + c,
        b = a + columns
      indices.set([a, b, a + 1, a + 1, b, b + 1], k)
    }
  return indices
}

function uploadStone(group: ResourceGroup, device: GPUDevice, profile: RockProfile) {
  const { vertices, indices } = slideMesh(profile)
  return {
    vertices,
    indices,
    stone: group.upload(
      device,
      'Rock under the falls',
      vertices,
      GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE,
    ),
    faces: group.upload(
      device,
      'Rock under the falls, faces',
      indices,
      GPUBufferUsage.INDEX | GPUBufferUsage.STORAGE,
    ),
  }
}

/** A shape edit replaces the two stone buffers. The water table and
 * sheet indices keep the same bindings for the lifetime of the slide. */
export class RockSlide {
  readonly table: GPUBuffer
  readonly flow: SlideFlow
  readonly levels: SlideLevels
  revision = 1
  private readonly sheet: GPUBuffer
  private mesh: ReturnType<typeof uploadStone>
  private soaked = -1
  private pendingFlow = false

  constructor(
    private readonly device: GPUDevice,
    s: Settings,
  ) {
    const profile = slideFront(s)
    this.flow = new SlideFlow(profile)
    const uploaded = allocateTogether(group => {
      const table = group.add(
        device.createBuffer({
          label: 'Water on the rock',
          size: slideFloats * 4,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        }),
      )
      const sheet = group.upload(device, 'Water on the rock, faces', waterFaces(), GPUBufferUsage.INDEX)
      const mesh = uploadStone(group, device, profile)
      return { table, sheet, mesh, levels: new SlideLevels(this.flow, mesh.vertices) }
    })
    this.table = uploaded.table
    this.sheet = uploaded.sheet
    this.mesh = uploaded.mesh
    this.levels = uploaded.levels
  }

  /** Stage the stone and the collision bed together. Until the final upload
   * succeeds, the existing mesh, wetness and survey revision stay valid. */
  static place(
    device: GPUDevice,
    current: RockSlide | undefined,
    s: Settings,
    land: Terrain,
    bed: GPUBuffer,
  ) {
    return allocateTogether(group => {
      const slide = current ?? group.add(new RockSlide(device, s))
      const profile = current && slideFront(s)
      const mesh = profile ? uploadStone(group, device, profile) : slide.mesh
      const ground = slide.ground(land, mesh)
      device.queue.writeBuffer(bed, 0, ground.heights)
      if (profile) {
        slide.flow.shape(profile)
        slide.levels.reset(mesh.vertices)
        slide.mesh.stone.destroy()
        slide.mesh.faces.destroy()
        slide.mesh = mesh
        slide.soaked = -1
        slide.revision++
      }
      return { slide, ground }
    })
  }

  /** The land with this rock in it, for the pool, its waves and whatever falls. */
  ground(land: Terrain, mesh = this.mesh) {
    const terrain = land.copy()
    const { vertices, indices } = mesh
    terrain.addIndexed(vertices, indices, 0, 0, indices.length, 8)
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
    // A second draw at the same instant may have no new simulation step.
    if (levels.follow(flow, seconds) || this.pendingFlow) {
      this.pendingFlow = true
      this.device.queue.writeBuffer(this.table, 0, levels.data)
      this.pendingFlow = false
    }
    // Stone dries and soaks slowly.
    if (Math.abs(levels.place - this.soaked) < 0.04 && this.soaked >= 0) return
    levels.wet(vertices)
    this.device.queue.writeBuffer(this.mesh.stone, 0, vertices)
    this.soaked = levels.place
  }
  /** The rock for moss to stand on. */
  get support(): Support {
    return {
      vertices: this.mesh.stone,
      indices: { buffer: this.mesh.faces, format: 'uint32' },
      triangles: this.mesh.indices.length / 3,
      slide: true,
    }
  }
  drawStone(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline, layers = 1) {
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, this.mesh.stone)
    pass.setIndexBuffer(this.mesh.faces, 'uint32')
    pass.drawIndexed(this.mesh.indices.length, layers)
  }
  drawWater(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline) {
    pass.setPipeline(pipeline)
    pass.setIndexBuffer(this.sheet, 'uint32')
    pass.drawIndexed((this.flow.rows - 1) * (columns - 1) * 6)
  }
  destroy() {
    this.table.destroy()
    this.sheet.destroy()
    this.mesh.stone.destroy()
    this.mesh.faces.destroy()
  }
}
