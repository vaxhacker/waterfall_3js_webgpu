import type { TemplateResult } from 'lit'
import type { Patch } from '@waterfallsim/studio/scene/constellation/types'
export interface Face {
  patch: Patch
  change: (values: Patch) => void
  /** Fractional sixteenth note. */
  tick: number
  sockets?: (key: string) => TemplateResult | null
  tempo?: number
  /** Normalized values for the assigned destinations, plus target names. */
  targets: { name: string; value: number }[]
}
export type Draw = (state: Face) => TemplateResult
