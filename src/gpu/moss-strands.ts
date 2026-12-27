import type { ShaderSource } from './shader-source'

/** Places the survey keeps, for hanging moss, stalks and cups, as siteRoom in moss-strands.wgsl. */
export const siteRoom = [131072, 262144, 131072] as const
const sites = siteRoom.reduce((sum, room) => sum + room, 0)
/** The counts, and the foot of each of 64 trees, as tally in moss-strands.wgsl. */
const tallyBytes = 4 * (8 + 3 * 64)
const siteBytes = 16,
  itemBytes = 48
/** What is drawn: how many at most, as itemRoom in moss-strands.wgsl, and the
 * corners of one. Strands close by, strands far off, cups and stalks. */
export const strandLists = [
  { room: 6144, corners: 150 },
  { room: 24576, corners: 36 },
  { room: 4096, corners: 384 },
  { room: 6144, corners: 144 },
] as const
/** Where each list starts in the buffer they share. */
export const strandStarts = strandLists.map((_, i) =>
  strandLists.slice(0, i).reduce((sum, { room }) => sum + room, 0),
)
const orderBytes = 16 * strandLists.length
const items = strandLists.reduce((sum, { room }) => sum + room, 0)
/** Places in a run, and Crowd in moss-strands.wgsl: 4 lists of 256 steps, their
 * cuts, 4096 runs and what is kept. Only the steps have to start from zero. */
const runLength = 128,
  stepBytes = 4 * 256 * 4,
  crowdBytes = stepBytes + 16 + (sites / runLength) * 16 + items * 4
const groupSize = 64
// One count per group in crowd.runs and two words per triangle in marks.
const trianglesPerBatch = (sites / runLength) * groupSize
/** What picks the strands of a view, in turn, and how many work groups each takes. */
const picking = [
  ['mossPick', Math.ceil(sites / groupSize)],
  ['mossCut', 1],
  ['mossCount', Math.ceil(sites / runLength / groupSize)],
  ['mossSum', 1],
  ['mossPlace', Math.ceil(sites / runLength / groupSize)],
  ['mossShape', Math.ceil(items / groupSize)],
] as const
/** Measure the whole surface first. The other steps share space for one batch. */
const searching = ['mossMeasure', 'mossSelect', 'mossOffsets', 'mossSurvey'] as const
type Step = (typeof searching)[number] | (typeof picking)[number][0]
const steps: readonly Step[] = [...searching, ...picking.map(([step]) => step)]

export type StrandPlan = ReturnType<typeof strandPlan>
/** The passes that place what stands off the coat. Built when a scene first asks. */
export function strandPlan(device: GPUDevice, source: ShaderSource) {
  const { COMPUTE: C } = GPUShaderStage
  const read = (binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: C,
    buffer: { type: 'read-only-storage' },
  })
  const frame = device.createBindGroupLayout({
    label: 'Moss scene',
    entries: [
      { binding: 0, visibility: C, buffer: {} },
      { binding: 1, visibility: C, texture: {} },
      { binding: 2, visibility: C, sampler: {} },
      read(13),
    ],
  })
  const write = (binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: C,
    buffer: { type: 'storage' },
  })
  const survey = device.createBindGroupLayout({
    label: 'Moss survey',
    entries: [
      { binding: 2, visibility: C, buffer: {} },
      read(3),
      read(4),
      write(5),
      write(6),
      write(9),
      write(10),
    ],
  })
  const pick = device.createBindGroupLayout({
    label: 'Moss pick',
    entries: [{ binding: 0, visibility: C, buffer: {} }, ...[5, 6, 7, 8, 9, 10].map(write), read(11)],
  })
  const spec = (entryPoint: Step): GPUComputePipelineDescriptor => ({
    label: entryPoint,
    layout: device.createPipelineLayout({
      bindGroupLayouts: [frame, (searching as readonly string[]).includes(entryPoint) ? survey : pick],
    }),
    compute: { module: source.module(entryPoint), entryPoint },
  })
  const built: Partial<Record<Step, GPUComputePipeline>> = {}
  let preparing: Promise<unknown> | undefined
  return {
    frame,
    survey,
    pick,
    step: (step: Step) => (built[step] ??= device.createComputePipeline(spec(step))),
    /** Compile ahead. Gives nothing when that is done. A first frame builds
     * whatever is still missing, and one that failed is tried again. */
    warm(inTurn: <T>(start: () => Promise<T>) => Promise<T>) {
      if (preparing || !device.createComputePipelineAsync) return preparing
      const missing = steps.filter(step => !built[step])
      if (!missing.length) return
      preparing = Promise.allSettled(
        missing.map(async step => {
          const made = await inTurn(() => device.createComputePipelineAsync(spec(step)))
          built[step] ??= made
        }),
      ).finally(() => {
        preparing = undefined
      })
      return preparing
    },
  }
}

