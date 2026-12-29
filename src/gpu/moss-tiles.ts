import tileShader from './moss-tiles.wgsl'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'

/** Layers of the sheet, in the order of moss-tiles.wgsl. */
export const mossTileCount = 9
const format = 'rgba8unorm',
  rough = 'rg16float'

interface Pass {
  pipeline: GPURenderPipeline
  group: GPUBindGroupLayout
}
interface Passes {
  draw: GPURenderPipeline
  slope: Pass
  halve: Pass
  sampler: GPUSampler
}
const known = new WeakMap<GPUDevice, Passes>()
const compiling = new WeakMap<GPUDevice, Promise<void>>()

function describe(device: GPUDevice) {
  const module = device.createShaderModule({ label: 'Moss tiles', code: tileShader })
  const visibility = GPUShaderStage.FRAGMENT
  const input = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility, texture: {} },
      { binding: 1, visibility, sampler: {} },
    ],
  })
  const spec = (
    entryPoint: string,
    target: GPUTextureFormat,
    inputs: GPUBindGroupLayout[],
  ): GPURenderPipelineDescriptor => ({
    label: 'Moss ' + entryPoint,
    layout: device.createPipelineLayout({ bindGroupLayouts: inputs }),
    vertex: { module, entryPoint: 'tileVS' },
    fragment: { module, entryPoint, targets: [{ format: target }] },
  })
  return {
    input,
    specs: [
      spec('tileFS', rough, []),
      spec('slopeFS', format, [input]),
      spec('halveFS', format, [input]),
    ] as const,
  }
}
function remember(
  device: GPUDevice,
  group: GPUBindGroupLayout,
  [draw, slope, halve]: readonly GPURenderPipeline[],
) {
  const passes: Passes = {
    draw: draw!,
    slope: { pipeline: slope!, group },
    halve: { pipeline: halve!, group },
    sampler: device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'repeat',
      addressModeV: 'repeat',
    }),
  }
  if (!known.has(device)) known.set(device, passes)
  return known.get(device)!
}

/** Compile without holding up a frame. Gives nothing when that is done. */
export function warmMossTiles(device: GPUDevice, inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
  if (known.has(device) || !device.createRenderPipelineAsync) return
  const pending = compiling.get(device)
  if (pending) return pending
  const { input, specs } = describe(device)
  const job = Promise.all(specs.map(spec => inTurn(() => device.createRenderPipelineAsync(spec))))
    .then(
      made => {
        remember(device, input, made)
      },
      () => {},
    )
    .finally(() => compiling.delete(device))
  compiling.set(device, job)
  return job
}
function passesFor(device: GPUDevice) {
  const ready = known.get(device)
  if (ready) return ready
  const { input, specs } = describe(device)
  return remember(
    device,
    input,
    specs.map(spec => device.createRenderPipeline(spec)),
  )
}

/** The sheet of close detail. A layer is drawn when a kind first asks for it. */
export class MossTiles {
  private readonly texture: GPUTexture
  private readonly levels: number
  private readonly drawn = new Set<number>()
  private scratch: GPUTexture | undefined
  readonly view: GPUTextureView
  constructor(
    private readonly device: GPUDevice,
    readonly side: number,
  ) {
    // Below eight texels only the mean is left.
    this.levels = Math.log2(side) - 2
    const sheet = allocateTogether(group => {
      const texture = group.add(
        device.createTexture({
          label: 'Moss tiles',
          size: [side, side, mossTileCount],
          format,
          mipLevelCount: this.levels,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        }),
      )
      return { texture, view: texture.createView({ dimension: '2d-array' }) }
    })
    this.texture = sheet.texture
    this.view = sheet.view
  }
  has(layers: readonly number[]) {
    return layers.every(layer => this.drawn.has(layer))
  }
  /** Draw what is missing, one layer a frame unless this is a first frame. */
  encode(cmd: GPUCommandEncoder, layers: readonly number[], all: boolean) {
    const missing = layers.filter(layer => !this.drawn.has(layer))
    if (!missing.length) {
      this.scratch?.destroy()
      this.scratch = undefined
      return
    }
    const { device, side } = this
    const passes = passesFor(device)
    this.scratch ??= device.createTexture({
      label: 'Moss heights',
      size: [side, side],
      format: rough,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    const { scratch } = this
    const paint = (
      view: GPUTextureView,
      pipeline: GPURenderPipeline,
      layer: number,
      group?: GPUBindGroup,
    ) => {
      const pass = cmd.beginRenderPass({
        label: 'Moss tiles',
        colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(pipeline)
      if (group) pass.setBindGroup(0, group)
      pass.draw(3, 1, 0, layer)
      pass.end()
    }
    const from = (pass: Pass, resource: GPUTextureView) =>
      device.createBindGroup({
        layout: pass.group,
        entries: [
          { binding: 0, resource },
          { binding: 1, resource: passes.sampler },
        ],
      })
    const level = (layer: number, baseMipLevel: number) =>
      this.texture.createView({
        dimension: '2d',
        baseArrayLayer: layer,
        arrayLayerCount: 1,
        baseMipLevel,
        mipLevelCount: 1,
      })
    for (const layer of all ? missing : missing.slice(0, 1)) {
      const heights = scratch.createView()
      paint(heights, passes.draw, layer)
      paint(level(layer, 0), passes.slope.pipeline, layer, from(passes.slope, heights))
      for (let i = 1; i < this.levels; i++)
        paint(level(layer, i), passes.halve.pipeline, layer, from(passes.halve, level(layer, i - 1)))
      this.drawn.add(layer)
    }
  }
  destroy() {
    this.scratch?.destroy()
    this.texture.destroy()
  }
}
