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
/** A device handles this many notes per 24 steps. A longer PX-24XXL cycle gets
 * proportionally more, so its last bars are not dropped. */
export const noteLimit = (score: Pick<Score, 'length'>) => 512 * Math.max(1, Math.ceil(score.length / 24))
export interface Source {
  id: string
  rate: number
  left: Float32Array
  right: Float32Array
}
export interface AudioFrame extends Score {
  /** Use the notes delivered after the channel's MIDI processors. */
  scheduled?: boolean
  /** Let sounds cross the seam only for repeating playback. */
  loop?: boolean
  rate: number
  root: number
  left: Float32Array
  right: Float32Array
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
  face: (state: Face) => TemplateResult
}
