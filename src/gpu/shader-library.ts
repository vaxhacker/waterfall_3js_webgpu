import { omitFeature, ShaderSource } from '@waterfallsim/studio/graphics/shader-source'
import { xmasShaders } from '@waterfallsim/studio/graphics/christmas/passes'
import { redwoodShaders } from '@waterfallsim/studio/graphics/redwoods/passes'
import airjetShader from './airjet.wgsl'
import { altarShader } from '@waterfallsim/studio/graphics/altar-shader'
import aquarium from './aquarium.wgsl'
import bambooEdgesShader from './bamboo-edges.wgsl'
import gorgeShader from './basalt-gorge.wgsl'
import bridgeShader from './benson-bridge.wgsl'
import gorgeTreeShader from './gorge-trees.wgsl'
import { courseFiles, gorgeTiming } from '@waterfallsim/studio/graphics/gorge-water'
import bambooShader from './bamboo.wgsl'
import bankLightShader from './bank-lightmap.wgsl'
import boilFalls from './boil-falls.wgsl'
import boilFog from './boil-fog.wgsl'
import botany from './botany.wgsl'
import breakfast from './breakfast.wgsl'
import cataract from './cataract.wgsl'
import channel from './channel.wgsl'
import checkerShader from './checker.wgsl'
import common from './common.wgsl'
import debris from './debris.wgsl'
import deerAntlerShader from './deer-antlers.wgsl'
import deerCoatShader from './deer-coat.wgsl'
import deerHeadShader from './deer-head.wgsl'
import horseShader from './horse.wgsl'
import deerShader from './deer.wgsl'
import desktop from './desktop.wgsl'
import digital from './digital.wgsl'
import diveBubbles from './dive-bubbles.wgsl'
import diveOptics from './dive-optics.wgsl'
import diveSurface from './dive-surface.wgsl'
import drawingShader from './drawing.wgsl'
import dripsShader from './drips.wgsl'
import dropProfile from './drop-profile.wgsl'
import duck from './duck.wgsl'
import dyeShader from './dye.wgsl'
import effluent from './effluent.wgsl'
import elements from './elements.wgsl'
import firShader from './evergreen.wgsl'
import fallClock from './fall-clock.wgsl'
import falls from './falls.wgsl'
import floatingSurface from './floating-surface.wgsl'
import foamDetail from './foam-detail.wgsl'
import foamLace from './foam-lace.wgsl'
import foamShader from './foam-state.wgsl'
import wakeShader from './lab-wake.wgsl'
import forgeShader from './forge.wgsl'
import foundryShader from './foundry.wgsl'
import frogShader from './frog.wgsl'
import glacier from './glacier.wgsl'
import growthShader from './growth.wgsl'
import hempShader from './hemp.wgsl'
import hue from './hue.wgsl'
import iceConeShader from './ice-cone.wgsl'
import iceFrontShader from './ice-front.wgsl'
import idleShader from './idle.wgsl'
import illumination from './illumination.wgsl'
import lakeCliffShader from './lake-cliff.wgsl'
import lakeWaterShader from './lake-water.wgsl'
import landingShader from './landing.wgsl'
import lavaBlaze from './lava-blaze.wgsl'
import lavaFire from './lava-fire.wgsl'
import lichenShader from './lichen.wgsl'
import liminalShader from './liminal.wgsl'
import localRay from './local-ray.wgsl'
import birdShader from './macaw.wgsl'
import machinesShader from './machines.wgsl'
import marine from './marine.wgsl'
import maskShader from './mask.wgsl'
import millShader from './mill.wgsl'
import mineralShader from './minerals.wgsl'
import mistShader from './mist.wgsl'
import monitorShader from './monitor.wgsl'
import mossSkin from './moss-skin.wgsl'
import strandShader from './moss-strands.wgsl'
import mossShader from './moss.wgsl'
import motes from './motes.wgsl'
import nappeShader from './nappe.wgsl'
import neonShader from './neon.wgsl'
import palaceShader from './palace.wgsl'
import groveShader from './palm-grove.wgsl'
import palmShader from './palms.wgsl'
import placedStoneShader from './placed-stone.wgsl'
import planetariumShader from './planetarium.wgsl'
import plungeShader from './plunge.wgsl'
import pondFilm from './pond-film.wgsl'
import pondShader from './pond.wgsl'
import poolPaths from './pool-paths.wgsl'
import pool from './pool.wgsl'
import poppyShader from './poppy.wgsl'
import post from './post.wgsl'
import practicals from './practicals.wgsl'
import printShader from './printmaking.wgsl'
import pyramidShader from './pyramids.wgsl'
import rainbowShader from './rainbow.wgsl'
import realFoot from './real-foot.wgsl'
import realShape from './real-shape.wgsl'
import redwoodAirShader from './redwoods/air.wgsl'
import reliefShader from './reliefs.wgsl'
import resortShader from './resort.wgsl'
import rockProfileShader from './rock-profile.wgsl'
import rockSprayShader from './rock-spray.wgsl'
import rockWaterShader from './rock-water.wgsl'
import shiftShader from './roof-shift.wgsl'
import scene from './scene.wgsl'
import scenery from './scenery.wgsl'
import shoreShader from './shore.wgsl'
import silverShader from './silver.wgsl'
import skycityShader from './skycity.wgsl'
import slideStoneShader from './slide-stone.wgsl'
import slideWaterShader from './slide-water.wgsl'
import snowLight from './snow-light.wgsl'
import sprayLightShader from './spray-light.wgsl'
import stainShader from './stain.wgsl'
import station from './station.wgsl'
import sunsShader from './suns.wgsl'
import surgeShader from './surge.wgsl'
import suspendedShader from './suspended.wgsl'
import terraceShader from './terraces.wgsl'
import traces from './traces.wgsl'
import treeRootShader from './tree-roots.wgsl'
import veilShader from './veil.wgsl'
import videoFilters from './video-filters.wgsl'
import videoRack from './video-rack.wgsl'
import vineShader from './vines.wgsl'
import waterLightShader from './water-light.wgsl'
import waterfrontShader from './waterfront.wgsl'
import waterline from './waterline.wgsl'
import weather from './weather.wgsl'
import webLight from './web-light.wgsl'
import archiveShader from './web-worlds.wgsl'
import whiteWater from './white-water.wgsl'
import zonesShader from './zones.wgsl'

