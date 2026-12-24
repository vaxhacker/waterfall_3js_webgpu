import { Frustum, Matrix4, Sphere, Vector3, WebGPUCoordinateSystem } from 'three'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { leaveMaterials, takeMaterials, type RedwoodBake, type RedwoodMaterials } from './redwood-materials'
import { redwoodSites, type Redwood, type Wood } from './redwood-sites'
import { linearProjection, mirrorExtent } from './scan-visibility'

/** Trees in the uniform block, and floats of one, as RedTree in redwood.wgsl. */
const room = 64
const treeFloats = 24
const headFloats = 12
const partFloats = 8
const kinds: readonly Wood[] = ['tree', 'stump', 'log', 'leader']
/** Cells along one side of a part, coarse to fine. */
const grids = [10, 24, 56, 120, 250] as const
/** Height where one length of trunk ends and the next begins. */
const storeys = [5, 13, 27, 52, 200] as const
/** Half the bearing a part covers when only its near side is drawn. */
const facing = 1.72
/** Metres of bark in one tile, as RED_TILE. */
const tile = 2.4

type View = 'camera' | 'mirror' | 'all'
const views: readonly View[] = ['camera', 'mirror', 'all']
interface Run { grid: number; first: number; count: number }
interface Part { tree: number; from: number; to: number; end: number; turn: number; half: number; grid: number; far: number }

/** The layout of vertices for one part of a trunk: two rows of four numbers. */
export const partLayout: GPUVertexBufferLayout = {
  arrayStride: 4 * partFloats,
  stepMode: 'instance',
  attributes: [3, 4].map((shaderLocation, i) => ({ shaderLocation, format: 'float32x4', offset: 16 * i })),
}

/** The redwoods of one scene. */
export class RedwoodGrove {
  readonly group: GPUBindGroup
  private readonly look: GPUBuffer
  private readonly parts: GPUBuffer
  private readonly materials: RedwoodMaterials
  private readonly data = new Float32Array(headFloats + room * treeFloats)
  private readonly rows: Float32Array<ArrayBuffer>
  private readonly most = room * 14
  private readonly runs: Record<View, Run[]> = { camera: [], mirror: [], all: [] }
  private grown = ''
  private ground: Terrain | undefined
  private readonly frustum = new Frustum()
  private readonly sphere = new Sphere()
  private readonly low = new Vector3()
  private readonly high = new Vector3()
  wood: readonly Redwood[] = []
  /** Changes whenever the shadow of a still grove would. */
  revision = 0

