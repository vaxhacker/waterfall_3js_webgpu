import type { LandPart } from '@waterfallsim/studio/scene/land-parts'
import type { FallsLook } from '@waterfallsim/studio/scene/real-falls'
import { xmasPasses } from '@waterfallsim/studio/graphics/christmas/passes'
import { deerLayout, furLayout, hairLayout, skinLayout } from '@waterfallsim/studio/graphics/deer-layouts'
import { type MistPlan, mistPlan } from '@waterfallsim/studio/graphics/mist'
import type { CoatPlant, CoatSupport } from '@waterfallsim/studio/graphics/moss-coat'
import { type StrandPlan, strandPlan } from '@waterfallsim/studio/graphics/moss-plan'
import { partPass, rowLayout } from '@waterfallsim/studio/graphics/part-passes'
import type { SceneProp } from '@waterfallsim/studio/graphics/props'
import { airPlan } from '@waterfallsim/studio/graphics/redwoods/air'
import { redwoodBake } from '@waterfallsim/studio/graphics/redwoods/materials'
import { redwoodPasses } from '@waterfallsim/studio/graphics/redwoods/passes'
import { type PassOptions, renderDescriptors } from '@waterfallsim/studio/graphics/render-descriptors'
import { sceneLayouts } from '@waterfallsim/studio/graphics/scene-layouts'
import { type Rock, shaderLibrary } from '@waterfallsim/studio/graphics/shader-library'
import {
  type Part as ShaderPart,
  type ShaderSource,
  withPart,
} from '@waterfallsim/studio/graphics/shader-source'
import {
  DEPTH,
  FLOAT,
  geo,
  groveLayout,
  instanceLayout,
  poppyLayout,
} from '@waterfallsim/studio/graphics/vertex-layouts'
import { leeLayout, vineLayout } from '@waterfallsim/studio/graphics/vine-layouts'

/** Names of the passes for each look where no rock stands in the falls. */
const clearFalls = { Real: 'real', Surge: 'surge', Kinds: 'kinds' } as const
/** The curtain writes depth. The strands in front only read it. */
export type FallsLayer = 'Curtain' | 'Glisten'
export function fallsPass(part: FallsLayer, rock: Rock, look: FallsLook) {
  if (rock !== 'clear') return `${rock}${look}${part}` as const
  if (look) return `${clearFalls[look]}${part}` as const
  return part === 'Glisten' ? 'glisten' : 'curtain'
}
/** Only these passes have a stained-water variant. */
export type StainedPass = ReturnType<typeof fallsPass> | 'pool' | 'slideSheet' | 'slideOver'
/** Stone that can be covered by flood water. */
export type BankPass = 'rocks' | 'floodRocks' | 'floor' | 'slideStone' | 'floodSlideStone'
/** Passes specialized for lakes and objects on the bank. */
export type LandPass = BankPass | 'pool' | 'stained pool'
/** Names for optional features in GPU diagnostics. */
const landNames: Record<LandPart, string> = {
  lake: 'at a lake',
  gorge: 'in a gorge',
  objects: 'with objects',
}
const everyPart: readonly ShaderPart[] = ['lake', 'gorge', 'objects', 'regionalObjects']
export const landForms: readonly (readonly LandPart[])[] = [
  ['lake'],
  ['gorge'],
  ['objects'],
  ['lake', 'objects'],
  ['gorge', 'objects'],
]
// Only a plain visit predicts the first scene. Dye can be restored on its
// own. Other material changes still share one complete version per pass.
export const firstParts = {
  sky: ['sky', 'lake'],
  captureSky: ['sky'],
  rocks: ['lighting'],
  scanned: ['lighting'],
  curtain: ['water', 'dye', 'lighting'],
  glisten: ['water', 'dye', 'lighting'],
  realCurtain: ['water', 'dye', 'lighting'],
  realGlisten: ['water', 'dye', 'lighting'],
  spray: ['spray', 'water', 'dye', 'lighting'],
  pool: ['water', 'dye', 'lighting'],
  // Rock contact uses the same optical layers as the free sheet. Retain
  // the dye atlas so turning on pigment can reuse the same contact pass.
  struckCurtain: ['water', 'lighting'],
  struckGlisten: ['water', 'lighting'],
  struckRealCurtain: ['water', 'lighting'],
  struckRealGlisten: ['water', 'lighting'],
  struckSpray: ['spray', 'water', 'lighting'],
} as const satisfies Record<string, readonly ShaderPart[]>
export type FirstPass = keyof typeof firstParts
export const firstPasses = Object.keys(firstParts) as FirstPass[]
export type OpeningDetails = Record<FirstPass, boolean | 'dye'> & { rain?: boolean }
export const quickPasses: readonly FirstPass[] = [
  'spray',
  'scanned',
  'rocks',
  'realCurtain',
  'realGlisten',
  'pool',
  'sky',
  'captureSky',
]

