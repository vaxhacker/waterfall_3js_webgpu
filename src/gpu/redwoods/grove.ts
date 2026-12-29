import { Vector3, type Matrix4 } from 'three'
import { redwoodKey, redwoodKinds } from '@waterfallsim/studio/scene/redwoods'
import { draftFrame, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { partPass } from '@waterfallsim/studio/graphics/part-passes'
import { linearProjection, mirrorExtent } from '@waterfallsim/studio/graphics/scan-visibility'
import { DEPTH } from '@waterfallsim/studio/graphics/vertex-layouts'
import type { RedwoodAir } from '@waterfallsim/studio/graphics/redwoods/air'
import { crown } from '@waterfallsim/studio/graphics/redwoods/crown'
import { fallenGiant, floor } from '@waterfallsim/studio/graphics/redwoods/floor'
import { foot } from '@waterfallsim/studio/graphics/redwoods/foot'
import { Lens } from '@waterfallsim/studio/graphics/redwoods/lens'
import { takeMaterials, type RedwoodBake } from '@waterfallsim/studio/graphics/redwoods/materials'
import {
  redwoodViews,
  type Grove,
  type GrownPart,
  type LeafEdges,
  type Mesh,
  type RedwoodPart,
  type RedwoodPass,
  type RedwoodView,
  type Sight,
} from '@waterfallsim/studio/graphics/redwoods/parts'
import { farLand } from '@waterfallsim/studio/graphics/redwoods/shore'
import {
  floorBelow,
  landHeight,
  redwoodStand,
  surveyed,
  type Land,
  type Redwood,
  type Wood,
} from '@waterfallsim/studio/graphics/redwoods/sites'
import { trunk } from '@waterfallsim/studio/graphics/redwoods/trunk'
import { type drawings, redwoodPasses } from '@waterfallsim/studio/graphics/redwoods/passes'

const parts: Readonly<Record<keyof typeof drawings, RedwoodPart>> = { trunk, foot, crown, floor }

/** Trees in the uniform block, and floats of one, as RedTree in shape.wgsl. */
const room = 160
const treeFloats = 24
const headFloats = 16
const kinds: readonly Wood[] = ['tree', 'stump', 'leader']
/** Metres of bark in one tile, as RED_TILE. */
const tile = 2.4
/** Half the width of the sun's depth map in metres. */
const lit = 15
/** Texels across the far map of the trunks, and its strips as RED_STRIP. */
const farSize = 1024
const farStrips = 20

function meshIndices(mesh: Mesh) {
  if ('quads' in mesh)
    return Uint16Array.from(
      { length: 6 * mesh.quads },
      (_, i) => 4 * Math.floor(i / 6) + [0, 1, 2, 0, 2, 3][i % 6]!,
    )
  const [columns, rows] = mesh.grid,
    list = new Uint16Array(6 * columns * rows)
  let k = 0
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i,
        b = a + columns + 1
      list.set([a, a + 1, b, a + 1, b + 1, b], k)
      k += 6
    }
  return list
}

/** One pass with one mesh, and the instances it draws. A view keeps it, so that a new look finds its room ready. */
class Batch {
  private data = new Float32Array(256)
  private filled = 0
  instances = 0
  /** Where it starts in the buffer of the view, in bytes. */
  first = 0
  constructor(
    readonly pass: string,
    readonly mesh: Mesh,
  ) {}
  add(row: readonly number[]) {
    const from = this.filled,
      size = row.length
    if (from + size > this.data.length) {
      const more = new Float32Array(2 * (from + size))
      more.set(this.data)
      this.data = more
    }
    const { data } = this
    for (let i = 0; i < size; i++) data[from + i] = row[i]!
    this.filled = from + size
    this.instances++
  }
  clear() {
    this.filled = this.instances = 0
  }
  get numbers() {
    return this.data.subarray(0, this.filled)
  }
}
type Batches = Map<string, Map<number, Batch>>
/** What one view shows, and the look it was chosen for. */
interface Drawn {
  buffer: GPUBuffer | undefined
  /** All batches of each part so far, by pass and mesh. */
  known: ReadonlyMap<string, Batches>
  /** Those in use, in the order they are drawn. */
  batches: readonly Batch[]
  /** Pixels to a metre, whatever else it was chosen for, and what it covers. */
  pixels: number
  look: readonly (number | string)[]
  lens: Lens
}
const nothingDrawn = (): Drawn => ({
  buffer: undefined,
  known: new Map(Object.keys(parts).map(name => [name, new Map()])),
  batches: [],
  pixels: 0,
  look: [],
  lens: new Lens(),
})
/** One number for each mesh. */
const meshKey = (mesh: Mesh) => ('quads' in mesh ? mesh.quads : -(65536 * mesh.grid[0] + mesh.grid[1]))

