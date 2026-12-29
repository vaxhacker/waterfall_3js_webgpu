import type { ShaderSource } from '@waterfallsim/studio/graphics/shader-source'

/** Places the survey keeps, for hanging moss, stalks and cups, as siteRoom in moss-strands.wgsl. */
export const siteRoom = [131072, 262144, 131072] as const
export const sites = siteRoom.reduce((sum, room) => sum + room, 0)
/** The counts, and the foot of each of 64 trees, as tally in moss-strands.wgsl. */
export const tallyBytes = 4 * (8 + 3 * 64)
export const siteBytes = 16,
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
export const orderBytes = 16 * strandLists.length
export const items = strandLists.reduce((sum, { room }) => sum + room, 0)
/** Places in a run, and Crowd in moss-strands.wgsl: 4 lists of 256 steps, their
 * cuts, 4096 runs and what is kept. Only the steps have to start from zero. */
const runLength = 128
export const stepBytes = 4 * 256 * 4
export const crowdBytes = stepBytes + 16 + (sites / runLength) * 16 + items * 4
export const groupSize = 64
/** One count per survey workgroup fits in Crowd.runs. Until picking starts,
 * the two halves of marks hold one mask and one local offset per triangle. */
export const trianglesPerBatch = (sites / runLength) * groupSize

/** What picks the strands of a view, in turn, and how many work groups each takes. */
export const picking = [
  ['mossPick', Math.ceil(sites / groupSize)],
  ['mossCut', 1],
  ['mossCount', Math.ceil(sites / runLength / groupSize)],
  ['mossSum', 1],
  ['mossPlace', Math.ceil(sites / runLength / groupSize)],
  ['mossShape', Math.ceil(items / groupSize)],
] as const
/** Measure all meshes first. The other steps share scratch space for one batch. */
const searching = ['mossMeasure', 'mossSelect', 'mossOffsets', 'mossSurvey'] as const
type Step = (typeof searching)[number] | (typeof picking)[number][0]
export const strandSteps: readonly Step[] = [...searching, ...picking.map(([step]) => step)]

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
      const missing = strandSteps.filter(step => !built[step])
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
