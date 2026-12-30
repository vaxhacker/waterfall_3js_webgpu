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
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  advance?: (patch: Patch, tick: number) => Patch | undefined
  generate: (patch: Patch, length: number) => Hit[]
  face: (state: Face) => TemplateResult
}
