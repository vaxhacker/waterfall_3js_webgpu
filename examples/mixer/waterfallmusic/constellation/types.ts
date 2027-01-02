/** A host with a project-specific reference can supply its effective root on
 * the playback frame. It is never part of a device patch or a saved scene. */
export const rackRoot = Symbol('rackRoot')
export const rackNotes = Symbol('rackNotes')
/** Controller state at the key edge and expression trajectories over its gate. */
export type Controller = { at: number; cc: number; value: number }
export interface Gesture {
  bend?: number
  pressure?: number
  timbre?: number
  curves?: Partial<Record<'bend' | 'pressure' | 'timbre', number[]>>
  cc?: Record<number, number>
  /** Controller changes in seconds since the start of this note or pulse. */
  controls?: Controller[]
  /** Original key duration in seconds, including any part before a seek. */
  seconds?: number
  /** Portion of this key before a seek. */
  offset?: number
}
export type Attack = {
  /** Age at the instant a keyed modulation output is read, in seconds. */
  elapsed?: number
  gesture?: Gesture | undefined
  note: number
  velocity: number
  at: number
  /** The velocity before the strip's volume and expression. */
  struck?: number
  /** Seconds from the attack to its note-off, when the source knows it. */
  duration?: number
}
export type NoteGrid = {
  /** Automated channel controls, in host sixteenths. */
  controls?: ReadonlyMap<number, readonly Controller[]>
  stepTime?: (tick: number) => number
  barSteps?: number | undefined
  length: number
  channels: ReadonlyMap<number, readonly Attack[]>
  /** Ordinary pulses use this index. A seek can also need keys from earlier steps. */
  atStep?(channel: number, step: number): readonly Attack[]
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
  loopSteps?: number | undefined
  swing?: number | undefined
  gesture?: Gesture | undefined
  root: number
  /** Seconds of the step that had already gone by at `time`, when an effect comes in
   * late. The step began at `time - late`. */
  late?: number
}
export interface Processor {
  /** What an export has to wait for now: local recordings, or an audio processor that
   * does not have all its messages yet. */
  readonly ready?: Promise<void> | undefined
  /** A processor that started successfully can still fail during rendering. */
  readonly unavailable?: boolean
  /** The strip feeds this node from the preceding stage. */
  input?: AudioNode
  /** Where the channel that the effect listens to comes in, for a module with a `sidechain`. */
  key?: AudioNode
  /** Whether another channel is connected to `key`. Nothing in an input can also mean a
   * channel that rests, and then the effect must rest too. */
  keyed?(outside: boolean): void
  /** `duration` reaches a device that sustains. It is missing when the host
   * does not know the note-off, and the device then ends the note itself. */
  trigger?(patch: Patch, frame: Frame, note: number, velocity: number, duration?: number): void
  noteOn?(patch: Patch, note: number, velocity: number, frame: Frame, duration?: number): void
  latch?(note: number, velocity: number, time?: number): void
  /** Take back every key or pattern strike starting at or after `now`, and
   * nothing else. The host then sends those that still apply. Without this the
   * host stops the sources of a queued note itself, which is not enough where
   * notes share voices. */
  recall?(now: number): void
  /** A real transport stop, independent of gaps in scheduled pulses. */
  transportStopped?(): void
  /** A previously disconnected input has resumed after bypass. */
  inputResumed?(): void
  /** The original patch identifies a live meter when a route changes the working copy. */
  update(patch: Patch, root: number, tempo: number, original?: Patch): void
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
  /** For an effect that records. Called before the first update in a live desk, where no
   * song runs and mostly nothing comes in. What the song has on its shelf stays there. */
  holdOnly?(): void
  /** The mixer folds the final recording into the first pass of a loop file. */
  foldTail?(): void
  close(): void
}
export interface Module {
  id: string
  title: string
  /** Persistent editor choices that leave the sound unchanged. */
  viewKeys?: readonly string[]
  help: string
  accent: string
  kind: 'instrument' | 'effect' | 'modulator'
  /** Numeric controls mounted inside the custom illustration. */
  routable?: readonly string[]
  /** Modulation outputs. Four if omitted. */
  outputs?: 4 | 8 | 10
  midi?: boolean
  /** Envelope outputs follow the last key still held on the selected channel. */
  keyEnvelopes?: boolean
  /** Listen to the owning track without replacing the instrument pattern. */
  trackGesture?: boolean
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
  /** Seconds after which a sound can still come back from an effect, where that can be more
   * than six. The export of a loop listens that long for the end. It does not know the bar
   * here, so take the longest one, 24 sixteenths. */
  longestEcho?: (patch: Patch, tempo: number) => number
  /** It can listen to another strip. The slot of the effect names that strip. */
  sidechain?: boolean
  /** Wet signal percentage for a newly inserted effect. */
  initialMix?: number
  /** An effect that also sounds with nothing coming in, such as a recorded take or a
   * knock. Its processor has `passOnly`. */
  playsAlone?: boolean
  /** Additional callback buffer in contexts without AudioWorklet. */
  bufferFrames?: number
  /** Connect the processor's final signal to output. Effects supply wet signal only.
   * `strip` names the audio strip. `address` distinguishes recordings of two inserts on it. */
  create?: (context: BaseAudioContext, output: AudioNode, strip?: string, address?: string) => Processor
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
    barSteps?: number,
  ) => number
}
