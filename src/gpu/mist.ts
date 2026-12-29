import type { Settings } from '@waterfallsim/studio/scene/settings'
import { photographic } from '@waterfallsim/studio/graphics/render-quality'
import { allocateTogether, ResourceGroup } from '@waterfallsim/studio/graphics/resources'
import type { ShaderSource } from '@waterfallsim/studio/graphics/shader-source'

/** Columns, rows and slices of the mist in one view, for Low, High and Ultra.
 * Columns and rows fill whole 8 by 8 workgroups. */
const grids = [
  [96, 56, 24],
  [192, 112, 40],
  [208, 120, 48],
] as const
const block = 64
/** Cells of the shared block that holds shade and bursts, in whole groups of 4. */
const calm = [48, 28, 24] as const

/** MistField in mist.wgsl: a box, the plume, two lists of four, nine rows and the mistfall.
 * Behind them the bank of boil-fog.wgsl. */
const fieldBytes = 32 + 80 + 2 * 64 + 9 * 48 + 32 + 48

export type MistPlan = ReturnType<typeof mistPlan>
/** Every pass that shapes the mist. Nothing here is built until a scene asks for it. */
export function mistPlan(device: GPUDevice, source: ShaderSource) {
  const { COMPUTE: C, FRAGMENT: F, VERTEX: V } = GPUShaderStage
  const frame = device.createBindGroupLayout({
    label: 'Mist scene',
    entries: [
      { binding: 0, visibility: C, buffer: {} },
      { binding: 1, visibility: C, texture: {} },
      { binding: 2, visibility: C, sampler: {} },
      { binding: 3, visibility: C, texture: { sampleType: 'depth' } },
      { binding: 4, visibility: C, sampler: { type: 'comparison' } },
      { binding: 13, visibility: C, buffer: { type: 'read-only-storage' } },
    ],
  })
  const work = device.createBindGroupLayout({
    label: 'Mist grid',
    entries: [
      { binding: 0, visibility: C, buffer: { type: 'storage' } },
      { binding: 1, visibility: C, buffer: { type: 'storage' } },
      { binding: 2, visibility: C, storageTexture: { format: 'rgba16float', viewDimension: '3d' } },
      { binding: 3, visibility: C, texture: { viewDimension: '3d' } },
      { binding: 4, visibility: C, sampler: {} },
      { binding: 5, visibility: C, texture: { viewDimension: '3d' } },
      { binding: 6, visibility: C, sampler: {} },
    ],
  })
  const view = device.createBindGroupLayout({
    label: 'Mist in a view',
    entries: [
      { binding: 0, visibility: V, buffer: { type: 'read-only-storage' } },
      { binding: 1, visibility: F, texture: { viewDimension: '3d' } },
      { binding: 2, visibility: F, texture: { sampleType: 'depth' } },
      { binding: 3, visibility: F, texture: { viewDimension: '3d' } },
      { binding: 4, visibility: F, sampler: {} },
      { binding: 5, visibility: F, buffer: { type: 'read-only-storage' } },
    ],
  })
  const spray = device.createBindGroupLayout({
    label: 'Mist before spray',
    entries: [
      { binding: 0, visibility: F, buffer: { type: 'read-only-storage' } },
      { binding: 1, visibility: F, texture: { viewDimension: '3d' } },
      { binding: 2, visibility: F, texture: { sampleType: 'depth' } },
    ],
  })
  const settle = device.createBindGroupLayout({
    label: 'Mist shade',
    entries: [
      { binding: 0, visibility: C, buffer: { type: 'storage' } },
      { binding: 1, visibility: C, storageTexture: { format: 'rgba16float', viewDimension: '3d' } },
      { binding: 2, visibility: C, buffer: { type: 'storage' } },
      { binding: 3, visibility: C, texture: { viewDimension: '3d' } },
      { binding: 4, visibility: C, sampler: {} },
    ],
  })
  const layout = device.createPipelineLayout({ bindGroupLayouts: [frame, work] })
  const steps = {
    bake: ['mistBake', 'auto'],
    place: ['mistPlace', layout],
    settle: ['mistSettle', device.createPipelineLayout({ bindGroupLayouts: [frame, settle] })],
    fit: ['mistFit', layout],
    march: ['mistMarch', layout],
  } as const
  type Step = keyof typeof steps
  const spec = (step: Step): GPUComputePipelineDescriptor => {
    const [entryPoint, layout] = steps[step]
    return { label: entryPoint, layout, compute: { module: source.module(entryPoint), entryPoint } }
  }
  const built: Partial<Record<Step, GPUComputePipeline>> = {}
  let preparing: Promise<unknown> | undefined
  return {
    frame,
    work,
    view,
    spray,
    calm: settle,
    step: (step: Step) => (built[step] ??= device.createComputePipeline(spec(step))),
    /** Compile ahead of the first frame with mist. That frame builds whatever is still missing. */
    warm(inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
      const missing = (Object.keys(steps) as Step[]).filter(step => !built[step])
      if (!missing.length || !device.createComputePipelineAsync) return
      preparing ??= Promise.all(
        missing.map(step =>
          inTurn(() => device.createComputePipelineAsync(spec(step))).then(
            pipeline => {
              built[step] ??= pipeline
            },
            () => {},
          ),
        ),
      ).finally(() => {
        preparing = undefined
      })
      return preparing
    },
  }
}

