/**
 * Puts the two finished pictures of an A/B mix together as the TOASTER says.
 * A mix without it never creates any of this.
 */
import { photoWindow, type Exposure } from '@waterfallsim/studio/scene/photo'
import { switcherUniforms, type Switcher } from '@waterfallsim/studio/scene/switcher'
import source from './switcher.wgsl'

type Library = { module: GPUShaderModule; pipelines: Map<GPUTextureFormat, GPURenderPipeline> }
const libraries = new WeakMap<GPUDevice, Library>()
/** Both worlds of a mix come and go. What was compiled stays with the device. */
function library(device: GPUDevice) {
  let known = libraries.get(device)
  if (!known) {
    known = {
      module: device.createShaderModule({ label: 'Video switcher', code: source }),
      pipelines: new Map(),
    }
    libraries.set(device, known)
  }
  return known
}

export class SwitcherPass {
  private readonly uniform: GPUBuffer
  private readonly sampler: GPUSampler
  private inputs?:
    | { one: GPUTexture; two: GPUTexture; format: GPUTextureFormat; group: GPUBindGroup }
    | undefined

  constructor(private readonly device: GPUDevice) {
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    this.uniform = device.createBuffer({
      label: 'Video switcher',
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  private pipeline(format: GPUTextureFormat) {
    const { module, pipelines } = library(this.device)
    let pipeline = pipelines.get(format)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: 'Video switcher',
        layout: 'auto',
        vertex: { module, entryPoint: 'deskVS' },
        fragment: { module, entryPoint: 'deskFS', targets: [{ format }] },
      })
      pipelines.set(format, pipeline)
    }
    return pipeline
  }
  private bind(one: GPUTexture, two: GPUTexture, format: GPUTextureFormat) {
    const { inputs } = this
    if (inputs?.one === one && inputs.two === two && inputs.format === format) return inputs.group
    const group = this.device.createBindGroup({
      layout: this.pipeline(format).getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: one.createView() },
        { binding: 1, resource: two.createView() },
        { binding: 2, resource: this.sampler },
        { binding: 3, resource: { buffer: this.uniform } },
      ],
    })
    this.inputs = { one, two, format, group }
    return group
  }
  draw(
    cmd: GPUCommandEncoder,
    one: GPUTexture,
    two: GPUTexture,
    output: GPUTexture,
    switcher: Switcher,
    progress: number,
    film?: Exposure,
  ) {
    const { width, height } = film?.plan ?? output
    // Desk in switcher.wgsl receives four vec4s for the controls and one for the
    // current photo sample. The wipe uses the whole picture's aspect even when a pass
    // covers only a subset of its pixels.
    const values = [...switcherUniforms(switcher, progress, width / height), ...photoWindow(film)]
    this.device.queue.writeBuffer(this.uniform, 0, new Float32Array(values))
    const group = this.bind(one, two, output.format)
    const pass = cmd.beginRenderPass({
      label: 'Video switcher',
      colorAttachments: [{ view: output.createView(), loadOp: 'clear', storeOp: 'store' }],
    })
    pass.setPipeline(this.pipeline(output.format))
    pass.setBindGroup(0, group)
    pass.draw(3)
    pass.end()
  }
  destroy() {
    this.inputs = undefined
    this.uniform.destroy()
  }
}
