/**
 * The list of apps that are described in one place, and the tables that the
 * catalog, the menu, search and the windows read from it.
 */
import type { AppDefinition } from './app-definition'
import { cliffzApp } from '../land/terrain/cliffz-app'
import { frondzApp } from '../plants/palms/frondz-app'
import { fathomzApp } from '../objects/fathomz/fathomz-app'
import { hydroApp } from '../water/hydro/hydro-app'
import type { InstrumentSpec } from './instrument-catalog'
import { muddApp } from '../water/mud/mudd-app'
import { openWideApp } from '../buildings/mask/open-wide-app'
import { opiumApp } from '../plants/poppies/opium-app'
import { puremoodsApp } from '../instruments/moods/puremoods-app'
import { shroomzApp } from '../plants/mushrooms/shroomz-app'
import { tensionApp } from '../water/tension/tension-app'
import { videoEffectsApp } from '../picture/switcher/video-effects-app'
import { toxicApp } from '../water/outfall/toxic-app'
import { wf33App } from '../instruments/wf33/wf33-app'

/** Apps that are described in one place. Older ones are still spread over
 * instrument-catalog, app-directory, app-notes, app-activity and
 * instrument-view, and can move here one at a time. */
export const definedApps = [opiumApp, frondzApp, openWideApp, shroomzApp, fathomzApp, muddApp, toxicApp, hydroApp, videoEffectsApp, tensionApp, wf33App, puremoodsApp, cliffzApp] as const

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
