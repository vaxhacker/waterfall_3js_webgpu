/**
 * The boulders that somebody placed: the land with them on it, and their shapes
 * in graphics memory. How a scene draws them is in placed-rock-object.ts.
 */
import { Matrix4, Vector3 } from 'three'
import { rockBed, rockReach, type PlacedRock, type RockPose } from '../sim/placed-rocks'
import { rockMesh, rockShapes } from '../sim/rock-shapes'
import type { Terrain } from '../sim/terrain'

// The gorge's own rock face, which repeats without a seam.
const layer = 3, shade = .96
function transform({ x, y, z, size, yaw, form: [sx, sy, sz] }: RockPose) {
  return new Matrix4().makeScale(sx, sy, sz).multiply(new Matrix4().makeRotationY(yaw * Math.PI / 180))
    .scale(new Vector3().setScalar(size)).setPosition(x, y, z)
}

/** Boulders on the land, and what the graphics card needs to draw them. */
export interface Placement {
  terrain: Terrain
  instances: Float32Array<ArrayBuffer>
  /** For each boulder, its place in the list of shapes. */
  shapes: readonly number[]
}

/** The same stones, in the same places, for the picture, their shadows and
 * everything that touches them. The land itself is shared and never written. */
export function placeRocks(poses: readonly RockPose[], land: Terrain): Placement {
  const terrain = land.copy(), v = new Vector3(), instances = new Float32Array(poses.length * 16)
  const rocks = poses.map((pose, i): PlacedRock => {
    const { vertices, indices } = rockMesh(pose.shape), matrix = transform(pose), count = vertices.length / 8
    const coords = new Float32Array(count * 3)
    for (let k = 0; k < count; k++) v.fromArray(vertices, k * 8).applyMatrix4(matrix).toArray(coords, k * 3)
    const rock = rockReach(pose, coords, indices)
    // Only a rock that reaches the pool turns its waves. The map holds one
    // height a column, so a rock in the air would be a pillar in it.
    if (Math.min(...rock.under) < .05) terrain.addIndexed(coords, indices, 0, 0, indices.length)
    // Rows of the matrix, then the stone layer, material, shade and phase, as
    // the field packs its own rocks.
    const m = matrix.elements
    instances.set([
      m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], layer, rockBed(pose.material), shade, 1.7 + i,
    ], i * 16)
    return rock
  })
  terrain.face = land.face
  terrain.rocks = rocks
  return { terrain, instances, shapes: poses.map(({ shape }) => rockShapes.indexOf(shape)) }
}

/** The ten cuts in graphics memory, 0.8 MB, and up to eight placed rocks.
 * A scene makes this with its first rock. */
export class PlacedStones {
  private readonly vertices: GPUBuffer
  private readonly indices: GPUBuffer
  private readonly instances: GPUBuffer
  private readonly length: number
  private readonly count: number
  private placement: Placement | undefined
  /** Counts the moves, for the map of the sun. */
  revision = 0
  constructor(private readonly device: GPUDevice) {
    const meshes = rockShapes.map(rockMesh)
    this.length = meshes[0]!.indices.length
    this.count = meshes[0]!.vertices.length / 8
    const make = (label: string, size: number, usage: number) =>
      device.createBuffer({ label, size, usage: usage | GPUBufferUsage.COPY_DST })
    this.vertices = make('Placed rock shapes', meshes.length * this.count * 32, GPUBufferUsage.VERTEX)
    this.indices = make('Placed rock faces', this.length * 2, GPUBufferUsage.INDEX)
    this.instances = make('Placed rocks', 8 * 64, GPUBufferUsage.VERTEX)
    meshes.forEach(({ vertices }, i) => { device.queue.writeBuffer(this.vertices, i * this.count * 32, vertices) })
    device.queue.writeBuffer(this.indices, 0, meshes[0]!.indices)
  }
  place(placement: Placement) {
    if (placement === this.placement) return
    this.placement = placement
    this.revision++
    this.device.queue.writeBuffer(this.instances, 0, placement.instances)
  }
  /** With a pass for scanned stone, which the caller has set. */
  draw(pass: GPURenderPassEncoder) {
    if (!this.placement) return
    pass.setVertexBuffer(0, this.vertices)
    pass.setVertexBuffer(1, this.instances)
    pass.setIndexBuffer(this.indices, 'uint16')
    this.placement.shapes.forEach((shape, i) => { pass.drawIndexed(this.length, 1, 0, shape * this.count, i) })
  }
  destroy() {
    this.vertices.destroy()
    this.indices.destroy()
    this.instances.destroy()
  }
}
