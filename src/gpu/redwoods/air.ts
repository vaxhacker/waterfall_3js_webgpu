import type { Settings } from '../../sim/settings'
import { Billows, type MistScene } from '../mist'
import type { ShaderSource } from '../shader-source'

/** Columns, rows and slices of the fog in one view, for Low, High and Ultra.
 * Columns and rows fill whole 8 by 8 workgroups. */
const grids = [[96, 56, 36], [168, 96, 60], [208, 120, 72]] as const

/** How much of the sun the crowns keep off the ground. A few trees leave the scene open.
 * More of the moon gets in, or its light would not show the wood at all. */
const canopy = (s: Settings) => Math.min(1, 0.95 * s.redwoodCrown) * (1 - Math.exp(-s.redwoods / 4.5)) * (s.sky === 'Moonlight' ? 0.8 : 1)
/** Fog per metre. It gathers under the crowns, so a few trees in the open hold less of it. */
const fog = (s: Settings) => 0.076 * s.redwoodFog ** 2 * (0.35 + 0.65 * Math.min(1, canopy(s) / 0.7))
/** Redwoods in common.wgsl: shade under the crowns, fog per metre, sway and which grove. */
export const canopyUniforms = (s: Settings) => [canopy(s), fog(s), s.redwoodSway, s.redwoodSeed]
/** The sky's light on rock, floor and water. The crowns take the sun away, but
 * the bright fog and the lit wood all around light the ground from every side.
 * At dusk and at night the eye opens too. */
export const canopyDusk = (s: Settings) => 1 + (s.sky === 'Moonlight' ? 0.45 : s.sky === 'Sunset' ? 0.3 : 0.16) * canopy(s)

/** Share of the scene's own Light shafts that is left. They are drawn over the
 * finished picture and lie flat on the trunks, so tree by tree the shafts in
 * the forest fog take their place. In clear air a part of them comes back.
 * redShafts in air.wgsl undoes this share. */
export const canopyRays = (s: Settings) => 1 - 0.9 * canopy(s) * (0.6 + 0.4 * Math.min(1, fog(s) / 0.012))

export type AirPlan = ReturnType<typeof airPlan>
/** The passes of the forest fog. Nothing here is built until a scene grows a redwood. */
export function airPlan(device: GPUDevice, source: ShaderSource) {
  const { COMPUTE: C, FRAGMENT: F } = GPUShaderStage
  const frame = device.createBindGroupLayout({ label: 'Forest fog scene', entries: [
    { binding: 0, visibility: C, buffer: {} },
    { binding: 1, visibility: C, texture: {} },
    { binding: 2, visibility: C, sampler: {} },
    { binding: 3, visibility: C, texture: { sampleType: 'depth' } },
    { binding: 4, visibility: C, sampler: { type: 'comparison' } },
  ] })
  const work = device.createBindGroupLayout({ label: 'Forest fog grid', entries: [
    { binding: 0, visibility: C, storageTexture: { format: 'rgba16float', viewDimension: '3d' } },
    { binding: 1, visibility: C, texture: { viewDimension: '3d' } },
    { binding: 2, visibility: C, sampler: {} },
    { binding: 5, visibility: C, texture: { sampleType: 'depth' } },
  ] })
  const view = device.createBindGroupLayout({ label: 'Forest fog in a view', entries: [
    { binding: 1, visibility: F, texture: { viewDimension: '3d' } },
    { binding: 2, visibility: F, texture: { sampleType: 'depth' } },
  ] })
  const spec: GPUComputePipelineDescriptor = { label: 'Forest fog', layout: device.createPipelineLayout({ bindGroupLayouts: [frame, work] }),
    compute: { module: source.module('redAirMarch'), entryPoint: 'redAirMarch' } }
  const billows: GPUComputePipelineDescriptor = { label: 'Fog billows', layout: 'auto',
    compute: { module: source.module('mistBake'), entryPoint: 'mistBake' } }
  const built = new Map<GPUComputePipelineDescriptor, GPUComputePipeline>()
  const take = (one: GPUComputePipelineDescriptor) => {
    const known = built.get(one) ?? device.createComputePipeline(one)
    built.set(one, known)
    return known
  }
  let preparing: Promise<unknown> | undefined
  return {
    frame, work, view,
    get march() { return take(spec) },
    get bake() { return take(billows) },
    /** Compile ahead of the first frame. That frame builds whatever is still missing. */
    warm(inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
      if (!device.createComputePipelineAsync) return
      preparing ??= Promise.all([spec, billows].map((one) => inTurn(() => device.createComputePipelineAsync(one)).then(
        (pipeline) => { if (!built.has(one)) built.set(one, pipeline) },
        () => { preparing = undefined },
      )))
      return preparing
    },
  }
}

