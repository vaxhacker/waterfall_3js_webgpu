import type { OrbResponse } from '../sim/sphere-contacts'
import type { Settings } from '../sim/settings'
import { SuspendedField, sphereFloats, headerLength, sphereStride } from '../sim/suspended'

/** One small instance buffer per active world. The lens image points to the
 * existing bed texture, which is refreshed after the pool pass. */
export class SpherePass {
  private readonly field = new SuspendedField()
  private readonly buffer: GPUBuffer
  private readonly bindings = new WeakMap<GPUTextureView, GPUBindGroup>()
  private group: GPUBindGroup | undefined
  constructor(
    private readonly device: GPUDevice,
    private readonly layout: GPUBindGroupLayout,
  ) {
    this.buffer = device.createBuffer({
      label: 'Suspended liquid lenses',
      size: sphereFloats * Float32Array.BYTES_PER_ELEMENT,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
  }
  prepare(
    s: Settings,
    time: number,
    preview: boolean,
    background: GPUTextureView,
    impacts?: readonly (OrbResponse | undefined)[],
    travel = 0,
  ) {
    const { device, field } = this
    field.update(s, time, preview, impacts, travel)
    device.queue.writeBuffer(this.buffer, 0, field.data, 0, headerLength + field.count * sphereStride)
    this.group = this.bindings.get(background)
    if (!this.group) {
      this.group = device.createBindGroup({
        layout: this.layout,
        entries: [
          { binding: 0, resource: background },
          { binding: 1, resource: { buffer: this.buffer } },
        ],
      })
      this.bindings.set(background, this.group)
    }
    return field.shades
  }
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline) {
    pass.setPipeline(pipeline)
    pass.setBindGroup(1, this.group!)
    pass.draw(6, this.field.count)
  }
  destroy() {
    this.buffer.destroy()
  }
}
