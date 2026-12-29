import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { FLOAT, DEPTH } from '@waterfallsim/studio/graphics/vertex-layouts'
import source from './light-writer.wgsl'

// A separate, depth-tested additive pass. The ribbon follows a closed
// Catmull-Rom spline. The nozzle and sparks are camera-facing quads.
export class LightWriter {
  private readonly pipeline: GPURenderPipeline
  private readonly uniform: GPUBuffer
  private readonly group: GPUBindGroup

  constructor(private readonly device: GPUDevice) {
    const module = device.createShaderModule({ label: 'Lightwriter', code: source })
    this.pipeline = device.createRenderPipeline({
      label: 'Lightwriter',
      layout: 'auto',
      vertex: { module, entryPoint: 'draw' },
      fragment: {
        module,
        entryPoint: 'glow',
        targets: [
          {
            format: FLOAT,
            blend: {
              color: { srcFactor: 'one', dstFactor: 'one' },
              alpha: { srcFactor: 'zero', dstFactor: 'one' },
            },
          },
        ],
      },
      depthStencil: { format: DEPTH, depthCompare: 'less-equal', depthWriteEnabled: false },
    })
    this.uniform = device.createBuffer({
      label: 'Lightwriter',
      size: 288,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
    this.group = device.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: this.uniform } }],
    })
  }

  draw(
    cmd: GPUCommandEncoder,
    image: GPUTexture,
    depth: GPUTexture,
    rig: CameraRig,
    s: Settings,
    time: number,
  ) {
    const axes = rig.camera.matrixWorld.elements
    const data = new Float32Array([
      ...rig.vp.elements,
      ...rig.camera.position.toArray(),
      time,
      ...axes.slice(0, 8),
      s.penLight,
      s.penHue / 360,
      s.penWidth,
      s.penTail / 100,
      (s.penPhase + s.penRate * time) % 1,
      s.penRate,
      s.penLift,
      s.emitCurl,
      s.emitX,
      s.emitY,
      s.emitZ,
      s.emitSize,
      Math.round(s.emitShape),
      s.emitInner / 100,
      s.emitHue / 360,
      s.emitLife,
      s.emitSpeed,
      s.emitCone,
      s.emitGravity,
      s.emitPull,
      ...([1, 2, 3, 4, 5, 6] as const).flatMap(n => [s[`penX${n}`], s[`penY${n}`], s[`penZ${n}`], 0]),
    ])
    this.device.queue.writeBuffer(this.uniform, 0, data)
    const pass = cmd.beginRenderPass({
      label: 'Lightwriter and particle emitter',
      colorAttachments: [{ view: image.createView(), loadOp: 'load', storeOp: 'store' }],
      depthStencilAttachment: { view: depth.createView(), depthReadOnly: true },
    })
    pass.setPipeline(this.pipeline)
    pass.setBindGroup(0, this.group)
    if (s.penLight) pass.draw(6, 240 + Math.round(s.penSparks * 8))
    if (s.emitCount) pass.draw(6, Math.round(s.emitCount), 0, 1040)
    pass.end()
  }
  destroy() {
    this.uniform.destroy()
  }
}
