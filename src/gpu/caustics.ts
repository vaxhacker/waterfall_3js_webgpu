import { gridFormat } from '@waterfallsim/studio/graphics/render-assets'
import { type BindingContext, cameraEntries } from '@waterfallsim/studio/graphics/scene-bindings'
import type { RenderTimer } from '@waterfallsim/studio/graphics/timer'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'

/** Two sunlight texels per wave cell, also used to scale the optical filter. */
export function sunlightSide(n: number) {
  return 2 * n
}

interface Surface {
  waves: GPUBuffer
  contact: GPUBuffer
  scene: GPUBindGroup
  indices: GPUBuffer
  disperse: boolean
  timer: RenderTimer | undefined
}

// The wave grid alternates GPU buffers. The floor can change independently
// when a scene switches between dry and flooded banks.
function groupsFor(make: (buffer: GPUBuffer) => GPUBindGroup) {
  const cache = new WeakMap<GPUBuffer, GPUBindGroup>()
  return (buffer: GPUBuffer) => {
    let group = cache.get(buffer)
    if (!group) {
      group = make(buffer)
      cache.set(buffer, group)
    }
    return group
  }
}

/** One ray per grid corner. The first pass computes the refracting
 * surface, the second projects it into the sunlight map read by the pool. */
export class Caustics {
  readonly field: GPUBuffer
  readonly map: GPUTexture
  private readonly rays: GPUBindGroup
  private readonly camera: ReturnType<typeof groupsFor>
  private readonly grid: ReturnType<typeof groupsFor>

  constructor(
    private readonly context: BindingContext,
    readonly n: number,
  ) {
    const { device, p, bed } = context
    const field = device.createBuffer({
      label: 'Refracting surface',
      size: (n + 1) ** 2 * 16,
      usage: GPUBufferUsage.STORAGE,
    })
    try {
      const pipeline = p.rayGrid
      this.camera = groupsFor(contact =>
        device.createBindGroup({
          label: 'Sunlight camera and floor',
          layout: pipeline.getBindGroupLayout(0),
          entries: [...cameraEntries(context, 0), { binding: 13, resource: { buffer: contact } }],
        }),
      )
      this.grid = groupsFor(waves =>
        device.createBindGroup({
          label: 'Waves and refracted rays',
          layout: pipeline.getBindGroupLayout(1),
          entries: [
            { binding: 0, resource: { buffer: waves } },
            { binding: 10, resource: { buffer: field } },
          ],
        }),
      )
      this.rays = device.createBindGroup({
        label: 'Sunlight rays and pool bed',
        layout: p.rays,
        entries: [
          { binding: 0, resource: { buffer: field } },
          { binding: 5, resource: { buffer: bed } },
        ],
      })
      const side = sunlightSide(n)
      this.map = device.createTexture({
        label: 'Refracted sunlight',
        size: [side, side],
        format: FLOAT,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    } catch (error) {
      field.destroy()
      throw error
    }
    this.field = field
  }

  encode(cmd: GPUCommandEncoder, { waves, contact, scene, indices, disperse, timer }: Surface) {
    const { p, view } = this.context
    const prepare = cmd.beginComputePass({ label: 'Refracting surface', ...timer?.pass('Wave normals') })
    prepare.setPipeline(p.rayGrid)
    prepare.setBindGroup(0, this.camera(contact))
    prepare.setBindGroup(1, this.grid(waves))
    prepare.dispatchWorkgroups(Math.ceil((this.n + 1) ** 2 / 64))
    prepare.end()

    const beam = cmd.beginRenderPass({
      label: 'Sun ray footprints',
      ...timer?.pass('Caustics'),
      colorAttachments: [
        { view: view(this.map), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] },
      ],
    })
    beam.setPipeline(p.rayLight)
    beam.setBindGroup(0, scene)
    beam.setBindGroup(1, this.rays)
    beam.setIndexBuffer(indices, gridFormat(this.n))
    beam.drawIndexed(this.n * this.n * 6, disperse ? 3 : 1)
    beam.end()
  }

  destroy() {
    this.map.destroy()
    this.field.destroy()
  }
}