interface AirGrid { volume: GPUTexture; work: GPUBindGroup; looks: WeakMap<GPUTextureView, GPUBindGroup> }

/** The fog of one grove, for the camera and the pool's mirror. */
export class RedwoodAir {
  private readonly billows: Billows
  private grids: AirGrid[] = []
  private quality = -1
  private readonly scenes: (GPUBindGroup | undefined)[] = []
  private sceneKey: readonly unknown[] = []
  constructor(private readonly device: GPUDevice, private readonly plan: AirPlan, private readonly far: GPUTextureView) {
    this.billows = new Billows(device)
  }
  private grid(i: number, quality: number): AirGrid {
    const [w, h, d] = grids[quality]!
    // The mirror is rippled and small, so half the columns are enough.
    const volume = this.device.createTexture({ label: 'Forest fog in view', dimension: '3d', format: 'rgba16float',
      size: i ? [Math.ceil(w / 16) * 8, Math.ceil(h / 16) * 8, d] : [w, h, d],
      usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING })
    const work = this.device.createBindGroup({ layout: this.plan.work, entries: [
      { binding: 0, resource: volume.createView() },
      { binding: 1, resource: this.billows.texture.createView() },
      { binding: 2, resource: this.billows.repeat },
      { binding: 5, resource: this.far },
    ] })
    return { volume, work, looks: new WeakMap() }
  }
  private clear() {
    for (const { volume } of this.grids) volume.destroy()
    this.grids = []
  }
  encode(cmd: GPUCommandEncoder, { uniforms, shared }: Pick<MistScene, 'uniforms' | 'shared'>, quality: number, mirror: boolean) {
    if (this.quality !== quality) {
      this.clear()
      this.quality = quality
    }
    if (shared.some((item, i) => item !== this.sceneKey[i])) {
      this.scenes.length = 0
      this.sceneKey = [...shared]
    }
    const pass = cmd.beginComputePass({ label: 'Forest fog' })
    this.billows.bake(pass, () => this.plan.bake)
    pass.setPipeline(this.plan.march)
    for (let i = +mirror; i >= 0; i--) {
      const grid = this.grids[i] ?? this.grid(i, quality)
      this.grids[i] = grid
      this.scenes[i] ??= this.device.createBindGroup({ layout: this.plan.frame, entries: [
        { binding: 0, resource: { buffer: uniforms[i]! } },
        ...shared.slice(0, 4).map((resource, k) => ({ binding: k + 1, resource })),
      ] })
      const { volume, work } = grid
      pass.setBindGroup(0, this.scenes[i])
      pass.setBindGroup(1, work)
      pass.dispatchWorkgroups(volume.width / 8, volume.height / 8)
    }
    pass.end()
  }
  /** The fog in the camera's view, for passes that lay it on by themselves. */
  get haze() { return this.grids[0]?.volume }
  /** Lay the fog over a finished picture. The pass must not hold its depth. */
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline, depth: GPUTextureView, i = 0) {
    const { volume, looks } = this.grids[i]!
    const look = looks.get(depth) ?? this.device.createBindGroup({ layout: this.plan.view, entries: [
      { binding: 1, resource: volume.createView() },
      { binding: 2, resource: depth },
    ] })
    looks.set(depth, look)
    pass.setPipeline(pipeline)
    pass.setBindGroup(1, look)
    pass.draw(3)
  }
  destroy() {
    this.clear()
    this.billows.destroy()
  }
}
