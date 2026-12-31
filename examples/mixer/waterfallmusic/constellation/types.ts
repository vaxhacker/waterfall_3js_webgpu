/** A host with a project-specific reference can supply its effective root on
 * the playback frame. It is never part of a device patch or a saved scene. */
export const rackRoot = Symbol('rackRoot')
export const rackNotes = Symbol('rackNotes')
export type Attack = {
  note: number
  velocity: number
  at: number
  /** The velocity before the strip's volume and expression. */
  struck?: number
  /** Seconds from the attack to its note-off, when the source knows it. */
  duration?: number
}
export type NoteGrid = {
  length: number
  channels: ReadonlyMap<number, readonly Attack[]>
  /** The notes of the lap before, if they are not the same. A delayed note is
   * missing from the first lap. */
  before?: ReadonlyMap<number, readonly Attack[]>
  /** CC10 normalized to stereo position, independent of note attacks. */
  pan?: ReadonlyMap<number, number>
}
export type RackPlayback = { [rackRoot]?: number; [rackNotes]?: NoteGrid }

import type { DevicePatch as Patch, DeviceDial as Dial } from '@waterfallmusic/sdk/constellation/parameters'
export type { Patch, Dial }
export type Frame = {
  step: number
  time: number
  /** The length of this step, with the swing already in it. */
  seconds: number
  barSteps?: number | undefined
  root: number
  /** Seconds of the step that had already gone by at `time`, when an effect comes in
   * late. The step began at `time - late`. */
  late?: number
}
export interface Processor {
  /** Local recordings needed before the first offline pulse. */
  readonly ready?: Promise<void> | undefined
  /** The strip feeds this node from the preceding stage. */
  input?: AudioNode
  /** `duration` reaches a device that sustains. It is missing when the host
   * does not know the note-off, and the device then ends the note itself. */
  trigger?(patch: Patch, frame: Frame, note: number, velocity: number, duration?: number): void
  noteOn?(patch: Patch, note: number, velocity: number, frame: Frame, duration?: number): void
  latch?(note: number, velocity: number): void
  /** Take back every key or pattern strike starting at or after `now`, and
   * nothing else. The host then sends those that still apply. Without this the
   * host stops the sources of a queued note itself, which is not enough where
   * notes share voices. */
  recall?(now: number): void
  update(patch: Patch, root: number, tempo: number): void
  pulse(patch: Patch, frame: Frame): void
  /** When the song first reaches this effect while it is on, in seconds of the audio
   * clock, for one that keeps its beginning. Infinity while it is off or no song plays. */
  hear?(from: number): void
  /** Withdraw every step from this time on, in seconds of the audio clock. An edit
   * then sends those that still apply. What sounds already keeps its tail. */
  cancelPulses?(from: number): void
  /** For an effect that `playsAlone`. From now on play only what comes in. An export
   * calls this before the first update if another file has the rest. */
  passOnly?(): void
  close(): void
}
export interface Module {
  id: string
  title: string
  help: string
  accent: string
  kind: 'instrument' | 'effect' | 'modulator'
  /** Numeric controls mounted inside the custom illustration. */
  routable?: readonly string[]
  /** Modulation outputs. Four if omitted. */
  outputs?: 4 | 8 | 10
  midi?: boolean
  /** The same mode choices govern controls and available mapping destinations. */
  active?(key: string, patch: Patch): boolean
  /** Adapt a readout or range without changing the portable dial domain. */
  panelDial?(dial: Dial, patch: Patch, root: number, sampleRate: number, barSteps?: number): Dial
  /** Holds each note of its channel until the note-off. */
  sustains?: boolean
  dials: Dial[]
  presets: { name: string; patch: Patch }[]
  /** Do the slow part of a note before its time, for its trigger to reuse.
   * Returns whether there is such work. With `ask` it only answers. */
  prepare?: (context: BaseAudioContext, patch: Patch, frame: Frame, note: number, ask?: boolean) => boolean
  /** Fixed processing delay in frames. Musical delays stay in the sound. */
  latency?: (patch: Patch) => number
  /** An effect that also sounds with nothing coming in, such as a recorded take or a
   * knock. Its processor has `passOnly`. */
  playsAlone?: boolean
  /** Additional callback buffer in contexts without AudioWorklet. */
  bufferFrames?: number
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
  modulate?: (
    patch: Patch,
    tick: number,
    index: number,
    samples?: Float32Array,
    target?: number,
    attack?: Attack,
  ) => number
}
