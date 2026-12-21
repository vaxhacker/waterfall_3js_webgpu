import { LocalReflection } from './local-reflection'
import type { Body } from '../sim/dynamics'
import type { OrbResponse } from '../sim/sphere-contacts'
import type { Settings } from '../sim/settings'
import { SuspendedField, sphereFloats, headerLength, sphereStride } from '../sim/suspended'

/** One small instance buffer per active world. The lens image points to the
 * existing bed texture, which is refreshed after the pool pass. */
export class SpherePass {
  readonly field = new SuspendedField()
  flying = 0
  private readonly buffer: GPUBuffer
  private bindings = new WeakMap<GPUTextureView, GPUBindGroup>()
  capture: LocalReflection | undefined
  private group: GPUBindGroup | undefined
  constructor(
    private readonly device: GPUDevice,
    private readonly layout: GPUBindGroupLayout,
    private readonly fallback: GPUTextureView,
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
    phase = 0,
    bodies: readonly Body[] = [],
    dt = 0,
    mask = 0,
    photo?: symbol,
  ) {
    const { device, field } = this
    field.update(s, time, preview, impacts, travel)
    this.flying = field.appendBeads(s, phase, bodies, dt)
    // A reflected glass lens often looks far outside the mirrored frame.
    // All materials share one local capture, including a clear dielectric.
    const enabled = !preview && s.orbLocal > 0
    const resolution = enabled ? (s.quality === 'Ultra' ? 256 : s.quality === 'High' ? 128 : 64) : 0
    if (resolution !== (this.capture?.side ?? 0)) {
      this.capture?.destroy()
      this.capture = resolution ? new LocalReflection(device, resolution) : undefined
      this.bindings = new WeakMap()
    }
    if (this.capture) {
      const origin = this.capture.prepare(s, travel, time, mask, photo).position
      field.data.set([origin.x, origin.y, origin.z, s.orbLocal], 36)
    }
    device.queue.writeBuffer(this.buffer, 0, field.data, 0, headerLength + field.count * sphereStride)
    this.group = this.bindings.get(background)
    if (!this.group) {
      this.group = device.createBindGroup({
        layout: this.layout,
        entries: [
          { binding: 0, resource: background },
          { binding: 1, resource: { buffer: this.buffer } },
          { binding: 2, resource: this.capture?.view ?? this.fallback },
        ],
      })
      this.bindings.set(background, this.group)
    }
    return field.shades
  }
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline) {
    pass.setPipeline(pipeline)
    pass.setBindGroup(1, this.group!)
    const { count, segments, sides, ribbons } = this.field
    if (ribbons) {
      pass.draw(segments * sides * 6, ribbons)
      if (count > ribbons) pass.draw(6, count - ribbons, 0, ribbons)
    } else pass.draw(6, count)
  }
  destroy() {
    this.capture?.destroy()
    this.buffer.destroy()
  }
}
