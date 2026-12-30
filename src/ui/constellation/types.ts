import type { TemplateResult } from 'lit'
import type { Patch } from '@waterfallsim/studio/scene/constellation/types'
export interface Face {
  /** Only the music host exposes editable note data. */
  editor?: boolean
  length?: number
  notes?: readonly import('@waterfallsim/sdk/parameters').Pulse[]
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
