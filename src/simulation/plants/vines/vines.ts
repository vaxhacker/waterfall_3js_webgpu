/** The vine data shared by terrain preparation, the worker and the renderer. */
/** The lists of a plant, one after the other in the buffer. `fill` thickens the leaves where there is power to spare. */
export const vineLists = ['wood', 'leaf', 'fill', 'bloom', 'shade'] as const
export type VineList = (typeof vineLists)[number]

/** A vine without a clock of its own. It shows while its setting is above its priority. */
export interface Strand {
  priority: number
  prop: boolean
  hang: boolean
}

/** Strands that stand together and thin out together, the ones that stay longest first. */
export interface Clump extends Omit<Strand, 'priority'> {
  first: number
  priorities: number[]
}

export interface Vines {
  data: ArrayBuffer
  /** For each list, the first piece of every plant and then the end. The last plants are strands. */
  spans: Record<VineList, Uint32Array>
  clumps: Clump[]
  /** Middle and radius at full size of every plant with a clock and then of every clump. */
  bounds: Float32Array
}
