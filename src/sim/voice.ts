import type { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'

/** A generative voice belongs to a scene deck, never to a window. The
 * deck owns transport, tempo, gain staging and the final channel graph. */
export type VoiceId =
  'Steel' | 'Didgeridoo' | 'Rainmaker' | 'Tekher' | 'Spirit' | 'Sankyoku' | 'Brin' | 'City' | 'Apollo' | 'Scripture' |
  'PanFord' | 'Wf2080' | 'Wf33' | 'LeakyPipe'
/** A monitor can observe a generative source without accepting note input. */
export type MonitoredVoice = VoiceId | 'Chant' | 'Synth' | 'Strata' | 'BeatDevil'
export type VoiceNodes = ReturnType<typeof audioNodes>
export interface VoiceReading {
  /** AudioContext time in seconds. Drawing code may sample this without starting playback. */
  time: number
  waiting?: boolean
  phase?: number
  /** Index of the most recent note or impact. */
  note?: number
  /** The written MIDI key when a sounding pitch borrows another physical field. */
  midiKey?: number
  level?: number
  /** Optional coordinates in the voice's own units. */
  beats?: readonly import('@waterfallsim/studio/scene/beat-devil').BeatStep[]
  memory?: readonly import('@waterfallsim/studio/scene/tekher-pattern').MemoryCell[]
  points?: ReadonlyArray<readonly [number, number]>
}
export interface InstrumentVoice {
  update(settings: AudioDesign, sceneTime: number): void
  /** Schedule a sixteenth with the same swing and phase as the drums. */
  pulse?(settings: AudioDesign, step: number, when: number, duration: number): void
  /** Only players with subdivisions can still have attacks due in a late step. */
  recover?(settings: AudioDesign, step: number, when: number, duration: number, clock: number): void
  schedule?(settings: AudioDesign, now: number, horizon: number): void
  /** Optional direct performance, while playing. */
  play?(note: number, velocity: number): void
  /** A host can supply a score on the audio clock. Pitch is a MIDI key,
   * velocity is 0–1, and the start and duration are in seconds. */
  perform?(note: number, velocity: number, at: number, duration: number): void
  /** Resume an already held key on a seek. One-shot strikes wait for a new attack. */
  readonly sustains?: boolean
  cancelNotes?(at: number): void
  /** The listener has just switched it on. Start from the first note, now.
   * False while it is silent. */
  begin?(): boolean
  /** Last scheduled drum decision, including a rest. No analyser read. */
  readonly lastStep?: import('@waterfallsim/studio/scene/tekher-pattern').MemoryCell | undefined
  read?(): VoiceReading | undefined
  silence(): void
  close(): void
  readonly ready?: Promise<unknown> | undefined
  /** A signal between 0 and 1 that opens the way into the voice's own echo. */
  readonly echo?: AudioNode
}
export type VoiceBuilder = (
  nodes: VoiceNodes, destination: AudioNode, clock?: PulseClock, isPlayingNotes?: () => boolean,
) => InstrumentVoice

/** Each host connects only the voices in this deck. An offline mix can
 * play the same song beside a running desk without sharing a queue. */
export interface VoiceInput {
  mode(id: VoiceId): 'gate' | 'free' | 'notes'
  /** Ratio of the score's concert A to 440 Hz. */
  tuning?(): number
  bind(id: VoiceId, voice: InstrumentVoice | undefined): void
}
