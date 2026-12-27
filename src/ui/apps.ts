/**
 * The list of apps that are described in one place, and the tables that the
 * catalog, the menu, search and the windows read from it.
 */
import type { AppDefinition } from './app-definition'
import { beatDevilApp } from './beat-devil-app'
import { cliffzApp } from './cliffz-app'
import { frondzApp } from './frondz-app'
import { fathomzApp } from './fathomz-app'
import { hydroApp } from './hydro-app'
import type { InstrumentSpec } from './instrument-catalog'
import { muddApp } from './mudd-app'
import { openWideApp } from './open-wide-app'
import { opiumApp } from './opium-app'
import { puremoodsApp } from './puremoods-app'
import { shroomzApp } from './shroomz-app'
import { tensionApp } from './tension-app'
import { videoEffectsApp } from './video-effects-app'
import { toxicApp } from './toxic-app'
import { wf33App } from './wf33-app'
import { leakyPipeApp } from './leaky-pipe-app'

/** Apps that are described in one place. Older ones are still spread over
 * instrument-catalog, app-directory, app-notes, app-activity and
 * instrument-view, and can move here one at a time. */
export const definedApps = [opiumApp, frondzApp, openWideApp, shroomzApp, fathomzApp, muddApp, toxicApp, hydroApp, videoEffectsApp, tensionApp, wf33App, puremoodsApp, beatDevilApp, cliffzApp, leakyPipeApp] as const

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
