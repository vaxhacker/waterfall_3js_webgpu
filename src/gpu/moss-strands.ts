import { MeshSurvey, type Support } from '@waterfallsim/studio/graphics/mesh-survey'
import {
  crowdBytes,
  groupSize,
  itemBytes,
  items,
  orderBytes,
  picking,
  type StrandPlan,
  siteBytes,
  sites,
  stepBytes,
  strandLists,
  strandStarts,
  tallyBytes,
  trianglesPerBatch,
} from '@waterfallsim/studio/graphics/moss-plan'
import { ResourceGroup } from '@waterfallsim/studio/graphics/resources'

interface View {
  items: GPUBuffer
  order: GPUBuffer
  pick: (slide: GPUBuffer) => GPUBindGroup
  draw: readonly GPUBindGroup[]
}

function batches(meshes: readonly Support[]) {
  const result: Support[] = []
  for (const mesh of meshes) {
    if (mesh.triangles <= trianglesPerBatch) {
      result.push(mesh)
      continue
    }
    for (let firstTriangle = 0; firstTriangle < mesh.triangles; firstTriangle += trianglesPerBatch) {
      const triangles = Math.min(mesh.triangles - firstTriangle, trianglesPerBatch)
      result.push({ ...mesh, firstTriangle, triangles })
    }
  }
  return result
}

/** Hanging moss, stalks and cups of one scene. */
export class MossStrands {
  private readonly sites: GPUBuffer
  private readonly tally: GPUBuffer
  /** What a view found at each place, and how it fits the lists. */
  private readonly marks: GPUBuffer
  private readonly crowd: GPUBuffer
  private readonly views: readonly View[]
  private readonly unused: GPUBuffer
  /** Draws of nothing, copied over the counts before each choice. */
  private readonly empty: GPUBuffer
  private readonly surveyData = new MeshSurvey()
  private readonly buffers = new ResourceGroup()
  /** What picks for each view. It reads the rock of a slide, if there is one. */
  private picks: readonly GPUBindGroup[] = []
  private slide: GPUBuffer
  constructor(
    private readonly device: GPUDevice,
    private readonly plan: StrandPlan,
    drawing: GPUBindGroupLayout,
    looks: readonly GPUBuffer[],
    tiles: GPUTextureView,
  ) {
    try {
      const { STORAGE, COPY_DST, INDIRECT } = GPUBufferUsage
      const make = (label: string, size: number, usage = 0) =>
        this.buffers.add(device.createBuffer({ label, size, usage: STORAGE | usage }))
      this.sites = make('Moss places', sites * siteBytes)
      this.tally = make('Moss places found', tallyBytes, COPY_DST)
      this.marks = make('Moss marks', sites * 4)
      this.crowd = make('Moss crowd', crowdBytes, COPY_DST)
      this.unused = make('No shared corners', 16)
      this.empty = this.buffers.add(
        device.createBuffer({
          label: 'No moss drawn',
          size: orderBytes,
          usage: GPUBufferUsage.COPY_SRC,
          mappedAtCreation: true,
        }),
      )
      new Uint32Array(this.empty.getMappedRange()).set(
        strandLists.flatMap(({ corners }) => [corners, 0, 0, 0]),
      )
      this.empty.unmap()
      this.views = looks.map(look => {
        const lists = make('Moss strands', items * itemBytes),
          order = make('Moss draws', orderBytes, COPY_DST | INDIRECT)
        const draw = strandLists.map(({ room }, i) =>
          device.createBindGroup({
            layout: drawing,
            entries: [
              { binding: 0, resource: { buffer: look } },
              { binding: 1, resource: tiles },
              {
                binding: 2,
                resource: { buffer: lists, offset: strandStarts[i]! * itemBytes, size: room * itemBytes },
              },
            ],
          }),
        )
        return {
          items: lists,
          order,
          draw,
          pick: slide =>
            device.createBindGroup({
              layout: plan.pick,
              entries: [look, this.sites, this.tally, lists, order, this.marks, this.crowd, slide].map(
                (buffer, i) => ({ binding: i && i + 4, resource: { buffer } }),
              ),
            }),
        }
      })
      this.slide = this.unused
      this.picks = this.views.map(({ pick }) => pick(this.slide))
    } catch (error) {
      this.buffers.destroy()
      throw error
    }
  }
  /** Search the stone again when it is no longer the one of `key`. */
  survey(cmd: GPUCommandEncoder, key: string, supports: () => readonly Support[], scene: GPUBindGroup) {
    this.surveyData.record(
      this.device,
      key,
      'moss',
      () => batches(supports()),
      records => {
        const slide = records.find(({ mesh }) => mesh.slide)?.mesh.vertices ?? this.unused
        const picks = slide === this.slide ? this.picks : this.views.map(({ pick }) => pick(slide))
        const stones = records.map(({ mesh, uniform }) => {
          const group = this.device.createBindGroup({
            layout: this.plan.survey,
            entries: [
              { binding: 2, resource: uniform },
              { binding: 3, resource: { buffer: mesh.vertices } },
              { binding: 4, resource: { buffer: mesh.indices?.buffer ?? this.unused } },
              { binding: 5, resource: { buffer: this.sites } },
              { binding: 6, resource: { buffer: this.tally } },
              { binding: 9, resource: { buffer: this.marks } },
              { binding: 10, resource: { buffer: this.crowd } },
            ],
          })
          return { group, groups: Math.ceil(mesh.triangles / groupSize) }
        })
        cmd.clearBuffer(this.tally)
        const pass = cmd.beginComputePass({ label: 'Moss survey' })
        pass.setBindGroup(0, scene)
        // Measure the whole surface so the sampling fraction is independent
        // of batch boundaries. Selection then appends each batch in mesh order.
        pass.setPipeline(this.plan.step('mossMeasure'))
        for (const { group, groups } of stones) {
          pass.setBindGroup(1, group)
          pass.dispatchWorkgroups(groups)
        }
        for (const { group, groups } of stones) {
          pass.setBindGroup(1, group)
          pass.setPipeline(this.plan.step('mossSelect'))
          pass.dispatchWorkgroups(groups)
          pass.setPipeline(this.plan.step('mossOffsets'))
          pass.dispatchWorkgroups(1)
          pass.setPipeline(this.plan.step('mossSurvey'))
          pass.dispatchWorkgroups(groups)
        }
        pass.end()
        this.slide = slide
        this.picks = picks
      },
    )
  }

  /** Choose what one view shows: 0 for the camera and 1 for the mirror. */
  pick(cmd: GPUCommandEncoder, view: number, scene: GPUBindGroup) {
    const { order } = this.views[view]!
    cmd.copyBufferToBuffer(this.empty, 0, order, 0, orderBytes)
    cmd.clearBuffer(this.crowd, 0, stepBytes)
    const pass = cmd.beginComputePass({ label: 'Moss in view' })
    pass.setBindGroup(0, scene)
    pass.setBindGroup(1, this.picks[view]!)
    for (const [step, groups] of picking) {
      pass.setPipeline(this.plan.step(step))
      pass.dispatchWorkgroups(groups)
    }
    pass.end()
  }
  draw(pass: GPURenderPassEncoder, pipeline: GPURenderPipeline, view: number) {
    const { order, draw } = this.views[view]!
    pass.setPipeline(pipeline)
    draw.forEach((group, i) => {
      pass.setBindGroup(1, group)
      pass.drawIndirect(order, 16 * i)
    })
  }
  destroy() {
    this.surveyData.destroy()
    this.buffers.destroy()
  }
}