const foamState = wakeShader + foamShader

/** What stands under the sheet of water. The sheet, its spray and the mist
 * all need the same description of the rocks that intercept it. */
export type Rock = 'clear' | 'struck' | 'parted' | 'courses'

const rockFiles = {
  clear: [],
  struck: [rockSprayShader],
  parted: [rockSprayShader, 'const ROCK_STANDS=true;\n'],
} satisfies Record<Exclude<Rock, 'courses'>, string[]>

// A file later in a family can override individual declarations. For example,
// slide-stone.wgsl supplies bankWater while keeping the rest of the bank.
const shared = [
  common,
  effluent,
  sprayLightShader,
  fallClock,
  stainShader,
  neonShader,
  hue,
  zonesShader,
  digital,
  veilShader,
  foundryShader,
  skycityShader,
  liminalShader,
  machinesShader,
  sunsShader,
]

const landscape = [
  bankLightShader,
  pyramidShader,
  bridgeShader,
  bambooShader,
  maskShader,
  airjetShader,
  planetariumShader,
  channel,
  landingShader,
  foamState,
  scenery,
  growthShader,
  hempShader,
  station,
  waterfrontShader,
  terraceShader,
  reliefShader,
  millShader,
  mineralShader,
  glacier,
  resortShader,
  palaceShader,
  altarShader,
  shoreShader,
  rockProfileShader,
  lakeCliffShader,
  gorgeShader,
  gorgeTreeShader,
  snowLight,
  scene,
  treeRootShader,
  shiftShader,
  birdShader,
]

const cascadeFiles = (water: string) => [
  airjetShader,
  channel,
  station,
  landingShader,
  foamState,
  waterline,
  floatingSurface,
  plungeShader,
  realFoot,
  nappeShader,
  realShape,
  surgeShader,
  silverShader,
  waterLightShader,
  localRay,
  dyeShader,
  dropProfile,
  duck,
  debris,
  diveBubbles,
  water,
  cataract,
  whiteWater,
  elements,
  weather,
  botany,
  palmShader,
  firShader,
  marine,
  motes,
  practicals,
  lavaFire,
  lavaBlaze,
]

// Parse the course boundaries when the first device requests shaders.
// Subsequent devices can reuse the ordinary falls source.
const baseCourses = cascadeFiles(falls)
let ordinary: string[] | undefined

/** One library per device plan. ShaderSource resolves declarations only when
 * a pass first asks for an entry point. Optional families are lazy too. */
