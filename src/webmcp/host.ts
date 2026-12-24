import type { EditHistory } from '../sim/edit-history'
import type { LoggedEvent } from '../sim/event-log'
import type { Settings } from '../sim/settings'
import type { Tour } from '../sim/tours'
import type { AppId } from '../ui/app-directory'
import type { MixAction } from '../ui/crossfader'
import type { Glides } from '../ui/setting-glides'

export const sceneActions = [
  'splash', 'skip', 'drop', 'pause', 'resume', 'step', 'sound_on', 'sound_off', 'douse', 'relight', 'reset_view', 'undo', 'redo',
  'orbit_on', 'orbit_off',
] as const
export const tourActions = ['next', 'previous', 'hold', 'resume', 'stop', 'go_to'] as const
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
  /** Why nothing can change now, if so. */
  readonly blocked: string | undefined
  readonly scene: string
  /** The last picture is standing still until the next scene is ready. */
  readonly loading: boolean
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
  readonly history: EditHistory | undefined
  /** A tour or morph is on screen, which the history leaves out until it ends. */
  readonly unrecorded: boolean
  /** Oldest first. */
  readonly events: readonly LoggedEvent[]
  view: View
  change(patch: Partial<Settings>): void
  glide(glides: Glides): void
  loadScene(index: number): void
  json(): string
  openScene(json: string): void
  playTour(tour: Tour): void
  /** Scenes of a tour count from 0 here, and from 1 for the agent. */
  controlTour(action: TourAction, scene?: number): void
  /** Open the A/B mix with this scene on the other side. */
  startMix(index: number): void
  /** 0 is all A and 1 is all B. */
  moveMix(position: number): void
  /** Cross to the other side, at the speed of a full pass in this time. Ends slow changes. */
  sweepMix(seconds: number): void
  finishMix(action: MixAction): void
  goToStep(id: number): void
  setApp(id: AppId, open: boolean): void
  act(action: SceneAction, x?: number, z?: number): void | Promise<void>
}
export type Args = Record<string, unknown>
export interface AgentTool {
  name: string
  title: string
  description: string
  inputSchema: { type: 'object'; properties: Record<string, object>; required?: readonly string[]; additionalProperties: false }
  annotations: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
  run(host: AgentHost, args: Args): unknown
}
