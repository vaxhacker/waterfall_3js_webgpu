/**
 * The boulders that somebody placed: the land with them on it, and their shapes
 * in graphics memory. How a scene draws them is in placed-rock-object.ts.
 */
import { refineSurface } from '../../performance/scan-detail'
import { Box3, Matrix4, Vector3 } from 'three'
import { rockBed, rockReach, type PlacedRock, type RockPose } from '../../../simulation/land/rocks/placed-rocks'
import { rockMesh, rockShapes } from '../../../simulation/land/rocks/rock-shapes'
import type { Support } from '../../plants/moss/moss-strands'
import type { Terrain } from '../../../simulation/land/terrain/terrain'

// The gorge's own rock face, which repeats without a seam.
const layer = 3, shade = .96
function transform({ x, y, z, size, yaw, form: [sx, sy, sz] }: RockPose) {
  return new Matrix4().makeScale(sx, sy, sz).multiply(new Matrix4().makeRotationY(yaw * Math.PI / 180))
    .scale(new Vector3().setScalar(size)).setPosition(x, y, z)
}

/** Rocks as the card draws them, wherever they stand. `photo` is the layer
 * of the materials that covers them. */
export function standRocks(poses: readonly RockPose[], photo = layer): [shapes: number[], instances: Float32Array<ArrayBuffer>] {
  const instances = new Float32Array(poses.length * 16)
  poses.forEach((pose, i) => {
    // Rows of the matrix, then the stone layer, material, shade and phase, as
    // the field packs its own rocks.
    const m = transform(pose).elements
    instances.set([
      m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], photo, rockBed(pose.material), shade, 1.7 + i,
    ], i * 16)
  })
  return [poses.map(({ shape }) => rockShapes.indexOf(shape)), instances]
}

/** Boulders on the land, and what the graphics card needs to draw them. */
export interface Placement {
  terrain: Terrain
  /** For each boulder, its place in the list of shapes. */
  shapes: readonly number[]
  instances: Float32Array<ArrayBuffer>
}
/** The same stones, in the same places, for the picture, their shadows and
 * everything that touches them. The land itself is shared and never written. */
export function placeRocks(poses: readonly RockPose[], land: Terrain): Placement {
  const terrain = land.copy(), v = new Vector3(), [shapes, instances] = standRocks(poses)
  const rocks = poses.map((pose): PlacedRock => {
    const { vertices, indices } = rockMesh(pose.shape), matrix = transform(pose), count = vertices.length / 8
    const coords = new Float32Array(count * 3)
    for (let k = 0; k < count; k++) v.fromArray(vertices, k * 8).applyMatrix4(matrix).toArray(coords, k * 3)
    const rock = rockReach(pose, coords, indices)
    // Only a rock that reaches the pool turns its waves. The map holds one
    // height a column, so a rock in the air would be a pillar in it.
    if (Math.min(...rock.under) < .05) terrain.addIndexed(coords, indices, 0, 0, indices.length)
    return rock
  })
  terrain.face = land.face
  terrain.rocks = rocks
  return { terrain, instances, shapes }
}

/** The ten cuts in graphics memory, 0.8 MB, and up to eight placed rocks.
 * A scene makes this with its first rock. */
