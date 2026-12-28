// The vertex indices give UVs (0,0), (2,0), (0,2). The diagonal u + v = 2 just
// touches the far corner of the unit square, covering every pixel with one
// triangle. The negative Y scale puts v = 0 at the top.
import pass from './monitors/display.wgsl'

interface Comparison {
  reference?: GPUTexture
  params: Float32Array<ArrayBuffer>
}

interface DisplayOptions {
  /** Let the page show through where the shader leaves no alpha. */
  transparent?: boolean
  entryPoint?: string
  constants?: Record<string, number>
}

interface Connection {
  device: GPUDevice
  context: GPUCanvasContext
  hdr: boolean
  bytes: number
  pipeline: GPURenderPipeline
  sampler: GPUSampler
  crop?: GPUBuffer
}

interface Binding {
  source: GPUTexture
  reference: GPUTexture | undefined
  group: GPUBindGroup
}

/** Draw an existing texture. The instrument owns no clock and never maps
 * image data back to the CPU. All instruments share the full-screen triangle. */
export class InstrumentDisplay {
  private connection?: Connection
  private binding?: Binding

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly label: string,
    private readonly fragment: string,
    private readonly options: DisplayOptions = {},
  ) {}

  descriptor(device: GPUDevice, format: GPUTextureFormat): GPURenderPipelineDescriptor {
    const { label, fragment } = this
    const { entryPoint = 'fragment', constants = {} } = this.options
    const module = device.createShaderModule({ label, code: pass + fragment })
    return {
      label,
      layout: 'auto',
      vertex: { module, entryPoint: 'vertex' },
      fragment: { module, entryPoint, constants, targets: [{ format }] },
    }
  }

  private connect(device: GPUDevice, hdr: boolean, bytes: number): Connection {
    const { canvas, label } = this
    const { transparent } = this.options
    const context = canvas.getContext('webgpu')
    if (!context) throw Error(`${label} needs a WebGPU canvas`)
    const format = hdr ? 'rgba16float' : navigator.gpu.getPreferredCanvasFormat()
    const pipeline = device.createRenderPipeline(this.descriptor(device, format))
    // The first texel center is at u = 0.5 / width. A half-texel shift between
    // values 60 and 66 yields 63. At the texture boundary the sampler repeats the
    // edge texel.
    const sampler = device.createSampler({ label, magFilter: 'linear', minFilter: 'linear' })
    context.configure({
      device,
      format,
      alphaMode: transparent ? 'premultiplied' : 'opaque',
      ...(hdr ? { toneMapping: { mode: 'extended' as const } } : {}),
    })
    const connection: Connection = { device, context, pipeline, sampler, hdr, bytes }
    if (bytes) {
      connection.crop = device.createBuffer({
        label: `${label} crop`,
        size: bytes,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      })
    }
    return connection
  }

  private bind(connection: Connection, source: GPUTexture, reusable: boolean, reference?: GPUTexture) {
    if (reusable && this.binding?.source === source && this.binding.reference === reference)
      return this.binding.group

    const { device, pipeline, sampler, crop } = connection
    const entries: GPUBindGroupEntry[] = [
      { binding: 0, resource: source.createView() },
      { binding: 1, resource: sampler },
    ]
    if (crop) entries.push({ binding: 2, resource: { buffer: crop } })
    if (reference) entries.push({ binding: 3, resource: reference.createView() })
    const group = device.createBindGroup({
      label: this.label,
      layout: pipeline.getBindGroupLayout(0),
      entries,
    })
    // A presentation texture expires at the end of the current frame.
    if (reusable) this.binding = { source, reference, group }
    else delete this.binding
    return group
  }

  draw(
    device: GPUDevice,
    texture: GPUTexture,
    width: number,
    height: number,
    reusable: boolean,
    view?: Comparison,
  ) {
    const { canvas, label } = this
    if (width !== canvas.width) canvas.width = width
    if (height !== canvas.height) canvas.height = height
    const hdr = !!view && texture.format === 'rgba16float'
    const bytes = view?.params.byteLength ?? 0
    if (
      this.connection?.device !== device ||
      this.connection.hdr !== hdr ||
      this.connection.bytes !== bytes
    ) {
      this.close()
      this.connection = this.connect(device, hdr, bytes)
    }
    const { context, pipeline, crop } = this.connection
    if (view && crop) device.queue.writeBuffer(crop, 0, view.params)
    const group = this.bind(this.connection, texture, reusable, view?.reference)
    const cmd = device.createCommandEncoder({ label })
    const output = cmd.beginRenderPass({
      label,
      colorAttachments: [
        { view: context.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' },
      ],
    })
    output.setPipeline(pipeline)
    output.setBindGroup(0, group)
    output.draw(3)
    output.end()
    device.queue.submit([cmd.finish()])
  }

  /** A covered window keeps its last picture until it can draw again. */
  close(keep = false) {
    this.connection?.crop?.destroy()
    if (!keep) this.connection?.context.unconfigure()
    delete this.connection
    delete this.binding
  }
}
