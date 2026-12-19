import { Euler, Matrix4, Vector3 } from 'three'
import geometry from '../materials/field.bin'
import { PIT } from '../sim/hearth'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'

// Scans share one indexed vertex buffer. Each instance supplies a 3x4 affine
// transform and material data, for the sun, primary and reflection passes.
export const instanceLayout: GPUVertexBufferLayout = {
  arrayStride: 64,
  stepMode: 'instance',
  attributes: Array.from({ length: 4 }, (_, i) => ({
    shaderLocation: 3 + i,
    format: 'float32x4',
    offset: 16 * i,
  })),
}
export const detailed = (s: Settings) => !['Medieval', 'Retro', 'Voxel'].includes(s.look)
export const fieldKey = (s: Settings) =>
  [
    s.region,
    s.look === 'Voxel' ? s.blockSize : 0,
    s.altar,
    s.stackHeight,
    s.monumentHeight,
    s.monumentSpacing,
    s.tiers,
    s.caveHeight,
    s.rockHeight,
    s.rockTilt,
    s.rockWidth,
    +(s.region === 'Mud flats' && s.flow === 0),
    +(s.space === 'Gorge'),
    +s.fire,
    s.shelter,
    +detailed(s),
    s.basin,
    s.depth,
    s.opening,
    s.bankStart,
  ].join('/')

function decode() {
  const stream = new DataView(geometry.buffer, geometry.byteOffset, geometry.byteLength)
  const meshes = []
  const vertices: number[] = [],
    indices: number[] = []
  let offset = 0
  while (offset < geometry.byteLength) {
    const count = stream.getUint32(offset, true),
      length = stream.getUint32(offset + 4, true)
    const base = vertices.length / 8
    offset += 8
    for (let v = 0; v < count; v++) {
      for (let k = 0; k < 8; k++) {
        vertices.push(stream.getInt16(offset, true) / (k < 3 ? 8192 : k < 6 ? 32767 : 16384))
        offset += 2
      }
    }
    meshes.push({ base, count, start: indices.length, length })
    for (let i = 0; i < length; i++, offset += 2) indices.push(base + stream.getUint16(offset, true))
    offset += offset % 4
  }
  return { meshes, vertices: new Float32Array(vertices), indices: new Uint32Array(indices) }
}
const { meshes, vertices, indices } = decode()
type Point = [number, number, number]
const unit = (n: number): Point => [n, n, n]

