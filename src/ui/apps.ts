/**
 * The list of apps that are described in one place, and the tables that the
 * catalog, the menu, search and the windows read from it.
 */
import { achievementsApp } from './achievements-app'
import { agateApp } from './agate-app'
import { altarApp } from './altar-app'
import { apolloApp } from './apollo-app'
import type { AppDefinition } from './app-definition'
import { bashApp } from './bash-app'
import { beamzApp } from './beamz-app'
import { bellsApp } from './bells-app'
import { birdsApp } from './birds-app'
import { boulderApp } from './boulder-app'
import { brinApp } from './brin-app'
import { calderaApp } from './caldera-app'
import { campfireApp } from './campfire-app'
import { carrierApp } from './carrier-app'
import { chantApp } from './chant-app'
import { choirApp } from './choir-app'
import { chromaApp } from './chroma-app'
import { cityApp } from './city-app'
import { cricketsApp } from './crickets-app'
import { darkroomApp } from './darkroom-app'
import { demoApp } from './demo-app'
import { designerApp } from './designer-app'
import { didgeridooApp } from './didgeridoo-app'
import { dittoApp } from './ditto-app'
import { droneApp } from './drone-app'
import { dropApp } from './drop-app'
import { dropletsApp } from './droplets-app'
import { drumsApp } from './drums-app'
import { dryftApp } from './dryft-app'
import { encascadaApp } from './encascada-app'
import { eventsApp } from './events-app'
import { fallsApp } from './falls-app'
import { fieldApp } from './field-app'
import { fireApp } from './fire-app'
import { floodApp } from './flood-app'
import { foamApp } from './foam-app'
import { forecastApp } from './forecast-app'
import { frondzApp } from './frondz-app'
import { galliumApp } from './gallium-app'
import { grainsApp } from './grains-app'
import { gripApp } from './grip-app'
import { growroomApp } from './growroom-app'
import { hallApp } from './hall-app'
import { headworksApp } from './headworks-app'
import { historyApp } from './history-app'
import { icicleApp } from './icicle-app'
import { infinityApp } from './infinity-app'
import type { InstrumentSpec } from './instrument-catalog'
import { interfaceApp } from './interface-app'
import { juliaApp } from './julia-app'
import { lensApp } from './lens-app'
import { lfoApp } from './lfo-app'
import { liquidApp } from './liquid-app'
import { lispApp } from './lisp-app'
import { loupeApp } from './loupe-app'
import { metalApp } from './metal-app'
import { moonbeamzApp } from './moonbeamz-app'
import { onairApp } from './onair-app'
import { opiumApp } from './opium-app'
import { orbitApp } from './orbit-app'
import { orbitaApp } from './orbita-app'
import { orreryApp } from './orrery-app'
import { panfordApp } from './panford-app'
import { philterApp } from './philter-app'
import { pourApp } from './pour-app'
import { rainmakerApp } from './rainmaker-app'
import { resortApp } from './resort-app'
import { ripplezApp } from './ripplez-app'
import { riverApp } from './river-app'
import { sankyokuApp } from './sankyoku-app'
import { saverApp } from './saver-app'
import { scriptureApp } from './scripture-app'
import { sensorApp } from './sensor-app'
import { skipApp } from './skip-app'
import { skyboxApp } from './skybox-app'
import { spectraApp } from './spectra-app'
import { speedApp } from './speed-app'
import { spheresApp } from './spheres-app'
import { spiritApp } from './spirit-app'
import { splashApp } from './splash-app'
import { stacksApp } from './stacks-app'
import { steelApp } from './steel-app'
import { sunoApp } from './suno-app'
import { synthApp } from './synth-app'
import { tekherApp } from './tekher-app'
import { texturesApp } from './textures-app'
import { walkerApp } from './walker-app'
import { wf2080App } from './wf2080-app'
import { whitewaterApp } from './whitewater-app'
import { wrldsApp } from './wrlds-app'

/** Apps that are described in one place. Older ones are still spread over
 * instrument-catalog, app-directory, app-notes, app-activity and
 * instrument-view, and can move here one at a time. */
export const definedApps = [
  orbitApp,
  pourApp,
  splashApp,
  skipApp,
  dropApp,
  loupeApp,
  speedApp,
  encascadaApp,
  achievementsApp,
  historyApp,
  dittoApp,
  lispApp,
  eventsApp,
  orbitaApp,
  designerApp,
  galliumApp,
  calderaApp,
  boulderApp,
  headworksApp,
  floodApp,
  ripplezApp,
  stacksApp,
  whitewaterApp,
  foamApp,
  riverApp,
  icicleApp,
  spheresApp,
  sensorApp,
  lfoApp,
  spectraApp,
  interfaceApp,
  beamzApp,
  orreryApp,
  sunoApp,
  wrldsApp,
  moonbeamzApp,
  growroomApp,
  opiumApp,
  frondzApp,
  chromaApp,
  gripApp,
  forecastApp,
  skyboxApp,
  saverApp,
  onairApp,
  hallApp,
  lensApp,
  darkroomApp,
  texturesApp,
  philterApp,
  demoApp,
  juliaApp,
  bashApp,
  campfireApp,
  dryftApp,
  fireApp,
  metalApp,
  droneApp,
  brinApp,
  cityApp,
  wf2080App,
  choirApp,
  bellsApp,
  fallsApp,
  birdsApp,
  grainsApp,
  chantApp,
  synthApp,
  fieldApp,
  apolloApp,
  scriptureApp,
  cricketsApp,
  liquidApp,
  walkerApp,
  altarApp,
  dropletsApp,
  resortApp,
  drumsApp,
  infinityApp,
  agateApp,
  carrierApp,
  steelApp,
  sankyokuApp,
  rainmakerApp,
  tekherApp,
  spiritApp,
  didgeridooApp,
  panfordApp,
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
