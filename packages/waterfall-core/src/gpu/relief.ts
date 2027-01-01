import source from './relief.wgsl'
import type { CoverageTextures } from '@waterfallsim/studio/graphics/coverage'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'

/** The glow reaches as far across a small picture as across a large one. At this height it takes six steps. */
const HEIGHT = 900,
  STEPS = 6
/** Each step of the glow passes this much on, as in `spreadFS`. */
const FADE = 0.82
/** Images nobody draws with are given back after this many frames. */
const IDLE = 240

/** How many steps the glow takes at a height, how much of the widest one counts,
 * and what keeps its light the same at every size. */
export function glowSteps(height: number) {
  const ideal = Math.min(10, Math.max(3, STEPS + Math.log2(height / HEIGHT)))
  const count = Math.ceil(ideal),
    share = ideal - count + 1
  const light = (steps: number, last: number) =>
    (1 - FADE ** (steps - 1)) / (1 - FADE) + last * FADE ** (steps - 1)
  return { count, share, gain: light(STEPS, 1) / light(count, share) }
}

const passes = ['gatherFS', 'gatherZonesFS', 'spreadFS', 'contactFS', 'reliefFS'] as const
type Pass = (typeof passes)[number]
interface Library {
  module: GPUShaderModule
  pipelines: Map<Pass, GPURenderPipeline>
  preparing?: Promise<unknown> | undefined
}
const libraries = new WeakMap<GPUDevice, Library>()
function library(device: GPUDevice) {
  let known = libraries.get(device)
  if (!known) {
    known = { module: device.createShaderModule({ label: 'Relief', code: source }), pipelines: new Map() }
    libraries.set(device, known)
  }
  return known
}
const describe = (module: GPUShaderModule, entryPoint: Pass): GPURenderPipelineDescriptor => ({
  label: entryPoint,
  layout: 'auto',
  vertex: { module, entryPoint: 'reliefVS' },
  fragment: { module, entryPoint, targets: [{ format: FLOAT }] },
})

/** Each amount is 1 at the top of its slider. Bloom scales the reach. */
export interface ReliefAmounts {
  contact: number
  local: number
  reach: number
}
/** Where each material shows, and Bloom's eight numbers for them from `coverageUniforms`. */
export interface GlowZones {
  maps: CoverageTextures
  levels: Float32Array<ArrayBuffer>
}

/** Contact shade, local contrast and far glow on the finished scene, before the print.
 * A scene that leaves all three at zero never creates any of this. */
export class Relief {
  /** Compile every pass ahead. A scene that is drawn first builds what it needs at once. */
  static warm(device: GPUDevice, inTurn = <T>(start: () => Promise<T>) => start()) {
    const known = library(device),
      missing = passes.filter(pass => !known.pipelines.has(pass))
    if (!missing.length || !device.createRenderPipelineAsync) return
    known.preparing ??= Promise.all(
      missing.map(async pass => {
        const pipeline = await inTurn(() => device.createRenderPipelineAsync(describe(known.module, pass)))
        if (!known.pipelines.has(pass)) known.pipelines.set(pass, pipeline)
      }),
    )
      .catch(() => {})
      .finally(() => {
        known.preparing = undefined
      })
    return known.preparing
  }
  private readonly sampler: GPUSampler
  private readonly strength: GPUBuffer
  private readonly levels: GPUBuffer
  private readonly library: Library
  private readonly idle = { creases: 0, chain: 0 }
  private held?: ReturnType<Relief['build']> | undefined

