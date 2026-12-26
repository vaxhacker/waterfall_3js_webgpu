/**
 * All apps. Each is described in a file of its own and stands here once. The
 * catalog, the menu, search and the windows read these two lists.
 */
import { cliffzApp } from '../land/terrain/cliffz-app'
import { achievementsApp } from '../achievements/achievements-app'
import { agateApp } from '../instruments/rhythm/agate-app'
import { altarApp } from '../buildings/altar/altar-app'
import { apolloApp } from '../instruments/apollo/apollo-app'
import { bashApp } from '../picture/bash/bash-app'
import { beamzApp } from '../light/beams/beamz-app'
import { bellsApp } from '../instruments/bells/bells-app'
import { birdsApp } from '../instruments/aviary/birds-app'
import { boulderApp } from '../land/rocks/boulder-app'
import { brinApp } from '../instruments/brin/brin-app'
import { calderaApp } from '../water/lava/caldera-app'
import { campfireApp } from '../fire/campfire/campfire-app'
import { carrierApp } from '../instruments/carrier/carrier-app'
import { chantApp } from '../instruments/chant/chant-app'
import { choirApp } from '../instruments/choir/choir-app'
import { chromaApp } from '../water/dye/chroma-app'
import { cityApp } from '../instruments/city/city-app'
import { colorApp } from '../picture/color/color-app'
import { cricketsApp } from '../instruments/mushikago/crickets-app'
import { darkroomApp } from '../picture/film/darkroom-app'
import { demoApp } from '../picture/demo/demo-app'
import { designerApp } from '../water/designer/designer-app'
import { didgeridooApp } from '../instruments/didgeridoo/didgeridoo-app'
import { dittoApp } from './ditto-app'
import { droneApp } from '../instruments/drone/drone-app'
import { dropApp } from '../water/droplets/drop-app'
import { dropletsApp } from '../water/droplets/droplets-app'
import { drumsApp } from '../instruments/drums/drums-app'
import { dryftApp } from '../air/motes/dryft-app'
import { encascadaApp } from '../encyclopedia/pages/encascada-app'
import { eventsApp } from '../events/events-app'
import { fallsApp } from '../instruments/falls/falls-app'
import { fathomzApp } from '../objects/fathomz/fathomz-app'
import { fieldApp } from '../instruments/field/field-app'
import { fireApp } from '../instruments/fire/fire-app'
import { floodApp } from '../water/flood/flood-app'
import { foamApp } from '../water/foam/foam-app'
import { forecastApp } from '../air/weather/forecast-app'
import { frondzApp } from '../plants/palms/frondz-app'
import { galliumApp } from '../water/liquids/gallium-app'
import { grainsApp } from '../instruments/grains/grains-app'
import { gripApp } from '../camera/moves/grip-app'
import { growroomApp } from '../plants/growroom/growroom-app'
import { hallApp } from '../buildings/halls/hall-app'
import { headworksApp } from '../water/headworks/headworks-app'
import { historyApp } from '../history/history-app'
import { hushApp } from '../objects/deer/hush-app'
import { hydroApp } from '../water/hydro/hydro-app'
import { icicleApp } from '../water/ice/icicle-app'
import { infinityApp } from '../instruments/infinity/infinity-app'
import { inputApp } from '../modulation/sidechain/input-app'
import { interfaceApp } from '../windows/interface-app'
import { juliaApp } from '../picture/demo/julia-app'
import { lensApp } from '../camera/lens/lens-app'
import { lfoApp } from '../modulation/lfo/lfo-app'
import { liquidApp } from '../water/liquids/liquid-app'
import { lispApp } from '../lisp/lisp-app'
import { loupeApp } from '../camera/loupe/loupe-app'
import { metalApp } from '../instruments/metal/metal-app'
import { mixerApp } from '../sound/mixer/mixer-app'
import { moonbeamzApp } from '../sky/moon/moonbeamz-app'
import { muddApp } from '../water/mud/mudd-app'
import { oldGrowthApp } from '../plants/redwoods/old-growth-app'
import { onairApp } from '../capture/broadcast/onair-app'
import { openWideApp } from '../buildings/mask/open-wide-app'
import { opiumApp } from '../plants/poppies/opium-app'
import { puremoodsApp } from '../instruments/moods/puremoods-app'
import { waterwayApp } from '../water/waterway/waterway-app'
import { orbitApp } from './tools/orbit-app'
import { orbitaApp } from '../sound/clock/orbita-app'
import { orreryApp } from '../sky/orrery/orrery-app'
import { panfordApp } from '../instruments/pan-ford/panford-app'
import { peltApp } from '../plants/moss/pelt-app'
import { philterApp } from '../picture/film/philter-app'
import { pourApp } from '../water/pour/pour-app'
import { rainmakerApp } from '../instruments/rainmaker/rainmaker-app'
import { resortApp } from '../buildings/resort/resort-app'
import { ripplezApp } from '../water/ripples/ripplez-app'
import { riverApp } from '../water/river/river-app'
import { sankyokuApp } from '../instruments/sankyoku/sankyoku-app'
import { saverApp } from '../picture/saver/saver-app'
import { scriptureApp } from '../instruments/scripture/scripture-app'
import { sensorApp } from '../modulation/sensors/sensor-app'
import { shroomzApp } from '../plants/mushrooms/shroomz-app'
import { tensionApp } from '../water/tension/tension-app'
import { videoEffectsApp } from '../picture/switcher/video-effects-app'
import { skipApp } from '../water/skipping/skip-app'
import { skyboxApp } from '../sky/skybox/skybox-app'
import { spectraApp } from '../sound/spectra/spectra-app'
import { speedApp } from './tools/speed-app'
import { spheresApp } from '../water/spheres/spheres-app'
import { spiritApp } from '../instruments/spirit/spirit-app'
import { splashApp } from '../water/splash-app'
import { stacksApp } from '../water/surges/stacks-app'
import { steelApp } from '../instruments/steel-pan/steel-app'
import { sunoApp } from '../sky/sun/suno-app'
import { synthApp } from '../instruments/synth/synth-app'
import { tekherApp } from '../instruments/tekher/tekher-app'
import { texturesApp } from '../picture/textures/textures-app'
import { timelineApp } from '../tours/timeline-app'
import { tinselApp } from '../plants/christmas/tinsel-app'
import { toxicApp } from '../water/outfall/toxic-app'
import { wf33App } from '../instruments/wf33/wf33-app'
import { walkerApp } from '../water/liquids/walker-app'
import { wf2080App } from '../instruments/wf2080/wf2080-app'
import { whitewaterApp } from '../water/whitewater/whitewater-app'
import { widgetApp } from '../performance/widget-app'
import { wrldsApp } from '../buildings/worlds/wrlds-app'

/** Apps with an element that <instrument-view> puts in a window. */
export const instrumentApps = [
  waterwayApp,
  cliffzApp,
  videoEffectsApp,
  wf33App,
  puremoodsApp,
  tensionApp,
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
  openWideApp,
  shroomzApp,
  fathomzApp,
  muddApp,
  toxicApp,
  hydroApp,
  peltApp,
  hushApp,
  oldGrowthApp,
  tinselApp,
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

/** Apps that main.ts draws itself. */
export const shellApps = [colorApp, widgetApp, timelineApp, mixerApp, inputApp] as const

export type InstrumentId = (typeof instrumentApps)[number]['id']
export type AppId = InstrumentId | (typeof shellApps)[number]['id']

/** The same apps by their id, in the same order. */
export const byId = <Id extends string, App extends { id: Id }>(apps: readonly App[]) =>
  Object.fromEntries(apps.map((app) => [app.id, app])) as Record<App['id'], App>
