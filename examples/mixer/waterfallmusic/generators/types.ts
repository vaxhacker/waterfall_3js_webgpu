import type { html, svg, TemplateResult } from 'lit'

export type Patch = Record<string, number>
export interface Dial {
  key: string
  label: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
  choices?: string[]
  hidden?: boolean
}
export interface Hit {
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
  dialField?: typeof import('@waterfallsim/studio/ui/panel-dial').dialField
  playing?: boolean
  host?: { routing: TemplateResult; actions: TemplateResult; status: string }
  patch: Patch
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
  /** Compose the shared routing and actions into the instrument face. */
  integrated?: boolean
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  advance?: (patch: Patch, tick: number) => Patch | undefined
  generate: (patch: Patch, length: number) => Hit[]
  face: (state: Face) => TemplateResult
}
