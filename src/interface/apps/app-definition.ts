/**
 * The shape of an app, which is described in one place. See opium-app.ts for
 * an example, apps.ts for the list, and app-feeds.ts for what an app can need.
 */
import type { Settings } from '../../simulation/settings/settings'
import type { Bus } from '../../simulation/sound/mixer/strip-catalog'
import type { MonitoredVoice, VoiceId } from '../../simulation/sound/voice'
import type { Heading } from './app-directory'
import type { AppNeeds } from './app-feeds'

/** What an app is about, in titles and search. */
type AppGroup =
  | ('Tools' | 'Water' | 'Sky' | 'World' | 'Image' | 'Video' | 'Sound' | 'Modulation')
  | ('Interface' | 'System' | 'Editors' | 'Educational' | 'Timekeeping')

/** How an app stands in the Apps menu, in search and in the notes. */
export interface AppEntry {
  id: string
  title: string
  group: AppGroup
  /** The heading in the Apps menu that it stands under. */
  heading: Heading

  /** What it does in this scene, for the light in the menu. Empty is off. */
  active?: (s: Settings) => string

  /** Everyday words that should find it. */
  words: string
  /** A line drawing, 24 by 24. */
  glyph: string
  tags: readonly [string, string, string]
  /** What it does, in one or two sentences. */
  use: string
  /** A line from the world of the Waterfall Co. Search leaves it out. */
  lore: string
}

/** An app with an element of its own. Add it to apps.ts, and import its
 * element in instrument-studios.ts. The catalog, the menu, search, the notes,
 * the light in the menu and the window all follow. */
export interface AppDefinition extends AppEntry {
  /** The name of its element. */
  element: `${string}-${string}`
  /** The settings that it edits. Search and links lead to it for these. */
  keys: readonly string[]

  /** Its strip in the Mixer. */
  bus?: Bus
  /** The voice that its keys and pads play. */
  voice?: VoiceId
  /** The voice that its displays follow, if that is another one. */
  monitor?: MonitoredVoice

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

  /** The face covers its whole window, so only the title bar needs glass. */
  opaque?: boolean
  /** The face has its own channel controls, so its window leaves out the
   * strip and the rack. Both stay in the Mixer. */
  console?: boolean
}

export const defineApp = <const Id extends string, const Group extends AppGroup>(
  app: AppDefinition & { id: Id; group: Group },
) => app

/** For an app that main.ts draws itself. */
export const defineShellApp = <const Id extends string>(app: AppEntry & { id: Id }) => app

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
