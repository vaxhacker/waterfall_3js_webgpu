// The vertex indices give UVs (0,0), (2,0), (0,2). The diagonal u + v = 2 just
// touches the far corner of the unit square, covering every pixel with one
// triangle. The negative Y scale puts v = 0 at the top.
/** Draw a texture that already exists in the main renderer. Instrument
 * monitors own no frame clock and never map image data back to the CPU. */
const pass = `
@group(0) @binding(0) var picture: texture_2d<f32>;
@group(0) @binding(1) var linear: sampler;
struct Point {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}
@vertex fn vertex(@builtin(vertex_index) i:u32)->Point{
  let uv=vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  let xy=uv*vec2f(2.,-2.)+vec2f(-1.,1.);
  return Point(vec4f(xy,0.,1.),uv);
}
`

interface Comparison {
  reference?: GPUTexture
  params: Float32Array<ArrayBuffer>
}

function connect(device: GPUDevice, canvas: HTMLCanvasElement, label: string, fragment: string, hdr: boolean, bytes: number, clear: boolean) {
  const context = canvas.getContext('webgpu')
  if (!context) throw Error(`${label} needs a WebGPU canvas`)
  const format = hdr ? 'rgba16float' : navigator.gpu.getPreferredCanvasFormat()
  const module = device.createShaderModule({ label, code: pass + fragment })
  const pipeline = device.createRenderPipeline({
    label, layout: 'auto',
    vertex: {module, entryPoint:'vertex'},
    fragment: {module, entryPoint:'fragment',targets:[{format}]},
  })
  // The first texel center is at u = 0.5 / width. A half-texel shift between
  // values 60 and 66 yields 63. At the texture boundary the sampler repeats the
  // edge texel.
  const sampler = device.createSampler({magFilter:'linear', minFilter:'linear'})
  context.configure({ device, format, alphaMode: clear ? 'premultiplied' : 'opaque', ...(hdr ? {toneMapping: {mode:'extended' as const}} : {}) })
  const crop = bytes ? device.createBuffer({
    size: bytes, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  }) : undefined
  return {device, context, pipeline, sampler, crop, hdr}
}

export class InstrumentDisplay {
  private connection?: ReturnType<typeof connect>
  private source?: GPUTexture
  private group?: GPUBindGroup
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly label: string,
    private readonly fragment: string,
    /** The page shows through where the shader leaves no alpha. */
    private readonly clear = false,
  ) {}

  draw(device: GPUDevice, texture: GPUTexture, width: number, height: number, reusable: boolean, view?: Comparison) {
    const {canvas, label} = this
    if (width !== canvas.width) canvas.width = width
    if (height !== canvas.height) canvas.height = height
    const hdr = !!view && texture.format === 'rgba16float'
    if (this.connection?.device !== device || this.connection.hdr !== hdr || !!this.connection.crop !== !!view) {
      this.close()
      this.connection = connect(device, canvas, label, this.fragment, hdr, view?.params.byteLength ?? 0, this.clear)
    }
    const {context, pipeline, sampler, crop} = this.connection
    if (view && crop) device.queue.writeBuffer(crop, 0, view.params)
    let group = this.group
    if (this.source !== texture || !group) {
      group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries:[
          {binding:0, resource:texture.createView()},
          {binding:1, resource:sampler},
          ...(view && crop ? [
            {binding:2, resource:{buffer:crop}},
            ...(view.reference ? [{binding:3, resource:view.reference.createView()}] : []),
          ] : []),
        ]
      })
      // The panorama stays resident. A browser presentation texture expires
      // at the end of the current frame and must never be cached.
      if (reusable) {
        this.group = group
        this.source = texture
      }
    }
    const cmd = device.createCommandEncoder({label})
    const output = cmd.beginRenderPass({
      label,
      colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store'}]
    })
    output.setPipeline(pipeline)
    output.setBindGroup(0,group)
    output.draw(3)
    output.end()
    device.queue.submit([cmd.finish()])
  }

  /** A window that is only covered or folded keeps its last picture, or it
   * would come back empty until the next one is drawn. */
  close(keep = false) {
    this.connection?.crop?.destroy()
    if (!keep) this.connection?.context.unconfigure()
    delete this.connection
    delete this.group
    delete this.source
  }
}
