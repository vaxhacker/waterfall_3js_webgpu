import { Matrix4, Vector3 } from 'three'
import { rockBed, rockReach, type PlacedRock, type RockPose } from '../sim/placed-rocks'
import { rockMesh, rockShapes } from '../sim/rock-shapes'
import type { Terrain } from '../sim/terrain'

// The gorge's own rock face, which repeats without a seam.
const layer = 3, shade = .96
function transform({ x, y, z, size, tilt, yaw = 0, lean = 0, form = [1, 1, 1] }: RockPose) {
  const a = Math.PI / 180, [sx, sy, sz] = form
  return new Matrix4().makeRotationZ(-tilt * a)
    .multiply(new Matrix4().makeScale(sx, sy, sz)).multiply(new Matrix4().makeRotationX(lean * a)).multiply(new Matrix4().makeRotationY(yaw * a))
    .scale(new Vector3().setScalar(size)).setPosition(x, y, z)
}

/** The same stones, in the same places, for the picture, their shadows and
 * everything that touches them. The land itself is shared and never written. */
export function placeRocks(poses: readonly RockPose[], land: Terrain) {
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

type Outline = [number, number][]
const outlines = new Map<string, Outline>()
/** The outline of a shape from the front, in units of its size. */
export function shapeOutline(shape: RockPose['shape']): Outline {
  const known = outlines.get(shape)
  if (known) return known
  const { vertices } = rockMesh(shape), points: Outline = []
  for (let i = 0; i < vertices.length; i += 8) points.push([vertices[i]!, vertices[i + 1]!])
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: Outline) => {
    const hull: Outline = []
    for (const p of list) {
      while (hull.length > 1) {
        const a = hull.at(-2)!, b = hull.at(-1)!
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break
        hull.pop()
      }
      hull.push(p)
    }
    hull.pop()
    return hull
  }
  const outline = [...half(points), ...half(points.reverse())]
  outlines.set(shape, outline)
  return outline
}

/** The eight shapes in graphics memory, 0.6 MB, and up to eight placed rocks.
 * A renderer makes this with its first rock. */
export class PlacedStones {
  private readonly vertices: GPUBuffer
  private readonly indices: GPUBuffer
  private readonly instances: GPUBuffer
  private readonly length: number
  private readonly count: number
  private shapes: readonly number[] = []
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
  get any() {
    return this.shapes.length
  }
  place(shapes: readonly number[], instances: Float32Array<ArrayBuffer>) {
    this.shapes = shapes
    if (shapes.length) this.device.queue.writeBuffer(this.instances, 0, instances)
  }
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline) {
    if (!this.shapes.length) return
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, this.vertices)
    pass.setVertexBuffer(1, this.instances)
    pass.setIndexBuffer(this.indices, 'uint16')
    this.shapes.forEach((shape, i) => { pass.drawIndexed(this.length, 1, 0, shape * this.count, i) })
  }
  destroy() {
    this.vertices.destroy()
    this.indices.destroy()
    this.instances.destroy()
  }
}
