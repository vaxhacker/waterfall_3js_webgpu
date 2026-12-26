/**
 * What a window can give its app. A definition lists what it wants in `needs`,
 * and its element gets each as a property of the same name. The window reads
 * its own feeds in instrument-view.ts. The others come from main.ts.
 */
import type { PoolFeed } from '../../renderer/water/ripples/pool-monitor'
import type { SkyFeed } from '../../renderer/sky/skybox/sky-monitor'
import type { VideoFeed } from '../../renderer/windows/video-monitor'
import type { CameraRig } from '../../simulation/camera/camera'
import type { DesignTransit } from '../../simulation/water/designer/designer-flow'
import type { DyeFlow } from '../../simulation/water/dye/dye-flow'
import type { EditHistory } from '../../simulation/history/edit-history'
import type { MeterReader } from '../../simulation/sound/mixer/mixer'
import type { MoteClocks } from '../../simulation/air/motes/mote-clocks'
import type { PatternClocks } from '../../simulation/core/pace-clocks'
import type { Settings } from '../../simulation/settings/settings'
import type { FallsAudio } from '../../simulation/sound/sound'
import type { Quench } from '../../simulation/fire/steam'
import type { Terrain } from '../../simulation/land/terrain/terrain'
import { entriesOf } from '../../simulation/core/typed'
import type { VoiceReading } from '../../simulation/sound/voice'
import type { AppId } from './app-directory'
import type { Given } from './app-properties'
import type { BeamClock } from '../light/beams/beam-stage'
import type { Broadcast } from '../capture/broadcast/broadcast'
import type { Preview } from '../scenes/browser'
import type { EditedScene, Sessions } from '../history/edit-history-controller'
import type { Field } from '../settings/fields'
import type { SceneOwner } from '../scenes/loaded-scenes'
import type { LoupeSettings } from '../camera/loupe/loupe'
import type { SphereFeed } from '../water/spheres/spheres-layout'

/** Every window knows these, also one that the Mixer opens. */
export interface WindowFeeds {
  // The scene
  settings: Settings // its own values, which an edit changes and a file keeps
  live: Settings // what they are right now, with automation and morphs
  pins: readonly Field[] | undefined // the favorite settings
  sceneName: string

  // What is going on
  running: boolean // time runs
  paused: boolean // it does not
  audible: boolean // the sound is on
  sounding: boolean // time runs and the sound is on
  preview: boolean // shown in the Apps menu, not opened

  // The sound
  audio: FallsAudio
  meterLevels: MeterReader // the level of any strip
  meters: MeterReader | undefined // live readings only when sound is running
  sampleRate: number // audio samples per second
  readVoice: () => VoiceReading | undefined // what its own instrument plays
  beatClock: () => number // the step of the sequencer, -1 without sound
  readTick: () => number | undefined // the same between the steps
  readField: FallsAudio['readField'] // where the field recording is
}

/** Lent by main.ts. A window in the Mixer or in a test may go without. */
export interface ShellFeeds {
  // The scene on screen
  owner: SceneOwner // an A/B side, or what stands for the scene until another loads
  sceneToken: object // stays the same for as long as the scene is open
  origin: Settings // the scene as it was loaded
  readOpened: () => object // stands for the scene or tour that was opened last
  history: EditHistory
  sessions: Sessions // the histories of other tabs
  moving: EditedScene['moving'] // what changes the scene by itself
  doused: boolean // somebody put the fire out

  // Clocks, in seconds
  readTime: () => number // of the scene, follows the speed slider
  readSignalTime: () => number // of the LFOs, never slowed down
  readTurn: () => number // rounds that the repeating pushes over the lip have made

  // The water and what stands in it
  readWasteTurn: () => number
  black: boolean
  readTransit: () => DesignTransit
  readQuench: () => Quench
  readMotes: () => MoteClocks
  readPaces: () => PatternClocks
  readSpheres: SphereFeed
  dye: DyeFlow
  traceRevision: number // changes when the dye has to be drawn again
  readTerrain: () => Terrain | undefined
  readLand: () => Terrain | undefined // the same without the boulders someone placed
  terrain: Terrain | undefined

  // Camera and pictures
  rig: CameraRig
  readTargetDistance: () => number // to what the camera looks at, in meters
  watchVideo: VideoFeed
  watchSky: SkyFeed
  watchPool: PoolFeed
  readBeamClock: BeamClock
  readSails: () => number | undefined
  renderer: Preview // draws another scene in a small picture
  loupe: LoupeSettings

  // The app around the scene
  broadcast: Broadcast
  readOpenApps: () => ReadonlySet<AppId>
  noHdr: string // why there is no HDR, if there is none
}

export type AppNeed = keyof WindowFeeds | keyof ShellFeeds

/** One need after another. An element that has its own name for one says which
 * property it means: `{ settings: 'live' }`. */
export type AppNeeds = readonly (AppNeed | Readonly<Record<string, AppNeed>>)[]

/** What an app gets in its window, or as a preview: each property of its
 * element, and the need behind it. */
export function givenTo(app: { needs: AppNeeds; windowNeeds?: AppNeeds }, inWindow: boolean) {
  const needs = inWindow ? [...app.needs, ...(app.windowNeeds ?? [])] : app.needs
  return needs.flatMap((need): readonly (readonly [property: string, need: AppNeed])[] =>
    typeof need === 'string' ? [[need, need]] : entriesOf(need),
  )
}

/** Has a reader for each feed that main.ts lends. It is handed the live settings. */
export type Lender = {
  readonly [Need in keyof ShellFeeds]: (live: Settings) => ShellFeeds[Need] | undefined
}

/** What the window or the preview of an app takes from the lender. */
export function lentTo(app: Parameters<typeof givenTo>[0], inWindow: boolean, lender: Lender) {
  const isLent = (need: AppNeed): need is keyof ShellFeeds => need in lender
  const needs = new Set(givenTo(app, inWindow).map(([, need]) => need))
  return [...needs]
    .filter(isLent)
    .map((need): Given<Settings> => ({ property: need, read: lender[need] }))
}
