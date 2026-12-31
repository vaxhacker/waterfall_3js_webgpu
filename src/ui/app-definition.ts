/** See opium-app.ts for an editor registration and config/apps.json for its copy. */
import { appInfo, type AppInfo, type CatalogId } from '@waterfallsim/studio/ui/app-info'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { InstrumentSpec } from '@waterfallsim/studio/ui/instrument-catalog'

/** What a window can ask for besides the scene's own settings and the pins.
 * `live` is what the settings are right now, with automation and morphs. */
export type AppNeed =
  | 'live'
  | 'origin'
  | 'running'
  | 'jog'
  | 'muted'
  | 'paused'
  | 'preview'
  | 'dye'
  | 'traceRevision'
  | 'readClock'
  | 'readTime'
  | 'readTick'
  | 'readTransit'
  | 'readTerrain'
  | 'prepareTerrain'
  | 'readLand'
  | 'readQuench'
  | 'readMotes'
  | 'readPaces'
  | 'readTurn'
  | 'readSails'
  | 'readSpheres'
  | 'readTargetDistance'
  | 'terrain'
  | 'watchSky'
  | 'watchPool'
  | 'doused'
  | 'readWasteTurn'
  | 'readDebris'
  | 'rig'
  | 'camera'
  | 'avenueMeter'
  | 'readField'
  /** Some previews must stay still or leave the live camera alone. */
  | 'windowLive'
  | 'windowRig'
  | 'windowRunning'
  | 'scene'
  | 'sceneName'
  | 'pathClock'
  | 'watchVideo'
  | 'black'

/** Bind the permanent ID to its editor, inputs and scene behavior. */
export interface AppDefinition extends InstrumentSpec, AppInfo {
  id: string
  /** The name of its element. */
  element: `${string}-${string}`
  /** Shared StudioWindow geometry, independent of whether the face is opaque. */
  windowLayout?: 'illustrated' | 'side' | 'flush'
  /** A paged editor may need the control that unlocks a setting first. */
  revealFocus?: boolean
  /** A channel already gets its deck's transport, meters, scene and voice. */
  needs: readonly AppNeed[]
  /** What it does in this scene, for the light in the menu. Empty is off. */
  active?: (s: Settings) => string
}

export const defineApp = <const Id extends CatalogId>(
  app: Omit<AppDefinition, keyof AppInfo> & { id: Id },
): AppDefinition & { id: Id } => ({ ...app, ...appInfo(app.id) })