interface MistGrid {
  frame: GPUBuffer
  volume: GPUTexture
  work: GPUBindGroup
  looks: WeakMap<GPUTextureView, GPUBindGroup>
  spray: WeakMap<GPUTextureView, GPUBindGroup>
}
export interface MistScene {
  uniforms: readonly GPUBuffer[]
  /** Grain, its sampler, the sun's depth map and its comparison, as in every scene pass. */
  shared: readonly GPUBindingResource[]
  floor: GPUBuffer
}

/** A fog bank spilling over the lip needs neither a particular liquid nor flowing water. */
export const farbankActive = (s: Settings) =>
  s.mistfall > 0 || s.mistfallBankLeft > 0 || s.mistfallBankRight > 0
export const mistActive = (s: Settings) => farbankActive(s) || (photographic(s) && plumeActive(s))

/** Mist from the landing. */
export function plumeActive(s: Settings) {
  return s.realVeil + s.realPlume > 0 && s.mist > 0
}

/** A small tiling block of curls and billows that every kind of drifting air is cut from. */
export class Billows {
  readonly texture: GPUTexture
  readonly repeat: GPUSampler
  private baked = false
  constructor(private readonly device: GPUDevice) {
    this.repeat = device.createSampler({
      label: 'Mist billows',
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'repeat',
      addressModeV: 'repeat',
      addressModeW: 'repeat',
    })
    this.texture = device.createTexture({
      label: 'Mist billows',
      size: [block, block, block],
      dimension: '3d',
      format: 'rgba8unorm',
      usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
    })
  }
  /** Draw it once, with the pipeline of mistBake. */
  bake(pass: GPUComputePassEncoder, pipeline: () => GPUComputePipeline) {
    if (this.baked) return
    const draw = pipeline()
    pass.setPipeline(draw)
    pass.setBindGroup(
      0,
      this.device.createBindGroup({
        layout: draw.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: this.texture.createView() }],
      }),
    )
    pass.dispatchWorkgroups(block / 4, block / 4, block / 4)
    this.baked = true
  }
  destroy() {
    this.texture.destroy()
  }
}