export class PlacedStones {
  private readonly vertices: GPUBuffer
  private readonly indices: GPUBuffer
  private readonly instances: GPUBuffer
  private readonly length: number
  private readonly count: number
  private shapes: readonly number[] = []
  private places = new Float32Array()
  /** Changes with the rocks, so their shadows and what grows on them follow. */
  revision = 0
  constructor(private readonly device: GPUDevice) {
    const meshes = rockShapes.map(rockMesh)
    this.length = meshes[0]!.indices.length
    this.count = meshes[0]!.vertices.length / 8
    const make = (label: string, size: number, usage: number) =>
      device.createBuffer({ label, size, usage: usage | GPUBufferUsage.COPY_DST })
    this.vertices = make('Placed rock shapes', meshes.length * this.count * 32, GPUBufferUsage.VERTEX | GPUBufferUsage.STORAGE)
    this.indices = make('Placed rock faces', this.length * 2, GPUBufferUsage.INDEX | GPUBufferUsage.STORAGE)
    this.instances = make('Placed rocks', 8 * 64, GPUBufferUsage.VERTEX)
    meshes.forEach(({ vertices }, i) => { device.queue.writeBuffer(this.vertices, i * this.count * 32, vertices) })
    device.queue.writeBuffer(this.indices, 0, meshes[0]!.indices)
  }
  /** Number of instances the shader visits, including the stones at the lip. */
  get rockCount() {
    return this.shapes.length
  }
  place(shapes: readonly number[], instances: Float32Array<ArrayBuffer>) {
    if (instances === this.places) return
    this.shapes = shapes
    this.places = instances
    this.revision++
    if (shapes.length) this.device.queue.writeBuffer(this.instances, 0, instances)
  }
  /** Every rock as it stands, for what grows on it. */
  get supports(): Support[] {
    return this.shapes.map((shape, i) => ({
      vertices: this.vertices, triangles: this.length / 3, place: this.places.subarray(16 * i, 16 * i + 12),
      indices: { buffer: this.indices, format: 'uint16', base: shape * this.count },
    }))
  }
  private readonly fine = new Map<number, { vertices: GPUBuffer; indices: GPUBuffer }>()
  private refined(shape: number) {
    let result = this.fine.get(shape)
    if (result) return result
    const mesh = rockMesh(rockShapes[shape]!), bounds = new Box3(), p = new Vector3()
    for (let j = 0; j < this.count; j++) bounds.expandByPoint(p.fromArray(mesh.vertices, 8 * j))
    const data = refineSurface(mesh, { count: this.count, length: this.length, base: 0, start: 0 }, bounds)
    const upload = (values: Float32Array | Uint32Array, usage: number) => {
      const buffer = this.device.createBuffer({ size: values.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
      this.device.queue.writeBuffer(buffer, 0, values)
      return buffer
    }
    result = { vertices: upload(data.vertices, GPUBufferUsage.VERTEX), indices: upload(data.indices, GPUBufferUsage.INDEX) }
    this.fine.set(shape, result)
    return result
  }
  /** All three layers (stone, film, moss) follow the same face selection.
   * Contacts and the hanging moss survey keep the original surface. */
  close(eye: Vector3, pixels: number) {
    if (!pixels) return 0
    let mask = 0
    this.shapes.forEach((_, i) => {
      const m = this.places, k = 16 * i
      const scale = Math.hypot(m[k]!, m[k + 1]!, m[k + 2]!)
      const distance = Math.hypot(eye.x - m[k + 3]!, eye.y - m[k + 7]!, eye.z - m[k + 11]!)
      if (scale * pixels > 190 * distance) mask |= 1 << i
    })
    return mask
  }
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline, close = 0) {
    if (!this.shapes.length) return
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, this.vertices)
    pass.setVertexBuffer(1, this.instances)
    pass.setIndexBuffer(this.indices, 'uint16')
    let changed = false
    this.shapes.forEach((shape, i) => {
      if (close & (1 << i)) {
        const mesh = this.refined(shape)
        pass.setVertexBuffer(0, mesh.vertices)
        pass.setIndexBuffer(mesh.indices, 'uint32')
        pass.drawIndexed(mesh.indices.size / 4, 1, 0, 0, i)
        changed = true
      } else {
        if (changed) {
          pass.setVertexBuffer(0, this.vertices)
          pass.setIndexBuffer(this.indices, 'uint16')
          changed = false
        }
        pass.drawIndexed(this.length, 1, 0, shape * this.count, i)
      }
    })
  }
  releaseFine() {
    for (const mesh of this.fine.values()) {
      mesh.vertices.destroy()
      mesh.indices.destroy()
    }
    this.fine.clear()
  }
  destroy() {
    this.releaseFine()
    this.vertices.destroy()
    this.indices.destroy()
    this.instances.destroy()
  }
}
