/**
 * The shape of an app that is described in one place. See opium-app.ts for an
 * example, and apps.ts for the list.
 */
import { appTitles, type AppTitleId } from '../app-titles'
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

/** Register the ID in app-titles.ts and apps.ts. Import its element in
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

/** A definition supplies the permanent ID. One title feeds both the UI and
 * lightweight users such as keyboard commands and achievement prompts. */
export const defineApp = <const Id extends AppTitleId>(
  app: Omit<AppDefinition, 'title'> & { id: Id },
): AppDefinition & { id: Id } => ({ ...app, title: appTitles[app.id] })
