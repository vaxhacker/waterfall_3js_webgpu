import { pathfinderApp } from './pathfinder-app'
import { bindingsApp } from './bindings-app'
import type { InstrumentSpec } from './instrument-catalog'
import type { AppDefinition } from './app-definition'
import { waterApps } from './water-apps'
import { toolApps } from './tools-apps'
import { sceneApps } from './scene-apps'
import { imageApps } from './image-apps'
import { videoApps } from './video-apps'
import { rhythmApps } from './rhythm-apps'
import { instrumentApps } from './instruments-apps'
import { voiceApps } from './voice-apps'
import { systemApps } from './system-apps'
import { soundscapeApps } from './soundscape-apps'
import { soundApps } from './sound-apps'

/** Order within each heading is the order in the launcher. */
export const definedApps = [
  ...waterApps,
  ...toolApps,
  ...sceneApps,
  ...imageApps,
  ...videoApps,
  pathfinderApp,
  ...rhythmApps,
  ...instrumentApps,
  ...voiceApps,
  ...systemApps,
  bindingsApp,
  ...soundscapeApps,
  ...soundApps,
] as const

export type DefinedApp = (typeof definedApps)[number]['id']
const each = <T>(part: (app: AppDefinition) => T) =>
  Object.fromEntries(definedApps.map((app) => [app.id, part(app)])) as Record<DefinedApp, T>

export const definitions = each((app) => app)
export const definitionOf = (id: string): AppDefinition | undefined =>
  Object.hasOwn(definitions, id) ? definitions[id as DefinedApp] : undefined
export const definedSpecs = each(
  ({ title, group, keys, bus, voice, monitor, opaque, console }): InstrumentSpec => ({
    title,
    group,
    keys,
    ...(bus && { bus }),
    ...(voice && { voice }),
    ...(monitor && { monitor }),
    ...(opaque && { opaque }),
    ...(console && { console }),
  }),
)
export const definedEntries = each((app): [string, string] => [app.words, app.glyph])
export const definedNotes = each(({ tags, use, lore }) => ({ tags, use, lore }))
export const under = (heading: string) =>
  definedApps.filter((app: AppDefinition) => app.heading === heading).map((app) => app.id)
