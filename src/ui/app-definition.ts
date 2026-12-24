/**
 * The shape of an app that is described in one place. See opium-app.ts for an
 * example, apps.ts for the list, and app-feeds.ts for what an app can need.
 */
import type { Settings } from '../sim/settings'
import type { Heading } from './app-directory'
import type { AppNeeds } from './app-feeds'
import type { InstrumentSpec } from './instrument-catalog'

/** An app, all in one place. Add it to apps.ts, and import its element in
 * instrument-studios.ts. The catalog, the menu, search, the notes, the light
 * in the menu and the window all follow. */
export interface AppDefinition extends InstrumentSpec {
  id: string
  /** The heading in the Apps menu that it stands under. */
  heading: Heading

  /** The name of its element. */
  element: `${string}-${string}`
  /** Everything that its element gets. What is not here, it goes without. */
  needs: AppNeeds
  /** More of the same that only an open window gets, never a preview: what
   * starts something, costs time or is about this one scene. */
  windowNeeds?: AppNeeds
  /** Its `live` values are from before a blend of liquids is made into one, so
   * that it can show each of them. Droplets wants that only as a preview. */
  unmixed?: 'always' | 'preview'
  /** Next to a second scene, its `live` values still have the ice as thick as
   * it has grown by now. */
  aged?: boolean

  /** What it does in this scene, for the light in the menu. Empty is off. */
  active?: (s: Settings) => string

  /** Everyday words that should find it. */
  words: string
  /** A line drawing, 24 by 24. */
  glyph: string
  tags: readonly [string, string, string]
  /** What it does, in one or two sentences. */
  use: string
  /** A line from the world of the Waterfall Co. */
  lore: string
}

export const defineApp = <const Id extends string, const Group extends AppDefinition['group']>(
  app: AppDefinition & { id: Id; group: Group },
) => app

/** What a sound app needs. Its element calls the values of this moment
 * `settings`, so that a dial follows an LFO. An edit starts from `base`. */
export const soundNeeds = [
  { settings: 'live', base: 'settings', running: 'sounding' },
  'pins',
  'readTime',
  'beatClock',
  'readTick',
  'meterLevels',
  'readVoice',
] as const satisfies AppNeeds
