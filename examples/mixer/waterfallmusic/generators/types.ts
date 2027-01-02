import type { Draw } from '@waterfallmusic/sdk/constellation/faces/types'
import type { DeviceDial as Dial, DevicePatch as Patch } from '@waterfallmusic/sdk/constellation/parameters'
import type { illustratedDial } from '@waterfallmusic/sdk/illustrated'
import type { html, svg, TemplateResult } from 'lit'

export type { Dial, Patch }
export interface Hit {
  /** A hold at the start of a bar extends the preceding voice if it is still down. */
  continuation?: true
  /** These overrides belong to this hit and never change the track settings. */
  padOverride?: number
  kitOverride?: number
  gesture?: { curves: { bend: number[] } }
  /** Start and duration in straight sixteenth notes. The host applies swing. */
  at: number
  length: number
  note: number
  velocity: number
}
export interface Face {
  // Let non-browser hosts load the generator bank without Lit.
  illustratedDial?: typeof illustratedDial
  html: typeof html
  svg: typeof svg
  /** Compare linked sliders with the actual thumb even if a burst returns to the previous value. */
  live?: typeof import('lit/directives/live.js').live
  dialField?: typeof import('@waterfallsim/studio/ui/panel-dial').dialField
  playing?: boolean
  bar?: number
  tempo?: number
  channel?: number
  panel?: {
    mode: number
    key: number
    degree: number
    registers?: boolean
    refresh: () => void
    listen?: (accept?: (pitch: number) => boolean) => void
    listening?: () => boolean
    canListen?: boolean
  }
  actions?: TemplateResult
  /** The titlebar around it shows the presets. */
  titled?: boolean | undefined
  sockets?: (dial: Dial) => TemplateResult | null
  patternFace?: Draw
  input?: readonly Hit[]
  /** Momentary overlay. The returned function releases this press alone. */
  hold?: (edits: Patch) => () => void
  patch: Patch
  /** Read accepted edits to linked controls made since the last render. */
  readPatch?: () => Patch
  change: (values: Patch) => void
  /** Position in sixteenth notes relative to the loop. */
  tick: number
  length: number
  notes: readonly Hit[]
}
export interface Generator {
  id: string
  title: string
  help: string
  accent: string
  width?: number
  sharedFace?: string
  routable?: readonly string[]
  linearPads?: (patch: Patch) => boolean
  /** Render the instrument’s own controls in place of the standard generator panel. */
  integrated?: boolean
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  /** The dials that make the sound, for a generator that also stores a second
   * take. A preset has only these. */
  sound?: readonly string[]
  /** Performance-only switches. Never arm one from a song or preset. */
  holds?: readonly string[]
  advance?: (patch: Patch, tick: number) => Patch | undefined
  /** The next loop of a pattern that moves on by itself. A bounce reads this
   * ahead of time. A recall that a player has queued does not belong here. */
  turn?: (patch: Patch) => Patch | undefined
  generate: (patch: Patch, length: number, input?: readonly Hit[], bar?: number, until?: number) => Hit[]
  /** For a chord input, play one gate with the currently depressed keys in pitch order. */
  keys?: (patch: Patch, length: number, keys: readonly number[]) => Hit[]
  /** Independent parts before the mix or the single-output selector. */
  parts?: (patch: Patch, length: number) => Hit[][]
  face: (state: Face) => TemplateResult
}
