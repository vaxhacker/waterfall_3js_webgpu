import { type LichenKind, lichenGrows, lichenKinds, type MossKind, mossGrows, mossKinds } from '../sim/moss'
import { slides } from '../sim/rock-slide'
import type { Settings } from '../sim/settings'
import { hasTreeRoots } from '../sim/tree-roots'
import type { Support } from './mesh-survey'
import type { StrandPlan } from './moss-plan'
import { MossStrands } from './moss-strands'
import { MossTiles } from './moss-tiles'

/** Layers of the sheet that each kind is made of. See moss-tiles.wgsl. */
const mossLayers: Record<MossKind, readonly number[]> = {
  Carpet: [],
  Cushion: [0],
  Feather: [1],
  Peat: [2],
  Curtain: [3],
  Star: [4],
  'Wild mix': [0, 1, 2, 3, 4],
}
const lichenLayers: Record<LichenKind, readonly number[]> = {
  Stain: [],
  Map: [5],
  Rosettes: [6],
  Beards: [6, 8],
  'Red cups': [6],
  Sunburst: [7],
  'Wild mix': [5, 6, 7, 8],
}
export type CoatPlant = 'lichen' | 'moss'
/** What a coat lies on: the banks, scanned stones, tree roots, the rock of a
 * slide, and the banks beside one, which its water may run over. */
export type CoatSupport = 'Bank' | 'Scan' | 'Root' | 'Slide' | 'Beside'
/** The new kinds in a scene, in the order they are drawn: moss lies over lichen. */
export function coatPlants(s: Settings): readonly CoatPlant[] {
  return [...(lichenGrows(s) ? (['lichen'] as const) : []), ...(mossGrows(s) ? (['moss'] as const) : [])]
}
/** What there is for them to lie on. Each has a pass of its own. */
export function coatSupports(s: Settings): readonly CoatSupport[] {
  return [
    'Bank',
    'Scan',
    ...(hasTreeRoots(s) ? (['Root'] as const) : []),
    ...(slides(s) ? (['Slide', 'Beside'] as const) : []),
  ]
}
/** The sheets of close detail that the kinds in a scene are made of. */
function coatLayers(s: Settings): readonly number[] {
  const moss = mossGrows(s) ? [...mossLayers[s.mossKind], ...(s.mossHang > 0 ? mossLayers.Curtain : [])] : []
  return [...moss, ...(lichenGrows(s) ? lichenLayers[s.lichenKind] : [])]
}
/** Whether anything stands off the coat: moss that hangs, stalks, beards or cups. */
export function strandsGrow(s: Settings) {
  const lichen = lichenGrows(s) ? s.lichenKind : 'Stain'
  const beards = lichen === 'Beards' || lichen === 'Wild mix'
  return (
    (mossGrows(s) && s.mossStalks > 0) ||
    (s.mossHang > 0 && (mossGrows(s) || beards)) ||
    lichen === 'Red cups' ||
    lichen === 'Wild mix'
  )
}
/** Hues at which the kinds keep their own colours. */
const natural = { moss: 90, lichen: 39 }
/** Steps down through the shoots, by quality. */
const steps = [4, 8, 12] as const

/** Who looks at a coat: the scene and its mirror, or a window with a stone of its own. */
export type CoatView = 'camera' | 'mirror' | 'window'
/** The way across that stone from its wet side to its dry one, over half its width. */
export const dryward = [0.55, -1.05] as const

/** What decides which sheets of close detail are needed. */
type Dress = Pick<Settings, 'mossKind' | 'lichenKind' | 'mossHang'>
const undressed: Dress = { mossKind: 'Carpet', lichenKind: 'Stain', mossHang: 0 }

/** The settings that moss.wgsl reads, in the order of its MossLook. `cover` is
 * how far growth has come, from 0 to 1. While a new kind waits for its sheets,
 * `dress` is the one before it. */
export function mossUniforms(
  s: Settings,
  cover: number,
  quality: number,
  view: CoatView = 'camera',
  dress: Dress = s,
) {
  const turn = (degrees: number) => (degrees * Math.PI) / 180
  const { mossKind, lichenKind, mossHang } = dress
  const moss = mossGrows({ mossKind, mossCover: s.mossCover }),
    lichen = lichenGrows({ lichenKind, lichen: s.lichen })
  return [
    mossKinds.indexOf(mossKind) - 1,
    lichenKinds.indexOf(lichenKind) - 1,
    cover,
    s.mossDry,
    s.mossDepth,
    s.mossShoots,
    mossHang,
    s.mossHabitat,
    turn(s.mossHue - natural.moss),
    s.mossBlush,
    s.mossGlow,
    s.mossDrops,
    moss ? s.mossCover : 0,
    s.mossScale,
    s.mossPile,
    s.mossStalks,
    lichen ? s.lichen : 0,
    s.lichenSize,
    turn(s.lichenHue - natural.lichen),
    s.lichenCurl,
    view === 'mirror' ? 2 : steps[view === 'window' ? Math.max(1, quality) : quality]!,
    s.propGrowth,
    ...(view === 'window' ? dryward : [0, 0]),
  ]
}