export class MistVolume {
  private readonly resources = new ResourceGroup()
  readonly sunlight: GPUBuffer
  private readonly field: GPUBuffer
  private readonly billows: Billows
  private readonly clamp: GPUSampler
  private readonly calm: GPUTexture
  private settle: GPUBindGroup | undefined
  private grids: MistGrid[] = []
  private quality = -1
  private readonly scenes: (GPUBindGroup | undefined)[] = []
  private sceneKey: readonly unknown[] = []
  constructor(private readonly device: GPUDevice) {
    try {
      this.field = this.resources.add(
        device.createBuffer({ label: 'Mist shape', size: fieldBytes, usage: GPUBufferUsage.STORAGE }),
      )
      this.sunlight = this.resources.add(
        device.createBuffer({
          label: 'Sun through spray',
          size: 4 * (8 + calm[0] * calm[1] * calm[2]),
          usage: GPUBufferUsage.STORAGE,
        }),
      )
      this.billows = this.resources.add(new Billows(device))
      this.calm = this.resources.add(
        device.createTexture({
          label: 'Mist shade and bursts',
          size: [...calm],
          dimension: '3d',
          format: 'rgba16float',
          usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
        }),
      )
      this.clamp = device.createSampler({ label: 'Mist shade', magFilter: 'linear', minFilter: 'linear' })
    } catch (error) {
      this.resources.destroy()
      throw error
    }
  }
  private grid(plan: MistPlan, i: number, quality: number): MistGrid {
    const [w, h, d] = grids[quality]!
    // The mirror is rippled and small, so half the columns are enough.
    const size = i ? [Math.ceil(w / 16) * 8, Math.ceil(h / 16) * 8, d] : [w, h, d]
    return allocateTogether(group => {
      const frame = group.add(
        this.device.createBuffer({ label: 'Mist view', size: 32, usage: GPUBufferUsage.STORAGE }),
      )
      const volume = group.add(
        this.device.createTexture({
          label: 'Mist in view',
          size,
          dimension: '3d',
          format: 'rgba16float',
          usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
        }),
      )
      const work = this.device.createBindGroup({
        layout: plan.work,
        entries: [
          { binding: 0, resource: { buffer: this.field } },
          { binding: 1, resource: { buffer: frame } },
          { binding: 2, resource: volume.createView() },
          { binding: 3, resource: this.billows.texture.createView() },
          { binding: 4, resource: this.billows.repeat },
          { binding: 5, resource: this.calm.createView() },
          { binding: 6, resource: this.clamp },
        ],
      })
      return { frame, volume, work, looks: new WeakMap(), spray: new WeakMap() }
    })
  }
  encode(
    cmd: GPUCommandEncoder,
    plan: MistPlan,
    scene: MistScene,
    quality: number,
    mirror: boolean,
    timing?: GPUComputePassDescriptor,
  ) {
    if (this.quality !== quality) {
      for (const grid of this.grids) {
        grid.volume.destroy()
        grid.frame.destroy()
      }
      this.grids = []
      this.quality = quality
    }
    for (let i = 0; i <= +mirror; i++) this.grids[i] ??= this.grid(plan, i, quality)
    const key = [plan, scene.floor, ...scene.shared]
    if (key.some((item, i) => item !== this.sceneKey[i])) {
      this.scenes.length = 0
      this.sceneKey = key
    }
    const bind = (i: number) =>
      (this.scenes[i] ??= this.device.createBindGroup({
        layout: plan.frame,
        entries: [
          { binding: 0, resource: { buffer: scene.uniforms[i]! } },
          ...scene.shared.slice(0, 4).map((resource, k) => ({ binding: k + 1, resource })),
          { binding: 13, resource: { buffer: scene.floor } },
        ],
      }))
    const pass = cmd.beginComputePass({ label: 'Mist', ...timing })
    this.billows.bake(pass, () => plan.step('bake'))
    pass.setBindGroup(0, bind(0))
    pass.setBindGroup(1, this.grids[0]!.work)
    pass.setPipeline(plan.step('place'))
    pass.dispatchWorkgroups(1)
    this.settle ??= this.device.createBindGroup({
      layout: plan.calm,
      entries: [
        { binding: 0, resource: { buffer: this.field } },
        { binding: 1, resource: this.calm.createView() },
        { binding: 2, resource: { buffer: this.sunlight } },
        { binding: 3, resource: this.billows.texture.createView() },
        { binding: 4, resource: this.billows.repeat },
      ],
    })
    pass.setBindGroup(1, this.settle)
    pass.setPipeline(plan.step('settle'))
    pass.dispatchWorkgroups(calm[0] / 4, calm[1] / 4, calm[2] / 4)
    for (let i = +mirror; i >= 0; i--) {
      const { work, volume } = this.grids[i]!
      pass.setBindGroup(0, bind(i))
      pass.setBindGroup(1, work)
      pass.setPipeline(plan.step('fit'))
      pass.dispatchWorkgroups(1)
      pass.setPipeline(plan.step('march'))
      pass.dispatchWorkgroups(volume.width / 8, volume.height / 8)
    }
    pass.end()
  }
  /** Lay the mist over a finished picture. The pass must not hold its depth. */
  draw(
    pass: GPURenderPassEncoder,
    plan: MistPlan,
    pipeline: GPURenderPipeline,
    depth: GPUTextureView,
    i = 0,
  ) {
    const grid = this.grids[i]!
    let look = grid.looks.get(depth)
    if (!look) {
      look = this.device.createBindGroup({
        layout: plan.view,
        entries: [
          { binding: 0, resource: { buffer: grid.frame } },
          { binding: 1, resource: grid.volume.createView() },
          { binding: 2, resource: depth },
          { binding: 3, resource: this.billows.texture.createView() },
          { binding: 4, resource: this.billows.repeat },
          { binding: 5, resource: { buffer: this.field } },
        ],
      })
      grid.looks.set(depth, look)
    }
    pass.setPipeline(pipeline)
    pass.setBindGroup(1, look)
    pass.draw(6)
  }
  /** Give the spray that follows in this pass the mist in front of it and the depth behind it. */
  veil(pass: GPURenderPassEncoder, plan: MistPlan, depth: GPUTextureView) {
    const grid = this.grids[0]!
    let spray = grid.spray.get(depth)
    if (!spray) {
      spray = this.device.createBindGroup({
        layout: plan.spray,
        entries: [
          { binding: 0, resource: { buffer: grid.frame } },
          { binding: 1, resource: grid.volume.createView() },
          { binding: 2, resource: depth },
        ],
      })
      grid.spray.set(depth, spray)
    }
    pass.setBindGroup(1, spray)
  }
  destroy() {
    for (const grid of this.grids) {
      grid.volume.destroy()
      grid.frame.destroy()
    }
    this.grids = []
    this.resources.destroy()
  }
}
