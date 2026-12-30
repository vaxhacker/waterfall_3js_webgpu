import type { TemplateResult, html, svg } from 'lit'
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
  /** Stored state that the instrument face normally edits directly. */
  advanced?: boolean
  /** Values the panel never offers. A saved one reads as the minimum, Off. */
  reserved?: readonly number[]
}
/** Volume, pan and expression belong to the channel strip. No device may drive them. */
export const stripControllers: readonly number[] = [7, 10, 11]
/** Step past reserved values in the direction of the edit. */
export function openValue({ reserved = [] }: Dial, value: number, from: number) {
  const step = value < from ? -1 : 1
  while (reserved.includes(value)) value += step
  return value
}
/** Notes are paired and expressed in sixteenths from the start of the loop. */
export interface Hit {
  at: number
  length: number
  note: number
  velocity: number
  /** Keep the triggering pad through transposition and velocity changes. */
  lane?: number
  articulation?: string
  curves?: Partial<Record<'bend' | 'pressure' | 'timbre', number[]>>
  bend?: number
  pressure?: number
  timbre?: number
}
export interface Control {
  at: number
  cc: number
  value: number
}
export interface Score {
  notes: readonly Hit[]
  length: number
  tempo: number
  channel: number
  controls: readonly Control[]
}
export interface Source {
  id: string
  rate: number
  left: Float32Array
  right: Float32Array
}
export interface Stereo {
  left: Float32Array
  right: Float32Array
}
export interface AudioFrame extends Score {
  /** Use the notes delivered after the channel's MIDI processors. */
  scheduled?: boolean
  /** The transport will repeat this score. */
  loop?: boolean
  rate: number
  root: number
  left: Float32Array
  right: Float32Array
  /** Only for a device that `rings`, while the pass repeats. Arrives silent.
   * Write the first pass here with an uncut end. Add what rings past that end
   * to the start of left and right, which hold every later pass. */
  opening?: Stereo
  sources: readonly Source[]
}
export interface Face extends Score {
  html: typeof html
  svg: typeof svg
  patch: Patch
  change: (values: Patch, expected?: Patch) => void
  /** Sample transport position at gesture time. Stopped is -1. */
  now?: () => number
  tick: number
}
export interface Device {
  id: string
  title: string
  kind: 'generator' | 'transform' | 'instrument' | 'effect' | 'monitor'
  /** A continuous instrument may sound without incoming notes. */
  continuous?: (patch: Patch) => boolean
  help: string
  accent: string
  surface: string
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  process?: (patch: Patch, score: Score) => { notes: Hit[]; controls?: Control[] }
  /** Write the full stereo result into frame.left and frame.right. */
  render?: (patch: Patch, frame: AudioFrame) => void
  /** Notes can outlast the pass. The render also fills frame.opening. */
  rings?: boolean
  face: (state: Face) => TemplateResult
}