/** Triangles to search, where they stand. */
export interface Support {
  vertices: GPUBuffer
  /** For a mesh that shares its corners: the list, its first entry and the corner that zero stands for. */
  indices?: { buffer: GPUBuffer; format: GPUIndexFormat; start?: number; base?: number }
  triangles: number
  /** First triangle of a batch. Keep the original numbers for the sampling seed. */
  firstTriangle?: number
  /** The packed normals of tree-roots.ts. */
  rooted?: boolean
  /** Three rows of four, for a rock that is moved, turned and scaled. */
  place?: ArrayLike<number>
  /** The rock of a slide, whose vertices say how far its water is. */
  slide?: boolean
  /** Banks that the water of a slide may run over. */
  beside?: boolean
}
const still = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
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
  private counts: GPUBuffer[] = []
  private surveyed = ''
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
    const { STORAGE, COPY_DST, INDIRECT } = GPUBufferUsage
    const make = (label: string, size: number, usage = 0) =>
      device.createBuffer({ label, size, usage: STORAGE | usage })
    this.sites = make('Moss places', sites * siteBytes)
    this.tally = make('Moss places found', tallyBytes, COPY_DST)
    this.marks = make('Moss marks', sites * 4)
    this.crowd = make('Moss crowd', crowdBytes, COPY_DST)
    this.unused = make('No shared corners', 16)
    this.empty = device.createBuffer({
      label: 'No moss drawn',
      size: orderBytes,
      usage: GPUBufferUsage.COPY_SRC,
      mappedAtCreation: true,
    })
    new Uint32Array(this.empty.getMappedRange()).set(strandLists.flatMap(({ corners }) => [corners, 0, 0, 0]))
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
  }
  /** Search the stone again when it is no longer the one of `key`. */
  survey(cmd: GPUCommandEncoder, key: string, supports: () => readonly Support[], scene: GPUBindGroup) {
    if (key === this.surveyed) return
    this.surveyed = key
    for (const buffer of this.counts.splice(0)) buffer.destroy()
    cmd.clearBuffer(this.tally)
    const pass = cmd.beginComputePass({ label: 'Moss survey' })
    pass.setBindGroup(0, scene)
    const all = supports(),
      slide = all.find(support => support.slide)?.vertices ?? this.unused
    if (slide !== this.slide) {
      this.slide = slide
      this.picks = this.views.map(({ pick }) => pick(slide))
    }
    const stones = batches(all).map(
      ({ vertices, indices, triangles, rooted, place, slide, beside, firstTriangle }) => {
        const count = this.device.createBuffer({
          label: 'Moss survey',
          size: 80,
          usage: GPUBufferUsage.UNIFORM,
          mappedAtCreation: true,
        })
        const memory = count.getMappedRange(),
          corners = indices ? (indices.format === 'uint32' ? 1 : 2) : 0
        new Uint32Array(memory, 0, 7).set([
          triangles,
          corners,
          rooted ? 1 : place ? 2 : slide ? 3 : 0,
          indices?.start ?? 0,
          indices?.base ?? 0,
          Number(!!beside),
          firstTriangle ?? 0,
        ])
        new Float32Array(memory, 32).set(place ?? still)
        count.unmap()
        this.counts.push(count)
        const group = this.device.createBindGroup({
          layout: this.plan.survey,
          entries: [
            { binding: 2, resource: { buffer: count } },
            { binding: 3, resource: { buffer: vertices } },
            { binding: 4, resource: { buffer: indices?.buffer ?? this.unused } },
            { binding: 5, resource: { buffer: this.sites } },
            { binding: 6, resource: { buffer: this.tally } },
            { binding: 9, resource: { buffer: this.marks } },
            { binding: 10, resource: { buffer: this.crowd } },
          ],
        })
        return { group, groups: Math.ceil(triangles / groupSize) }
      },
    )
    // Selection uses the density over the whole surface. Append the results
    // of each batch to the lists in the order of the original triangles.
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
    for (const { items, order } of this.views) for (const buffer of [items, order]) buffer.destroy()
    for (const buffer of [
      this.sites,
      this.tally,
      this.marks,
      this.crowd,
      this.unused,
      this.empty,
      ...this.counts,
    ])
      buffer.destroy()
  }
}