/** Moss and lichen over the stone of one scene: the settings the shader reads
 * and the sheet of close detail. It exists only while a scene grows a kind. */
export class MossCoat {
  readonly groups: readonly GPUBindGroup[]
  /** The plants to draw. Their passes and sheets are ready. */
  plants: readonly CoatPlant[] = []
  /** How far growth has come, from 0 to 1. */
  cover = 1
  private dress = undressed
  private layers: readonly number[] = []
  private readonly buffers: readonly GPUBuffer[]
  private readonly tiles: MossTiles
  private strands: MossStrands | undefined
  private cameras: readonly GPUBuffer[] = []
  private rock: GPUBuffer | undefined
  private scenes: readonly GPUBindGroup[] = []
  private readonly views: readonly CoatView[]
  /** A window gives the coat of the scene, and shares its sheet of close detail. */
  constructor(
    private readonly device: GPUDevice,
    layout: GPUBindGroupLayout,
    readonly quality: number,
    private readonly scene?: MossCoat,
  ) {
    this.tiles = scene?.tiles ?? new MossTiles(device, quality ? 1024 : 512)
    this.views = scene ? ['window'] : ['camera', 'mirror']
    this.buffers = this.views.map(view =>
      device.createBuffer({
        label: 'Moss in the ' + view,
        size: 96,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      }),
    )
    this.groups = this.buffers.map(buffer =>
      device.createBindGroup({
        layout,
        entries: [
          { binding: 0, resource: { buffer } },
          { binding: 1, resource: this.tiles.view },
        ],
      }),
    )
  }
  /** Ready the coat for this moment. `plants` have their passes. `all` draws
   * every missing sheet at once. Otherwise a new kind waits a few frames for its
   * own, and the one before it stays. */
  update(cmd: GPUCommandEncoder, s: Settings, cover: number, plants: readonly CoatPlant[], all: boolean) {
    this.cover = cover
    this.layers = coatLayers(s)
    this.tiles.encode(cmd, this.layers, all)
    if (!this.growing) {
      this.plants = plants
      this.dress = { mossKind: s.mossKind, lichenKind: s.lichenKind, mossHang: s.mossHang }
    }
    this.buffers.forEach((buffer, i) => {
      this.device.queue.writeBuffer(
        buffer,
        0,
        new Float32Array(mossUniforms(s, cover, this.quality, this.views[i], this.dress)),
      )
    })
  }
  /** Close detail is drawn one sheet a frame, so a new kind needs a few frames. */
  get growing() {
    return !this.tiles.has(this.layers)
  }
  /** Whether everything that these settings grow can be drawn. */
  complete(s: Settings) {
    return !this.growing && coatPlants(s).every(plant => this.plants.includes(plant))
  }
  /** Place what stands off the coat. `key` names the stone, `views` are the
   * camera's own buffers and then the mirror's, when it is drawn. `rock` is
   * what the falls touch, which tells the shape of a slide. */
  stand(
    cmd: GPUCommandEncoder,
    plan: StrandPlan,
    drawing: GPUBindGroupLayout,
    key: string,
    supports: () => readonly Support[],
    views: readonly GPUBuffer[],
    noise: GPUBindingResource,
    linear: GPUBindingResource,
    rock: GPUBuffer,
  ) {
    this.strands ??= new MossStrands(this.device, plan, drawing, this.buffers, this.tiles.view)
    if (rock !== this.rock || views.some((buffer, i) => buffer !== this.cameras[i])) {
      this.scenes = views.map(buffer =>
        this.device.createBindGroup({
          layout: plan.frame,
          entries: [
            { binding: 0, resource: { buffer } },
            { binding: 1, resource: noise },
            { binding: 2, resource: linear },
            { binding: 13, resource: { buffer: rock } },
          ],
        }),
      )
      this.rock = rock
      this.cameras = views
    }
    this.strands.survey(cmd, key, supports, this.scenes[0]!)
    views.forEach((_, i) => {
      this.strands!.pick(cmd, i, this.scenes[i]!)
    })
  }
  /** Draw what stands off the coat, once `stand` has placed it. */
  drawStrands(pass: GPURenderPassEncoder, pipeline: () => GPURenderPipeline, view: number) {
    this.strands?.draw(pass, pipeline(), view)
  }
  /** Nothing stands off the coat any more. */
  fell() {
    this.strands?.destroy()
    this.strands = undefined
  }
  destroy() {
    this.fell()
    if (!this.scene) this.tiles.destroy()
    for (const buffer of this.buffers) buffer.destroy()
  }
}
