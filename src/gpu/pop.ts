import source from './pop.wgsl'
import { FLOAT } from './vertex-layouts'

const LEVELS = 6

/** Contact shade, glow and local contrast on the finished scene, before the print.
 * A scene that leaves Pop at zero never creates any of this. */
export class Pop {
  private readonly module: GPUShaderModule
  private readonly sampler: GPUSampler
  private readonly strength: GPUBuffer
  private readonly pipelines = new Map<string, GPURenderPipeline>()
  private held?: ReturnType<Pop['build']> | undefined

  constructor(private readonly device: GPUDevice, private readonly frame: GPUBuffer) {
    this.module = device.createShaderModule({ label: 'Pop', code: source })
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    this.strength = device.createBuffer({
      label: 'Pop strength', size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  private pipeline(entryPoint: string, format: GPUTextureFormat = FLOAT) {
    let pipeline = this.pipelines.get(entryPoint)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: entryPoint,
        layout: 'auto',
        vertex: { module: this.module, entryPoint: 'popVS' },
        fragment: { module: this.module, entryPoint, targets: [{ format }] },
      })
      this.pipelines.set(entryPoint, pipeline)
    }
    return pipeline
  }
  private build(color: GPUTexture, depth: GPUTexture) {
    const { device } = this
    const image = (label: string, divisor: number) => device.createTexture({
      label,
      size: [Math.max(1, Math.ceil(color.width / divisor)), Math.max(1, Math.ceil(color.height / divisor))],
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    const down = Array.from({ length: LEVELS }, (_, i) => image('Pop gather', 2 << i))
    const up = Array.from({ length: LEVELS - 1 }, (_, i) => image('Pop spread', 2 << i))
    const contact = image('Contact shade', 2)
    const group = (pipeline: GPURenderPipeline, index: number, entries: [number, GPUBindingResource][]) =>
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(index),
        entries: entries.map(([binding, resource]) => ({ binding, resource })),
      })
    const gather = this.pipeline('gatherFS'), spread = this.pipeline('spreadFS')
    const shade = this.pipeline('contactFS'), finish = this.pipeline('popFS')
    const sampler: [number, GPUBindingResource] = [1, this.sampler]
    const lens: [number, GPUBindingResource] = [0, { buffer: this.frame }]
    const steps = [
      ...down.map((target, i) => ({
        target, pipeline: gather, level: i, frame: group(gather, 0, [sampler]),
        inputs: group(gather, 1, [[0, (down[i - 1] ?? color).createView()]]),
      })),
      ...up.map((_, k) => {
        const i = up.length - 1 - k
        return {
          target: up[i]!, pipeline: spread, level: i, frame: group(spread, 0, [sampler]),
          inputs: group(spread, 1, [[0, (up[i + 1] ?? down[i + 1]!).createView()], [1, down[i]!.createView()]]),
        }
      }),
      {
        target: contact, pipeline: shade, level: 0, frame: group(shade, 0, [lens]),
        inputs: group(shade, 1, [[2, depth.createView()]]),
      },
    ]
    return {
      color, depth, steps, images: [...down, ...up, contact], finish,
      frame: group(finish, 0, [lens, sampler, [2, { buffer: this.strength }]]),
      inputs: group(finish, 1, [
        [0, color.createView()], [2, depth.createView()], [3, up[0]!.createView()], [4, contact.createView()],
      ]),
    }
  }
  /** Draw the scene in `color` with more depth into `target`. */
  draw(cmd: GPUCommandEncoder, color: GPUTexture, depth: GPUTexture, target: GPUTexture, amount: number) {
    if (this.held?.color !== color || this.held.depth !== depth) {
      this.release()
      this.held = this.build(color, depth)
    }
    const held = this.held
    this.device.queue.writeBuffer(this.strength, 0, new Float32Array([amount, 0, 0, 0]))
    const pass = (view: GPUTexture, pipeline: GPURenderPipeline, frame: GPUBindGroup, inputs: GPUBindGroup, level = 0) => {
      const p = cmd.beginRenderPass({
        label: pipeline.label,
        colorAttachments: [{ view: view.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
      })
      p.setPipeline(pipeline)
      p.setBindGroup(0, frame)
      p.setBindGroup(1, inputs)
      p.draw(3, 1, 0, level)
      p.end()
    }
    for (const step of held.steps) pass(step.target, step.pipeline, step.frame, step.inputs, step.level)
    pass(target, held.finish, held.frame, held.inputs)
  }
  release() {
    for (const image of this.held?.images ?? []) image.destroy()
    this.held = undefined
  }
  destroy() {
    this.release()
    this.strength.destroy()
  }
}
