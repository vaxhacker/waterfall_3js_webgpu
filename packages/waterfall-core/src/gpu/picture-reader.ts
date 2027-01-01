/**
 * Shrinks the finished picture to a mosaic of 64 by 36 colors and brings it
 * back from the graphics card, a few times a second. It feeds Synesthesia and
 * runs only while something there is in use.
 */
import { mosaicHeight, mosaicWidth } from '@waterfallsim/studio/scene/picture-signals'
import shader from './picture-reader.wgsl'

// At 64 RGBA8 pixels a row is exactly 256 bytes, WebGPU's buffer copy alignment.
// PictureSignals.receive assumes tightly packed rows. Any width needing padding must
// also account for it at readback.
const rowBytes = 4 * mosaicWidth
const bytes = rowBytes * mosaicHeight

export class PictureReader {
  private readonly sampler: GPUSampler
  private readonly mosaic: GPUTexture
  private readonly result: GPUBuffer
  private busy = false
  private closed = false

  static async prepare(device: GPUDevice) {
    const module = device.createShaderModule({ label: 'Picture mosaic', code: shader })
    return device.createRenderPipelineAsync({
      label: 'Picture mosaic',
      layout: 'auto',
      vertex: { module, entryPoint: 'vertex' },
      fragment: {
        module,
        entryPoint: 'fragment',
        constants: { mosaicWidth, mosaicHeight },
        targets: [{ format: 'rgba8unorm' }],
      },
    })
  }
  constructor(
    readonly device: GPUDevice,
    private readonly pipeline: GPURenderPipeline,
  ) {
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
    this.mosaic = device.createTexture({
      label: 'Picture mosaic',
      size: [mosaicWidth, mosaicHeight],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    this.result = device.createBuffer({
      label: 'Picture mosaic',
      size: bytes,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
  }

  /** Hands over the mosaic of this picture a few frames later. While one is
   * under way it does nothing. The bytes are only valid during the call. */
  read(picture: GPUTexture, take: (pixels: Uint8Array) => void) {
    if (this.busy || this.closed) return false
    this.busy = true
    const { device, pipeline, result } = this
    const cmd = device.createCommandEncoder({ label: 'Picture mosaic' })
    const pass = cmd.beginRenderPass({
      colorAttachments: [{ view: this.mosaic.createView(), loadOp: 'clear', storeOp: 'store' }],
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: picture.createView() },
          { binding: 1, resource: this.sampler },
        ],
      }),
    )
    pass.draw(3)
    pass.end()
    cmd.copyTextureToBuffer({ texture: this.mosaic }, { buffer: result, bytesPerRow: rowBytes }, [
      mosaicWidth,
      mosaicHeight,
    ])
    device.queue.submit([cmd.finish()])
    void result.mapAsync(GPUMapMode.READ).then(
      () => {
        try {
          if (!this.closed) take(new Uint8Array(result.getMappedRange()))
        } finally {
          if (result.mapState === 'mapped') result.unmap()
          this.busy = false
        }
      },
      // The device went away or the reader closed. A new one starts afresh.
      () => {
        this.busy = false
      },
    )
    return true
  }
  destroy() {
    this.closed = true
    this.mosaic.destroy()
    this.result.destroy()
  }
}