export function populate(s: Settings, terrain: Terrain) {
  const groups = meshes.map(() => [] as number[])
  const cave = s.region === 'Cavern'
  const meadow = [
    'Open highlands',
    'Lunar surface',
    'Frozen moon',
    'Ancient ruins',
    'Outer space',
    'Mud flats',
  ].includes(s.region)
  let seed = 68072
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const matrix = new Matrix4(),
    v = new Vector3()
  const contacts = new Float32Array(30000 * 3 * 8)
  const coords = new Float32Array(17000 * 3)
  let shapeRocks = true
  function place(
    id: number,
    pos: Point,
    scale: Point,
    yaw: number,
    pitch = 0,
    roll = 0,
    solid = true,
    density = 0,
  ) {
    if (shapeRocks && id < 5 && pos[2] > -3.8 && s.region !== 'Cavern') {
      scale = [scale[0] * s.rockWidth, scale[1] * s.rockHeight, scale[2] * s.rockWidth]
      roll += Math.sign(pos[0]) * s.rockTilt * 0.5
    }
    const mesh = meshes[id]!
    matrix
      .makeRotationFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
      .scale(v.fromArray(scale))
      .setPosition(...pos)
    const m = matrix.elements
    const layer = id === 0 ? 3 : id < 5 ? 5 : id < 7 ? 7 : id < 9 ? 8 : 9
    groups[id]!.push(
      m[0],
      m[4],
      m[8],
      m[12],
      m[1],
      m[5],
      m[9],
      m[13],
      m[2],
      m[6],
      m[10],
      m[14],
      layer,
      density,
      0.74 + random() * 0.45,
      random() * 6.28,
    )
    if (layer > 5 || !solid) return
    for (let i = 0; i < mesh.count; i++)
      v.fromArray(vertices, (mesh.base + i) * 8)
        .applyMatrix4(matrix)
        .toArray(coords, i * 3)
    for (let i = 0; i < mesh.length; i++) {
      const j = (indices[mesh.start + i]! - mesh.base) * 3
      contacts[i * 8] = coords[j]!
      contacts[i * 8 + 1] = coords[j + 1]!
      contacts[i * 8 + 2] = coords[j + 2]!
    }
    terrain.add(contacts, mesh.length)
  }

  const spread = (x: number, z: number) =>
    x * (1 + (s.opening - 1) * Math.min(1, Math.max(0, (z - s.bankStart) / 6)))
  if (detailed(s)) {
    // Exposed layers of the spillway and projecting shoulders of the gorge.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = -4.65 + i * 3.64
        const h = meadow ? 1.4 : 3.3 + random() * 1.85
        place(
          0,
          [spread(side * (5.95 + random() * 0.56) - 0.64, z), h * 0.57 - 0.65, z],
          [2.25, h * 0.76, 1.68],
          -side * 1.56 + random() * 0.3,
          0,
          side * 0.14,
        )
      }
      for (let i = 0; i < 22; i++) {
        const z = i * 0.56 - 3.6
        const x = spread(side * (4.02 + random() * 0.94 + Math.sin(z) * 0.4) - 0.56, z)
        if (s.fire && Math.hypot(PIT.x - x, PIT.z - z) < 2.6) continue
        const r = 0.52 + random() ** 2 * 1.16
        place(1 + (i % 4), [x, r * 0.24 - 0.13, z], [r, r * 0.74, r], random() * 6.28, random() * 0.45)
      }
    }
    if (s.region !== 'Mud flats' || s.flow > 0)
      for (let i = 0; i < 4; i++) place(0, [-4.9 + i * 2.84, 2.55, -4.62], [1.43, 2.74, 1.27], 0.04 * i)
    if (s.region !== 'Mud flats' || s.flow > 0) place(3, [-3.96, 1.92, -2.41], [1.38, 1.12, 1.07], 2.1)
    place(2, [spread(-3.66, 6.39), 0.09, 6.39], [1.18, 0.83, 1.14], 1.25)
    place(4, [spread(2.94, 6.88), -0.15, 6.88], [1.48, 0.75, 1.12], 2.72)
    place(1, [1.88, -0.16, 3.33], [0.68, 0.55, 0.61], 1.9)
    place(2, [-2.54, -0.07, 1.7], [0.46, 0.34, 0.45], 1.23)
    place(3, [spread(-2.76, 7.12), 0.06, 7.12], [0.42, 0.38, 0.35], 0.55)
    for (const side of [-1, 1])
      place(2, [side < 0 ? -3.81 : 2.95, -0.31, 6.71], [1.35, 1.14, 1.1], side * 2.43)
    for (let i = 0; i < 45; i++) {
      const x = random() * 7 - 4,
        z = 1 + random() * 10,
        r = 0.12 + random() * 0.31
      place(2, [x, -0.65 - random() * 0.7, z], unit(r), i * 3.8)
    }
  }
  shapeRocks = false
  // A sheltered stone alcove on the left bank. Its ceiling casts shadows
  // but stays out of the single-height pool collision field below it.
  const deep = s.shelter === 'Deep cave' || (s.shelter === 'Landscape' && cave)
  if (s.fire || deep || s.shelter === 'Rock shelter') {
    const { x, y, z } = PIT
    place(3, [x - 0.75, y - 1.14, z - 0.04], [2.22, 0.99, 1.96], 1.67)
    if (deep || s.shelter === 'Rock shelter') {
      place(0, [x - 0.58, y + 0.97, z - 2.5], [1.95, 1.65, 0.88], 0.14)
      place(0, [x - 2.49, y + 1.15, z], [1.95, 1.68, 0.91], 1.53)
      if (deep) place(2, [x - 1.64, y + 1.12, z + 1.13], [0.72, 1.85, 0.76], 1.8)
      place(0, [x - 0.38, y + 3.28, z - 0.34], [2.28, 2.14, 0.67], -0.17, Math.PI / 2, 0, false)
      if (deep) place(4, [x + 0.96, y + 0.33, z - 1.16], [0.58, 1.47, 0.75], 0.2)
      place(4, [x + 0.54, y + 2.84, z - 1.06], [1.3, 0.67, 0.82], 1.32, 0, 0.24, false)
      if (deep) {
        // Overlapping ribs recess the hearth behind a broken limestone lip.
        for (let i = 3; i < 9; i++) {
          const a = 0.2 + (2.7 * i) / 8
          place(
            1 + (i % 4),
            [
              x - 0.65 + 2.58 * Math.cos(a),
              y + 1.13 + 1.9 * Math.sin(a),
              z - 0.82 + 0.28 * Math.sin(4 * a),
            ],
            [0.76, 1.01, 0.94],
            a * 0.8,
            0,
            a - 0.54,
            false,
          )
        }
      }
    }
  }

  if (detailed(s)) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = 7.85 + i * 0.43
        const x = side * (2.98 + i * 0.23) - 0.6
        place(2, [x, -0.24, z], unit(0.94), i * 2.21)
        const y = terrain.at(x, z)
        if (y > 0.04)
          place(
            5,
            [x, y - 0.11, z],
            unit(1.47 + i * 0.25),
            i * 1.61,
            0.26,
            side * 0.28,
            false,
            -0.14 - 0.23 * i,
          )
      }
    }
    // Sample the collision field so stems start in cracks and ledges.
    for (let i = 0; i < 235; i++) {
      const sign = i % 2 === 0 ? -1 : 1,
        z = random() * 13 - 3.86
      const x = spread(-0.61 + sign * (2.91 + random() * 2.11), z)
      const y = terrain.at(x, z)
      if (y < 0.07 || y > 7 || (s.fire && Math.hypot(x - PIT.x, z - PIT.z) < 2.6)) continue
      const bush = i % 5 === 0
      const id = bush ? 7 + (i % 2) : i % 4 === 0 ? 9 : 5 + Math.floor(random() * 2)
      const r = bush ? 0.61 + random() * 0.78 : 0.59 + random() * 1.25
      place(id, [x, y - 0.084 * r, z], unit(r), i * 2.4, 0, 0.17 * sign, false, random() * 0.97)
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 15; i++) {
        const x = side * (4.62 + random() * 1.32) - 0.75,
          z = random() * 9 - 5.3
        const y = terrain.at(x, z)
        if (y < 0.2 || (s.fire && x < 0 && z > 0)) continue
        place(
          7 + (i % 2),
          [x, y - 0.17, z],
          unit(0.9 + random() * 1.04),
          random() * 6.28,
          0.06,
          side * 0.3,
          false,
          random() * 0.85,
        )
      }
  }

  const draws = []
  const values: number[] = []
  for (const [id, group] of groups.entries()) {
    if (!group.length) continue
    draws.push({ ...meshes[id]!, first: values.length / 16, instances: group.length / 16, plant: id >= 5 })
    values.push(...group)
  }
  return { draws, values: new Float32Array(values) }
}

