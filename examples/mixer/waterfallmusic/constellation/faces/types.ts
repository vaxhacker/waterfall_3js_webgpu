import type { TemplateResult } from 'lit'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
export interface Face {
  context?: BaseAudioContext | null | undefined
  /** Only the music host exposes editable note data. */
  editor?: boolean
  length?: number
  notes?: readonly import('@waterfallmusic/sdk/constellation/parameters').Pulse[]
  patch: Patch
  /** Read edits made since this face was drawn, including changes from other views. */
  readPatch?: (() => Patch) | undefined
  change: (values: Patch) => void
  /** Fractional sixteenth note. */
  tick: number
  running?: boolean
  barSteps?: number | undefined
  noteEvent?: import('@waterfallmusic/sdk/constellation/types').Attack | undefined
  sockets?: (key: string) => TemplateResult | null
  tempo?: number
  swing?: number | undefined
  sampleRate?: number
  /** Normalized values for the assigned destinations, plus target names. */
  targets: { name: string; value: number }[]
}
export type Draw = (state: Face) => TemplateResult