/** Trees for a picture of their own, instead of the ones that stand in the scene. No limb grows past x at `wall`,
 * and no wall is at 0. It moves without growing the trees again. */
export interface Clearing {
  readonly wood: readonly Redwood[]
  readonly soil: number
  wall: number
}
/** Work for one frame: a share of it as the scene runs on, more where a scene opens, and all of it for a saved picture. */
export const patience = { running: 1, opening: 8, picture: Infinity } as const

export interface GroveLayouts {
  /** Everything a pass of a redwood reads, the same with the fog in front of it, and the trunks alone. */
  frame: GPUBindGroupLayout
  haze: GPUBindGroupLayout
  shapes: GPUBindGroupLayout
  bake: RedwoodBake
}

type PipelineOf = (key: string, spec: RedwoodPass) => GPURenderPipeline | undefined

/** How often any grove has grown. Another kind of tree is a new grove, and its shadows are new too. */
let growths = 0

/** The redwoods of one scene. */
export class RedwoodGrove {
  readonly group: GPUBindGroup
  private readonly entries: GPUBindGroupEntry[]
  private readonly hazeLayout: GPUBindGroupLayout
  /** The group of the passes that blend, for the fog it was made with. */
  private hazy: { fog: GPUTexture; group: GPUBindGroup } | undefined
  private clearAir?: GPUTexture
  /** The fog between the trunks. */
  air: RedwoodAir | undefined
  /** Every trunk as the sun sees it, for shade and shafts beyond the scene's sun map. */
  readonly far: GPUTextureView
  private readonly farMap: GPUTexture
  private readonly shapes: GPUBindGroup
  private readonly look: GPUBuffer
  private readonly materials: ReturnType<typeof takeMaterials>
  private readonly data = new Float32Array(headFloats + room * treeFloats)
  private readonly drawn = Object.fromEntries(
    redwoodViews.map(view => [view, nothingDrawn()]),
  ) as unknown as Record<RedwoodView, Drawn>
  private readonly meshes = new Map<string, { buffer: GPUBuffer; count: number }>()
  private readonly grown: readonly (readonly [string, GrownPart])[] = Object.entries(parts).map(
    ([name, part]) => [name, part.create()],
  )
  private key = ''
  private ground: Terrain | undefined
  private place = ''
  private land: Land = () => 0
  /** Room to gather the rows of a view before they go to the graphics card. */
  private rows = new Float32Array()
  private given: Clearing | undefined
  private readonly middle = new Vector3()
  private readonly spot = new Vector3()
  wood: readonly Redwood[] = []
  /** Changes whenever the shadow of a still grove would. No two groves share one. */
  revision = 0
  /** A part still has roots or the like to settle. */
  private settling = false
  /** Another grove that is coming up, a step in every frame. Until then the last look stays as it is. */
  private growth: Generator<undefined, void> | undefined
  private patience = 1

