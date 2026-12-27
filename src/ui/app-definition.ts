/**
 * The shape of an app that is described in one place. See opium-app.ts for an
 * example, and apps.ts for the list.
 */
import type { Settings } from '../sim/settings'
import type { InstrumentSpec } from './instrument-catalog'

/** What a window can ask for besides the scene's own settings and the pins.
 * `live` is what the settings are right now, with automation and morphs. */
export type AppNeed =
  | 'live'
  | 'origin'
  | 'running'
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

/** An app, all in one place. Add it to apps.ts, and import its element in
 * instrument-studios.ts. The catalog, the menu, search, the notes, the light
 * in the menu and the window all follow. */
export interface AppDefinition extends InstrumentSpec {
  id: string
  /** The name of its element. */
  element: `${string}-${string}`
  /** A paged editor may need the control that unlocks a setting first. */
  revealFocus?: boolean
  /** The heading in the Apps menu that it stands under. */
  heading: string
  /** Everyday words that should find it. */
  words: string
  /** A line drawing, 24 by 24. */
  glyph: string
  tags: readonly [string, string, string]
  /** What it does, in one or two sentences. */
  use: string
  /** A line from the world of the Waterfall Co. */
  lore: string
  /** A channel already gets its deck's transport, meters, scene and voice. */
  needs: readonly AppNeed[]
  /** What it does in this scene, for the light in the menu. Empty is off. */
  active?: (s: Settings) => string
}

export const defineApp = <const Id extends string>(app: AppDefinition & { id: Id }) => app