  constructor(private readonly device: GPUDevice, layout: GPUBindGroupLayout, bake: RedwoodBake, readonly fine: boolean) {
    this.materials = takeMaterials(device, bake, fine)
    this.look = device.createBuffer({ label: 'Redwood grove', size: this.data.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.rows = new Float32Array(this.most * partFloats)
    this.parts = device.createBuffer({ label: 'Redwood parts', size: views.length * this.rows.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST })
    const sampler = device.createSampler({ label: 'Redwood bark', addressModeU: 'repeat', addressModeV: 'repeat',
      magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: fine ? 8 : 4 })
    this.group = device.createBindGroup({ label: 'Redwood grove', layout, entries: [
      { binding: 0, resource: { buffer: this.look } },
      { binding: 1, resource: this.materials.bark.createView() },
      { binding: 2, resource: this.materials.leaves.createView({ dimension: '2d-array' }) },
      { binding: 3, resource: sampler },
    ] })
  }

  /** Grow the grove of a scene. `place` names its ground. */
  plant(s: Settings, terrain: Terrain, place: string) {
    const grown = [place, s.redwoods, s.redwoodSeed, s.redwoodKind, s.redwoodPlace, s.redwoodLog, s.redwoodGirth, s.redwoodHeight,
      s.redwoodLean, s.redwoodHollow].join()
    if (this.grown !== grown || this.ground !== terrain) {
      this.grown = grown
      this.ground = terrain
      this.wood = redwoodSites(s, terrain).slice(0, room)
      for (const [i, tree] of this.wood.entries()) this.data.set(this.record(tree, s), headFloats + i * treeFloats)
      this.sun()
      this.revision++
    }
    const sequoia = s.redwoodKind === 'Giant sequoia'
    this.data.set([
      s.redwoodBark, s.redwoodColor, s.redwoodMoss, sequoia ? 1.45 : 1,
      s.redwoodFlare * (sequoia ? 1.15 : 1), +sequoia, s.redwoodSway, Math.min(1, s.redwoodCrown),
      -.7, -2.2, s.frost / 100, 6.4,
    ])
    this.device.queue.writeBuffer(this.look, 0, this.data, 0, headFloats + this.wood.length * treeFloats)
  }
  private record(tree: Redwood, s: Settings) {
    const { x, y, z, radius, axis, height, seed, folds, scar, hollow, wood, bend, length, ground } = tree
    const scale = s.redwoodKind === 'Giant sequoia' ? 1.45 : 1
    return [x, y, z, radius, ...axis, height, seed, folds, scar, hollow,
      kinds.indexOf(wood), Math.max(1, Math.round(2 * Math.PI * radius * 1.12 / (tile * scale))), bend, length, ...ground]
  }
  /** Every trunk the whole way round, for the sun. */
  private sun() {
    const parts: Part[] = []
    for (const [tree, wood] of this.wood.entries()) for (const [from, to] of this.lengths(wood))
      parts.push({ tree, from, to, end: 0, turn: 0, half: Math.PI, grid: 2, far: 0 })
    this.sort('all', parts)
  }
  /** The lengths one trunk is drawn in, each with its own detail. */
  private *lengths({ length, radius }: Redwood) {
    const foot = Math.min(1, radius)
    for (let from = -1.9, i = 0; from < length; i++) {
      const to = Math.min(length, storeys[i]! * (.35 + .65 * foot))
      yield [from, to] as const
      from = to
    }
  }
  /** Choose what is in sight and how finely to draw it. `pixels` is how many
   * a metre covers at a distance of one metre. */
  aim(view: 'camera' | 'mirror', s: Settings, vp: Matrix4, eye: Vector3, pixels: number, finest: number) {
    const cull = linearProjection(s), mirror = view === 'mirror'
    if (cull) {
      this.frustum.setFromProjectionMatrix(vp, WebGPUCoordinateSystem)
      if (mirror) for (const plane of this.frustum.planes) plane.normal.y *= -1
    }
    const slack = mirror ? mirrorExtent(s) : 0
    const parts: Part[] = []
    for (const [tree, wood] of this.wood.entries()) {
      const { x, y, z, axis, radius } = wood
      const upright = wood.wood !== 'log'
      const turn = Math.atan2(eye.z - z, eye.x - x)
      const beside = Math.hypot(eye.x - x, eye.z - z)
      // Someone who stands inside the wood sees none of it.
      if (upright && beside < radius * .8 && eye.y < y + wood.length) continue
      for (const [from, to] of this.lengths(wood)) {
        this.low.set(x + axis[0] * from, y + axis[1] * from, z + axis[2] * from)
        this.high.set(x + axis[0] * to, y + axis[1] * to, z + axis[2] * to)
        const wide = radius * (from < 2 ? 1.9 : 1.15) + slack + wood.bend
        if (cull) {
          this.sphere.center.addVectors(this.low, this.high).multiplyScalar(.5)
          this.sphere.radius = Math.hypot(this.low.distanceTo(this.high) / 2, wide)
          if (!this.frustum.intersectsSphere(this.sphere)) continue
        }
        const nearest = Math.min(to, Math.max(from, (eye.y - y) / Math.max(.2, axis[1])))
        const far = Math.max(.4, Math.hypot(Math.max(.2, beside - radius), eye.y - y - nearest * axis[1]))
        // A cell covers about five pixels, or three on its narrow side.
        const cells = Math.max(2 * facing * radius, .55 * (to - from)) * pixels / far / 5
        const grid = Math.min(finest, grids.findIndex((n) => n >= cells) < 0 ? grids.length - 1 : grids.findIndex((n) => n >= cells))
        const step = 2 * facing / grids[grid]!
        parts.push({ tree, from: from - .02, to: Math.min(wood.length, to + .12), end: 0,
          turn: Math.round(turn / step) * step, half: facing, grid, far })
      }
    }
    this.sort(view, parts)
  }
  private sort(view: View, parts: Part[]) {
    const runs: Run[] = []
    this.runs[view] = runs
    const list = parts.sort((a, b) => b.grid - a.grid || a.far - b.far).slice(0, this.most)
    if (!list.length) return
    const start = views.indexOf(view) * this.most
    for (const [i, { tree, from, to, end, turn, half, grid }] of list.entries()) {
      const pitch = Math.max(2 * half * this.wood[tree]!.radius, to - from) / grids[grid]!
      this.rows.set([tree, from, to, end, turn, half, grids[grid]!, pitch], i * partFloats)
      const last = runs.at(-1)
      if (last?.grid === grid) last.count++
      else runs.push({ grid, first: start + i, count: 1 })
    }
    this.device.queue.writeBuffer(this.parts, start * 4 * partFloats, this.rows, 0, list.length * partFloats)
  }
  draw(pass: GPURenderPassEncoder, view: View, indices: (n: number) => GPUBuffer) {
    if (!this.runs[view].length) return
    pass.setBindGroup(1, this.group)
    pass.setVertexBuffer(0, this.parts)
    for (const { grid, first, count } of this.runs[view]) {
      const n = grids[grid]!
      pass.setIndexBuffer(indices(n), 'uint16')
      pass.drawIndexed(n * n * 6, count, 0, 0, first)
    }
  }
  destroy() {
    this.look.destroy()
    this.parts.destroy()
    leaveMaterials(this.device, this.fine)
  }
}
