/**
 * What a deck of sound asks of the instruments that play on it.
 */
import type { HammerBlow } from '../instruments/bells/forge-bell'
import type { PulseClock } from './pulse-clock'
import type { audioNodes } from './audio-nodes'
import type { AudioDesign } from './audio-design'
import type { SoundScene } from './soundscape'
import type { VoiceId } from './mixer/strip-catalog'

/** A generative voice belongs to a scene deck, never to a window. The
 * deck owns transport, tempo, gain staging and the final channel graph. */
export type { VoiceId } from './mixer/strip-catalog'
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
/** What the picture does at the moment, for the parts that follow it. */
export interface SceneSound {
  readonly area?: import('../instruments/field/field-mic-design').FieldArea | undefined
  /** How strongly the falls roar where the listener stands, from 0 to 1. */
  readonly intensity: number
  /** Gain of the water that reaches the pool, from silence to full level. */
  readonly landing: number
  /** The last blow of the forge hammer. The same one comes with many frames. */
  readonly impact: HammerBlow | undefined
}

/** One part of a deck's sound. It has only what it needs, and the deck calls
 * what is there. Sources that `nodes` keeps track of end with the deck. */
export interface SoundPart {
  /** Once per frame. */
  update?(settings: SoundScene, sceneTime: number, scene: SceneSound): void
  /** A strip that already exists must still follow the mix if its source fails. */
  fader?(settings: SoundScene, scene: SceneSound): void
  /** Schedule a sixteenth with the same swing and phase as the drums. */
  pulse?(settings: AudioDesign, step: number, when: number, duration: number): void
  /** Every 40 ms: schedule what is due before the horizon, on a clock of its own. */
  schedule?(settings: AudioDesign, now: number, horizon: number): void
  /** Optional direct performance, while playing. */
  play?(note: number, velocity: number): void
  /** The listener has just switched it on. Start from the first note, now.
   * False while it is silent. */
  begin?(): boolean
  read?(): VoiceReading | undefined
  /** A pause. `update` follows when it goes on. */
  silence?(): void
  close?(): void
  readonly ready?: Promise<unknown> | undefined
  /** A signal between 0 and 1 that opens the way into the voice's own echo. */
  readonly echo?: AudioNode
}

/** A part that comes and goes with its level, so it has to clean up. */
export interface InstrumentVoice extends SoundPart {
  update(settings: SoundScene, sceneTime: number, scene: SceneSound): void
  silence(): void
  close(): void
}
export type VoiceBuilder = (nodes: VoiceNodes, destination: AudioNode, clock?: PulseClock) => InstrumentVoice
