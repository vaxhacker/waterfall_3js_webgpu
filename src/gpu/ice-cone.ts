import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { gorgeIcicles } from '@waterfallsim/studio/scene/gorge-ice'
import { hasIceCone, iceNow } from '@waterfallsim/studio/scene/ice-cone'
import {
  columnIcicles,
  columnShell,
  dripPace,
  drips,
  dripThaw,
  frozenGround,
  holeIcicles,
  openShare,
  pathRows,
  pathTable,
  pillarCount,
  seepIcicles,
  waterPath,
  type FrozenGround,
  type Icicle,
  type RockEdge,
  type WaterPath,
} from '@waterfallsim/studio/scene/ice-shape'
import { cliffEdges, slideEdges } from '@waterfallsim/studio/scene/ice-ledges'
import { lakeCliffTerrain } from '@waterfallsim/studio/scene/lake-cliff'
import { slideFront, slideShape } from '@waterfallsim/studio/scene/rock-slide'
import { faceHeight, type Terrain } from '@waterfallsim/studio/scene/terrain'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { jetReach } from '@waterfallsim/studio/scene/nappe'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { authoredSettings, type Settings } from '@waterfallsim/studio/scene/settings'
import { cliffKey, lakeLand, landSettings } from '@waterfallsim/studio/graphics/lake-cliff'
import { thinPond } from '@waterfallsim/studio/graphics/pond'

/** One closed icicle for every size: a point at either end and rings between.
 * The shader gives each point its place, so growing never touches the mesh. */
export function icicleIndices(sides: number, rings: number) {
  const list: number[] = [],
    at = (ring: number, side: number) => 2 + ring * sides + (side % sides)
  for (let i = 0; i < sides; i++) {
    list.push(0, at(0, i), at(0, i + 1), 1, at(rings - 1, i + 1), at(rings - 1, i))
    for (let j = 0; j < rings - 1; j++)
      list.push(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j, i + 1))
  }
  return new Uint16Array(list)
}
/** The shell of the column: down its outside, back up its inside, all the way
 * around. Both ends meet, so it is closed like a tire. */
export function shellIndices(around: number, down: number) {
  const list = new Uint32Array(around * down * 6),
    at = (i: number, j: number) => (i % around) + around * (j % down)
  for (let j = 0, k = 0; j < down; j++)
    for (let i = 0; i < around; i++, k += 6)
      list.set([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j)], k)
  return list
}
function groundIndices(n: number) {
  const list = new Uint32Array(n * n * 6)
  for (let j = 0, k = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = i + j * (n + 1),
        b = a + n + 1
      list.set([a, b, b + 1, a, b + 1, a + 1], k)
      k += 6
    }
  return list
}

const floats = 16
export function packIcicles(icicles: readonly Icicle[]) {
  const data = new Float32Array(icicles.length * floats)
  for (const [k, i] of icicles.entries())
    data.set(
      [
        i.x,
        i.y,
        i.z,
        i.length,
        i.drift[0],
        i.drift[1],
        i.bend,
        i.radius,
        i.flat,
        i.turn,
        i.seed,
        i.thin,
        i.growth,
        i.drop ?? 0,
        i.start ?? 0,
        i.apart ?? 0,
      ],
      k * floats,
    )
  return data
}

/** What the stream leaves in its ice. Every spring carries a little iron and
 * peat. Stained water carries more. */
const carried = (s: Settings) => 0.16 + 0.7 * ('stainTannin' in s ? Number(s.stainTannin) : 0)

const frameFloats = 32 + 8 * pathRows + 4 * pillarCount

const levels = [
  { sides: 7, rings: 14, cells: 96, detail: 0.45, around: 104, down: 56 },
  { sides: 11, rings: 28, cells: 176, detail: 1, around: 224, down: 120 },
  { sides: 14, rings: 40, cells: 232, detail: 1, around: 300, down: 160 },
] as const

