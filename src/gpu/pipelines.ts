import videoRack from './video-rack.wgsl'
import { altarShader } from './altar-shader'
import localRay from './local-ray.wgsl'
import dripsShader from './drips.wgsl'
import suspendedShader from './suspended.wgsl'
import digital from './digital.wgsl'
import aquarium from './aquarium.wgsl'
import desktop from './desktop.wgsl'
import archiveShader from './web-worlds.wgsl'
import webLight from './web-light.wgsl'
import checkerShader from './checker.wgsl'
import breakfast from './breakfast.wgsl'
import motes from './motes.wgsl'
import mistShader from './mist.wgsl'
import sprayLightShader from './spray-light.wgsl'
import boilFalls from './boil-falls.wgsl'
import boilFog from './boil-fog.wgsl'
import { mistPlan, type MistPlan } from './mist'
import pondShader from './pond.wgsl'
import poppyShader from './poppy.wgsl'
import { vertexLayout as poppyLayout } from './poppy-mesh'
import { groveLayout } from './palm-mesh'
import mossSkin from './moss-skin.wgsl'
import mossShader from './moss.wgsl'
import lichenShader from './lichen.wgsl'
import strandShader from './moss-strands.wgsl'
import { strandPlan, type StrandPlan } from './moss-strands'
import { warmMossTiles } from './moss-tiles'
import deerShader from './deer.wgsl'
import deerCoatShader from './deer-coat.wgsl'
import deerHeadShader from './deer-head.wgsl'
import deerAntlerShader from './deer-antlers.wgsl'
import { deerLayout } from './deer-form'
import { firPasses, xmasPasses, xmasShaders } from './christmas/passes'
import { furLayout } from './deer-fur'
import { hairLayout, skinLayout } from './deer-head'
import { redwoodPasses, redwoodShaders } from './redwoods/passes'
import { rowLayout } from './part-passes'
import { redwoodBake } from './redwoods/materials'
import { airPlan } from './redwoods/air'
import redwoodAirShader from './redwoods/air.wgsl'
import frogShader from './frog.wgsl'
import birdShader from './macaw.wgsl'
import waterline from './waterline.wgsl'
import floatingSurface from './floating-surface.wgsl'
import pondFilm from './pond-film.wgsl'
import marine from './marine.wgsl'
import { CoveragePipelines, ordinary, type Variant } from './coverage'
import hue from './hue.wgsl'
import zonesShader from './zones.wgsl'
import type { SceneProp } from './props'
import { ShaderSource, withPart, type Part as ShaderPart } from './shader-source'
import type { LandPart } from '../sim/land-parts'
import { DEPTH, FLOAT, geo, instanceLayout } from './vertex-layouts'
import dyeShader from './dye.wgsl'
import common from './common.wgsl'
import fallClock from './fall-clock.wgsl'
import stainShader from './stain.wgsl'
import neonShader from './neon.wgsl'
import glacier from './glacier.wgsl'
import growthShader from './growth.wgsl'
import vineShader from './vines.wgsl'
import { leeLayout, vineLayout } from './vine-layouts'
import bambooShader from './bamboo.wgsl'
import bambooEdgesShader from './bamboo-edges.wgsl'
import hempShader from './hemp.wgsl'
import shoreShader from './shore.wgsl'
import treeRootShader from './tree-roots.wgsl'
import iceConeShader from './ice-cone.wgsl'
import iceFrontShader from './ice-front.wgsl'
import scenery from './scenery.wgsl'
import cataract from './cataract.wgsl'
import whiteWater from './white-water.wgsl'
import rainbowShader from './rainbow.wgsl'
import silverShader from './silver.wgsl'
import waterLightShader from './water-light.wgsl'
import nappeShader from './nappe.wgsl'
import realFoot from './real-foot.wgsl'
import realShape from './real-shape.wgsl'
import surgeShader from './surge.wgsl'
import reliefShader from './reliefs.wgsl'
import terraceShader from './terraces.wgsl'
import foundryShader from './foundry.wgsl'
import skycityShader from './skycity.wgsl'
import resortShader from './resort.wgsl'
import palaceShader from './palace.wgsl'
import liminalShader from './liminal.wgsl'
import machinesShader from './machines.wgsl'
import sunsShader from './suns.wgsl'
import drawingShader from './drawing.wgsl'
import printShader from './printmaking.wgsl'
import maskShader from './mask.wgsl'
import airjetShader from './airjet.wgsl'
import idleShader from './idle.wgsl'
import traces from './traces.wgsl'
import practicals from './practicals.wgsl'
import monitorShader from './monitor.wgsl'
import planetariumShader from './planetarium.wgsl'
import veilShader from './veil.wgsl'
import landingShader from './landing.wgsl'
import foamDetail from './foam-detail.wgsl'
import foamLace from './foam-lace.wgsl'
import foamState from './foam-state.wgsl'
import plungeShader from './plunge.wgsl'
import channel from './channel.wgsl'
import millShader from './mill.wgsl'
import mineralShader from './minerals.wgsl'
import pyramidShader from './pyramids.wgsl'
import scene from './scene.wgsl'
import bankLightShader from './bank-lightmap.wgsl'
import falls from './falls.wgsl'
import rockSprayShader from './rock-spray.wgsl'
import rockWaterShader from './rock-water.wgsl'
import placedStoneShader from './placed-stone.wgsl'
import rockProfileShader from './rock-profile.wgsl'
import slideStoneShader from './slide-stone.wgsl'
import slideWaterShader from './slide-water.wgsl'
import duck from './duck.wgsl'
import debris from './debris.wgsl'
import dropProfile from './drop-profile.wgsl'
import firShader from './evergreen.wgsl'
import botany from './botany.wgsl'
import palmShader from './palms.wgsl'
import groveShader from './palm-grove.wgsl'
import weather from './weather.wgsl'
import elements from './elements.wgsl'
import lavaFire from './lava-fire.wgsl'
import lavaBlaze from './lava-blaze.wgsl'
import poolPaths from './pool-paths.wgsl'
import pool from './pool.wgsl'
import bridgeShader from './benson-bridge.wgsl'
import lakeCliffShader from './lake-cliff.wgsl'
import gorgeShader from './basalt-gorge.wgsl'
import gorgeTreeShader from './gorge-trees.wgsl'
import { courseFiles, courseMist } from './gorge-water'
import snowLight from './snow-light.wgsl'
import lakeWaterShader from './lake-water.wgsl'
import diveSurface from './dive-surface.wgsl'
import diveOptics from './dive-optics.wgsl'
import diveBubbles from './dive-bubbles.wgsl'
import shiftShader from './roof-shift.wgsl'
import forgeShader from './forge.wgsl'
import waterfrontShader from './waterfront.wgsl'
import station from './station.wgsl'
import illumination from './illumination.wgsl'
import post from './post.wgsl'
import videoFilters from './video-filters.wgsl'
import type { FallsLook } from '../sim/real-falls'
import type { CoatPlant, CoatSupport } from './moss-coat'