/**
 * Build the shared descriptors in startup order. Optional passes stay as
 * factories so describing a scene does not compile its unused shaders.
 * Both synchronous and asynchronous callers consume the same descriptors.
 */
export function scenePasses(device: GPUDevice, format: GPUTextureFormat, plain: boolean, quick = false) {
  const initial = (key: FirstPass, ...omit: ShaderPart[]): ShaderPart[] => {
    if (!plain) return omit
    // The dry atlas exits before sampling. One shared pool avoids a second
    // cold pool shader when incoming river pigment first reaches the basin.
    if (!quick && key === 'pool') return [...omit, 'water', 'lighting']
    // Keep the ordinary glass, surges, stained and boiling variants intact.
    if (quick && quickPasses.includes(key)) omit.push('surfaceDetail')
    if (quick && (key === 'sky' || key === 'captureSky')) omit.push('stormClouds')
    return [...omit, ...firstParts[key]]
  }
  const layouts = sceneLayouts(device)
  const { layout, redwoods } = layouts
  const {
    postFrame,
    panorama,
    skyFrame,
    poolFrame,
    probeInputs,
    bankPhase,
    water,
    rays,
    lens,
    poolCover,
    fireMapInput,
    fireInputs,
    airDepth,
    curtainInputs,
    sphereInputs,
    bright,
    finish,
    poppyFrame,
    mossFrame,
    strandFrame,
    deerFrame,
    xmasFrame,
    sunFrame,
  } = layouts.groups
  const shaders = shaderLibrary(device)
  const { landscape: env, cascade: drops, surface, grade } = shaders

  const descriptor = renderDescriptors(layouts)
  const mistPlans: Partial<Record<Rock, MistPlan>> = {}
  const mist = (rock: Rock) => (mistPlans[rock] ??= mistPlan(device, shaders.mist(rock)))
  let fogPlan: MistPlan | undefined
  const boilingMist = () => (fogPlan ??= mistPlan(device, shaders.steam()))

  let strands: StrandPlan | undefined
  const strandSteps = () => (strands ??= strandPlan(device, shaders.moss()))
  function mossCoat(plant: CoatPlant, support: CoatSupport) {
    const scanned = support === 'Scan'
    return descriptor(shaders.moss(), `${plant}${support}VS`, `${plant}FS`, {
      without: support === 'Slide' ? [] : ['slide'],
      buffers: scanned ? [geo, instanceLayout] : [geo],
      depth: 'write',
      blend: 'over',
      extra: mossFrame,
    })
  }

  let forestAir: ReturnType<typeof airPlan> | undefined
  const redwoodAir = () => (forestAir ??= airPlan(device, shaders.forestFog()))
  let bark: ReturnType<typeof redwoodBake> | undefined
  const redwoodBark = () => (bark ??= redwoodBake(device))

  const post = (fragment: string, options: PassOptions) =>
    descriptor(grade, 'quad', fragment, { frame: postFrame, ...options })
  // Ordinary and Real falls can specialize the optics with or without rock contact.
  function sheetOmissions(source: ShaderSource, depth: 'write' | 'read', look: FallsLook): ShaderPart[] {
    if (look === 'Surge' || look === 'Kinds') return ['stain']
    if (source !== drops) {
      if (source !== shaders.struck()) return ['stain']
      if (look === 'Real')
        return initial(depth === 'write' ? 'struckRealCurtain' : 'struckRealGlisten', 'stain')
      return initial(depth === 'write' ? 'struckCurtain' : 'struckGlisten', 'stain')
    }
    if (look === 'Real') return initial(depth === 'write' ? 'realCurtain' : 'realGlisten', 'stain')
    return initial(depth === 'write' ? 'curtain' : 'glisten', 'stain')
  }
  const sheet = (source: ShaderSource, depth: 'write' | 'read', look: FallsLook = '') =>
    descriptor(source, 'fallsVS', 'fallsFS', {
      falls: look,
      depth,
      blend: depth === 'write' ? 'sheet' : 'over',
      extra: curtainInputs,
      without: sheetOmissions(source, depth, look),
    })
  const veiledSpray = (rock: Rock) =>
    descriptor(shaders.mist(rock), 'sprayVS', 'mistSprayFS', {
      depth: 'read',
      blend: 'over',
      extra: mist(rock).spray,
    })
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
    vertex: { module: shaders.deer().module(vs), entryPoint: vs, buffers: [buffer] },
  })
  function sphereDescriptor(vertex: string, fragment: string) {
    return descriptor(shaders.lenses(), vertex, fragment, { depth: 'write', extra: sphereInputs })
  }
  function propSource(module: SceneProp['module']): ShaderSource {
    switch (module) {
      case 'saver':
      case 'archive':
        return shaders.breakfast()
      case 'landscape':
        return env
      case 'pond':
        return shaders.pond()
      case 'cascade':
        return drops
    }
  }
  const propDescriptor = (item: SceneProp) =>
    descriptor(propSource(item.module), item.vertex, item.fragment, {
      buffers: 'generate' in item.geometry ? [geo] : [],
      depth: item.transparent ? 'read' : 'write',
      blend: item.transparent ? 'over' : undefined,
    })
  const drawing = (output: GPUTextureFormat) => post('finish', { extra: finish, output, drawing: true })
  const rayGridSpec: GPUComputePipelineDescriptor = {
    label: 'Refracting surface',
    layout: 'auto',
    compute: { module: surface.module('prepareRays'), entryPoint: 'prepareRays' },
  }
  // A pass with one public name is available both as a lazy property
  // on the library and as a warm-up hint with exactly the same recipe.
  const named = {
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
    poppies: () =>
      descriptor(shaders.poppies(), 'poppyVS', 'poppyFS', {
        buffers: [poppyLayout, instanceLayout],
        depth: 'write',
        extra: poppyFrame,
      }),
    poppyShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Poppy sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: {
        module: shaders.poppies().module('poppySun'),
        entryPoint: 'poppySun',
        buffers: [poppyLayout, instanceLayout],
      },
    }),
    icicles: () =>
      descriptor(shaders.iceCone(), 'icicleVS', 'icicleFS', {
        buffers: [instanceLayout],
        depth: 'write',
        extra: poppyFrame,
      }),
    iceGround: () =>
      descriptor(shaders.iceCone(), 'iceGroundVS', 'iceGroundFS', { depth: 'write', extra: poppyFrame }),
    iceShell: () =>
      descriptor(shaders.iceCone(), 'iceShellVS', 'iceShellFS', { depth: 'write', extra: poppyFrame }),
    iceShellShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Ice column sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: shaders.iceCone().module('iceShellSun'), entryPoint: 'iceShellSun', buffers: [] },
    }),
    icicleShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Icicle sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: {
        module: shaders.iceCone().module('icicleSun'),
        entryPoint: 'icicleSun',
        buffers: [instanceLayout],
      },
    }),
    iceGroundShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Frozen spray sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: shaders.iceCone().module('iceGroundSun'), entryPoint: 'iceGroundSun', buffers: [] },
    }),
    frontIce: () =>
      descriptor(shaders.iceFront(), 'frontIceVS', 'frontIceFS', { depth: 'write', extra: poppyFrame }),
    frontSea: () =>
      descriptor(shaders.iceFront(), 'frontSeaVS', 'frontSeaFS', { depth: 'write', extra: poppyFrame }),
    frontBerg: () =>
      descriptor(shaders.iceFront(), 'frontBergVS', 'frontBergFS', { depth: 'write', extra: poppyFrame }),
    frontFall: () =>
      descriptor(shaders.iceFront(), 'frontFallVS', 'frontFallFS', {
        depth: 'read',
        blend: 'over',
        extra: poppyFrame,
      }),
    frontMist: () =>
      descriptor(shaders.iceFront(), 'frontMistVS', 'frontMistFS', {
        depth: 'read',
        blend: 'over',
        extra: poppyFrame,
      }),
    grove: () =>
      descriptor(shaders.grove(), 'groveVS', 'groveFS', {
        buffers: [groveLayout],
        depth: 'write',
        extra: poppyFrame,
      }),
    groveShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Palm grove sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: shaders.grove().module('groveSun'), entryPoint: 'groveSun', buffers: [groveLayout] },
    }),
    vines: () =>
      descriptor(shaders.vines(), 'vineVS', 'vineFS', {
        buffers: vineLayout,
        depth: 'write',
        extra: poppyFrame,
      }),
    vineLee: () =>
      descriptor(shaders.vines(), 'vineLeeVS', 'vineLeeFS', {
        buffers: [leeLayout],
        depth: 'read',
        blend: 'over',
        extra: poppyFrame,
      }),
    vineShadow: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Vine sun shadow',
      layout: layout(sunFrame, poppyFrame),
      vertex: { module: shaders.vines().module('vineSun'), entryPoint: 'vineSun', buffers: vineLayout },
    }),
    mossStrands: () =>
      descriptor(shaders.moss(), 'strandVS', 'strandFS', {
        depth: 'write',
        blend: 'over',
        extra: strandFrame,
      }),
    horses: () => descriptor(shaders.horses(), 'horseVS', 'horseFS', { buffers: [geo], depth: 'write' }),
    horseShadow: () => ({
      ...shadowDescriptor(false),
      label: 'Horse sun shadow',
      layout: layout(sunFrame),
      vertex: { module: shaders.horses().module('horseSun'), entryPoint: 'horseSun', buffers: [geo] },
    }),
    deer: () =>
      descriptor(shaders.deer(), 'deerVS', 'deerFS', {
        buffers: [deerLayout],
        depth: 'write',
        extra: deerFrame,
      }),
    deerHead: () =>
      descriptor(shaders.deer(), 'deerHeadVS', 'deerHeadFS', {
        buffers: [skinLayout],
        depth: 'write',
        extra: deerFrame,
      }),
    deerHair: () =>
      descriptor(shaders.deer(), 'deerHairVS', 'deerHairFS', {
        buffers: [hairLayout],
        strip: true,
        depth: 'write',
        extra: deerFrame,
      }),
    deerFur: () =>
      descriptor(shaders.deer(), 'deerFurVS', 'deerFurFS', {
        buffers: [furLayout],
        strip: true,
        depth: 'write',
        extra: deerFrame,
      }),
    deerGround: () =>
      descriptor(shaders.deer(), 'deerGroundVS', 'deerGroundFS', {
        depth: 'read',
        blend: 'over',
        extra: deerFrame,
      }),
    deerShadow: () => deerSun('deerSun', deerLayout),
    deerHeadShadow: () => deerSun('deerHeadSun', skinLayout),
    sphere: () => sphereDescriptor('sphereVS', 'sphereFS'),
    drips: () => sphereDescriptor('dripVS', 'dripFS'),
    probePool: () => descriptor(surface, 'poolVS', 'probePoolFS', { depth: 'write', extra: probeInputs }),
    rayLight: () => descriptor(surface, 'rayVS', 'rayFS', { blend: 'additive', extra: rays }),
    reflectedColumns: () => post('reflectedColumnsFS', { extra: poolCover }),
    addColumns: () => post('addColumnsFS', { extra: poolCover, blend: 'additive' }),
    highlights: () => post('highlightsFS', { extra: bright }),
    horizontalGlow: () => post('horizontalGlowFS', { extra: lens }),
    shutter: () => post('shutterFS', { extra: finish }),
    leafEdges: () =>
      descriptor(env, 'scanVS', 'leafEdgesFS', {
        buffers: [geo, instanceLayout],
        blend: 'over',
        depth: 'read',
      }),
    poolLeaves: () =>
      descriptor(env, 'poolLeavesVS', 'poolLeavesFS', {
        buffers: [geo, instanceLayout],
        blend: 'over',
        depth: 'read',
      }),
    bridgeRail: () =>
      descriptor(shaders.bridgeRail(), 'railVS', 'railFS', {
        without: ['lake', 'objects', 'regionalObjects'],
        blend: 'over',
        depth: 'write',
        extra: bankPhase,
        flooding: true,
      }),
    bambooRim: () =>
      descriptor(shaders.bamboo(), 'bambooEdgesVS', 'bambooRimFS', {
        without: ['lake', 'gorge'],
        buffers: [geo],
        blend: 'over',
        depth: 'write',
        extra: bankPhase,
        flooding: true,
      }),
    bambooWisp: () =>
      descriptor(shaders.bamboo(), 'bambooEdgesVS', 'bambooWispFS', {
        without: ['lake', 'gorge'],
        buffers: [geo],
        blend: 'over',
        depth: 'read',
        extra: bankPhase,
        flooding: true,
      }),
    completeOutput: () => post('finish', { drawing: false, extra: finish, output: format }),
    extended: () => post('finish', { drawing: false, output: FLOAT, extra: finish }),
    plainExtended: () =>
      post('finish', { drawing: false, output: FLOAT, extra: finish, without: ['postExtras'] }),
    litDrums: () => descriptor(drops, 'litDrumVS', 'barrelFS', { depth: 'read', blend: 'over' }),
    barrels: () => descriptor(env, 'barrelVS', 'barrelFS', { depth: 'read', blend: 'over' }),
    outfalls: () => descriptor(env, 'outfallVS', 'outfallFS', { depth: 'write', blend: 'over' }),
    shards: () => descriptor(env, 'shardVS', 'shardFS', { depth: 'write' }),
    forgePour: () =>
      descriptor(shaders.forge(), 'forgePourVS', 'forgePourFS', { depth: 'write', blend: 'over' }),
    forgeSparks: () =>
      descriptor(shaders.forge(), 'forgeSparkVS', 'forgeSparkFS', { depth: 'read', blend: 'additive' }),
    shardGlow: () => descriptor(env, 'shardGlowVS', 'shardGlowFS', { depth: 'read', blend: 'additive' }),
    bolt: () => descriptor(drops, 'boltVS', 'boltFS', { depth: 'read', blend: 'additive' }),
    bubble: () => descriptor(drops, 'bubbleVS', 'bubbleFS', { depth: 'write', blend: 'over' }),
    coursesMotes: () =>
      descriptor(shaders.courses(), 'moteVS', 'moteFS', { depth: 'read', blend: 'over', extra: airDepth }),
    upperPool: () =>
      descriptor(shaders.courses(), 'upperPoolVS', 'upperPoolFS', {
        depth: 'write',
        blend: 'over',
        extra: curtainInputs,
      }),
    motes: () => descriptor(drops, 'moteVS', 'moteFS', { depth: 'read', blend: 'over', extra: airDepth }),
    vapor: () => descriptor(drops, 'vaporVS', 'plumeFS', { depth: 'read', blend: 'over' }),
    logs: () => descriptor(drops, 'logVS', 'logFS', { depth: 'write' }),
    flame: () => descriptor(drops, 'flameVS', 'flameFS', { depth: 'write', blend: 'over' }),
    lavaFlame: () => descriptor(drops, 'lavaFlameVS', 'lavaFlameFS', { depth: 'read', blend: 'over' }),
    lavaMap: () => descriptor(drops, 'lavaMapVS', 'lavaMapFS'),
    lavaBoxes: () => descriptor(drops, 'lavaMapVS', 'lavaBoxFS', { extra: fireMapInput }),
    lavaBlaze: () =>
      descriptor(drops, 'lavaBlazeVS', 'lavaBlazeFS', {
        depth: 'read',
        blend: 'over',
        extra: fireInputs,
      }),
    lavaStrands: () => descriptor(drops, 'lavaStrandVS', 'lavaStrandFS', { depth: 'read', blend: 'over' }),
    plume: () => descriptor(drops, 'plumeVS', 'plumeFS', { depth: 'read', blend: 'over' }),
    leafWeather: () =>
      descriptor(drops, 'weatherVS', 'weatherFS', {
        depth: 'read',
        blend: 'over',
        without: ['precipitation'],
      }),
    weather: () => descriptor(drops, 'weatherVS', 'weatherFS', { depth: 'read', blend: 'over' }),
    rainContacts: () =>
      descriptor(drops, 'rainContactVS', 'rainContactFS', {
        buffers: [rowLayout(1)],
        depth: 'read',
        blend: 'over',
      }),
    built: () =>
      descriptor(env, 'rockVS', 'builtFS', {
        flooding: false,
        buffers: [geo],
        depth: 'write',
        extra: bankPhase,
      }),
    floodBuilt: () =>
      descriptor(env, 'rockVS', 'builtFS', {
        buffers: [geo],
        depth: 'write',
        extra: bankPhase,
        flooding: true,
      }),
    floodScanned: () =>
      descriptor(env, 'scanVS', 'scanFS', {
        buffers: [geo, instanceLayout],
        depth: 'write',
        extra: bankPhase,
        flooding: true,
      }),
    ice: () => descriptor(drops, 'iceVS', 'iceFS', { depth: 'write', blend: 'over' }),
    curtain: () => sheet(drops, 'write'),
    redwoodFar: (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: 'Redwoods from the sun',
      layout: layout(sunFrame, redwoods.shapes),
      vertex: { module: shaders.redwoods().module('redFarSun'), entryPoint: 'redFarSun' },
    }),
    // The placed rocks, the water over them and the water that leaves them.
    placedStone: () =>
      descriptor(shaders.placed(), 'scanVS', 'placedStoneFS', {
        buffers: [geo, instanceLayout],
        depth: 'write',
        extra: bankPhase,
      }),
    floodPlacedStone: () =>
      descriptor(shaders.placed(), 'scanVS', 'placedStoneFS', {
        buffers: [geo, instanceLayout],
        depth: 'write',
        extra: bankPhase,
        flooding: true,
      }),
    rockSheet: () =>
      descriptor(shaders.wetRock(), 'rockSheetVS', 'rockSheetFS', { depth: 'read', blend: 'over' }),
    rockWater: () =>
      descriptor(shaders.wetRock(), 'rockWaterVS', 'rockWaterFS', {
        buffers: [geo, instanceLayout],
        blend: 'over',
        depth: 'read',
      }),
    rockSplash: () =>
      descriptor(shaders.wetRock(), 'rockSplashVS', 'rockSplashFS', { depth: 'read', blend: 'over' }),
    mistRockSplash: () =>
      descriptor(shaders.wetRock(), 'rockSplashVS', 'mistRockSplashFS', {
        depth: 'read',
        blend: 'over',
        extra: mist('parted').spray,
      }),
    slideSpray: () =>
      descriptor(shaders.slideWater(), 'slideSprayVS', 'slideSplashFS', { depth: 'read', blend: 'over' }),
    mistSlideSpray: () =>
      descriptor(shaders.slideWater(), 'slideSprayVS', 'mistSlideSplashFS', {
        depth: 'read',
        blend: 'over',
        extra: mist('clear').spray,
      }),
    glass: () => descriptor(drops, 'bodiesVS', 'lensFS', { depth: 'write', extra: lens }),
    bodies: () => descriptor(drops, 'solidVS', 'solidFS', { depth: 'write' }),
    crown: () => descriptor(drops, 'crownVS', 'crownFS', { depth: 'read', blend: 'over' }),
    dataBus: () => post('dataBusFS', { extra: finish, output: FLOAT }),
    rescan: () =>
      descriptor(grade, 'rescanVS', 'rescanFS', {
        frame: postFrame,
        extra: finish,
        strip: true,
        output: FLOAT,
      }),
    rack: () => post('videoRackFS', { extra: finish, output: FLOAT }),
    display: () => post('display', { extra: finish, output: format }),
    displayHDR: () => post('display', { extra: finish, output: FLOAT }),
  }
  // Other passes need a choice of surface, look or shader variant.
  // They are reached through the corresponding methods below.
  const effects = {
    ...named,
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
    floor: () =>
      descriptor(env, 'floorVS', 'rockFS', {
        flooding: false,
        without: everyPart,
        depth: 'write',
        extra: bankPhase,
      }),
    floodRocks: () =>
      descriptor(env, 'rockVS', 'rockFS', {
        without: everyPart,
        buffers: [geo],
        depth: 'write',
        extra: bankPhase,
        flooding: true,
      }),
    glisten: () => sheet(drops, 'read'),
    realCurtain: () => sheet(drops, 'write', 'Real'),
    realGlisten: () => sheet(drops, 'read', 'Real'),
    surgeCurtain: () => sheet(drops, 'write', 'Surge'),
    surgeGlisten: () => sheet(drops, 'read', 'Surge'),
    kindsCurtain: () => sheet(drops, 'write', 'Kinds'),
    kindsGlisten: () => sheet(drops, 'read', 'Kinds'),
    // The same passes where the main falls strike rock.
    coursesCurtain: () => sheet(shaders.courses(), 'write'),
    coursesGlisten: () => sheet(shaders.courses(), 'read'),
    coursesRealCurtain: () => sheet(shaders.courses(), 'write', 'Real'),
    coursesRealGlisten: () => sheet(shaders.courses(), 'read', 'Real'),
    coursesSurgeCurtain: () => sheet(shaders.courses(), 'write', 'Surge'),
    coursesSurgeGlisten: () => sheet(shaders.courses(), 'read', 'Surge'),
    coursesKindsCurtain: () => sheet(shaders.courses(), 'write', 'Kinds'),
    coursesKindsGlisten: () => sheet(shaders.courses(), 'read', 'Kinds'),
    struckCurtain: () => sheet(shaders.struck(), 'write'),
    struckGlisten: () => sheet(shaders.struck(), 'read'),
    struckRealCurtain: () => sheet(shaders.struck(), 'write', 'Real'),
    struckRealGlisten: () => sheet(shaders.struck(), 'read', 'Real'),
    struckSurgeCurtain: () => sheet(shaders.struck(), 'write', 'Surge'),
    struckSurgeGlisten: () => sheet(shaders.struck(), 'read', 'Surge'),
    struckKindsCurtain: () => sheet(shaders.struck(), 'write', 'Kinds'),
    struckKindsGlisten: () => sheet(shaders.struck(), 'read', 'Kinds'),
    partedCurtain: () => sheet(shaders.parted(), 'write'),
    partedGlisten: () => sheet(shaders.parted(), 'read'),
    partedRealCurtain: () => sheet(shaders.parted(), 'write', 'Real'),
    partedRealGlisten: () => sheet(shaders.parted(), 'read', 'Real'),
    partedSurgeCurtain: () => sheet(shaders.parted(), 'write', 'Surge'),
    partedSurgeGlisten: () => sheet(shaders.parted(), 'read', 'Surge'),
    partedKindsCurtain: () => sheet(shaders.parted(), 'write', 'Kinds'),
    partedKindsGlisten: () => sheet(shaders.parted(), 'read', 'Kinds'),
    struckSpray: () =>
      descriptor(shaders.struck(), 'sprayVS', 'particleFS', {
        without: initial('struckSpray'),
        depth: 'read',
        blend: 'over',
        extra: airDepth,
      }),
    partedSpray: () =>
      descriptor(shaders.parted(), 'sprayVS', 'particleFS', {
        depth: 'read',
        blend: 'over',
        extra: airDepth,
      }),
    mistLayer: () =>
      descriptor(shaders.mist('clear'), 'mistLayerVS', 'mistLayerFS', {
        blend: 'over',
        extra: mist('clear').view,
      }),
    boilLayer: () =>
      descriptor(shaders.steam(), 'mistLayerVS', 'boilLayerFS', {
        blend: 'over',
        extra: boilingMist().view,
      }),
    redwoodAir: () =>
      descriptor(shaders.forestFog(), 'redAirVS', 'redAirFS', {
        blend: 'over',
        extra: redwoodAir().view,
      }),
    mistSpray: () => veiledSpray('clear'),
    coursesSpray: () =>
      descriptor(shaders.courses(), 'sprayVS', 'particleFS', {
        depth: 'read',
        blend: 'over',
        extra: airDepth,
      }),
    coursesMistSpray: () => veiledSpray('courses'),
    struckMistSpray: () => veiledSpray('struck'),
    partedMistSpray: () => veiledSpray('parted'),
    slideStone: () =>
      descriptor(shaders.slideRock(), 'slideStoneVS', 'rockFS', {
        flooding: false,
        without: everyPart,
        buffers: [geo],
        depth: 'write',
        extra: bankPhase,
      }),
    floodSlideStone: () =>
      descriptor(shaders.slideRock(), 'slideStoneVS', 'rockFS', {
        without: everyPart,
        buffers: [geo],
        depth: 'write',
        extra: bankPhase,
        flooding: true,
      }),
    slideSheet: () =>
      descriptor(shaders.slideWater(), 'slideVS', 'slideFS', {
        without: ['stain'],
        depth: 'read',
        blend: 'over',
      }),
    slideOver: () =>
      descriptor(shaders.slideWater(), 'slideVS', 'slideOverFS', {
        without: ['stain'],
        depth: 'read',
        blend: 'over',
        extra: poolCover,
      }),
  }
  const redwood = (key: string) => {
    const { vertex, fragment, rows, blend: transparent = false } = partPass(redwoodPasses, key)
    return () =>
      descriptor(shaders.redwoods(), vertex, fragment, {
        buffers: [rowLayout(rows)],
        depth: transparent ? 'read' : 'write',
        blend: transparent ? 'over' : undefined,
        extra: transparent ? redwoods.haze : redwoods.frame,
      })
  }
  const redwoodSun = (key: string) => {
    const { sun = '', sunCut, rows } = partPass(redwoodPasses, key)
    const module = shaders.redwoods().module(...(sunCut ? [sun, sunCut] : [sun]))
    return (): GPURenderPipelineDescriptor => ({
      ...shadowDescriptor(false),
      label: `Redwood shadow, ${key}`,
      layout: layout(sunFrame, redwoods.frame),
      vertex: { module, entryPoint: sun, buffers: [rowLayout(rows)] },
      ...(sunCut ? { fragment: { module, entryPoint: sunCut, targets: [] } } : {}),
    })
  }
  // Queue the large water and bank shaders first. Build exactly the same
  // descriptors for asynchronous startup and immediate offscreen rendering.
  const core = {
    pool: descriptor(surface, 'poolVS', 'poolFS', {
      frame: poolFrame,
      without: initial('pool', 'stain', 'lake'),
      extra: water,
    }),
    rocks: descriptor(env, 'rockVS', 'rockFS', {
      without: initial('rocks', ...everyPart),
      flooding: false,
      buffers: [geo],
      depth: 'write',
      extra: bankPhase,
    }),
    spray: descriptor(plain && !quick ? shaders.struck() : drops, 'sprayVS', 'particleFS', {
      without: initial('spray'),
      depth: 'read',
      blend: 'over',
      extra: airDepth,
    }),
    sky: descriptor(env, 'quad', 'atmosphere', { without: initial('sky'), depth: 'read', extra: panorama }),
    output: post('finish', {
      drawing: false,
      extra: finish,
      output: format,
      // Desktop keeps occlusion and camera flares in both photographic outputs.
      without: !plain ? [] : quick ? ['postExtras', 'occlusion', 'lensFlare'] : ['postExtras'],
    }),
    captureSky: descriptor(env, 'quad', 'captureSky', {
      frame: skyFrame,
      without: initial('captureSky'),
      extra: panorama,
    }),
    scanned: descriptor(env, 'scanVS', 'scanFS', {
      without: initial('scanned'),
      flooding: false,
      buffers: [geo, instanceLayout],
      depth: 'write',
      extra: bankPhase,
    }),
    filterSky: descriptor(env, 'quad', 'filterSky', { frame: skyFrame, extra: panorama }),
    bloom: post('bloomFS', { extra: poolCover }),
  }
  /** Restore optional code for a variant while retaining its layouts and render state. */
  function withFeatures(
    { fragment, ...spec }: GPURenderPipelineDescriptor,
    parts: readonly ShaderPart[],
    name: string,
    constants = {},
  ): GPURenderPipelineDescriptor {
    const module = withPart(spec.vertex.module, ...parts, 'surfaceDetail', 'stormClouds')
    return {
      ...spec,
      label: `${spec.label} ${name}`,
      vertex: { ...spec.vertex, module },
      ...(fragment
        ? { fragment: { ...fragment, module, constants: { ...fragment.constants, ...constants } } }
        : {}),
    }
  }
  const stainedSpec = (pass: StainedPass) => () =>
    withFeatures(
      pass === 'pool' ? core[pass] : effects[pass](),
      ['stain', 'water', 'dye', 'lighting'],
      'stained',
      { stainedWater: 1 },
    )
  /** The falls while they boil away in mid-air. */
  const boilingSpec = (part: FallsLayer, rock: Rock, look: FallsLook, stain: boolean) => () => {
    const spec = sheet(shaders.boiling(rock), part === 'Curtain' ? 'write' : 'read', look)
    return stain ? withFeatures(spec, ['stain'], 'stained', { stainedWater: 1 }) : spec
  }
  const xmas = (key: string) => () => {
    const { vertex, fragment, rows, blend } = partPass(xmasPasses, key)
    return descriptor(shaders.christmas(), vertex, fragment, {
      buffers: [rowLayout(rows)],
      depth: blend ? 'read' : 'write',
      blend: blend === 'glow' ? 'additive' : blend ? 'over' : undefined,
      extra: xmasFrame,
    })
  }
  const xmasSun = (key: string) => (): GPURenderPipelineDescriptor => {
    const { sun = '', sunCut, rows } = partPass(xmasPasses, key)
    const module = shaders.christmas().module(...(sunCut ? [sun, sunCut] : [sun]))
    return {
      ...shadowDescriptor(false),
      label: `Christmas shadow, ${key}`,
      layout: layout(sunFrame, xmasFrame),
      vertex: { module, entryPoint: sun, buffers: [rowLayout(rows)] },
      ...(sunCut ? { fragment: { module, entryPoint: sunCut, targets: [] } } : {}),
    }
  }
  function baseLand(pass: LandPass) {
    if (pass === 'stained pool') return stainedSpec('pool')()
    if (pass === 'pool' || pass === 'rocks') return core[pass]
    return effects[pass]()
  }
  const landSpec = (pass: LandPass, parts: readonly LandPart[]) => () =>
    parts.reduce((spec, part) => {
      const features: ShaderPart[] = [part, 'water', 'dye', 'lighting']
      // A lake or gorge can have an altar. The station, pyramids and
      // bamboo each require a different region (see landParts).
      if (part === 'objects' && !parts.includes('gorge') && !parts.includes('lake')) {
        features.push('regionalObjects')
      }
      return withFeatures(spec, features, landNames[part])
    }, baseLand(pass))
  // A first rain edit adds only the storm bank. Keep the clear-sky
  // programs cached for reset and leave the other sky types on full detail.
  const rainSky = (pass: 'sky' | 'captureSky') => () => {
    const spec = core[pass]
    const module = withPart(spec.vertex.module, 'stormClouds')
    return {
      ...spec,
      label: spec.label + ' rain',
      vertex: { ...spec.vertex, module },
      fragment: { ...spec.fragment!, module },
    }
  }
  function original(pass: FirstPass) {
    switch (pass) {
      case 'sky':
      case 'captureSky':
      case 'rocks':
      case 'scanned':
      case 'pool':
      case 'spray':
        return core[pass]
      default:
        return effects[pass]()
    }
  }
  const detailed =
    (pass: FirstPass, mode: 'complete' | 'refined' | 'dye' = 'complete') =>
    () =>
      withFeatures(
        original(pass),
        mode === 'refined' ? [] : mode === 'dye' ? ['dye'] : firstParts[pass],
        mode,
      )
  return {
    layouts,
    core,
    named,
    effects,
    detailed,
    rainSky,
    landSpec,
    stainedSpec,
    boilingSpec,
    propDescriptor,
    drawing,
    rayGridSpec,
    mist,
    boilingMist,
    strandSteps,
    redwood,
    redwoodSun,
    redwoodAir,
    redwoodBark,
    xmas,
    xmasSun,
  }
}
