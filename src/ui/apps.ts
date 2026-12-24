/**
 * The list of apps that are described in one place, and the tables that the
 * catalog, the menu, search and the windows read from it.
 */
import type { AppDefinition } from './app-definition'
import { calderaApp } from './caldera-app'
import { chromaApp } from './chroma-app'
import { designerApp } from './designer-app'
import { dropletsApp } from './droplets-app'
import { floodApp } from './flood-app'
import { foamApp } from './foam-app'
import { frondzApp } from './frondz-app'
import { galliumApp } from './gallium-app'
import { headworksApp } from './headworks-app'
import { icicleApp } from './icicle-app'
import type { InstrumentSpec } from './instrument-catalog'
import { liquidApp } from './liquid-app'
import { opiumApp } from './opium-app'
import { resortApp } from './resort-app'
import { ripplezApp } from './ripplez-app'
import { riverApp } from './river-app'
import { spheresApp } from './spheres-app'
import { stacksApp } from './stacks-app'
import { walkerApp } from './walker-app'
import { whitewaterApp } from './whitewater-app'

/** Apps that are described in one place. Older ones are still spread over
 * instrument-catalog, app-directory, app-notes, app-activity and
 * instrument-view, and can move here one at a time. */
export const definedApps = [
  designerApp,
  galliumApp,
  calderaApp,
  headworksApp,
  floodApp,
  ripplezApp,
  stacksApp,
  whitewaterApp,
  foamApp,
  riverApp,
  icicleApp,
  spheresApp,
  opiumApp,
  frondzApp,
  chromaApp,
  liquidApp,
  walkerApp,
  dropletsApp,
  resortApp,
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
