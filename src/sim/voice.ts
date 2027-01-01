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
  level?: number
  /** Optional coordinates in the voice's own units. */
  beats?: readonly import('@waterfallsim/studio/scene/beat-devil').BeatStep[]
  memory?: readonly import('@waterfallsim/studio/scene/tekher-pattern').MemoryCell[]
  points?: ReadonlyArray<readonly [number, number]>
}
export interface InstrumentVoice {
  /** `rounds` says that a song starts over when its time jumps back, and that
   * nobody moved it. A player in its own time goes on. */
  update(settings: AudioDesign, sceneTime: number, rounds?: boolean): void
  /** Schedule a sixteenth with the same swing and phase as the drums. */
  pulse?(settings: AudioDesign, step: number, when: number, duration: number): void
  /** Only players with subdivisions can still have attacks due in a late step. */
  recover?(settings: AudioDesign, step: number, when: number, duration: number, clock: number): void
  schedule?(settings: AudioDesign, now: number, horizon: number): void
  /** Optional direct performance, while playing. */
  play?(note: number, velocity: number): void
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
export type VoiceBuilder = (nodes: VoiceNodes, destination: AudioNode, clock?: PulseClock) => InstrumentVoice
