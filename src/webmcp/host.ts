import type { BindingHost } from '@waterfallsim/studio/controls/profiles'
import type { Reading } from '@waterfallsim/studio/graphics/probe'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import type { LoggedEvent } from '@waterfallsim/studio/scene/event-log'
import type { Shuffle } from '@waterfallsim/studio/scene/random'
import type { Tool } from '@waterfallsim/studio/scene/setting-options'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import type { Follow, Tour } from '@waterfallsim/studio/scene/tours'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import type { MixAction } from '@waterfallsim/studio/ui/crossfader'
import type { LoupeSettings } from '@waterfallsim/studio/ui/loupe'
import type { Glides } from '@waterfallsim/studio/ui/setting-glides'

export const sceneActions = [
  'splash', 'skip', 'drop', 'pause', 'resume', 'step', 'sound_on', 'sound_off', 'douse', 'relight', 'reset_view', 'undo', 'redo',
  'orbit_on', 'orbit_off',
] as const
export const tourActions = ['next', 'previous', 'hold', 'resume', 'stop', 'go_to'] as const
export const screenActions = [
  'hide_controls', 'show_controls', 'open_math', 'close_math', 'open_macros', 'close_macros', 'river_view', 'wide_view', 'leave_presentation',
] as const
export type ScreenAction = (typeof screenActions)[number]
export type SceneAction = (typeof sceneActions)[number]
export type TourAction = (typeof tourActions)[number]
/** Degrees and metres. */
export interface View {
  azimuth: number
  elevation: number
  distance: number
  target: [number, number, number]
}
/** What an agent may do. The shell implements it with the same methods its
 * own buttons and keys call. */
export interface AgentHost {
  readonly bindings: BindingHost
  /** Why nothing can change now, if so. */
  readonly blocked: string | undefined
  readonly scene: string
  /** The last picture is standing still until the next scene is ready. */
  readonly loading: boolean
  /** A requested fader position is waiting for the other landscape. */
  readonly waitingForMix: boolean
  readonly paused: boolean
  readonly sound: string
  readonly tour: { name: string; scene: number; scenes: number; held: boolean } | undefined
  /** Saved values of the scene being edited, and the values playing now. */
  readonly settings: Settings
  readonly live: Settings
  readonly apps: ReadonlySet<AppId>
  /** The frozen orbit is on: time stands still and the camera circles. */
  readonly orbiting: boolean
  /** Where settings are on their way to. */
  readonly gliding: Glides
  /** The audio input that music automation listens to, if one is connected. */
  readonly input: string | undefined
  /** The tour that is playing, with its scenes. */
  readonly playing: Tour | undefined
  readonly mix: { readonly a: string; readonly b: string; readonly position: number; readonly moving: boolean; readonly style?: 'through' | 'zones' } | undefined
  /** The settings of the side of a mix that shows less, if any of it shows. */
  readonly weaker: Settings | undefined
  readonly history: EditHistory | undefined
  /** A tour or morph is on screen, which the history leaves out until it ends. */
  readonly unrecorded: boolean
  /** Oldest first. */
  readonly events: readonly LoggedEvent[]
  /** Rounded for display. Camera edits must preserve omitted fields at native precision. */
  readonly view: View
  moveCamera(change: Partial<View>): void
  change(patch: Partial<Settings>): void
  /** Move settings slowly, and change others now as part of the same step. */
  glide(glides: Glides, now?: Partial<Settings>): void
  loadScene(index: number): void
  json(): string
  openScene(json: string): void
  playTour(tour: Tour): void
  /** Scenes of a tour count from 0 here, and from 1 for the agent. */
  controlTour(action: TourAction, scene?: number): void
  /** What happens at the end of the tour that is playing, this time. */
  followTour(follow: Follow): void
  morphTo(index: number, options: SlideOptions): void
  browse(to: 'next' | 'previous' | 'random'): void
  shuffle(options: Shuffle): void
  /** Start LFOs and other automation, or the floating patterns, from the beginning. */
  restart(what: 'automation' | 'patterns'): void
  /** Touch the pool. False where there is no water. */
  tapPool(x: number, z: number): boolean
  /** Across goes from -1 to 1 along the lip, and size from .5 to 2. */
  surge(across: number, size: number): void
  /** False if nothing happened. */
  dye(action: 'dose' | 'fill' | 'clear' | 'undo'): boolean
  /** Returns where the stick is now. */
  stick(action: 'Fire' | 'Pool' | 'Lift'): string
  setScreen(action: ScreenAction): void
  readonly screen: { controls: boolean; math: boolean; macros: boolean; loupe: boolean; tool: Tool }
  readonly morphingInto: string | undefined
  /** What a drag on the picture does. */
  tool: Tool
  readonly loupe: LoupeSettings | undefined
  /** Without options it closes. The point is a part of the picture, from 0 to 1. */
  setLoupe(options: Partial<LoupeSettings> | undefined, x?: number, y?: number): Promise<void> | void
  /** What is at this part of the picture. Nothing if the scene changed meanwhile. */
  look(x: number, y: number, signal?: AbortSignal): Promise<Reading | undefined>
  readonly clock: { time: number; signalTime: number; particles: number; skips: number; audioTick?: number | undefined; targetDistance?: number | undefined }
  /** Open the A/B mix with this scene on the other side. */
  startMix(index: number): void
  /** 0 is all A and 1 is all B. */
  moveMix(position: number): void
  /** Cross to the other side, at the speed of a full pass in this time. Ends slow changes. */
  sweepMix(seconds: number): void
  finishMix(action: MixAction): void
  goToStep(id: number): void
  setApp(id: AppId, open: boolean): void
  /** An undo or a redo returns what it did, if anything. */
  act(action: SceneAction, x?: number, z?: number): Promise<string | undefined>
}
export type Args = Record<string, unknown>
export interface AgentTool {
  name: string
  title: string
  description: string
  inputSchema: { type: 'object'; properties: Record<string, object>; required?: readonly string[]; additionalProperties: false }
  annotations: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
  // Validate arguments synchronously so WaterfallScript can roll back the
  // submission. Return a promise only for the operation after validation.
  run(host: AgentHost, args: Args, signal?: AbortSignal): unknown
}
