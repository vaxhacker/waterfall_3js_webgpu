import { sceneSize } from '@waterfallsim/studio/scene/scene-size'
import type { DeviceLimits } from '@waterfallsim/studio/scene/device-budget'
import type { RenderTimer } from '@waterfallsim/studio/graphics/timer'
import source from './reconstruction.wgsl'

export interface DisplayPass {
  readonly image: GPUTexture
  encode(command: GPUCommandEncoder, timer?: RenderTimer): void
}

/** The active and incoming worlds share one reconstruction pass after
 * compositing. It has no scene history, so cuts and scrubs need no reset. */
export class SpatialDisplay {
  private readonly module: GPUShaderModule
  private readonly shapes = new Map<GPUTextureFormat, GPURenderPipeline>()
  private readonly uniform: GPUBuffer
  private readonly data = new Float32Array(4)
  private buffer?: { image: GPUTexture; group: GPUBindGroup; pipeline: GPURenderPipeline } | undefined

  constructor(private readonly device: GPUDevice) {
    this.module = device.createShaderModule({ label: 'Spatial reconstruction', code: source })
    this.uniform = device.createBuffer({
      label: 'Reconstruction ratio and strength',
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  private forFormat(format: GPUTextureFormat) {
    let pipeline = this.shapes.get(format)
    if (!pipeline) {
      pipeline = this.device.createRenderPipeline({
        label: 'Edge reconstruction',
        layout: 'auto',
        vertex: { module: this.module, entryPoint: 'spatialVS' },
        fragment: { module: this.module, entryPoint: 'spatialFS', targets: [{ format }] },
      })
      this.shapes.set(format, pipeline)
    }
    return pipeline
  }
  private target(width: number, height: number, format: GPUTextureFormat) {
    const buffer = this.buffer
    if (
      buffer &&
      buffer.image.width === width &&
      buffer.image.height === height &&
      buffer.image.format === format
    )
      return buffer
    this.clear()
    const pipeline = this.forFormat(format)
    const image = this.device.createTexture({
      label: 'Internal scene',
      size: [width, height],
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    const group = this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: image.createView() },
        { binding: 1, resource: { buffer: this.uniform } },
      ],
    })
    this.buffer = { image, group, pipeline }
    return this.buffer
  }
  get size() {
    return this.buffer?.image
  }
  prepare(
    output: GPUTexture,
    limits: Pick<DeviceLimits, 'renderScale' | 'sharpness'>,
    previewEdge?: number,
  ): DisplayPass | undefined {
    const size = sceneSize(output.width, output.height, limits.renderScale)
    // Limit only the scene passes. Keep the presentation texture and the
    // editor monitor at their original sizes throughout a drag.
    const scale = previewEdge ? Math.min(1, previewEdge / Math.max(size.width, size.height)) : 1
    const width = Math.max(1, Math.round(size.width * scale))
    const height = Math.max(1, Math.round(size.height * scale))
    if (width === output.width && height === output.height) {
      this.clear()
      return
    }
    const { image, group, pipeline } = this.target(width, height, output.format)
    // At 67% of 3840 × 2160 the source is 2573 × 1447. Using .67 on both axes
    // would miss the far edge by .2 pixels in opposite directions. Compare the
    // actual ratios at the precision of the Float32 upload to avoid writing them
    // every frame.
    const ratioX = width / output.width,
      ratioY = height / output.height,
      gain = limits.sharpness / 100,
      preview = previewEdge ? 1 : 0
    if (
      this.data[0] !== Math.fround(ratioX) ||
      this.data[1] !== Math.fround(ratioY) ||
      this.data[2] !== Math.fround(gain) ||
      this.data[3] !== preview
    ) {
      this.data.set([ratioX, ratioY, gain, preview])
      this.device.queue.writeBuffer(this.uniform, 0, this.data)
    }
    return {
      image,
      encode(command, timer) {
        const pass = command.beginRenderPass({
          label: 'Reconstruct display edges',
          ...timer?.end(),
          colorAttachments: [{ view: output.createView(), loadOp: 'clear', storeOp: 'store' }],
        })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.draw(3)
        pass.end()
      },
    }
  }
  clear() {
    this.buffer?.image.destroy()
    this.buffer = undefined
  }
  destroy() {
    this.clear()
    this.uniform.destroy()
    this.shapes.clear()
  }
}
