import type { ShaderSource } from './shader-source'

/** Places the survey keeps, for hanging moss, stalks and cups, as siteRoom in moss-strands.wgsl. */
export const siteRoom = [131072, 262144, 131072] as const
const sites = siteRoom.reduce((sum, room) => sum + room, 0)
const siteBytes = 16, itemBytes = 48
/** What is drawn: how many at most, as itemRoom in moss-strands.wgsl, and the corners of one. */
export const strandLists = [['Moss strands', 6144, 150], ['Moss strands far off', 24576, 36], ['Lichen cups', 4096, 384]] as const
const orderBytes = 16 * strandLists.length
const triangleGroup = 64

export type StrandPlan = ReturnType<typeof strandPlan>
/** The two passes that place what stands off the coat. Built when a scene first asks. */
export function strandPlan(device: GPUDevice, source: ShaderSource) {
  const { COMPUTE: C } = GPUShaderStage
  const frame = device.createBindGroupLayout({ label: 'Moss scene', entries: [
    { binding: 0, visibility: C, buffer: {} },
    { binding: 1, visibility: C, texture: {} },
    { binding: 2, visibility: C, sampler: {} },
  ] })
  const read = (binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: C, buffer: { type: 'read-only-storage' } })
  const write = (binding: number): GPUBindGroupLayoutEntry => ({ binding, visibility: C, buffer: { type: 'storage' } })
  const survey = device.createBindGroupLayout({ label: 'Moss survey', entries: [
    { binding: 2, visibility: C, buffer: {} }, read(3), read(4), write(5), write(6),
  ] })
  const pick = device.createBindGroupLayout({ label: 'Moss pick', entries: [
    { binding: 0, visibility: C, buffer: {} }, ...[5, 6, 7, 8, 9, 10].map(write),
  ] })
  const inputs = { mossSurvey: survey, mossPick: pick }
  type Step = keyof typeof inputs
  const spec = (entryPoint: Step): GPUComputePipelineDescriptor => ({
    label: entryPoint,
    layout: device.createPipelineLayout({ bindGroupLayouts: [frame, inputs[entryPoint]] }),
    compute: { module: source.module(entryPoint), entryPoint },
  })
  const built: Partial<Record<Step, GPUComputePipeline>> = {}
  let preparing = false
  return {
    frame, survey, pick,
    step: (step: Step) => (built[step] ??= device.createComputePipeline(spec(step))),
    /** Compile ahead. A first frame builds whatever is still missing. */
    async warm(inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
      if (preparing || !device.createComputePipelineAsync) return
      preparing = true
      await Promise.all((['mossSurvey', 'mossPick'] as const).filter((step) => !built[step]).map(async (step) => {
        try {
          built[step] ??= await inTurn(() => device.createComputePipelineAsync(spec(step)))
        } catch {
          preparing = false
        }
      }))
    },
  }
}

/** Triangles to search, where they stand. */
export interface Support {
  vertices: GPUBuffer
  /** For a mesh that shares its corners: the list, its first entry and the corner that zero stands for. */
  indices?: { buffer: GPUBuffer; format: GPUIndexFormat; start?: number; base?: number }
  triangles: number
  /** The packed normals of tree-roots.ts. */
  rooted?: boolean
  /** Three rows of four, for a rock that is moved, turned and scaled. */
  place?: ArrayLike<number>
}
const still = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
interface View { items: readonly GPUBuffer[]; order: GPUBuffer; pick: GPUBindGroup; draw: readonly GPUBindGroup[] }