export function shaderLibrary(device: GPUDevice) {
  const shader = (label: string, ...files: string[]) => new ShaderSource(device, label, ...shared, ...files)

  function lazy(label: string, ...files: string[]) {
    let source: ShaderSource | undefined
    return () => (source ??= shader(label, ...files))
  }

  let gorge: string[] | undefined
  ordinary ??= cascadeFiles(omitFeature(falls, 'courses'))
  const cascade = ordinary
  const inCourses = () => (gorge ??= courseFiles(baseCourses))
  let falling: ShaderSource | undefined

  function overRocks(label: string, file: string) {
    const sources: Partial<Record<Rock, ShaderSource>> = {}
    return (rock: Rock) =>
      (sources[rock] ??=
        rock === 'courses'
          ? shader(label, ...courseFiles([...baseCourses, file]))
          : shader(label, ...cascade, ...rockFiles[rock], file))
  }

  return {
    landscape: shader('Landscape', ...landscape),
    cascade: shader('Cascade', ...cascade),
    surface: shader(
      'Refraction',
      landingShader,
      foamState,
      foamDetail,
      foamLace,
      plungeShader,
      realFoot,
      webLight,
      silverShader,
      waterLightShader,
      dyeShader,
      waterline,
      pondFilm,
      diveSurface,
      lakeCliffShader,
      lakeWaterShader,
      poolPaths,
      ...gorgeTiming,
      pool,
    ),
    grade: shader(
      'Optics',
      rainbowShader,
      illumination,
      idleShader,
      printShader,
      drawingShader,
      videoFilters,
      diveOptics,
      post,
      videoRack,
    ),

    courses: () => (falling ??= shader('Falls in a gorge', ...inCourses())),
    mist: overRocks('Mist', mistShader),
    boiling: overRocks('Boiling falls', boilFalls),
    steam: lazy('Boiling fog', ...cascade, mistShader, boilFog),
    lenses: lazy('Suspended lenses', waterLightShader, localRay, suspendedShader, dripsShader),
    struck: lazy('Rock spray', ...cascade, ...rockFiles.struck),
    parted: lazy('Falls on a placed rock', ...cascade, ...rockFiles.parted),
    placed: lazy('Placed rocks', ...landscape, placedStoneShader),
    bridgeRail: lazy('Rail of the footbridge', ...landscape),
    bamboo: lazy('Bamboo edges', ...landscape, bambooEdgesShader),
    wetRock: lazy('Water over the placed rock', ...landscape, rockSprayShader, rockWaterShader, mistShader),
    slideRock: lazy('Rock under the falls', ...landscape, slideStoneShader),
    slideWater: lazy(
      'Water on the rock',
      rockSprayShader,
      rockWaterShader,
      mistShader,
      rockProfileShader,
      landingShader,
      foamState,
      waterline,
      floatingSurface,
      slideWaterShader,
    ),
    forge: lazy('Water forge', forgeShader),
    breakfast: lazy(
      'Breakfast',
      channel,
      landingShader,
      foamState,
      waterline,
      floatingSurface,
      breakfast,
      checkerShader,
      webLight,
      archiveShader,
      desktop,
      aquarium,
      traces,
      monitorShader,
    ),
    pond: lazy('Pond life', landingShader, foamState, waterline, floatingSurface, pondShader, frogShader),
    poppies: lazy('Poppies', airjetShader, scene, poppyShader),
    grove: lazy('Palm grove', airjetShader, scene, groveShader),
    vines: lazy('Vines', ...landscape, vineShader),
    iceCone: lazy('Ice column', snowLight, iceConeShader),
    iceFront: lazy('Ice front', iceFrontShader),
    moss: lazy(
      'Moss and lichen',
      ...landscape,
      slideWaterShader,
      mossSkin,
      mossShader,
      lichenShader,
      strandShader,
    ),
    horses: lazy('Horses', airjetShader, scene, deerHeadShader, horseShader),
    deer: lazy('Deer', airjetShader, scene, deerHeadShader, deerShader, deerCoatShader, deerAntlerShader),
    redwoods: lazy('Redwoods', airjetShader, scene, ...redwoodShaders),
    forestFog: lazy('Forest fog', ...cascade, mistShader, ...redwoodShaders, redwoodAirShader),
    christmas: lazy('Christmas trees', airjetShader, scene, ...xmasShaders),
  }
}