  constructor(
    private readonly device: GPUDevice,
    { frame, haze, shapes, bake }: GroveLayouts,
    readonly fine: boolean,
    readonly sequoia: boolean,
  ) {
    this.materials = takeMaterials(device, bake, fine, sequoia)
    this.farMap = device.createTexture({
      label: 'Redwoods from the sun',
      size: [farSize, farSize],
      format: DEPTH,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    this.far = this.farMap.createView()
    this.look = device.createBuffer({
      label: 'Redwood grove',
      size: this.data.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    const sampler = device.createSampler({
      label: 'Redwood bark',
      addressModeU: 'repeat',
      addressModeV: 'repeat',
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
      maxAnisotropy: fine ? 8 : 4,
    })
    this.hazeLayout = haze
    this.entries = [
      { binding: 0, resource: { buffer: this.look } },
      { binding: 1, resource: sampler },
      ...this.materials.images.map((image, i) => ({
        binding: 2 + i,
        resource: image.createView({ dimension: '2d-array' }),
      })),
      { binding: 5, resource: this.far },
    ]
    this.group = device.createBindGroup({ label: 'Redwood grove', layout: frame, entries: this.entries })
    this.shapes = device.createBindGroup({
      label: 'Redwood trunks',
      layout: shapes,
      entries: [{ binding: 0, resource: { buffer: this.look } }],
    })
  }

  /** Grow the grove of a scene, or the given trees. `place` names its ground, and with more than
   * the patience of a running scene it all happens at once. The answer is whether it stands. */
  plant(s: Settings, terrain: Terrain, place: string, haste: number = patience.running, given?: Clearing) {
    const { sequoia } = this
    this.patience = haste
    const key = [place, redwoodKey(s)].join()
    const other = () => this.key !== key || this.ground !== terrain || this.given !== given
    // A slider that is still moving waits for the grove that is coming up, or none would ever stand.
    while (this.growth || other()) {
      if (!this.growth) {
        this.key = key
        this.growth = this.sprout(s, terrain, place, given)
      }
      if (this.growth.next().done) this.growth = undefined
      if (haste === patience.running) break
    }
    // Every frame of this counts as a new grove, for its shadows too.
    if (this.settling && !this.growth) {
      this.revision = ++growths
      this.settling = false
    }
    this.data.set([
      s.redwoodBark,
      s.redwoodColor,
      s.redwoodMoss,
      sequoia ? 1.45 : 1,
      s.redwoodFlare,
      +sequoia,
      s.redwoodSway,
      s.redwoodCrown,
      -0.7,
      -2.2,
      s.frost / 100,
      s.redwoodFog,
      s.redwoodLimbs / 100,
      s.redwoodFerns,
      this.given ? 0 : floorBelow(s),
      this.given?.wall ?? 0,
    ])
    this.device.queue.writeBuffer(this.look, 0, this.data, 0, headFloats + this.wood.length * treeFloats)
    return this.revision > 0
  }
  /** The steps in which a grove comes up. */
  private *sprout(s: Settings, terrain: Terrain, place: string, given?: Clearing) {
    const { sequoia } = this
    // Trees of the kind this grove has bark for, also while the other kind is still being compiled.
    const own = Object.assign(draftFrame(s), { redwoodKind: redwoodKinds[+sequoia]! })
    // A window stands on ground of its own, whatever land the scene has.
    if (this.ground !== terrain || this.place !== place)
      this.land = given ? (x, z) => terrain.at(x, z) : landHeight(own, terrain, surveyed(farLand(own)))
    this.ground = terrain
    this.place = place
    this.given = given
    const { land } = this,
      wood = (given?.wood ?? redwoodStand(own, terrain)).slice(0, room)
    yield
    const grove: Grove = {
      s: own,
      wood,
      giant: given || !wood.length ? undefined : fallenGiant(own, land),
      sequoia,
      land,
      soil: given?.soil ?? 0,
      bare: !!given && !given.soil,
    }
    for (const [, part] of this.grown) {
      part.grow(grove)
      yield
    }
    this.wood = wood
    for (const [i, tree] of wood.entries()) this.data.set(this.record(tree), headFloats + i * treeFloats)
    this.settling = true
  }
  /** Whether trees or their roots are still to come. */
  get growing() {
    return !!this.growth || this.settling
  }
  private record({
    x,
    y,
    z,
    radius,
    axis,
    height,
    seed,
    folds,
    scar,
    hollow,
    wood,
    bend,
    length,
    ground,
  }: Redwood) {
    const around = Math.max(1, Math.round((2 * Math.PI * radius * 1.12) / (tile * (this.sequoia ? 1.45 : 1))))
    return [
      x,
      y,
      z,
      radius,
      ...axis,
      height,
      seed,
      folds,
      scar,
      hollow,
      kinds.indexOf(wood),
      around,
      bend,
      length,
      ...ground,
    ]
  }

  /** Choose what the camera or the pool's mirror sees, and how finely to draw it.
   * Without a `blend` after it the `edges` must not be soft. */
  aim(
    view: 'camera' | 'mirror',
    s: Settings,
    vp: Matrix4,
    eye: Vector3,
    pixels: number,
    level: number,
    edges: LeafEdges = 'soft',
  ) {
    if (this.growth) return
    const slack = view === 'mirror' ? mirrorExtent(s) : 0,
      linear = linearProjection(s),
      target = this.drawn[view],
      { lens } = target
    const look = [this.revision, level, slack, +linear, edges]
    // A bent picture shows everything, wherever the camera points.
    if (
      look.every((value, i) => value === target.look[i]) &&
      Math.abs(pixels / target.pixels - 1) < 0.03 &&
      (linear ? lens.covers(vp, eye) : lens.reaches(eye))
    )
      return
    target.look = look
    target.pixels = pixels
    lens.set(vp, eye, this.nearest(eye), view === 'mirror', slack)
    this.collect(
      view,
      eye,
      pixels,
      level,
      linear ? (x, y, z, radius) => lens.sees(x, y, z, radius) : () => true,
      edges,
    )
  }
  /** Metres from the eye to the nearest trunk. */
  private nearest({ x, y, z }: Vector3) {
    return Math.max(
      0,
      Math.min(
        ...this.wood.map(
          tree => Math.hypot(tree.x - x, Math.max(0, tree.y - y), tree.z - z) - 1.5 * tree.radius,
        ),
      ),
    )
  }
  /** Choose what can throw a shadow on the scene. `light` is the matrix of its depth map. */
  shine(light: Matrix4, level: number) {
    this.collect('sun', this.middle.set(0, 2, 0), 200, level, (x, y, z, radius) => {
      const { x: u, y: v } = this.spot.set(x, y, z).applyMatrix4(light)
      return Math.max(Math.abs(u), Math.abs(v)) * lit < lit + radius
    })
  }
  /** Draw every trunk into the far map, or clear it as long as there is no pipeline. */
  castFar(cmd: GPUCommandEncoder, scene: GPUBindGroup, pipeline?: GPURenderPipeline) {
    const pass = cmd.beginRenderPass({
      label: 'Redwoods from the sun',
      colorAttachments: [],
      depthStencilAttachment: {
        view: this.far,
        depthClearValue: 1,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
      },
    })
    if (pipeline) {
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, scene)
      pass.setBindGroup(1, this.shapes)
      pass.draw(6 * farStrips, this.wood.length)
    }
    pass.end()
  }
  /** Everything within reach of a small picture that looks every way. */
  surround() {
    const { around } = this.drawn
    if (around.look[0] === this.revision) return
    around.look = [this.revision]
    this.collect(
      'around',
      this.middle.set(0, 2, 0),
      200,
      1,
      (x, _y, z, radius) => Math.hypot(x, z) < 40 + radius,
    )
  }
  private collect(
    view: RedwoodView,
    eye: Vector3,
    pixels: number,
    level: number,
    sees: Sight['sees'],
    edges: LeafEdges = 'soft',
  ) {
    if (this.growth) return
    const target = this.drawn[view],
      batches: Batch[] = []
    const sight: Sight = {
      view,
      eye,
      pixels,
      level,
      edges,
      sees,
      patience: this.patience,
      unfinished: () => {
        this.settling = true
      },
    }
    for (const batch of target.batches) batch.clear()
    for (const [name, part] of this.grown) {
      const passes = target.known.get(name)!
      part.aim(sight, (pass, mesh, row) => {
        const meshes = passes.get(pass) ?? new Map<number, Batch>(),
          key = meshKey(mesh)
        let batch = meshes.get(key)
        if (!batch) {
          batch = new Batch(`${name} ${pass}`, mesh)
          passes.set(pass, meshes.set(key, batch))
        }
        if (!batch.instances) batches.push(batch)
        batch.add(row)
      })
    }
    const last = ({ pass }: Batch) => +!!partPass(redwoodPasses, pass).cut
    target.batches = batches.sort((a, b) => last(a) - last(b))
    const total = batches.reduce((sum, { numbers }) => sum + numbers.length, 0)
    if (!total) return
    if (!target.buffer || target.buffer.size < 4 * total) {
      target.buffer?.destroy()
      target.buffer = this.device.createBuffer({
        label: `Redwoods, ${view}`,
        size: 4 * Math.ceil(total * 1.5),
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
    }
    if (this.rows.length < total) this.rows = new Float32Array(Math.ceil(total * 1.5))
    let at = 0
    for (const batch of batches) {
      batch.first = 4 * at
      this.rows.set(batch.numbers, at)
      at += batch.numbers.length
    }
    this.device.queue.writeBuffer(target.buffer, 0, this.rows, 0, total)
  }
  private mesh(mesh: Mesh) {
    const key = 'quads' in mesh ? `${mesh.quads}` : mesh.grid.join('x')
    let known = this.meshes.get(key)
    if (!known) {
      const data = meshIndices(mesh)
      const buffer = this.device.createBuffer({
        label: 'Redwood mesh',
        size: data.byteLength,
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
      })
      this.device.queue.writeBuffer(buffer, 0, data)
      known = { buffer, count: data.length }
      this.meshes.set(key, known)
    }
    return known
  }
  /** Whether the camera's look has anything to blend over the finished picture. */
  get blends() {
    return this.drawn.camera.batches.some(({ pass }) => partPass(redwoodPasses, pass).blend)
  }
  /** Draw all that is solid in a view. `pipeline` gives the one for a pass, or nothing to leave it out. */
  draw(pass: GPURenderPassEncoder, view: RedwoodView, pipeline: PipelineOf) {
    this.lay(pass, view, this.group, pipeline, false)
  }
  /** Blend the rest over the finished picture of the camera, seen through its fog. */
  blend(pass: GPURenderPassEncoder, pipeline: PipelineOf, fog = this.noFog()) {
    if (this.hazy?.fog !== fog)
      this.hazy = {
        fog,
        group: this.device.createBindGroup({
          label: 'Redwood grove in fog',
          layout: this.hazeLayout,
          entries: [
            ...this.entries,
            { binding: 6, resource: fog.createView() },
            {
              binding: 7,
              resource: this.device.createSampler({
                label: 'Forest fog',
                magFilter: 'linear',
                minFilter: 'linear',
              }),
            },
          ],
        }),
      }
    this.lay(pass, 'camera', this.hazy.group, pipeline, true)
  }
  /** Air that takes no light and gives none. */
  private noFog() {
    if (!this.clearAir) {
      this.clearAir = this.device.createTexture({
        label: 'Clear air',
        dimension: '3d',
        format: 'rgba16float',
        size: [1, 1, 1],
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
      // 1 as a 16-bit float.
      this.device.queue.writeTexture(
        { texture: this.clearAir },
        new Uint16Array([0, 0, 0, 0x3c00]),
        {},
        [1, 1, 1],
      )
    }
    return this.clearAir
  }
  private lay(
    pass: GPURenderPassEncoder,
    view: RedwoodView,
    group: GPUBindGroup,
    pipeline: PipelineOf,
    blend: boolean,
  ) {
    const { buffer, batches } = this.drawn[view]
    if (!buffer) return
    pass.setBindGroup(1, group)
    for (const { pass: key, mesh, instances, first } of batches) {
      const spec = partPass(redwoodPasses, key),
        look = !!spec.blend === blend && pipeline(key, spec)
      if (!look) continue
      const { buffer: indices, count } = this.mesh(mesh)
      pass.setPipeline(look)
      pass.setVertexBuffer(0, buffer, first)
      pass.setIndexBuffer(indices, 'uint16')
      pass.drawIndexed(count, instances)
    }
  }
  /** The fog is gone for good, so its room is free again. */
  clearFog() {
    this.air?.destroy()
    this.air = this.hazy = undefined
  }
  destroy() {
    this.look.destroy()
    this.farMap.destroy()
    this.clearFog()
    this.clearAir?.destroy()
    for (const { buffer } of Object.values(this.drawn)) buffer?.destroy()
    for (const { buffer } of this.meshes.values()) buffer.destroy()
    this.materials.leave()
  }
}
