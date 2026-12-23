import type { PulseClock } from './pulse-clock'
import type { audioNodes } from './audio-nodes'
import type { AudioDesign } from './audio-design'

/** A generative voice belongs to a scene deck, never to a window. The
 * deck owns transport, tempo, gain staging and the final channel graph. */
export type VoiceId =
  'Steel' | 'Didgeridoo' | 'Rainmaker' | 'Tekher' | 'Spirit' | 'Sankyoku' | 'Brin' | 'City' | 'Apollo' | 'Scripture' |
  'PanFord' | 'Wf2080'
/** A monitor can observe a generative source without accepting note input. */
export type MonitoredVoice = VoiceId | 'Chant' | 'Synth' | 'Strata'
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
  points?: ReadonlyArray<readonly [number, number]>
}
export interface InstrumentVoice {
  update(settings: AudioDesign, sceneTime: number): void
  /** Schedule a sixteenth with the same swing and phase as the drums. */
  pulse?(settings: AudioDesign, step: number, when: number, duration: number): void
  schedule?(settings: AudioDesign, now: number, horizon: number): void
  /** Optional direct performance, while playing. */
  play?(note: number, velocity: number): void
  /** The listener has just switched it on. Start from the first note, now.
   * False while it is silent or leaving. */
  begin?(): boolean
  read?(): VoiceReading | undefined
  /** The scene has begun to leave, or stays after all. A leaving voice may
   * start nothing new and keep its last settings while it fades. */
  leave?(on: boolean): void
  silence(): void
  close(): void
  readonly ready?: Promise<unknown> | undefined
  /** A signal between 0 and 1 that opens the way into the voice's own tail. */
  readonly echo?: AudioNode
}
export type VoiceBuilder = (nodes: VoiceNodes, destination: AudioNode, clock?: PulseClock) => InstrumentVoice
