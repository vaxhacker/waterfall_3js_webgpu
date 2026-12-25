/** Fade the final program texture, including any reconstruction. A canvas
 * cover would leave a recording, a monitor or a live stream unchanged. */
const libraries = new WeakMap<GPUDevice, Map<GPUTextureFormat, GPURenderPipeline>>()

function fadePipeline(device: GPUDevice, format: GPUTextureFormat) {
  let library = libraries.get(device)
  if (!library) {
    library = new Map()
    libraries.set(device, library)
  }
  let pipeline = library.get(format)
  if (!pipeline) {
    const module = device.createShaderModule({
      label: 'Program fade',
      code: `
        struct Cover {
          @builtin(position) position: vec4f,
          @location(0) @interpolate(flat) alpha: f32,
        }
        @vertex fn cover(@builtin(vertex_index) id:u32,@builtin(instance_index) opacity:u32)->Cover {
          return Cover(vec4f(f32((id<<1u)&2u)*2.-1., f32(id&2u)*2.-1., 0., 1.), f32(opacity)/65535.);
        }
        @fragment fn black(frag:Cover)->@location(0) vec4f { return vec4f(0.,0.,0.,frag.alpha); }
      `,
    })
    pipeline = device.createRenderPipeline({
      label: 'Program fade', layout: 'auto',
      vertex: { module, entryPoint: 'cover' },
      fragment: { module, entryPoint: 'black', targets: [{ format, blend: {
        color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
        alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
      } }] },
    })
    library.set(format, pipeline)
  }
  return pipeline
}

/** No textures or uniform buffers. At full black a clear is sufficient. */
export function shadeProgram(device: GPUDevice, cmd: GPUCommandEncoder, target: GPUTexture, opacity: number) {
  if (!(opacity > 0)) return
  const solid = opacity >= 1
  const pass = cmd.beginRenderPass({
    label: 'Fade program to black',
    colorAttachments: [{ view: target.createView(), loadOp: solid ? 'clear' : 'load',
      clearValue: [0, 0, 0, 1], storeOp: 'store' }],
  })
  if (!solid) {
    pass.setPipeline(fadePipeline(device, target.format))
    // A single instance carries a fixed-point opacity in the command. Each
    // submission is independent. A blend constant instead of fragment alpha
    // can tint entire tiles on software Vulkan with an 8-bit color target.
    pass.draw(3, 1, 0, Math.round(65535 * opacity))
  }
  pass.end()
}