/** The ice of one scene. The buffers exist only while a scene uses it. */
export class IceConeDraw {
  readonly group: GPUBindGroup
  private readonly frame: GPUBuffer
  private meshes:
    | {
        level: number
        icicle: GPUBuffer
        count: number
        ground: GPUBuffer
        cells: number
        shell: GPUBuffer
        faces: number
      }
    | undefined
  private instances: GPUBuffer | undefined
  private room = 0
  private count = 0
  /** The drops on the tips, last among the icicles, and how each of them went on. */
  private drops: Icicle[] = []
  private dripped = { time: 0, by: new Map<number, { pace: number; apart: number }>() }
  private spread = false
  private ground: FrozenGround | undefined
  private column = false
  private left = 1
  private melt = 24
  private place = ''
  private path: WaterPath | undefined
  private table: number[] = []
  private grown = ''
  private face: Float32Array | undefined
  private edges: RockEdge[] | undefined
  private ledges: RockEdge[] | undefined
  private slide = ''
  private shore = ''
  /** Changes with the ice, so the sun redraws its shadow. */
  revision = 0
  constructor(
    private readonly device: GPUDevice,
    layout: GPUBindGroupLayout,
  ) {
    this.frame = device.createBuffer({
      label: 'Ice',
      size: 4 * frameFloats,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.group = device.createBindGroup({
      layout,
      entries: [{ binding: 0, resource: { buffer: this.frame } }],
    })
  }
  /** Told by its seed, a drop goes on from where it is when its pace moves, like the
   * patterns in pace-clocks.ts. The time is that of what falls, weightTime in
   * common.wgsl. Returns whether one is somewhere else than it was packed. */
  private drip(s: Settings, time: number) {
    const last = this.dripped,
      near = Math.abs(time - last.time) <= 1,
      by = new Map<number, { pace: number; apart: number }>()
    let moved = false
    for (const drop of this.drops) {
      const pace = dripPace(drop, s, this.left),
        before = last.by.get(drop.seed)
      // The shader starts each at its seed, so that no two fall together.
      const apart =
        before && (near || before.pace === pace)
          ? before.apart - (pace - before.pace) * (last.time + drop.seed)
          : 0
      const share = apart - Math.floor(apart)
      moved ||= drop.apart !== share
      drop.apart = share
      by.set(drop.seed, { pace, apart })
    }
    this.dripped = { time, by }
    return moved
  }
  /** Another scene, or the same from its start: its drops hang as they always do. */
  restart() {
    this.dripped = { time: 0, by: new Map() }
  }
  /** `level` is how far the pool stands above its normal height. */
  update(s: Settings, terrain: Terrain, level: number, quality: number, time: number) {
    // In a morph this is the scene the ice grew in, not the blend.
    const { ice, full, left } = iceNow(s)
    this.left = left
    if (!hasIceCone(s) || !hasIceCone(ice)) {
      this.count = 0
      this.spread = this.column = false
      this.grown = ''
      return
    }
    // The ice keeps to the scene's own water, so it stands still while an LFO
    // moves the falls.
    const own = authoredSettings(s),
      chill = Math.round(50 * full * (1 - ice.iceColumn)) / 50
    const place = [
      chill,
      own.lip,
      own.fallSpread,
      own.fallFlare,
      jetReach(own),
      riverFlow(own),
      own.riverEnabled,
      own.region,
      sheetWind(own),
      slideShape(own),
      ...designerUniforms(own),
      Math.round(level * 50) / 50,
    ].join()
    if (place !== this.place || !this.path) {
      this.place = place
      this.path = waterPath(own, level, 100 * chill)
      this.table = pathTable(this.path)
    }
    const size = levels[quality] ?? levels[1],
      age = full * left,
      path = this.path
    if (this.meshes?.level !== quality) this.build(quality)
    const ground = frozenGround(ice, path, age)
    this.ground = ground
    this.spread = ground.height > 0.001 || ground.cover > 0.001
    // In a gorge the ice stands on the rock beside both falls, not around them.
    const gorge = gorgeLand(ice),
      { around, pillars, brow } = columnShell(gorge ? { ...ice, iceColumn: 0 } : ice, path, age)
    this.column = brow > 0
    const frame = new Float32Array(frameFloats)
    frame.set([
      ground.x,
      ground.z,
      ground.height,
      ground.radius,
      ground.along[0],
      ground.along[1],
      ground.half,
      ground.crater,
      ground.cover,
      ground.lead,
      level,
      age,
      ground.hole.x,
      ground.hole.z,
      ground.hole.radius,
      s.frost / 100,
      dripThaw(s),
      carried(s),
      0,
      s.iceDrip,
      size.sides,
      size.rings,
      size.cells,
      0,
      around,
      pillars.length,
      size.around,
      size.down,
      left,
      brow,
      0,
      0,
      ...this.table,
      ...pillars.flatMap(p => [p.at, p.reach, p.half, p.out]),
    ])
    this.device.queue.writeBuffer(this.frame, 0, frame)
    // A slide stands in front of the cliff, so both decide where icicles hang.
    // Beside a river and at the power station no icicles hang, and a lake cliff goes by its settings.
    const bare = s.riverEnabled || s.region === 'Power station'
    const face = bare ? undefined : (terrain.face ?? terrain.behind),
      slide = slideShape(ice)
    const shore = lakeLand(ice)
      ? [...cliffKey(ice), ...lakeCliffTerrain.map(key => ice[key]), ice.terrainSeed].join()
      : ''
    if (face !== this.face || slide !== this.slide || shore !== this.shore) {
      this.face = face
      this.slide = slide
      this.shore = shore
      this.edges = this.ledges = undefined
      this.grown = ''
    }
    // Melting ice only shrinks in the shader, and its shadow follows in steps.
    const melt = Math.round(24 * left)
    if (melt !== this.melt) this.revision++
    this.melt = melt
    const grown = [
      place,
      quality,
      Math.round(full * 2000),
      ice.iceColumn,
      ice.iceCone,
      ice.iceConeWidth,
      ice.iceSeeps,
      ice.iceRidge,
      ice.icicles,
      ice.iceGlaze,
      ice.frost,
      !s.iceDrip,
      gorge && ice.terrainSeed,
    ].join()
    if (grown === this.grown) {
      if (this.drip(s, time))
        this.device.queue.writeBuffer(
          this.instances!,
          4 * floats * (this.count - this.drops.length),
          packIcicles(this.drops),
        )
      return
    }
    this.grown = grown
    this.revision++
    const icicles = gorge ? gorgeIcicles(ice, full, size.detail) : columnIcicles(ice, path, full, size.detail)
    if (ice.iceSeeps > 0 && lakeLand(ice)) this.edges ??= cliffEdges(landSettings(ice))
    const wall = this.edges ?? (face && ((x: number, d: number) => faceHeight(face, x, d)))
    if (wall && !gorge) icicles.push(...seepIcicles(ice, wall, path, level, full, size.detail))
    if (slide && ice.iceSeeps > 0) this.ledges ??= slideEdges(slideFront(ice))
    if (this.ledges) icicles.push(...seepIcicles(ice, this.ledges, path, level, full, size.detail))
    icicles.push(...holeIcicles(ice, frozenGround(ice, path, full), full))
    this.drops = s.iceDrip ? drips(icicles, level) : []
    this.drip(s, time)
    icicles.push(...this.drops)
    this.count = icicles.length
    if (!this.count) return
    if (this.count > this.room) {
      this.instances?.destroy()
      this.room = Math.ceil(this.count * 1.25)
      this.instances = this.device.createBuffer({
        label: 'Icicles',
        size: 4 * floats * this.room,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
    }
    this.device.queue.writeBuffer(this.instances!, 0, packIcicles(icicles))
  }
  private build(level: number) {
    const { sides, rings, cells, around, down } = levels[level] ?? levels[1]
    this.release()
    const upload = (label: string, data: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>) => {
      const buffer = this.device.createBuffer({
        label,
        size: Math.ceil(data.byteLength / 4) * 4,
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
      })
      this.device.queue.writeBuffer(buffer, 0, data)
      return buffer
    }
    const icicle = icicleIndices(sides, rings),
      shell = shellIndices(around, down)
    this.meshes = {
      level,
      icicle: upload('Icicle faces', icicle),
      count: icicle.length,
      ground: upload('Frozen ground', groundIndices(cells)),
      cells,
      shell: upload('Ice column faces', shell),
      faces: shell.length,
    }
  }
  /** Plants of the pond that the ice covers would stick out of its snow. */
  thin(pond: Float32Array<ArrayBuffer>) {
    const ground = this.ground
    return ground?.cover ? thinPond(pond, (x, z, radius) => openShare(ground, x, z, radius)) : pond
  }
  get active() {
    return this.left > 0 && (this.count > 0 || this.spread || this.column)
  }
  draw(
    pass: GPURenderPassEncoder,
    icicles: () => GPURenderPipeline,
    ground: () => GPURenderPipeline,
    column: () => GPURenderPipeline,
  ) {
    if (!this.active || !this.meshes) return
    if (this.column) {
      pass.setPipeline(column())
      pass.setBindGroup(1, this.group)
      pass.setIndexBuffer(this.meshes.shell, 'uint32')
      pass.drawIndexed(this.meshes.faces)
    }
    if (this.count) {
      pass.setPipeline(icicles())
      pass.setBindGroup(1, this.group)
      pass.setVertexBuffer(0, this.instances!)
      pass.setIndexBuffer(this.meshes.icicle, 'uint16')
      pass.drawIndexed(this.meshes.count, this.count)
    }
    if (!this.spread) return
    pass.setPipeline(ground())
    pass.setBindGroup(1, this.group)
    pass.setIndexBuffer(this.meshes.ground, 'uint32')
    pass.drawIndexed(this.meshes.cells ** 2 * 6)
  }
  private release() {
    this.meshes?.icicle.destroy()
    this.meshes?.ground.destroy()
    this.meshes?.shell.destroy()
    this.meshes = undefined
  }
  destroy() {
    this.release()
    this.instances?.destroy()
    this.instances = undefined
    this.room = 0
    this.frame.destroy()
  }
}
