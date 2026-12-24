import { lichenGrows, lichenKinds, mossGrows, mossKinds, mossSpreadAt, type LichenKind, type MossKind } from '../sim/moss'
import type { Settings } from '../sim/settings'
import { MossStrands, type StrandPlan, type Support } from './moss-strands'
import { MossTiles } from './moss-tiles'

/** Layers of the sheet that each kind is made of. See moss-tiles.wgsl. */
const mossLayers: Record<MossKind, readonly number[]> = {
  Carpet: [], Cushion: [0], Feather: [1], Peat: [2], Curtain: [3], Star: [4], 'Wild mix': [0, 1, 2, 3, 4],
}
const lichenLayers: Record<LichenKind, readonly number[]> = {
  Stain: [], Map: [5], Rosettes: [6], Beards: [6, 8], 'Red cups': [6], Sunburst: [7], 'Wild mix': [5, 6, 7, 8],
}
/** The new kinds in a scene, in the order they are drawn: moss lies over lichen. */
export function coatPlants(s: Settings) {
  return [...(lichenGrows(s) ? ['lichen'] as const : []), ...(mossGrows(s) ? ['moss'] as const : [])]
}
/** Whether anything stands off the coat: moss that hangs, stalks, beards or cups. */
export function strandsGrow(s: Settings) {
  const lichen = lichenGrows(s) ? s.lichenKind : 'Stain'
  const beards = lichen === 'Beards' || lichen === 'Wild mix'
  return (mossGrows(s) && s.mossStalks > 0) || (s.mossHang > 0 && (mossGrows(s) || beards))
    || lichen === 'Red cups' || lichen === 'Wild mix'
}
/** Hues at which the kinds keep their own colours. */
const natural = { moss: 90, lichen: 39 }
/** Steps down through the shoots, by quality. */
const steps = [4, 8, 12] as const

/** Who looks at the coat. A window may open beside the scene. */
export const mossViews = { camera: 0, mirror: 1, window: 2 } as const

/** The settings that moss.wgsl reads, in the order of its MossLook. */
export function mossUniforms(s: Settings, time: number, quality: number, mirror = false) {
  const turn = (degrees: number) => (degrees * Math.PI) / 180
  const moss = mossGrows(s), lichen = lichenGrows(s)
  return [
    mossKinds.indexOf(s.mossKind) - 1, lichenKinds.indexOf(s.lichenKind) - 1, mossSpreadAt(s, time), s.mossDry,
    s.mossDepth, s.mossShoots, s.mossHang, s.mossHabitat,
    turn(s.mossHue - natural.moss), s.mossBlush, s.mossGlow, s.mossDrops,
    moss ? s.mossCover : 0, s.mossScale, s.mossPile, s.mossStalks,
    lichen ? s.lichen : 0, s.lichenSize, turn(s.lichenHue - natural.lichen), s.lichenCurl,
    mirror ? 2 : steps[quality]!, s.propGrowth, 0, 0,
  ]
}

/** Moss and lichen over the stone of one scene: the settings the shader reads
 * and the sheet of close detail. It exists only while a scene grows a kind. */
export class MossCoat {
  readonly groups: readonly GPUBindGroup[]
  private readonly buffers: readonly GPUBuffer[]
  private readonly tiles: MossTiles
  private strands: MossStrands | undefined
  private scenes: readonly GPUBindGroup[] = []
  private windowScene: { camera: GPUBuffer; group: GPUBindGroup } | undefined
  constructor(private readonly device: GPUDevice, layout: GPUBindGroupLayout, readonly quality: number) {
    this.tiles = new MossTiles(device, quality ? 1024 : 512)
    this.buffers = Object.keys(mossViews).map((view) => device.createBuffer({
      label: 'Moss in the ' + view, size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }))
    this.groups = this.buffers.map((buffer) => device.createBindGroup({ layout, entries: [
      { binding: 0, resource: { buffer } }, { binding: 1, resource: this.tiles.view },
    ] }))
  }
  /** Ready the coat for this moment. `all` draws every missing tile at once. */
  update(cmd: GPUCommandEncoder, s: Settings, time: number, all: boolean) {
    // A close view needs the steps of High.
    this.buffers.forEach((buffer, i) => {
      const quality = i === mossViews.window ? Math.max(1, this.quality) : this.quality
      this.device.queue.writeBuffer(buffer, 0, new Float32Array(mossUniforms(s, time, quality, i === mossViews.mirror)))
    })
    const layers = [...(mossGrows(s) ? [...mossLayers[s.mossKind], ...(s.mossHang > 0 ? mossLayers.Curtain : [])] : []), ...(lichenGrows(s) ? lichenLayers[s.lichenKind] : [])]
    this.tiles.encode(cmd, layers, all)
  }
  /** Place what stands off the coat. `key` names the stone, `views` are the
   * camera's own buffers and then the mirror's, when it is drawn. */
  stand(cmd: GPUCommandEncoder, plan: StrandPlan, drawing: GPUBindGroupLayout, key: string, supports: readonly Support[],
    views: readonly GPUBuffer[], noise: GPUBindingResource, linear: GPUBindingResource) {
    this.strands ??= new MossStrands(this.device, plan, drawing, this.buffers.slice(0, mossViews.window), this.tiles.view)
    if (this.scenes.length < views.length) this.scenes = views.map((buffer) => this.scene(plan, buffer, noise, linear))
    this.strands.survey(cmd, key, supports, this.scenes[0]!)
    views.forEach((_, i) => this.strands!.pick(cmd, i, this.scenes[i]!))
  }
  private scene(plan: StrandPlan, buffer: GPUBuffer, noise: GPUBindingResource, linear: GPUBindingResource) {
    return this.device.createBindGroup({ layout: plan.frame, entries: [
      { binding: 0, resource: { buffer } }, { binding: 1, resource: noise }, { binding: 2, resource: linear },
    ] })
  }
  /** The same for the camera of a window, after `stand` in the frame of the scene. */
  standWindow(cmd: GPUCommandEncoder, plan: StrandPlan, camera: GPUBuffer, noise: GPUBindingResource, linear: GPUBindingResource) {
    const { buffers, strands } = this, { window } = mossViews
    if (!strands) return
    if (this.windowScene?.camera !== camera) this.windowScene = { camera, group: this.scene(plan, camera, noise, linear) }
    strands.open(window, buffers[window]!)
    strands.pick(cmd, window, this.windowScene.group)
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
    this.tiles.destroy()
    for (const buffer of this.buffers) buffer.destroy()
  }
}
