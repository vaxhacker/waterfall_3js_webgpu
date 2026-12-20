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

function connect(device: GPUDevice, canvas: HTMLCanvasElement, label: string, fragment: string) {
  const context = canvas.getContext('webgpu')
  if (!context) throw Error(`${label} needs a WebGPU canvas`)
  const format = navigator.gpu.getPreferredCanvasFormat()
  const module = device.createShaderModule({ label, code: pass + fragment })
  const pipeline = device.createRenderPipeline({
    label, layout: 'auto',
    vertex: {module, entryPoint:'vertex'},
    fragment: {module, entryPoint:'fragment',targets:[{format}]},
  })
  const sampler = device.createSampler({magFilter:'linear', minFilter:'linear'})
  context.configure({ device, format, alphaMode:'opaque' })
  return {device, context, pipeline, sampler}
}

export class InstrumentDisplay {
  private connection?: ReturnType<typeof connect>
  private source?: GPUTexture
  private group?: GPUBindGroup
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly label: string,
    private readonly fragment: string,
  ) {}

  draw(device: GPUDevice, texture: GPUTexture, width: number, height: number, reusable: boolean) {
    const {canvas, label} = this
    if (width !== canvas.width) canvas.width = width
    if (height !== canvas.height) canvas.height = height
    if (this.connection?.device !== device) {
      this.close()
      this.connection = connect(device, canvas, label, this.fragment)
    }
    const {context, pipeline, sampler} = this.connection
    let group = this.group
    if (this.source !== texture || !group) {
      group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries:[
          {binding:0, resource:texture.createView()},
          {binding:1, resource:sampler},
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

  close() {
    this.connection?.context.unconfigure()
    delete this.connection
    delete this.group
    delete this.source
  }
}