export class Field {
  private readonly vertices: GPUBuffer
  private readonly indices: GPUBuffer
  private readonly instances: GPUBuffer
  private draws: ReturnType<typeof populate>['draws'] = []
  constructor(private readonly device: GPUDevice) {
    const upload = (data: Float32Array | Uint32Array, usage: number) => {
      const buffer = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
      device.queue.writeBuffer(buffer, 0, data)
      return buffer
    }
    this.vertices = upload(vertices, GPUBufferUsage.VERTEX)
    this.indices = upload(indices, GPUBufferUsage.INDEX)
    this.instances = device.createBuffer({
      size: 64 * 512,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    })
  }
  update(s: Settings, terrain: Terrain) {
    const { draws, values } = populate(s, terrain)
    this.draws = draws
    if (values.length) this.device.queue.writeBuffer(this.instances, 0, values)
  }
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline, foliage: boolean) {
    if (!this.draws.length) return
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, this.vertices)
    pass.setVertexBuffer(1, this.instances)
    pass.setIndexBuffer(this.indices, 'uint32')
    for (const d of this.draws)
      if (!d.plant || foliage) pass.drawIndexed(d.length, d.instances, d.start, 0, d.first)
  }
  destroy() {
    this.vertices.destroy()
    this.indices.destroy()
    this.instances.destroy()
  }
}
