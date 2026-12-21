// Optional coverage proxy for gallery-native. Replay the main bank draws
// into an additive counter with the real rockVS, same depth test, geometry,
// placements and camera. The cost run is outside the timed frames.
import assert from 'node:assert/strict'

export function bankCounter(device) {
  const shader = device.createShaderModule.bind(device)
  const pipeline = device.createRenderPipeline.bind(device)
  let source, descriptor
  device.createShaderModule = (spec) => {
    if (spec.code.includes('fn rockVS(')) source = spec
    return shader(spec)
  }
  device.createRenderPipeline = (spec) => {
    if (spec.fragment?.entryPoint === 'rockFS') descriptor ??= spec
    return pipeline(spec)
  }
  let counter
  return async (renderer, s) => {
    if (!counter) {
      device.createShaderModule = shader
      device.createRenderPipeline = pipeline
      assert.ok(source && descriptor)
      // One red unit per visible material sample, green for a depth fill.
      const module = shader({ code: `${source.code}
        @fragment fn bankCounter(v:Varyings) -> @location(0) vec4f {
          let depth = bankDepthOnly != 0u;
          return vec4f(select(1.,0.,depth),select(0.,1.,depth),0.,0.) / 255.;
        }` })
      const add = { operation: 'add', srcFactor: 'one', dstFactor: 'one' }
      counter = pipeline({
        ...descriptor, label: 'Bank coverage',
        fragment: { module, entryPoint: 'bankCounter', targets: [
          { format: 'rgba8unorm', blend: { color: add, alpha: add } },
        ] },
      })
    }
    const { width, height, grid, images, bindings, counts } = renderer
    const image = device.createTexture({
      size: [width, height], format: 'rgba8unorm',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    const bytesPerRow = Math.ceil(width / 64) * 256
    const buffer = device.createBuffer({
      size: bytesPerRow * height,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    const { depthGaps, hidden } = renderer.banks[0]
    const branches = s.foliage && renderer.terrain.branches?.length ? renderer.branches : undefined
    const count = counts[s.foliage ? (s.hemp > 0 ? 2 : 1) : 0] - (branches?.hidden ?? 0)
    const density = Math.fround(s.hemp / 100)
    const draw = async (fill) => {
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginRenderPass({
        colorAttachments: [{ view: image.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
        depthStencilAttachment: {
          view: images.depth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard',
        },
      })
      pass.setBindGroup(0, bindings.forGrid(grid.current).globals[0])
      pass.setVertexBuffer(0, renderer.stone)
      if (fill) renderer.drawBanks(pass, counts[0], density, true, () => counter, depthGaps)
      renderer.drawBanks(pass, count, density, false, () => counter, depthGaps && hidden)
      pass.end()
      cmd.copyTextureToBuffer({ texture: image }, { buffer, bytesPerRow }, [width, height])
      device.queue.submit([cmd.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      const bytes = new Uint8Array(buffer.getMappedRange())
      let material = 0, depth = 0, saturated = 0
      for (let y = 0; y < height; y++) {
        for (let i = y * bytesPerRow; i < y * bytesPerRow + width * 4; i += 4) {
          material += bytes[i]
          depth += bytes[i + 1]
          if (bytes[i] === 255 || bytes[i + 1] === 255) saturated++
        }
      }
      buffer.unmap()
      return { material, depth, saturated }
    }
    try {
      return { single: await draw(false), primed: await draw(true) }
    } finally {
      buffer.destroy()
      image.destroy()
    }
  }
}