/** Hanging moss, stalks and cups of one scene. */
export class MossStrands {
  private readonly sites: GPUBuffer
  private readonly tally: GPUBuffer
  private readonly views: readonly View[]
  private readonly unused: GPUBuffer
  /** Draws of nothing, copied over the counts before each choice. */
  private readonly empty: GPUBuffer
  private counts: GPUBuffer[] = []
  private surveyed = ''
  constructor(
    private readonly device: GPUDevice, private readonly plan: StrandPlan, drawing: GPUBindGroupLayout,
    looks: readonly GPUBuffer[], tiles: GPUTextureView,
  ) {
    const { STORAGE, COPY_DST, INDIRECT } = GPUBufferUsage
    const make = (label: string, size: number, usage = 0) => device.createBuffer({ label, size, usage: STORAGE | usage })
    this.sites = make('Moss places', sites * siteBytes)
    this.tally = make('Moss places found', 16, COPY_DST)
    this.unused = make('No shared corners', 16)
    this.empty = device.createBuffer({ label: 'No moss drawn', size: orderBytes, usage: GPUBufferUsage.COPY_SRC, mappedAtCreation: true })
    new Uint32Array(this.empty.getMappedRange()).set(strandLists.flatMap(([, , corners]) => [corners, 0, 0, 0]))
    this.empty.unmap()
    this.views = looks.map((look) => {
      const items = strandLists.map(([label, room]) => make(label, room * itemBytes)), order = make('Moss draws', orderBytes, COPY_DST | INDIRECT)
      const draw = items.map((buffer) => device.createBindGroup({ layout: drawing, entries: [
        { binding: 0, resource: { buffer: look } }, { binding: 1, resource: tiles }, { binding: 2, resource: { buffer } },
      ] }))
      return { items, order, draw, pick: device.createBindGroup({ layout: plan.pick, entries:
        [look, this.sites, this.tally, ...items, order].map((buffer, i) => ({ binding: i && i + 4, resource: { buffer } })) }) }
    })
  }
  /** Search the stone again when it is no longer the one of `key`. */
  survey(cmd: GPUCommandEncoder, key: string, supports: () => readonly Support[], scene: GPUBindGroup) {
    if (key === this.surveyed) return
    this.surveyed = key
    for (const buffer of this.counts.splice(0)) buffer.destroy()
    cmd.clearBuffer(this.tally)
    const pass = cmd.beginComputePass({ label: 'Moss survey' })
    pass.setPipeline(this.plan.step('mossSurvey'))
    pass.setBindGroup(0, scene)
    for (const { vertices, indices, triangles, rooted, place } of supports()) {
      const count = this.device.createBuffer({ label: 'Moss survey', size: 80, usage: GPUBufferUsage.UNIFORM, mappedAtCreation: true })
      const memory = count.getMappedRange(), corners = indices ? indices.format === 'uint32' ? 1 : 2 : 0
      new Uint32Array(memory, 0, 5).set([triangles, corners, rooted ? 1 : place ? 2 : 0, indices?.start ?? 0, indices?.base ?? 0])
      new Float32Array(memory, 32).set(place ?? still)
      count.unmap()
      this.counts.push(count)
      pass.setBindGroup(1, this.device.createBindGroup({ layout: this.plan.survey, entries:
        [count, vertices, indices?.buffer ?? this.unused, this.sites, this.tally].map((buffer, i) => ({ binding: i + 2, resource: { buffer } })) }))
      pass.dispatchWorkgroups(Math.ceil(triangles / triangleGroup))
    }
    pass.end()
  }
  /** Choose what one view shows: 0 for the camera and 1 for the mirror. */
  pick(cmd: GPUCommandEncoder, view: number, scene: GPUBindGroup) {
    const { order, pick } = this.views[view]!
    cmd.copyBufferToBuffer(this.empty, 0, order, 0, orderBytes)
    const pass = cmd.beginComputePass({ label: 'Moss in view' })
    pass.setPipeline(this.plan.step('mossPick'))
    pass.setBindGroup(0, scene)
    pass.setBindGroup(1, pick)
    pass.dispatchWorkgroups(Math.ceil(sites / 64))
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
    for (const { items, order } of this.views) for (const buffer of [...items, order]) buffer.destroy()
    for (const buffer of [this.sites, this.tally, this.unused, this.empty, ...this.counts]) buffer.destroy()
  }
}