const blend: GPUBlendState = {
  color: { operation: 'add', srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
  alpha: { operation: 'add', srcFactor: 'zero', dstFactor: 'one' },
}

function layoutFor(device: GPUDevice, entries: GPUBindGroupLayoutEntry[]) {
  return device.createBindGroupLayout({ entries })
}
type Effect = 'shadow' | 'scanShadow' | 'realCurtain' | 'realGlisten' | 'leafEdges' | 'poolLeaves' | 'weather' | 'rayLight' | 'highlights' | 'horizontalGlow'
/** The sun reaches every scene. The rest belongs to the scene of a plain visit. */
export const commonEffects: readonly Effect[] = ['shadow', 'scanShadow']
export const openingEffects: readonly Effect[] = ['realCurtain', 'realGlisten', ...commonEffects, 'weather', 'leafEdges', 'poolLeaves', 'rayLight', 'highlights', 'horizontalGlow']

/** Begin the shared passes, then whatever the opening scene is known to add. */
export function startPlan(device: GPUDevice, format: GPUTextureFormat, effects = commonEffects, plain = effects === openingEffects) {
  // The early hints and the renderer choose the sheet as the scene becomes known.
  const plan = pipelinePlan(device, format, plain, null)
  const shared = plan.prepare(false, effects)
  // Device loss can retire this plan while the terrain still loads. A
  // renderer that takes it will receive the original error when it awaits it.
  void shared.catch(() => {})
  return { library: plan.library, shared }
}

/** Names of the passes for each look where no rock stands in the falls. */
const clearFalls = { Real: 'real', Surge: 'surge', Kinds: 'kinds' } as const
/** What the shader of each look of the falls leaves out. */
const fallsWithout: Record<FallsLook, Record<string, number>> = {
  '': { realFalls: 0, surgeKinds: 0 }, Real: { surges: 0, surgeKinds: 0 }, Surge: { surgeKinds: 0 }, Kinds: {},
}
/** What stands in the main falls: nothing, rock of the scene, or rocks someone
 * placed. In a gorge they come down in two courses instead. */
export type Rock = 'clear' | 'struck' | 'parted' | 'courses'
/** The falls come in two parts: the sheet that writes depth, then the strands in front. */
type Part = 'Curtain' | 'Glisten'
export function fallsPass(part: Part, rock: Rock, look: FallsLook) {
  if (rock !== 'clear') return `${rock}${look}${part}` as const
  if (look) return `${clearFalls[look]}${part}` as const
  return part === 'Glisten' ? 'glisten' : 'curtain'
}
/** The passes that are compiled once without a stain and once with it. */
type StainedPass = ReturnType<typeof fallsPass> | 'pool' | 'slideSheet' | 'slideOver'
/** The passes of the banks' stone. */
export type BankPass = 'rocks' | 'floodRocks' | 'floor' | 'slideStone' | 'floodSlideStone'
/** The passes that some land has with parts of its own. */
export type LandPass = BankPass | 'pool' | 'stained pool'
/** What the stone is usually compiled without, and what a pass with that part is called. */
const landNames: Record<LandPart, string> = { lake: 'at a lake', gorge: 'in a gorge', objects: 'with objects' }
const everyPart: readonly ShaderPart[] = ['lake', 'gorge', 'objects', 'regionalObjects']
const landForms: readonly (readonly LandPart[])[] = [['lake'], ['gorge'], ['objects'], ['lake', 'objects'], ['gorge', 'objects']]
/** Give functions of a shader file other names, so that a later file can wrap them. */
function renamed(file: string, names: Record<string, string>) {
  return Object.entries(names).reduce((text, [from, to]) => {
    if (!text.includes(from)) throw Error(`No ${from} in the shader`)
    return text.replace(from, to)
  }, file)
}
const rockFiles = {
  clear: [],
  struck: [rockSprayShader],
  parted: [rockSprayShader, 'const ROCK_STANDS=true;\n'],
} satisfies Record<Exclude<Rock, 'courses'>, string[]>

// Only a plain visit predicts the first scene. Each pass has at most one
// additional version, even if several effects become active together.
const firstParts = {
  sky: ['sky', 'lake'], captureSky: ['sky'],
  rocks: ['lighting'], scanned: ['lighting'],
  curtain: ['water', 'lighting'], glisten: ['water', 'lighting'],
  realCurtain: ['water', 'lighting'], realGlisten: ['water', 'lighting'],
  spray: ['spray', 'water', 'lighting'], pool: ['water', 'lighting'],
} as const satisfies Record<string, readonly ShaderPart[]>
type FirstPass = keyof typeof firstParts
const firstPasses = Object.keys(firstParts) as FirstPass[]
export type OpeningDetails = Record<FirstPass, boolean>

// The pool reads mirror depth in place of the maps used only on land.
// Apply this list both to the layout and to each wave buffer's resources.
export function poolFrameBinding({ binding }: { binding: number }) {
  return binding !== 8 && binding !== 11 && binding !== 14
}

export function pipelinePlan(device: GPUDevice, format: GPUTextureFormat, plain = false, initialLook: FallsLook | null = '') {
  const firstCurtain = initialLook === null ? undefined : fallsPass('Curtain', 'clear', initialLook)
  const initial = (key: FirstPass, ...omit: ShaderPart[]) => plain ? [...omit, ...firstParts[key]] : omit
  const F = GPUShaderStage.FRAGMENT,
    V = GPUShaderStage.VERTEX
  const texture = (binding: number, depth = false, visibility: number = F): GPUBindGroupLayoutEntry => ({
    binding,
    visibility,
    texture: { sampleType: depth ? 'depth' : 'float' },
  })
  const storage = (binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: V,
    buffer: { type: 'read-only-storage' },
  })
  const view: GPUBindGroupLayoutEntry[] = [
    { binding: 0, visibility: F | V, buffer: {} },
    texture(1, false, F | V),
    { binding: 2, visibility: F | V, sampler: {} },
  ]
  const sunlight: GPUBindGroupLayoutEntry[] = [
    texture(3, true),
    { binding: 4, visibility: F, sampler: { type: 'comparison' } },
  ]
  const atlas: GPUBindGroupLayoutEntry = {
    binding: 7, visibility: F, texture: { sampleType: 'float', viewDimension: '2d-array' },
  }
  // Grading has eight inputs in group 1. Avoid filling all sixteen
  // fragment texture slots with unrelated geometry and surface maps.
  const postFrame = layoutFor(device, [...view, ...sunlight, texture(9), texture(10)])
  // Only the sky samples the panorama. Share its group across the main
  // view, the mirror and the probe faces, leaving four slots free on land.
  const panorama = layoutFor(device, [texture(8)])
  const skyFrame = layoutFor(device, [...view, atlas, texture(9)])
  const sceneFrame: GPUBindGroupLayoutEntry[] = [
    ...view,
    ...sunlight,
    storage(5),
    texture(9),
    texture(10),
    texture(11),
    texture(12),
    atlas,
    { binding: 6, visibility: F | V, buffer: { type: 'read-only-storage' } },
    { binding: 13, visibility: V | F, buffer: { type: 'read-only-storage' } },
    texture(14),
    { ...storage(15), visibility: F },
  ]
  const globals = layoutFor(device, sceneFrame)
  const poolFrame = layoutFor(device, sceneFrame.filter(poolFrameBinding))
  const probeInputs = layoutFor(device, [storage(0), texture(2, true), storage(5)])
  // Banks and scans share the optional geology texture. The pool and grading
  // pipelines retain four spare fragment slots on a minimum device.
  const bankPhase = layoutFor(device, [
    { binding: 0, visibility: F, buffer: {} },
    texture(13),
    { ...atlas, binding: 14 },
    { ...atlas, binding: 15 },
    { ...atlas, binding: 16 },
  ])
  const water = layoutFor(device, [storage(0), texture(1), texture(2, true), texture(3), texture(4), storage(5), texture(6, true),
    { ...storage(7), visibility: F },
    { binding: 8, visibility: F, buffer: { type: 'storage' } },
    { binding: 9, visibility: F, texture: { viewDimension: 'cube' } },
  ])
  const rays = layoutFor(device, [storage(0), storage(5)])
  const lens = layoutFor(device, [texture(0)])
  const poolCover = layoutFor(device, [texture(0), texture(1, true)])
  const fireMapInput = layoutFor(device, [texture(0)])
  const fireInputs = layoutFor(device, [texture(0), texture(1, false, V), texture(2, true)])
  /** What stands behind drifting spray, so that it fades out before it. */
  const airDepth = layoutFor(device, [texture(2, true)])
  const curtainInputs = layoutFor(device, [
    texture(0), { binding: 1, visibility: F, texture: { viewDimension: 'cube' } }, texture(2, true),
  ])
  const sphereInputs = layoutFor(device, [
    texture(0), { binding: 1, visibility: F | V, buffer: {} },
    {binding:2,visibility:F,texture:{viewDimension:'cube'}},
  ])
  const bright = layoutFor(device, [texture(0), texture(5), texture(6), texture(7)])
  const finish = layoutFor(device, [texture(0, false, F | V), texture(1, true), texture(2), texture(3), texture(4), texture(5), texture(6), texture(7)])
  // One bed of poppies: its settings and the look of each kind.
  const poppyFrame = layoutFor(device, [{ binding: 0, visibility: F | V, buffer: {} }])
  const mossFrame = layoutFor(device, [{ binding: 0, visibility: F | V, buffer: {} }, { ...atlas, binding: 1 }])
  const strandFrame = layoutFor(device, [{ binding: 0, visibility: F | V, buffer: {} }, { ...atlas, binding: 1 }, storage(2)])
  // A herd of deer: the joints and the look of each animal.
  const deerFrame = layoutFor(device, [{ binding: 0, visibility: F | V, buffer: {} }])
  // One grove of redwoods: its trees, its bark and its leaves.
  const redwoodEntries: GPUBindGroupLayoutEntry[] = [
    { binding: 0, visibility: F | V, buffer: {} },
    { binding: 1, visibility: F | V, sampler: {} },
    ...[2, 3, 4].map((binding) => ({ ...atlas, binding, visibility: F | V })),
    texture(5, true),
  ]
  const redwoodFrame = layoutFor(device, redwoodEntries)
  // Its passes that blend over the finished picture also read the fog in front of them.
  const redwoodHaze = layoutFor(device, [...redwoodEntries,
    { binding: 6, visibility: F, texture: { viewDimension: '3d' } }, { binding: 7, visibility: F, sampler: {} }])
  const redwoodShapes = layoutFor(device, [{ binding: 0, visibility: V, buffer: {} }])
  // The Christmas trees and everything on them.
  const xmasFrame = layoutFor(device, [{ binding: 0, visibility: F | V, buffer: {} }])
  const sunFrame = layoutFor(device, view)
  const shader = (label: string, ...files: string[]) =>
    new ShaderSource(device, label, common, sprayLightShader, fallClock, stainShader, neonShader, hue, zonesShader, digital, veilShader,
      foundryShader, skycityShader, liminalShader, machinesShader, sunsShader, ...files)
  const landscape = [
      bankLightShader, pyramidShader,
      bridgeShader, bambooShader,
      maskShader, airjetShader, planetariumShader, channel, landingShader, foamState, scenery, growthShader, hempShader, station, waterfrontShader, terraceShader, reliefShader, millShader, mineralShader, glacier, resortShader, palaceShader, altarShader, shoreShader, rockProfileShader, lakeCliffShader, gorgeShader, gorgeTreeShader, snowLight, scene, treeRootShader, shiftShader,
      birdShader,
    ],
    env = shader('Landscape', ...landscape),
    cascade = [
      airjetShader, channel, station, landingShader, foamState, waterline, floatingSurface, plungeShader, realFoot, nappeShader, realShape, surgeShader, silverShader, waterLightShader, localRay, dyeShader, dropProfile, duck, debris, diveBubbles, falls, cataract, whiteWater, elements, weather, botany, palmShader, firShader, marine, motes, practicals, lavaFire, lavaBlaze,
    ],
    drops = shader('Cascade', ...cascade)
  // Later functions replace earlier ones of the same name.
  let struck: ShaderSource | undefined
  function struckDrops() {
    struck ??= shader('Rock spray', ...cascade, ...rockFiles.struck)
    return struck
  }
  let parted: ShaderSource | undefined
  function partedDrops() {
    parted ??= shader('Falls on a placed rock', ...cascade, ...rockFiles.parted)
    return parted
  }
  let courses: ShaderSource | undefined
  function courseDrops() {
    courses ??= shader('Falls in a gorge', ...courseFiles(cascade))
    return courses
  }
  // The banks take their stone from the scene. A placed rock brings its own.
  let placed: ShaderSource | undefined
  function placedStones() {
    placed ??= shader('Placed rocks', 'var<private> stoneBed:f32=0.;\n',
      ...landscape.map((part) => part.replaceAll('g.scene.x', 'stoneBed').replaceAll('g.carpet.x', 'stoneMoss')
        .replace('@fragment fn scanFS(', 'fn stoneLook(')
        .replaceAll('var film=0.;', 'if(stoneDye.w>0.){albedo=stoneDye.rgb*(.7+.6*broad);rough=stoneDye.w;}var film=0.;')), placedStoneShader)
    return placed
  }
  let bamboo: ShaderSource | undefined
  function bambooEdges() {
    // The bank's own look. With one known material the compiler drops the stone.
    bamboo ??= shader('Bamboo edges', ...landscape.map((part) => part.replace('@fragment fn rockFS(', 'fn bankLook(')
      .replace('let kind=i32(v.kind.x+0.5);', 'const kind=11;')), bambooEdgesShader)
    return bamboo
  }
  let footbridge: ShaderSource | undefined
  function bridgeRail() {
    // Here too the bank's own look, with the one material the rail is made of.
    footbridge ??= shader('Rail of the footbridge', ...landscape.map((part) => part.replace('@fragment fn rockFS(', 'fn bankLook(')
      .replace('let kind=i32(v.kind.x+0.5);', 'const kind=6;')))
    return footbridge
  }
  let wet: ShaderSource | undefined
  function wetRock() {
    wet ??= shader('Water over the placed rock', ...landscape, rockSprayShader, rockWaterShader, mistShader)
    return wet
  }
  // The rock under a slide takes the stone of the banks, wet beside the water.
  let slick: ShaderSource | undefined
  function slideRock() {
    slick ??= shader('Rock under the falls', ...landscape.map((part) => part
      .replace('var wet=max(damp,cap.x*.81);', 'cap=vec2f(0.);let soaked=slideDamp(v.local.x,p,blotch,fine);var wet=max(damp,.92*soaked);')
      // Moss keeps off the stone that water runs over.
      .replace('moss*0.83)*arm.r*(1.-wet*0.48)', 'moss*(0.83-.6*soaked))*arm.r*(1.-wet*0.48)*(1.-.34*soaked)')
      .replace('if(kind>=0){film=max(cap.x,', 'if(kind>=0){film=max(.95*soaked,')
      .replace('max(0.,reflectedDir.y+0.3)*schlick(0.04,dot(view,n))*(0.48*wet+metallic+.33*film)', 'max(0.,reflectedDir.y+0.3+.3*soaked)*schlick(0.04+.07*soaked,dot(view,n))*(0.48*wet+metallic+.33*film)')), slideStoneShader)
    return slick
  }
  let slide: ShaderSource | undefined
  function slideWater() {
    slide ??= shader('Water on the rock', rockSprayShader, rockWaterShader, mistShader, rockProfileShader, landingShader, foamState, waterline, floatingSurface, slideWaterShader)
    return slide
  }
  // The mist follows the sheet's own path, struck rock included.
  const mistFiles: Partial<Record<Rock, ShaderSource>> = {}
  const mistModule = (rock: Rock) => (mistFiles[rock] ??= rock === 'courses' ? shader('Mist', ...courseFiles(cascade), mistShader, courseMist)
    : shader('Mist', ...cascade, ...rockFiles[rock], mistShader))
  const mistPlans: Partial<Record<Rock, MistPlan>> = {}
  const mist = (rock: Rock) => (mistPlans[rock] ??= mistPlan(device, mistModule(rock)))
  // Falls that boil in mid-air have shaders of their own for the sheet and for the fog.
  const boilingFiles: Partial<Record<Rock, ShaderSource>> = {}
  const boilingDrops = (rock: Rock) => (boilingFiles[rock] ??= shader('Boiling falls', ...(rock === 'courses' ? courseFiles(cascade) : cascade).map((file) =>
    file.includes('fn sheetPoint(') ? renamed(file, { 'fn sheetPoint(': 'fn sheetWhole(', 'fn fallingSheet(': 'fn sheetUnbroken(' }) : file),
  ...(rock === 'courses' ? [] : rockFiles[rock]), boilFalls))
  let steam: ShaderSource | undefined
  const fogModule = () => (steam ??= shader('Boiling fog', ...cascade.map((file) =>
    file === waterLightShader ? renamed(file, { 'fn spraySpectrum(': 'fn sprayOwnSpectrum(' }) : file), renamed(mistShader, {
    '@compute @workgroup_size(1)\nfn mistPlace(': 'fn mistOwnPlace(', 'fn mistAir(': 'fn mistOwnAir(',
    'fn mistShadow(': 'fn mistOwnShadow(', 'fn mistRadiance(': 'fn mistOwnRadiance(',
  }), boilFog))
  let fogPlan: MistPlan | undefined
  const boilingMist = () => (fogPlan ??= mistPlan(device, fogModule()))
  let forge: ShaderSource | undefined
  function forgeModule() {
    forge ??= shader('Water forge', forgeShader)
    return forge
  }
  let kitchen: ShaderSource | undefined
  function saverShader() {
    kitchen ??= shader('Breakfast', channel, landingShader, foamState, waterline, floatingSurface, breakfast, checkerShader, webLight, archiveShader, desktop, aquarium, traces, monitorShader)
    return kitchen
  }
  let pond: ShaderSource | undefined
  function pondModule() {
    pond ??= shader('Pond life', landingShader, foamState, waterline, floatingSurface, pondShader, frogShader)
    return pond
  }
  let poppies: ShaderSource | undefined
  function poppyModule() {
    poppies ??= shader('Poppies', airjetShader, scene, poppyShader)
    return poppies
  }
  let grove: ShaderSource | undefined
  function groveModule() {
    grove ??= shader('Palm grove', airjetShader, scene, groveShader)
    return grove
  }
  let vines: ShaderSource | undefined
  function vineModule() {
    vines ??= shader('Vines', ...landscape, vineShader)
    return vines
  }
  let frozen: ShaderSource | undefined
  function frozenModule() {
    frozen ??= shader('Ice column', snowLight, iceConeShader)
    return frozen
  }
  let edge: ShaderSource | undefined
  function frontModule() {
    edge ??= shader('Ice front', iceFrontShader)
    return edge
  }
  let mosses: ShaderSource | undefined
  function mossModule() {
    mosses ??= shader('Moss and lichen', ...landscape, slideWaterShader, mossSkin, mossShader, lichenShader, strandShader)
    return mosses
  }
  let strands: StrandPlan | undefined
  const strandSteps = () => (strands ??= strandPlan(device, mossModule()))
  function mossCoat(plant: CoatPlant, support: CoatSupport) {
    const scanned = support === 'Scan'
    return descriptor(mossModule(), `${plant}${support}VS`, `${plant}FS`, { without: support === 'Slide' ? [] : ['slide'], geometry: !scanned, scanned, depth: 'write', transparent: true, extra: mossFrame })
  }
  let deer: ShaderSource | undefined
  function deerModule() {
    deer ??= shader('Deer', airjetShader, scene, deerHeadShader, deerShader, deerCoatShader, deerAntlerShader)
    return deer
  }
  let redwoods: ShaderSource | undefined
  function redwoodModule() {
    redwoods ??= shader('Redwoods', airjetShader, scene, ...redwoodShaders)
    return redwoods
  }
  let forest: ShaderSource | undefined
  function forestModule() {
    forest ??= shader('Forest fog', ...cascade, mistShader, ...redwoodShaders, redwoodAirShader)
    return forest
  }
  let forestAir: ReturnType<typeof airPlan> | undefined
  const redwoodAir = () => (forestAir ??= airPlan(device, forestModule()))
  let bark: ReturnType<typeof redwoodBake> | undefined
  const redwoodBark = () => (bark ??= redwoodBake(device))
  let christmas: ShaderSource | undefined
  function xmasModule() {
    christmas ??= shader('Christmas trees', airjetShader, scene, ...xmasShaders)
    return christmas
  }
  const surface = shader('Refraction', landingShader, foamState, foamDetail, foamLace, plungeShader, realFoot, webLight, silverShader, waterLightShader, dyeShader, waterline, pondFilm, diveSurface, lakeCliffShader, lakeWaterShader, poolPaths, pool),
    grade = shader('Optics', rainbowShader, illumination, idleShader, printShader, drawingShader, videoFilters, diveOptics, post, videoRack)
  // The base frame and the optional second group completely describe
  // layout compatibility. Effects with the same inputs can share it.
  const layouts = new Map<GPUBindGroupLayout, Map<GPUBindGroupLayout | undefined, GPUPipelineLayout>>()
  function layout(frame: GPUBindGroupLayout, extra?: GPUBindGroupLayout) {
    let family = layouts.get(frame)
    if (!family) {
      family = new Map()
      layouts.set(frame, family)
    }
    let result = family.get(extra)
    if (!result) {
      result = device.createPipelineLayout({ bindGroupLayouts: extra ? [frame, extra] : [frame] })
      family.set(extra, result)
    }
    return result
  }
  function descriptor(
    source: ShaderSource,
    vs: string,
    fs: string,
    opts: {
      drawing?: boolean
      flooding?: boolean
      falls?: FallsLook
      /** Parts of the shaders that this pass is compiled without. */
      without?: readonly ShaderPart[]
      geometry?: boolean
      scanned?: boolean
      stems?: boolean
      vertices?: GPUVertexBufferLayout | GPUVertexBufferLayout[]
      strip?: boolean
      rows?: number
      depth?: 'write' | 'read'
      transparent?: boolean
      /** Add its light instead of covering what is behind. */
      glow?: boolean
      extra?: GPUBindGroupLayout
      output?: GPUTextureFormat
    } = {},
  ): GPURenderPipelineDescriptor {
    const frame = source === grade ? postFrame : fs === 'captureSky' || fs === 'filterSky' ? skyFrame
      : fs === 'poolFS' ? poolFrame : globals
    const omit = [...(opts.without ?? [])]
    if (!opts.flooding && (fs === 'rockFS' || fs === 'scanFS' || fs === 'builtFS')) omit.push('flooding')
    if (!opts.drawing && fs === 'finish') omit.push('drawing')
    if (opts.falls === '') omit.push('realSheet')
    if (opts.falls === '' || opts.falls === 'Real') omit.push('surges')
    const module = source.without(omit, vs, fs)
    return {
      label: fs,
      layout: layout(frame, opts.extra),
      vertex: {
        module,
        entryPoint: vs,
        buffers: opts.vertices ? [opts.vertices].flat() : opts.rows ? [rowLayout(opts.rows)] : opts.stems ? [poppyLayout, instanceLayout] : opts.scanned ? [geo, instanceLayout] : opts.geometry ? [geo] : [],
      },
      fragment: {
        module,
        entryPoint: fs,
        constants: {
          ...(opts.drawing ? { drawing: 1 } : {}),
          ...(opts.flooding ? { flooding: 1 } : {}),
          ...(opts.falls === undefined ? {} : fallsWithout[opts.falls]),
        },
        targets: [
          {
            format: opts.output ?? FLOAT,
            ...(opts.transparent
              ? {
                  blend:
                    opts.glow || fs === 'forgeSparkFS' || fs === 'boltFS' || fs === 'rayFS' || fs === 'shardGlowFS'
                      ? { ...blend, color: { operation: 'add', srcFactor: 'one', dstFactor: 'one' } }
                      : fs === 'fallsFS' && opts.depth === 'write'
                        ? { ...blend, alpha: { operation: 'add', srcFactor: 'one', dstFactor: 'zero' } }
                        : blend,
                }
              : {}),
          },
        ],
      },
      ...(opts.strip ? { primitive: { topology: 'triangle-strip' } } : {}),
      ...(opts.depth
        ? {
            depthStencil: {
              format: DEPTH,
              depthWriteEnabled: opts.depth === 'write',
              depthCompare: 'less-equal',
            },
          }
        : {}),
    }
  }
  const sheet = (source: ShaderSource, depth: 'write' | 'read', look: FallsLook = '') =>
    descriptor(source, 'fallsVS', 'fallsFS', {
      falls: look, depth, transparent: true, extra: curtainInputs,
      without: source !== drops || look === 'Surge' || look === 'Kinds' ? ['stain']
        : look === 'Real' ? initial(depth === 'write' ? 'realCurtain' : 'realGlisten', 'stain')
        : initial(depth === 'write' ? 'curtain' : 'glisten', 'stain'),
    })
  const veiledSpray = (rock: Rock) =>
    descriptor(mistModule(rock), 'sprayVS', 'mistSprayFS', { depth: 'read', transparent: true, extra: mist(rock).spray })
  const variants = new CoveragePipelines(device)
  function shadowDescriptor(scan: boolean): GPURenderPipelineDescriptor {
    const module = scan ? env.module('scanSun', 'cutout') : env.module('shadowVS')
    return {
      label: scan ? 'Scanned sun shadow' : 'Sun shadow map',
      layout: 'auto',
      vertex: {
        module,
        entryPoint: scan ? 'scanSun' : 'shadowVS',
        buffers: scan ? [geo, instanceLayout] : [geo],
      },
      ...(scan ? { fragment: { module, entryPoint: 'cutout', targets: [] } } : {}),
      depthStencil: {
        format: DEPTH,
        depthWriteEnabled: true,
        depthCompare: 'less',
        depthBias: 2,
        depthBiasSlopeScale: 1.5,
      },
    }
  }
  const deerSun = (vs: string, buffer: GPUVertexBufferLayout): GPURenderPipelineDescriptor => ({
    ...shadowDescriptor(false),
    label: 'Deer sun shadow',
    layout: layout(sunFrame, deerFrame),
    vertex: { module: deerModule().module(vs), entryPoint: vs, buffers: [buffer] },
  })
  // Keep optional effects out of the first frame. Each pipeline is compiled
  // once per device and shared with previews and incoming worlds.
  const cache = new Map<string, GPURenderPipeline>()
  type Factory = () => GPURenderPipelineDescriptor
  function optional(key: string, make: Factory) {
    let result = cache.get(key)
    if (!result) {
      result = variants.create(make())
      cache.set(key, track(key, result))
    }
    return result
  }
  // Hints can overlap or arrive too late. Drawing never waits on a
  // promise. An immediate cut keeps the pipeline it built synchronously.
  const compiling = new Map<string, Promise<GPURenderPipeline | undefined>>()
  function warm(key: string, make: Factory, shaped?: boolean): Promise<unknown> | undefined {
    const known = cache.get(key)
    if (known) {
      return shaped === undefined ? undefined : variants.warm(known, shaped)
    }
    variants.named?.add(key)
    let pending = compiling.get(key)
    if (!pending) {
      pending = variants.begin(key, () => variants.paced(async () => {
        // While this one waited for its turn, a frame may have built it.
        if (cache.has(key)) {
          compiling.delete(key)
          return cache.get(key)
        }
        const spec = make()
        return variants.compile(spec).then(
          (result) => {
            compiling.delete(key)
            variants.broken.delete(key)
            if (!cache.has(key)) cache.set(key, track(key, variants.remember(result, spec)))
            return cache.get(key)
          },
          () => {
            compiling.delete(key)
            variants.broken.add(key)
            return undefined
          },
        )
      }))
      if (!pending) return
      compiling.set(key, pending)
    }
    const job = shaped === undefined ? pending : pending.then((p) => p && variants.warm(p, shaped))
    variants.queue(job)
    return job
  }
  let globeModule: ShaderSource | undefined
  function sphereDescriptor(vertex: string, fragment: string) {
    globeModule ??= shader('Suspended lenses', waterLightShader, localRay, suspendedShader, dripsShader)
    return descriptor(globeModule, vertex, fragment, { depth: 'write', extra: sphereInputs })
  }
  const propKey = (item: SceneProp) => 'prop:' + item.module + ':' + item.vertex + ':' + item.fragment
  const propDescriptor = (item: SceneProp) =>
    descriptor(
      item.module === 'saver' || item.module === 'archive'
        ? saverShader()
        : item.module === 'landscape'
          ? env
          : item.module === 'pond' ? pondModule() : drops,
      item.vertex,
      item.fragment,
      {
        geometry: 'generate' in item.geometry,
        depth: item.transparent ? 'read' : 'write',
        transparent: !!item.transparent,
      },
    )
  const drawing = (output: GPUTextureFormat) =>
    descriptor(grade, 'quad', 'finish', { extra: finish, output, drawing: true })
  const rayGridSpec: GPUComputePipelineDescriptor = {
    label: 'Refracting surface',
    layout: 'auto',
    compute: { module: surface.module('prepareRays'), entryPoint: 'prepareRays' },
  }
  let rayGrid: GPUComputePipeline | undefined
  let preparingRays: Promise<void> | undefined
  const effects = {
    shadow: () => shadowDescriptor(false),
    scanShadow: () => shadowDescriptor(true),
    hempShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Hemp sun shadow',
      vertex: { module: env.module('hempSun', 'fanCutout'), entryPoint: 'hempSun', buffers: [geo] },
      fragment: { module: env.module('hempSun', 'fanCutout'), entryPoint: 'fanCutout', targets: [] },
    }),
    treeShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Tree root sun shadow',
      vertex: { module: env.module('treeSun'), entryPoint: 'treeSun', buffers: [geo] },
    }),
    poppies: () => descriptor(poppyModule(), 'poppyVS', 'poppyFS', { stems: true, depth: 'write', extra: poppyFrame }),
    poppyShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Poppy sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: poppyModule().module('poppySun'), entryPoint: 'poppySun', buffers: [poppyLayout, instanceLayout] },
    }),
    icicles: () => descriptor(frozenModule(), 'icicleVS', 'icicleFS', { vertices: instanceLayout, depth: 'write', extra: poppyFrame }),
    iceGround: () => descriptor(frozenModule(), 'iceGroundVS', 'iceGroundFS', { depth: 'write', extra: poppyFrame }),
    iceShell: () => descriptor(frozenModule(), 'iceShellVS', 'iceShellFS', { depth: 'write', extra: poppyFrame }),
    iceShellShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Ice column sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: frozenModule().module('iceShellSun'), entryPoint: 'iceShellSun', buffers: [] },
    }),
    icicleShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Icicle sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: frozenModule().module('icicleSun'), entryPoint: 'icicleSun', buffers: [instanceLayout] },
    }),
    iceGroundShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Frozen spray sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: frozenModule().module('iceGroundSun'), entryPoint: 'iceGroundSun', buffers: [] },
    }),
    frontIce: () => descriptor(frontModule(), 'frontIceVS', 'frontIceFS', { depth: 'write', extra: poppyFrame }),
    frontSea: () => descriptor(frontModule(), 'frontSeaVS', 'frontSeaFS', { depth: 'write', extra: poppyFrame }),
    frontBerg: () => descriptor(frontModule(), 'frontBergVS', 'frontBergFS', { depth: 'write', extra: poppyFrame }),
    frontFall: () => descriptor(frontModule(), 'frontFallVS', 'frontFallFS', { depth: 'read', transparent: true, extra: poppyFrame }),
    frontMist: () => descriptor(frontModule(), 'frontMistVS', 'frontMistFS', { depth: 'read', transparent: true, extra: poppyFrame }),
    grove: () => descriptor(groveModule(), 'groveVS', 'groveFS', { vertices: groveLayout, depth: 'write', extra: poppyFrame }),
    groveShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Palm grove sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: groveModule().module('groveSun'), entryPoint: 'groveSun', buffers: [groveLayout] },
    }),
    vines: () => descriptor(vineModule(), 'vineVS', 'vineFS', { vertices: vineLayout, depth: 'write', extra: poppyFrame }),
    vineLee: () => descriptor(vineModule(), 'vineLeeVS', 'vineLeeFS', { vertices: leeLayout, depth: 'read', transparent: true, extra: poppyFrame }),
    vineShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Vine sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: vineModule().module('vineSun'), entryPoint: 'vineSun', buffers: vineLayout },
    }),
    mossBank: () => mossCoat('moss', 'Bank'),
    mossScan: () => mossCoat('moss', 'Scan'),
    mossRoot: () => mossCoat('moss', 'Root'),
    mossSlide: () => mossCoat('moss', 'Slide'),
    mossBeside: () => mossCoat('moss', 'Beside'),
    lichenBank: () => mossCoat('lichen', 'Bank'),
    lichenScan: () => mossCoat('lichen', 'Scan'),
    lichenRoot: () => mossCoat('lichen', 'Root'),
    lichenSlide: () => mossCoat('lichen', 'Slide'),
    lichenBeside: () => mossCoat('lichen', 'Beside'),
    mossStrands: () => descriptor(mossModule(), 'strandVS', 'strandFS', { depth: 'write', transparent: true, extra: strandFrame }),
    deer: () => descriptor(deerModule(), 'deerVS', 'deerFS', { vertices: deerLayout, depth: 'write', extra: deerFrame }),
    deerHead: () => descriptor(deerModule(), 'deerHeadVS', 'deerHeadFS', { vertices: skinLayout, depth: 'write', extra: deerFrame }),
    deerHair: () => descriptor(deerModule(), 'deerHairVS', 'deerHairFS', { vertices: hairLayout, strip: true, depth: 'write', extra: deerFrame }),
    deerFur: () => descriptor(deerModule(), 'deerFurVS', 'deerFurFS', { vertices: furLayout, strip: true, depth: 'write', extra: deerFrame }),
    deerGround: () => descriptor(deerModule(), 'deerGroundVS', 'deerGroundFS', { depth: 'read', transparent: true, extra: deerFrame }),
    deerShadow: () => deerSun('deerSun', deerLayout),
    deerHeadShadow: () => deerSun('deerHeadSun', skinLayout),
    sphere: () => sphereDescriptor('sphereVS', 'sphereFS'),
    drips: () => sphereDescriptor('dripVS', 'dripFS'),
    probePool: () => descriptor(surface,'poolVS','probePoolFS',{depth:'write',extra:probeInputs}),
    rayLight: () => descriptor(surface, 'rayVS', 'rayFS', { transparent: true, extra: rays }),
    reflectedColumns: () => descriptor(grade, 'quad', 'reflectedColumnsFS', { extra: poolCover }),
    addColumns: () => descriptor(grade, 'quad', 'addColumnsFS', { extra: poolCover, transparent: true, glow: true }),
    highlights: () => descriptor(grade, 'quad', 'highlightsFS', { extra: bright }),
    horizontalGlow: () => descriptor(grade, 'quad', 'horizontalGlowFS', { extra: lens }),
    shutter: () => descriptor(grade, 'quad', 'shutterFS', { extra: finish }),
    leafEdges: () =>
      descriptor(env, 'scanVS', 'leafEdgesFS', { scanned: true, transparent: true, depth: 'read' }),
    poolLeaves: () =>
      descriptor(env, 'poolLeavesVS', 'poolLeavesFS', { scanned: true, transparent: true, depth: 'read' }),
    bambooRim: () => descriptor(bambooEdges(), 'bambooEdgesVS', 'bambooRimFS',
      { without: ['lake', 'gorge'], geometry: true, transparent: true, depth: 'write', extra: bankPhase, flooding: true }),
    bambooWisp: () => descriptor(bambooEdges(), 'bambooEdgesVS', 'bambooWispFS',
      { without: ['lake', 'gorge'], geometry: true, transparent: true, depth: 'read', extra: bankPhase, flooding: true }),
    bridgeRail: () => descriptor(bridgeRail(), 'railVS', 'railFS',
      { without: ['lake', 'objects'], transparent: true, depth: 'write', extra: bankPhase, flooding: true }),
    extended: () => descriptor(grade, 'quad', 'finish', { output: FLOAT, extra: finish }),
    litDrums: () => descriptor(drops, 'litDrumVS', 'barrelFS', { depth: 'read', transparent: true }),
    barrels: () => descriptor(env, 'barrelVS', 'barrelFS', { depth: 'read', transparent: true }),
    outfalls: () => descriptor(env, 'outfallVS', 'outfallFS', { depth: 'write', transparent: true }),
    shards: () => descriptor(env, 'shardVS', 'shardFS', { depth: 'write' }),
    forgePour: () =>
      descriptor(forgeModule(), 'forgePourVS', 'forgePourFS', { depth: 'write', transparent: true }),
    forgeSparks: () =>
      descriptor(forgeModule(), 'forgeSparkVS', 'forgeSparkFS', { depth: 'read', transparent: true }),
    shardGlow: () => descriptor(env, 'shardGlowVS', 'shardGlowFS', { depth: 'read', transparent: true }),
    bolt: () => descriptor(drops, 'boltVS', 'boltFS', { depth: 'read', transparent: true }),
    bubble: () => descriptor(drops, 'bubbleVS', 'bubbleFS', { depth: 'write', transparent: true }),
    motes: () => descriptor(drops, 'moteVS', 'moteFS', { depth: 'read', transparent: true, extra: airDepth }),
    vapor: () => descriptor(drops, 'vaporVS', 'plumeFS', { depth: 'read', transparent: true }),
    logs: () => descriptor(drops, 'logVS', 'logFS', { depth: 'write' }),
    flame: () => descriptor(drops, 'flameVS', 'flameFS', { depth: 'write', transparent: true }),
    lavaFlame: () => descriptor(drops, 'lavaFlameVS', 'lavaFlameFS', { depth: 'read', transparent: true }),
    lavaMap: () => descriptor(drops, 'lavaMapVS', 'lavaMapFS'),
    lavaBoxes: () => descriptor(drops, 'lavaMapVS', 'lavaBoxFS', { extra: fireMapInput }),
    lavaBlaze: () => descriptor(drops, 'lavaBlazeVS', 'lavaBlazeFS', { depth: 'read', transparent: true, extra: fireInputs }),
    lavaStrands: () => descriptor(drops, 'lavaStrandVS', 'lavaStrandFS', { depth: 'read', transparent: true }),
    plume: () => descriptor(drops, 'plumeVS', 'plumeFS', { depth: 'read', transparent: true }),
    weather: () => descriptor(drops, 'weatherVS', 'weatherFS', { depth: 'read', transparent: true }),
    rainContacts: () => descriptor(drops, 'rainContactVS', 'rainContactFS', { rows: 1, depth: 'read', transparent: true }),
    floor: () => descriptor(env, 'floorVS', 'rockFS', { without: everyPart, depth: 'write', extra: bankPhase }),
    built: () => descriptor(env, 'rockVS', 'builtFS', { geometry: true, depth: 'write', extra: bankPhase }),
    floodRocks: () =>
      descriptor(env, 'rockVS', 'rockFS', { without: everyPart, geometry: true, depth: 'write', extra: bankPhase, flooding: true }),
    floodBuilt: () =>
      descriptor(env, 'rockVS', 'builtFS', { geometry: true, depth: 'write', extra: bankPhase, flooding: true }),
    floodScanned: () => descriptor(env, 'scanVS', 'scanFS', { scanned: true, depth: 'write', extra: bankPhase, flooding: true }),
    ice: () => descriptor(drops, 'iceVS', 'iceFS', { depth: 'write', transparent: true }),
    curtain: () => sheet(drops, 'write'),
    glisten: () => sheet(drops, 'read'),
    realCurtain: () => sheet(drops, 'write', 'Real'),
    realGlisten: () => sheet(drops, 'read', 'Real'),
    surgeCurtain: () => sheet(drops, 'write', 'Surge'),
    surgeGlisten: () => sheet(drops, 'read', 'Surge'),
    kindsCurtain: () => sheet(drops, 'write', 'Kinds'),
    kindsGlisten: () => sheet(drops, 'read', 'Kinds'),
    // The same passes where the main falls strike rock.
    struckCurtain: () => sheet(struckDrops(), 'write'),
    struckGlisten: () => sheet(struckDrops(), 'read'),
    struckRealCurtain: () => sheet(struckDrops(), 'write', 'Real'),
    struckRealGlisten: () => sheet(struckDrops(), 'read', 'Real'),
    struckSurgeCurtain: () => sheet(struckDrops(), 'write', 'Surge'),
    struckSurgeGlisten: () => sheet(struckDrops(), 'read', 'Surge'),
    struckKindsCurtain: () => sheet(struckDrops(), 'write', 'Kinds'),
    struckKindsGlisten: () => sheet(struckDrops(), 'read', 'Kinds'),
    partedCurtain: () => sheet(partedDrops(), 'write'),
    partedGlisten: () => sheet(partedDrops(), 'read'),
    partedRealCurtain: () => sheet(partedDrops(), 'write', 'Real'),
    partedRealGlisten: () => sheet(partedDrops(), 'read', 'Real'),
    partedSurgeCurtain: () => sheet(partedDrops(), 'write', 'Surge'),
    partedSurgeGlisten: () => sheet(partedDrops(), 'read', 'Surge'),
    partedKindsCurtain: () => sheet(partedDrops(), 'write', 'Kinds'),
    partedKindsGlisten: () => sheet(partedDrops(), 'read', 'Kinds'),
    coursesCurtain: () => sheet(courseDrops(), 'write'),
    coursesGlisten: () => sheet(courseDrops(), 'read'),
    coursesRealCurtain: () => sheet(courseDrops(), 'write', 'Real'),
    coursesRealGlisten: () => sheet(courseDrops(), 'read', 'Real'),
    coursesSurgeCurtain: () => sheet(courseDrops(), 'write', 'Surge'),
    coursesSurgeGlisten: () => sheet(courseDrops(), 'read', 'Surge'),
    coursesKindsCurtain: () => sheet(courseDrops(), 'write', 'Kinds'),
    coursesKindsGlisten: () => sheet(courseDrops(), 'read', 'Kinds'),
    coursesSpray: () => descriptor(courseDrops(), 'sprayVS', 'particleFS', { depth: 'read', transparent: true, extra: airDepth }),
    coursesMistSpray: () => veiledSpray('courses'),
    coursesMotes: () => descriptor(courseDrops(), 'moteVS', 'moteFS', { depth: 'read', transparent: true, extra: airDepth }),
    upperPool: () => descriptor(courseDrops(), 'upperPoolVS', 'upperPoolFS', { depth: 'write', transparent: true, extra: curtainInputs }),
    struckSpray: () => descriptor(struckDrops(), 'sprayVS', 'particleFS', { depth: 'read', transparent: true, extra: airDepth }),
    partedSpray: () => descriptor(partedDrops(), 'sprayVS', 'particleFS', { depth: 'read', transparent: true, extra: airDepth }),
    mistLayer: () => descriptor(mistModule('clear'), 'mistLayerVS', 'mistLayerFS', { transparent: true, extra: mist('clear').view }),
    boilLayer: () => descriptor(fogModule(), 'mistLayerVS', 'boilLayerFS', { transparent: true, extra: boilingMist().view }),
    redwoodAir: () => descriptor(forestModule(), 'redAirVS', 'redAirFS', { transparent: true, extra: redwoodAir().view }),
    redwoodFar: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Redwoods from the sun',
      layout: layout(sunFrame, redwoodShapes),
      vertex: { module: redwoodModule().module('redFarSun'), entryPoint: 'redFarSun' },
    }),
    mistSpray: () => veiledSpray('clear'),
    struckMistSpray: () => veiledSpray('struck'),
    partedMistSpray: () => veiledSpray('parted'),
    // The placed rocks, the water over them and the water that leaves them.
    placedStone: () => descriptor(placedStones(), 'scanVS', 'placedStoneFS', { scanned: true, depth: 'write', extra: bankPhase }),
    floodPlacedStone: () =>
      descriptor(placedStones(), 'scanVS', 'placedStoneFS', { scanned: true, depth: 'write', extra: bankPhase, flooding: true }),
    rockSheet: () => descriptor(wetRock(), 'rockSheetVS', 'rockSheetFS', { depth: 'read', transparent: true }),
    rockWater: () =>
      descriptor(wetRock(), 'rockWaterVS', 'rockWaterFS', { scanned: true, transparent: true, depth: 'read' }),
    rockSplash: () => descriptor(wetRock(), 'rockSplashVS', 'rockSplashFS', { depth: 'read', transparent: true }),
    mistRockSplash: () =>
      descriptor(wetRock(), 'rockSplashVS', 'mistRockSplashFS', { depth: 'read', transparent: true, extra: mist('parted').spray }),
    slideStone: () => descriptor(slideRock(), 'slideStoneVS', 'rockFS', { without: everyPart, geometry: true, depth: 'write', extra: bankPhase }),
    floodSlideStone: () =>
      descriptor(slideRock(), 'slideStoneVS', 'rockFS', { without: everyPart, geometry: true, depth: 'write', extra: bankPhase, flooding: true }),
    slideSheet: () => descriptor(slideWater(), 'slideVS', 'slideFS', { without: ['stain'], depth: 'read', transparent: true }),
    slideOver: () => descriptor(slideWater(), 'slideVS', 'slideOverFS', { without: ['stain'], depth: 'read', transparent: true, extra: poolCover }),
    slideSpray: () => descriptor(slideWater(), 'slideSprayVS', 'slideSplashFS', { depth: 'read', transparent: true }),
    mistSlideSpray: () =>
      descriptor(slideWater(), 'slideSprayVS', 'mistSlideSplashFS', { depth: 'read', transparent: true, extra: mist('clear').spray }),
    glass: () => descriptor(drops, 'bodiesVS', 'lensFS', { depth: 'write', extra: lens }),
    bodies: () => descriptor(drops, 'solidVS', 'solidFS', { depth: 'write' }),
    crown: () => descriptor(drops, 'crownVS', 'crownFS', { depth: 'read', transparent: true }),
    dataBus: () => descriptor(grade, 'quad', 'dataBusFS', { extra: finish, output: FLOAT }),
    rescan: () => descriptor(grade, 'rescanVS', 'rescanFS', { extra: finish, strip: true, output: FLOAT }),
    rack: () => descriptor(grade, 'quad', 'videoRackFS', { extra: finish, output: FLOAT }),
    display: () => descriptor(grade, 'quad', 'display', { extra: finish, output: format }),
    displayHDR: () => descriptor(grade, 'quad', 'display', { extra: finish, output: FLOAT }),
  }
  const effect = (key: keyof typeof effects) => optional(key, effects[key])
  const redwood = (key: string) => {
    const { vertex, fragment, rows, blend: transparent = false } = redwoodPasses.get(key)!
    return () => descriptor(redwoodModule(), vertex, fragment, { rows, depth: transparent ? 'read' : 'write', transparent, extra: transparent ? redwoodHaze : redwoodFrame })
  }
  const redwoodSun = (key: string) => {
    const { sun = '', sunCut, rows } = redwoodPasses.get(key)!
    const module = redwoodModule().module(...sunCut ? [sun, sunCut] : [sun])
    return (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: `Redwood shadow, ${key}`,
      layout: layout(sunFrame, redwoodFrame),
      vertex: { module, entryPoint: sun, buffers: [rowLayout(rows)] },
      ...sunCut ? { fragment: { module, entryPoint: sunCut, targets: [] } } : {},
    })
  }
  const redwoodShadows = () => [() => warm('redwoodFar', effects.redwoodFar),
    ...[...redwoodPasses].flatMap(([key, { sun }]) => sun ? [() => warm(`redwood sun ${key}`, redwoodSun(key))] : [])]
  // Queue the large water and bank shaders first. Build exactly the same
  // descriptors for asynchronous startup and immediate offscreen rendering.
  const core = {
    pool: descriptor(surface, 'poolVS', 'poolFS', { without: initial('pool', 'stain', 'lake'), extra: water }),
    rocks: descriptor(env, 'rockVS', 'rockFS', { without: initial('rocks', ...everyPart), geometry: true, depth: 'write', extra: bankPhase }),
    spray: descriptor(drops, 'sprayVS', 'particleFS', { without: initial('spray'), depth: 'read', transparent: true, extra: airDepth }),
    sky: descriptor(env, 'quad', 'atmosphere', { without: initial('sky'), depth: 'read', extra: panorama }),
    output: descriptor(grade, 'quad', 'finish', { extra: finish, output: format }),
    captureSky: descriptor(env, 'quad', 'captureSky', { without: initial('captureSky'), extra: panorama }),
    scanned: descriptor(env, 'scanVS', 'scanFS', { without: initial('scanned'), scanned: true, depth: 'write', extra: bankPhase }),
    filterSky: descriptor(env, 'quad', 'filterSky', { extra: panorama }),
    bloom: descriptor(grade, 'quad', 'bloomFS', { extra: poolCover }),
  }
  /** The same pass with a part of its shaders that it is usually compiled without. */
  function twin({ fragment, ...spec }: GPURenderPipelineDescriptor, parts: readonly ShaderPart[], name: string, constants = {}): GPURenderPipelineDescriptor {
    const module = withPart(spec.vertex.module, ...parts)
    return { ...spec, label: `${spec.label} ${name}`, vertex: { ...spec.vertex, module },
      ...(fragment ? { fragment: { ...fragment, module, constants: { ...fragment.constants, ...constants } } } : {}) }
  }
  const stainedSpec = (pass: StainedPass) => () =>
    twin(pass === 'pool' ? core[pass] : effects[pass](), ['stain', 'water', 'lighting'], 'stained', { stainedWater: 1 })
  const stained = (pass: StainedPass) => optional(`stained ${pass}`, stainedSpec(pass))
  /** The falls while they boil away in mid-air. */
  const boilingSpec = (part: Part, rock: Rock, look: FallsLook, stain: boolean) => () => {
    const spec = sheet(boilingDrops(rock), part === 'Curtain' ? 'write' : 'read', look)
    return stain ? twin(spec, ['stain'], 'stained', { stainedWater: 1 }) : spec
  }
  const boilingKey = (part: Part, rock: Rock, look: FallsLook, stain: boolean) =>
    `boiling ${stain ? 'stained ' : ''}${fallsPass(part, rock, look)}`
  const xmas = (key: string) => () => {
    const { vertex, fragment, rows, blend } = xmasPasses.get(key)!
    return descriptor(xmasModule(), vertex, fragment, { vertices: rowLayout(rows), depth: blend ? 'read' : 'write', transparent: !!blend, glow: blend === 'glow', extra: xmasFrame })
  }
  const xmasSun = (key: string) => (): GPURenderPipelineDescriptor => {
    const { sun = '', sunCut, rows } = xmasPasses.get(key)!, module = xmasModule().module(...sunCut ? [sun, sunCut] : [sun])
    return {
      ...shadowDescriptor(false),
      label: `Christmas shadow, ${key}`,
      layout: layout(sunFrame, xmasFrame),
      vertex: { module, entryPoint: sun, buffers: [rowLayout(rows)] },
      ...(sunCut ? { fragment: { module, entryPoint: sunCut, targets: [] } } : {}),
    }
  }
  const landSpec = (pass: LandPass, own: readonly LandPart[]) => () =>
    own.reduce((spec, part) => {
      const parts: ShaderPart[] = [part, 'water', 'lighting']
      if (part === 'objects' && !own.includes('gorge')) parts.push('regionalObjects')
      return twin(spec, parts, landNames[part])
    },
      pass === 'stained pool' ? stainedSpec('pool')() : pass === 'pool' || pass === 'rocks' ? core[pass] : effects[pass]())
  const lands = new Map<string, Promise<void> | undefined>()
  const detailed = (pass: FirstPass) => () =>
    twin(pass === 'curtain' || pass === 'glisten' || pass === 'realGlisten' || pass === 'realCurtain' ? effects[pass]() : core[pass],
      firstParts[pass], 'complete')
  const opening = new WeakMap<GPURenderPipeline, FirstPass>()
  function track(key: string, pipeline: GPURenderPipeline) {
    if (plain && Object.hasOwn(firstParts, key)) opening.set(pipeline, key as FirstPass)
    return pipeline
  }
  const library = {
    format,
    plain,
    warmDetails(needs: OpeningDetails, shaped?: boolean) {
      for (const key of firstPasses) if (needs[key])
        warm(`complete ${key}`, detailed(key), key === 'captureSky' ? undefined : shaped)
    },
    /** Resolve the material before choosing the matching mask attachments.
     * A second renderer or a reflection may use a different scene this frame. */
    forView(needs: OpeningDetails | undefined, target: Variant = ordinary): Variant {
      if (!needs || !firstPasses.some((key) => needs[key])) return target
      return (pipeline) => {
        const key = opening.get(pipeline)
        return target(key && needs[key] ? optional(`complete ${key}`, detailed(key)) : pipeline)
      }
    },
    masked: variants.masked,
    shaped: variants.shaped,
    warmCoverage: (pipeline: GPURenderPipeline, shaped: boolean) => variants.warm(pipeline, shaped),
    warm: (key: keyof typeof effects, shaped?: boolean) => warm(key, effects[key], shaped),
    settled: () => variants.settled(),
    gather: (hints: () => void, paced?: boolean) => variants.gather(hints, paced),
    get compiling() { return variants.busy },
    lookAhead: (hints: () => void) => variants.lookAhead(hints),
    /** A grove of redwoods compiles dozens of passes, so looking ahead leaves it alone. */
    get lookingAhead() { return variants.ahead },
    /** A phone compiles one after another, and nothing ahead. */
    get oneByOne() { return variants.oneByOne },
    ready: (hints: () => void) => variants.ready(hints),
    /** Compile passes that keep their own pipelines. */
    warmOwn(key: string, start: (inTurn: typeof variants.inTurn) => Promise<unknown> | undefined) {
      const job = variants.begin(key, () => start((step) => variants.paced(() => variants.inTurn(step))))
      if (job) variants.need(job)
    },
    warmProp: (item: SceneProp, shaped?: boolean) => warm(propKey(item), () => propDescriptor(item), shaped),
    prop: (item: SceneProp) => optional(propKey(item), () => propDescriptor(item)),
    rays,
    sphereInputs,
    get probePool(){return effect('probePool')},
    get sphere() {
      return effect('sphere')
    },
    get drips() {
      return effect('drips')
    },
    get rayGrid() {
      rayGrid ??= device.createComputePipeline(rayGridSpec)
      return rayGrid
    },
    warmRayGrid() {
      if (rayGrid || !device.createComputePipelineAsync) return
      preparingRays ??= variants.begin('rayGrid', () => variants.inTurn(() => device.createComputePipelineAsync(rayGridSpec)).then(
        (pipeline) => { rayGrid ??= pipeline },
        () => { preparingRays = undefined },
      ))
      if (preparingRays) variants.queue(preparingRays)
    },
    get rayLight() {
      return effect('rayLight')
    },
    get reflectedColumns() { return effect('reflectedColumns') },
    get addColumns() { return effect('addColumns') },
    get highlights() {
      return effect('highlights')
    },
    get horizontalGlow() {
      return effect('horizontalGlow')
    },
    get shutter() {
      return effect('shutter')
    },
    get hempShadow() {
      return effect('hempShadow')
    },
    get treeShadow() {
      return effect('treeShadow')
    },
    poppyFrame,
    sunFrame,
    get poppies() {
      return effect('poppies')
    },
    get icicles() {
      return effect('icicles')
    },
    get iceGround() {
      return effect('iceGround')
    },
    get iceShell() {
      return effect('iceShell')
    },
    get frontIce() {
      return effect('frontIce')
    },
    get frontSea() {
      return effect('frontSea')
    },
    get frontBerg() {
      return effect('frontBerg')
    },
    get frontFall() {
      return effect('frontFall')
    },
    get frontMist() {
      return effect('frontMist')
    },
    get iceShellShadow() {
      return effect('iceShellShadow')
    },
    get icicleShadow() {
      return effect('icicleShadow')
    },
    get iceGroundShadow() {
      return effect('iceGroundShadow')
    },
    get poppyShadow() {
      return effect('poppyShadow')
    },
    get grove() {
      return effect('grove')
    },
    get vines() {
      return effect('vines')
    },
    get vineLee() {
      return effect('vineLee')
    },
    get vineShadow() {
      return effect('vineShadow')
    },
    get groveShadow() {
      return effect('groveShadow')
    },
    mossFrame,
    strandFrame,
    strandSteps,
    /** What moss draws and computes before its first frame, and before it stands up. */
    warmMossWork(stands: boolean) {
      this.warmOwn('moss tiles', (inTurn) => warmMossTiles(device, inTurn))
      if (stands) this.warmOwn('moss strand steps', (inTurn) => strandSteps().warm(inTurn))
    },
    get mossStrands() {
      return effect('mossStrands')
    },
    /** One plant over one kind of support. */
    coat: (plant: CoatPlant, support: CoatSupport) => effect(`${plant}${support}`),
    deerFrame,
    xmasFrame,
    xmas: (key: string) => optional(`christmas ${key}`, xmas(key)),
    xmasSun: (key: string) => optional(`christmas sun ${key}`, xmasSun(key)),
    /** The same, or nothing while it is still compiling. */
    xmasIfReady: (key: string) => cache.get(`christmas ${key}`),
    /** Every pass of a Christmas tree. A window shows the bare tree first, so nothing else compiles beside it. */
    warmXmas(shadows: boolean, shaped?: boolean, bareFirst = false) {
      const start = (key: string) => () => warm(`christmas ${key}`, xmas(key), shaped)
      const starts = [...xmasPasses].flatMap(([key, { sun }]) => [
        start(key),
        ...(shadows && sun ? [() => warm(`christmas sun ${key}`, xmasSun(key))] : []),
      ])
      // Looking ahead starts one pass at a time by itself.
      if (variants.ahead) {
        for (const begin of starts) begin()
        return
      }
      // All at once would hold up the picture, and one by one takes longer than three together.
      const inThrees = (all: typeof starts) => variants.spread(
        Array.from({ length: Math.ceil(all.length / 3) }, (_, i) => all.slice(3 * i, 3 * i + 3)).map((three) => () => {
          const jobs = three.flatMap((begin) => begin() ?? [])
          return jobs.length ? Promise.allSettled(jobs) : undefined
        }),
      )
      if (bareFirst) variants.queue(inThrees(firPasses.map(start)).then(() => inThrees(starts)))
      else void inThrees(starts)
    },
    get deer() {
      return effect('deer')
    },
    get deerHead() {
      return effect('deerHead')
    },
    get deerHair() {
      return effect('deerHair')
    },
    get deerFur() {
      return effect('deerFur')
    },
    get deerGround() {
      return effect('deerGround')
    },
    get deerShadow() {
      return effect('deerShadow')
    },
    get deerHeadShadow() {
      return effect('deerHeadShadow')
    },
    /** What a grove needs to bind its trees. */
    get redwoodLayouts() {
      return { frame: redwoodFrame, haze: redwoodHaze, shapes: redwoodShapes, bake: redwoodBark() }
    },
    get redwoodAir() {
      return redwoodAir()
    },
    get redwoodAirLayer() {
      return effect('redwoodAir')
    },
    get redwoodFar() {
      return effect('redwoodFar')
    },
    redwood: (key: string) => optional(`redwood ${key}`, redwood(key)),
    redwoodSun: (key: string) => optional(`redwood sun ${key}`, redwoodSun(key)),
    /** Everything the first frame with redwoods will ask for, or a window that shows one alone. */
    warmRedwoods(sequoia: boolean, shadows: boolean, shaped?: boolean, alone = false) {
      const inTurn = <T>(start: () => Promise<T>) => variants.inTurn(start)
      const starts: (() => Promise<unknown> | undefined)[] = redwoodBark()(sequoia).warm(inTurn)
      if (shadows) starts.push(...redwoodShadows())
      for (const [key, { only }] of redwoodPasses) {
        if (only === (alone ? 'scene' : 'window')) continue
        starts.push(() => warm(`redwood ${key}`, redwood(key), shaped))
      }
      if (!alone) starts.push(...redwoodAir().warm(inTurn), () => warm('redwoodAir', effects.redwoodAir, shaped))
      return variants.spread(starts)
    },
    /** The same for their shadows alone. */
    warmRedwoodShadows: () => variants.spread(redwoodShadows()),
    get scanShadow() {
      return effect('scanShadow')
    },
    get leafEdges() {
      return effect('leafEdges')
    },
    get poolLeaves() {
      return effect('poolLeaves')
    },
    get bambooRim() {
      return effect('bambooRim')
    },
    get bambooWisp() {
      return effect('bambooWisp')
    },
    /** Every pass that draws wet rock, compiled without holding up a frame. */
    async warmFlood(built: boolean, stones: boolean, slide: boolean, own: readonly LandPart[], shaped?: boolean) {
      if (!device.createRenderPipelineAsync) return
      await variants.ready(() => {
        const banks = ['floodRocks', ...(slide ? ['floodSlideStone'] as const : [])] as const
        if (own.length) for (const pass of banks) library.warmLand(pass, own, shaped)
        for (const key of [...(own.length ? [] : banks), 'floodScanned', ...(built ? ['floodBuilt'] as const : []),
          ...(stones ? ['floodPlacedStone'] as const : [])] as const)
          warm(key, effects[key], shaped)
      })
    },
    /** Every pass of burning lava, in the same way. */
    async warmFire(shaped?: boolean) {
      if (!device.createRenderPipelineAsync) return
      await variants.ready(() => {
        for (const key of ['lavaMap', 'lavaBoxes'] as const) warm(key, effects[key])
        for (const key of ['lavaFlame', 'lavaBlaze', 'lavaStrands'] as const) warm(key, effects[key], shaped)
      })
    },
    warmDrawing: (target: GPUTextureFormat) => warm('art:' + target, () => drawing(target)),
    drawingOutput: (target: GPUTextureFormat) => optional('art:' + target, () => drawing(target)),
    get extended() {
      return effect('extended')
    },
    globals,
    poolFrame,
    probeInputs,
    postFrame,
    skyFrame,
    panorama,
    bankPhase,
    water,
    lens,
    poolCover,
    curtainInputs,
    fireMapInput,
    fireInputs,
    airDepth,
    bright,
    finish,
    get shadow() {
      return effect('shadow')
    },
    get litDrums() {
      return effect('litDrums')
    },
    get barrels() {
      return effect('barrels')
    },
    get outfalls() {
      return effect('outfalls')
    },
    get shards() {
      return effect('shards')
    },
    get forgePour() {
      return effect('forgePour')
    },
    get forgeSparks() {
      return effect('forgeSparks')
    },
    get shardGlow() {
      return effect('shardGlow')
    },
    get bolt() {
      return effect('bolt')
    },
    get bubble() {
      return effect('bubble')
    },
    get motes() {
      return effect('motes')
    },
    /** The same wisps from the feet of the two falls of a gorge. */
    get coursesMotes() {
      return effect('coursesMotes')
    },
    get vapor() {
      return effect('vapor')
    },
    get logs() {
      return effect('logs')
    },
    get flame() {
      return effect('flame')
    },
    get lavaFlame() {
      return effect('lavaFlame')
    },
    get lavaMap() {
      return effect('lavaMap')
    },
    get lavaBoxes() {
      return effect('lavaBoxes')
    },
    get lavaBlaze() {
      return effect('lavaBlaze')
    },
    get lavaStrands() {
      return effect('lavaStrands')
    },
    get plume() {
      return effect('plume')
    },
    get weather() {
      return effect('weather')
    },
    get rainContacts() {
      return effect('rainContacts')
    },
    get built() {
      return effect('built')
    },
    get floodBuilt() {
      return effect('floodBuilt')
    },
    get floodScanned() {
      return effect('floodScanned')
    },
    get ice() {
      return effect('ice')
    },
    get placedStone() {
      return effect('placedStone')
    },
    get floodPlacedStone() {
      return effect('floodPlacedStone')
    },
    get rockSheet() {
      return effect('rockSheet')
    },
    get rockSplash() {
      return effect('rockSplash')
    },
    get rockWater() {
      return effect('rockWater')
    },
    /** The stone of the banks, with the parts that this land needs. */
    bank(pass: BankPass, own: readonly LandPart[]) {
      if (own.length) return optional([...own, pass].join(' '), landSpec(pass, own))
      return pass === 'rocks' ? built.rocks : effect(pass)
    },
    /** The pool, or the lake below a cliff. */
    poolWater(lake: boolean, stain: boolean) {
      if (lake) return optional(`lake ${stain ? 'stained pool' : 'pool'}`, landSpec(stain ? 'stained pool' : 'pool', ['lake']))
      return stain ? stained('pool') : built.pool
    },
    warmLand(pass: LandPass, own: readonly LandPart[], shaped?: boolean) {
      if (own.length || (pass !== 'rocks' && pass !== 'pool')) warm([...own, pass].join(' '), landSpec(pass, own), shaped)
      else if (shaped !== undefined) variants.warm(built[pass], shaped)
    },
    /** A land with parts was drawn with its own form of this pass, and the plain one is missing. */
    displaced(pass: LandPass, shaped?: boolean) {
      const plain = pass === 'rocks' || pass === 'pool' ? built[pass] : cache.get(pass)
      return landForms.some((own) => {
        const form = cache.get([...own, pass].join(' '))
        return !!form && (!plain || (shaped !== undefined && variants.has(form, shaped) && !variants.has(plain, shaped)))
      })
    },
    missing(pass: 'built' | 'floodBuilt', shaped?: boolean) {
      const known = cache.get(pass)
      return !known || (shaped !== undefined && !variants.has(known, shaped))
    },
    /** Compile what a land is drawn with that others are not, and give nothing
     * once it is there. What failed is built when it is drawn. */
    land(key: string, hints: () => void) {
      if (!lands.has(key)) lands.set(key, variants.ready(hints).then(() => { lands.set(key, undefined) }))
      return lands.get(key)
    },
    slideSheet(stain: boolean) {
      return stain ? stained('slideSheet') : effect('slideSheet')
    },
    /** The same water once more, where the pool has covered it. */
    slideOver(stain: boolean) {
      return stain ? stained('slideOver') : effect('slideOver')
    },
    /** The rail of the footbridge over a gorge. */
    get bridgeRail() {
      return effect('bridgeRail')
    },
    /** The pool between the two falls of a gorge. */
    get upperPool() {
      return effect('upperPool')
    },
    get slideSpray() {
      return effect('slideSpray')
    },
    get mistSlideSpray() {
      return effect('mistSlideSpray')
    },
    get mistRockSplash() {
      return effect('mistRockSplash')
    },
    get curtain() { return effect('curtain') },
    falls(part: Part, rock: Rock, look: FallsLook, stain = false, boil = false) {
      if (boil) return optional(boilingKey(part, rock, look, stain), boilingSpec(part, rock, look, stain))
      const pass = fallsPass(part, rock, look)
      if (stain) return stained(pass)
      return effect(pass)
    },
    /** Whether the strands in front of these falls can be drawn without compiling anything. */
    hasGlisten(rock: Rock, look: FallsLook, stain: boolean, boil: boolean, shaped?: boolean) {
      const pass = fallsPass('Glisten', rock, look)
      const known = cache.get(boil ? boilingKey('Glisten', rock, look, stain) : stain ? `stained ${pass}` : pass)
      return !!known && (shaped === undefined || variants.has(known, shaped))
    },
    /** Stained falls in each of these looks or on the rock of a slide, and the pool below them. */
    warmStained(looks: Iterable<FallsLook>, rock: Rock, glisten: boolean, slide: boolean, lake: boolean, shaped?: boolean) {
      const passes = new Set<StainedPass>(slide ? ['slideSheet', 'slideOver'] : [])
      if (lake) library.warmLand('stained pool', ['lake'], shaped)
      else passes.add('pool')
      for (const look of looks) for (const kind of ['clear', rock] as const) {
        passes.add(fallsPass('Curtain', kind, look))
        if (glisten) passes.add(fallsPass('Glisten', kind, look))
      }
      for (const pass of passes) warm(`stained ${pass}`, stainedSpec(pass), shaped)
    },
    /** Falls that boil, in each of these looks. */
    warmBoiling(looks: Iterable<FallsLook>, rock: Rock, glisten: boolean, stain: boolean, shaped?: boolean) {
      for (const look of looks) for (const part of glisten ? ['Curtain', 'Glisten'] as const : ['Curtain'] as const)
        for (const kind of new Set<Rock>(['clear', rock]))
          warm(boilingKey(part, kind, look, stain), boilingSpec(part, kind, look, stain), shaped)
    },
    mist: (rock: Rock, boil = false) => boil ? boilingMist() : mist(rock),
    /** Everything the first frame with mist will ask for. */
    warmMist(rock: Rock, boil: boolean, shaped?: boolean) {
      const job = variants.begin(boil ? 'mist:boiling' : 'mist:' + rock, () =>
        library.mist(rock, boil).warm((start) => variants.paced(() => variants.inTurn(start))))
      if (job) variants.queue(job)
      const layer = boil ? 'boilLayer' : 'mistLayer'
      warm(layer, effects[layer], shaped)
      const spray = rock === 'clear' ? 'mistSpray' : `${rock}MistSpray` as const
      warm(spray, effects[spray], shaped)
    },
    mistLayer: (boil: boolean) => effect(boil ? 'boilLayer' : 'mistLayer'),
    /** Spray, with the mist that hangs in front of it if there is any. */
    drops(rock: Rock, veiled: boolean) {
      if (rock === 'clear') return veiled ? effect('mistSpray') : built.spray
      return effect(veiled ? `${rock}MistSpray` : `${rock}Spray`)
    },
    get glass() {
      return effect('glass')
    },
    get bodies() {
      return effect('bodies')
    },
    get crown() {
      return effect('crown')
    },
    get dataBus() { return effect('dataBus') },
    get rack() { return effect('rack') },
    get rescan() { return effect('rescan') },
    get display() {
      return effect('display')
    },
    get displayHDR() {
      return effect('displayHDR')
    },
  }
  type Pass = keyof typeof core
  const passes = Object.keys(core) as Pass[]
  // Assign into the library to preserve its optional effect getters.
  const built = {} as Record<Pass, GPURenderPipeline>
  return {
    /** Effects can be queued here at once. The shared passes are missing until
     * now() or prepare() has finished. */
    library: library as typeof library & typeof built,
    now() {
      for (const pass of passes) built[pass] = track(pass, variants.create(core[pass]))
      if (firstCurtain) effect(firstCurtain)
      return Object.assign(library, built)
    },
    /** Queue the early hints after the pool, which takes longest. Phones
     * prepare one pass at a time, including the selected sheet. */
    async prepare(serial = false, hints: readonly Effect[] = []) {
      if (!device.createRenderPipelineAsync) return this.now()
      const compile = async (spec: GPURenderPipelineDescriptor) => {
        try {
          return variants.remember(await device.createRenderPipelineAsync(spec), spec)
        } catch (error) {
          // A rejected mobile shader can lose the device. Repeating it
          // synchronously reports only the later invalid pipeline instead.
          if (serial && error instanceof Error && 'reason' in error && error.reason === 'validation')
            throw Error(`WebGPU could not compile ${spec.label}. ${error.message}`)
          return variants.create(spec)
        }
      }
      const build = async (pass: Pass) => {
        built[pass] = track(pass, await compile(core[pass]))
      }
      const buildCurtain = async () => {
        if (firstCurtain) cache.set(firstCurtain, track(firstCurtain, await compile(effects[firstCurtain]())))
      }
      if (serial) {
        variants.takeTurns()
        for (const pass of passes) await build(pass)
        await buildCurtain()
      } else {
        const shared = passes.map((pass) => {
          const job = build(pass)
          if (pass === 'pool') for (const key of hints) warm(key, effects[key])
          return job
        })
        if (firstCurtain) shared.push(buildCurtain())
        await Promise.all(shared)
      }
      return Object.assign(library, built)
    },
  }
}