  constructor(
    private readonly device: GPUDevice,
    private readonly frame: GPUBuffer,
  ) {
    this.library = library(device)
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    this.strength = device.createBuffer({
      label: 'Relief amounts',
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.levels = device.createBuffer({
      label: 'Glow levels',
      size: 32,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  private pipeline(pass: Pass) {
    const { module, pipelines } = this.library
    let pipeline = pipelines.get(pass)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline(describe(module, pass))
      pipelines.set(pass, pipeline)
    }
    return pipeline
  }
  private build(
    color: GPUTexture,
    depth: GPUTexture,
    creases: boolean,
    chain: boolean,
    maps?: CoverageTextures,
  ) {
    const { device } = this
    const image = (label: string, divisor: number) =>
      device.createTexture({
        label,
        size: [Math.max(1, Math.ceil(color.width / divisor)), Math.max(1, Math.ceil(color.height / divisor))],
        format: FLOAT,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    // The last pass binds every input. One pixel stands in for an unused one.
    const unused = color.width + color.height
    const { count, share, gain } = glowSteps(color.height)
    const down = Array.from({ length: count }, (_, i) => image('Glow gather', chain ? 2 << i : unused))
    const up = Array.from({ length: count - 1 }, (_, i) => image('Glow spread', chain ? 2 << i : unused))
    const contact = image('Contact shade', creases ? 2 : unused)
    const group = (pipeline: GPURenderPipeline, index: number, entries: [number, GPUBindingResource][]) =>
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(index),
        entries: entries.map(([binding, resource]) => ({ binding, resource })),
      })
    const gather = this.pipeline('gatherFS'),
      spread = this.pipeline('spreadFS')
    const shade = this.pipeline('contactFS'),
      finish = this.pipeline('reliefFS')
    const sampler: [number, GPUBindingResource] = [1, this.sampler]
    const lens: [number, GPUBindingResource] = [0, { buffer: this.frame }]
    const widen = [
      ...(!chain
        ? []
        : [
            ...down.map((target, i) => {
              if (!i && maps) {
                const zoned = this.pipeline('gatherZonesFS')
                return {
                  target,
                  pipeline: zoned,
                  level: 0,
                  frame: group(zoned, 0, [sampler, [3, { buffer: this.levels }]]),
                  inputs: group(zoned, 1, [
                    [0, color.createView()],
                    [5, maps.dry.createView()],
                    [6, maps.wet.createView()],
                    // Without a matte the last level is zero, and this is never seen.
                    [7, (maps.matte ?? maps.dry).createView()],
                  ]),
                }
              }
              return {
                target,
                pipeline: gather,
                level: i,
                frame: group(gather, 0, [sampler]),
                inputs: group(gather, 1, [[0, (down[i - 1] ?? color).createView()]]),
              }
            }),
            ...up.map((_, k) => {
              const i = up.length - 1 - k
              return {
                target: up[i]!,
                pipeline: spread,
                level: k,
                frame: group(spread, 0, [sampler, [2, { buffer: this.strength }]]),
                inputs: group(spread, 1, [
                  [0, (up[i + 1] ?? down[i + 1]!).createView()],
                  [1, down[i]!.createView()],
                ]),
              }
            }),
          ]),
    ]
    const shades = [
      ...(!creases
        ? []
        : [
            {
              target: contact,
              pipeline: shade,
              level: 0,
              frame: group(shade, 0, [lens]),
              inputs: group(shade, 1, [[2, depth.createView()]]),
            },
          ]),
    ]
    return {
      color,
      depth,
      creases,
      chain,
      maps,
      widen,
      shades,
      share,
      gain,
      images: [...down, ...up, contact],
      finish,
      frame: group(finish, 0, [lens, sampler, [2, { buffer: this.strength }]]),
      inputs: group(finish, 1, [
        [0, color.createView()],
        [2, depth.createView()],
        [3, up[0]!.createView()],
        [4, contact.createView()],
      ]),
    }
  }
  /** A slider that swings through zero must not make its images again each
   * time, so they stay for a while after the last frame that used them. */
  private keeps(images: 'creases' | 'chain', used: boolean) {
    this.idle[images] = used ? 0 : this.idle[images] + 1
    return used || (!!this.held?.[images] && this.idle[images] < IDLE)
  }
  /** A frame without any of the three. */
  rest() {
    if (!this.held) return
    const creases = this.keeps('creases', false),
      chain = this.keeps('chain', false)
    if (!creases && !chain) this.release()
  }
  /** Draw the scene in `color` with more depth into `target`. */
  draw(
    cmd: GPUCommandEncoder,
    color: GPUTexture,
    depth: GPUTexture,
    target: GPUTexture,
    amounts: ReliefAmounts,
    zones?: GlowZones,
  ) {
    const { contact, local, reach } = amounts
    const shaded = contact > 0,
      widened = local > 0 || reach > 0
    const creases = this.keeps('creases', shaded),
      chain = this.keeps('chain', widened)
    if (
      this.held?.color !== color ||
      this.held.depth !== depth ||
      this.held.creases !== creases ||
      this.held.chain !== chain ||
      this.held.maps !== zones?.maps
    ) {
      this.release()
      this.held = this.build(color, depth, creases, chain, zones?.maps)
    }
    const held = this.held
    this.device.queue.writeBuffer(
      this.strength,
      0,
      new Float32Array([contact, local, reach * held.gain, held.share]),
    )
    if (zones) this.device.queue.writeBuffer(this.levels, 0, zones.levels)
    const pass = (
      view: GPUTexture,
      pipeline: GPURenderPipeline,
      frame: GPUBindGroup,
      inputs: GPUBindGroup,
      level = 0,
    ) => {
      const p = cmd.beginRenderPass({
        label: pipeline.label,
        colorAttachments: [
          { view: view.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] },
        ],
      })
      p.setPipeline(pipeline)
      p.setBindGroup(0, frame)
      p.setBindGroup(1, inputs)
      p.draw(3, 1, 0, level)
      p.end()
    }
    for (const step of [...(widened ? held.widen : []), ...(shaded ? held.shades : [])])
      pass(step.target, step.pipeline, step.frame, step.inputs, step.level)
    pass(target, held.finish, held.frame, held.inputs)
  }
  release() {
    for (const image of this.held?.images ?? []) image.destroy()
    this.held = undefined
  }
  destroy() {
    this.release()
    this.strength.destroy()
    this.levels.destroy()
  }
}
