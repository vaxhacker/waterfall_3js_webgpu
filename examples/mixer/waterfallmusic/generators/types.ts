import type { html, svg, TemplateResult } from 'lit'

import type { DevicePatch as Patch, DeviceDial as Dial } from '@waterfallsim/sdk/parameters'
export type { Patch, Dial }
export interface Hit {
  /** Optional private pad choice, independent of the outgoing MIDI note. */
  padOverride?: number
  kitOverride?: number
  channelOverride?: number
  /** Start and duration in straight sixteenth notes. The host applies swing. */
  at: number
  length: number
  note: number
  velocity: number
}
export interface Face {
  // Let non-browser hosts load the generator bank without Lit.
  html: typeof html
  svg: typeof svg
  sockets?: (dial: Dial) => TemplateResult | null
  patch: Patch
  change: (values: Patch) => void
  hold?: (values: Patch) => () => void
  /** Position in sixteenth notes relative to the loop. */
  tick: number
  length: number
  notes: readonly Hit[]
}
interface GeneratorSpec {
  id: string
  title: string
  help: string
  accent: string
  routable?: readonly string[]
  linearPads?: (patch: Patch) => boolean
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  advance?: (patch: Patch, tick: number) => Patch | undefined
  /** A zero kit normally leaves delivery to Track MIDI. A synthesized
   * bank has its own local kit number after any installed sample kits. */
  synthKit?: number
  generate: (patch: Patch, length: number, input?: readonly Hit[]) => Hit[]
}
export type Generator = GeneratorSpec &
  ({ face: (state: Face) => TemplateResult; sharedFace?: never } | { sharedFace: string; face?: never })
