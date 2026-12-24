import source from './relief.wgsl'
import { FLOAT } from './vertex-layouts'

const LEVELS = 6

/** Each amount is 1 at the top of its slider. Bloom scales the reach. */
export interface ReliefAmounts { contact: number; local: number; reach: number }

/** Contact shade, local contrast and far glow on the finished scene, before the print.
 * A scene that leaves all three at zero never creates any of this. */
export class Relief {
  private readonly module: GPUShaderModule
  private readonly sampler: GPUSampler
  private readonly strength: GPUBuffer
  private readonly pipelines = new Map<string, GPURenderPipeline>()
  private held?: ReturnType<Relief['build']> | undefined

  constructor(private readonly device: GPUDevice, private readonly frame: GPUBuffer) {
    this.module = device.createShaderModule({ label: 'Relief', code: source })
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    this.strength = device.createBuffer({
      label: 'Relief amounts', size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  private pipeline(entryPoint: string, format: GPUTextureFormat = FLOAT) {
    let pipeline = this.pipelines.get(entryPoint)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: entryPoint,
        layout: 'auto',
        vertex: { module: this.module, entryPoint: 'reliefVS' },
        fragment: { module: this.module, entryPoint, targets: [{ format }] },
      })
      this.pipelines.set(entryPoint, pipeline)
    }
    return pipeline
  }
  private build(color: GPUTexture, depth: GPUTexture, creases: boolean, chain: boolean) {
    const { device } = this
    const image = (label: string, divisor: number) => device.createTexture({
      label,
      size: [Math.max(1, Math.ceil(color.width / divisor)), Math.max(1, Math.ceil(color.height / divisor))],
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    // The last pass binds every input. One pixel stands in for an unused one.
    const unused = color.width + color.height
    const down = Array.from({ length: LEVELS }, (_, i) => image('Glow gather', chain ? 2 << i : unused))
    const up = Array.from({ length: LEVELS - 1 }, (_, i) => image('Glow spread', chain ? 2 << i : unused))
    const contact = image('Contact shade', creases ? 2 : unused)
    const group = (pipeline: GPURenderPipeline, index: number, entries: [number, GPUBindingResource][]) =>
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(index),
        entries: entries.map(([binding, resource]) => ({ binding, resource })),
      })
    const gather = this.pipeline('gatherFS'), spread = this.pipeline('spreadFS')
    const shade = this.pipeline('contactFS'), finish = this.pipeline('reliefFS')
    const sampler: [number, GPUBindingResource] = [1, this.sampler]
    const lens: [number, GPUBindingResource] = [0, { buffer: this.frame }]
    const steps = [
      ...!chain ? [] : [...down.map((target, i) => ({
        target, pipeline: gather, level: i, frame: group(gather, 0, [sampler]),
        inputs: group(gather, 1, [[0, (down[i - 1] ?? color).createView()]]),
      })),
      ...up.map((_, k) => {
        const i = up.length - 1 - k
        return {
          target: up[i]!, pipeline: spread, level: i, frame: group(spread, 0, [sampler]),
          inputs: group(spread, 1, [[0, (up[i + 1] ?? down[i + 1]!).createView()], [1, down[i]!.createView()]]),
        }
      })],
      ...!creases ? [] : [{
        target: contact, pipeline: shade, level: 0, frame: group(shade, 0, [lens]),
        inputs: group(shade, 1, [[2, depth.createView()]]),
      }],
    ]
    return {
      color, depth, creases, chain, steps, images: [...down, ...up, contact], finish,
      frame: group(finish, 0, [lens, sampler, [2, { buffer: this.strength }]]),
      inputs: group(finish, 1, [
        [0, color.createView()], [2, depth.createView()], [3, up[0]!.createView()], [4, contact.createView()],
      ]),
    }
  }
  /** Draw the scene in `color` with more depth into `target`. */
  draw(cmd: GPUCommandEncoder, color: GPUTexture, depth: GPUTexture, target: GPUTexture, amounts: ReliefAmounts) {
    const { contact, local, reach } = amounts
    // Keep an image once it is made. A slider that swings through zero
    // must not allocate it again on every pass.
    const creases = contact > 0 || !!this.held?.creases
    const chain = local > 0 || reach > 0 || !!this.held?.chain
    if (this.held?.color !== color || this.held.depth !== depth || this.held.creases !== creases || this.held.chain !== chain) {
      this.release()
      this.held = this.build(color, depth, creases, chain)
    }
    const held = this.held
    this.device.queue.writeBuffer(this.strength, 0, new Float32Array([contact, local, reach, 0]))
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
