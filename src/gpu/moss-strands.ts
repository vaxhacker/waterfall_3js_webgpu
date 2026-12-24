import type { ShaderSource } from './shader-source'

/** Places the survey keeps, as siteRoom in moss-strands.wgsl. */
const sites = 16384 + 32768 + 16384
const strands = 32768, cups = 8192
const siteBytes = 32, itemBytes = 48
/** Corners of one strand and of one cup. */
const corners = { strand: 150, cup: 384 }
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
    { binding: 0, visibility: C, buffer: {} }, write(5), write(6), write(7), write(8), write(9),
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
interface View { strands: GPUBuffer; cups: GPUBuffer; order: GPUBuffer; pick: GPUBindGroup; draw: [strands: GPUBindGroup, cups: GPUBindGroup] }

/** Hanging moss, stalks and cups of one scene. */
export class MossStrands {
  private readonly sites: GPUBuffer
  private readonly tally: GPUBuffer
  private readonly views: readonly View[]
  private readonly unused: GPUBuffer
  /** Two draws of nothing, copied over the counts before each choice. */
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
    this.empty = device.createBuffer({ label: 'No moss drawn', size: 32, usage: GPUBufferUsage.COPY_SRC, mappedAtCreation: true })
    new Uint32Array(this.empty.getMappedRange()).set([corners.strand, 0, 0, 0, corners.cup, 0, 0, 0])
    this.empty.unmap()
    this.views = looks.map((look) => {
      const lists = { strands: make('Moss strands', strands * itemBytes), cups: make('Lichen cups', cups * itemBytes) }
      const order = make('Moss draws', 32, COPY_DST | INDIRECT)
      const draw = (buffer: GPUBuffer) => device.createBindGroup({ layout: drawing, entries: [
        { binding: 0, resource: { buffer: look } }, { binding: 1, resource: tiles }, { binding: 2, resource: { buffer } },
      ] })
      return { ...lists, order, draw: [draw(lists.strands), draw(lists.cups)], pick: device.createBindGroup({ layout: plan.pick, entries:
        [look, this.sites, this.tally, lists.strands, lists.cups, order].map((buffer, i) => ({ binding: i && i + 4, resource: { buffer } })) }) }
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
    cmd.copyBufferToBuffer(this.empty, 0, order, 0, 32)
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
    for (const { strands, cups, order } of this.views) for (const buffer of [strands, cups, order]) buffer.destroy()
    for (const buffer of [this.sites, this.tally, this.unused, this.empty, ...this.counts]) buffer.destroy()
  }
}
