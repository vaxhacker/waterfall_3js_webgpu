/** A host with a project-specific reference can supply its effective root on
 * the playback frame. It is never part of a device patch or a saved scene. */
export const rackRoot = Symbol('rackRoot')
export type RackPlayback = { [rackRoot]?: number }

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
export type Frame = {
  step: number
  time: number
  seconds: number
  root: number
}
export interface Processor {
  /** Bus input is already connected by the host for effects. */
  input?: AudioNode
  update(patch: Patch, root: number, tempo: number): void
  pulse(patch: Patch, frame: Frame): void
  close(): void
}
export interface Module {
  id: string
  title: string
  help: string
  accent: string
  kind: 'instrument' | 'effect' | 'modulator'
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  /** Connect the processor's final signal to output. Effects supply wet signal only. */
  create?: (context: BaseAudioContext, output: AudioNode) => Processor
  /** Normalized 0..1 values indexed by the destination dial, clock in sixteenths. */
  /** Read a rolling mono window from the selected strip. */
  sense?: boolean
  /** Use the read-only rhythm face in the simulator. */
  patterns?: boolean
  /** Tone-only controls alongside the simulator's fixed rhythms. */
  tone?: readonly string[]
  /** Sampling instruments explicitly arm their own tap. */
  capture?: (patch: Patch) => boolean
  modulate?: (patch: Patch, tick: number, index: number, samples?: Float32Array, target?: number) => number
}
