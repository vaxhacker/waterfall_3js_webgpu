/**
 * Shuffling: what belongs to which lock, what a shuffle may change, and the
 * recipes that new scenes are made from.
 */
import { cycleKeys } from '../air/weather/forecast-cycle'
import { altarDefaults, altarKeys } from '../buildings/altar/altar'
import {beadShape} from '../water/droplets/drop-profile'
import { suspension } from '../water/spheres/suspended'
import { diveDefaults, diveKeys } from '../camera/moves/dive-design'
import { framingKeys } from '../camera/framing'
import { night, terminal } from '../sky/night-effects'
import { saverDefaults } from '../picture/saver/saver'
import { moteDefaults } from '../air/motes/motes'
import { oilDefaults } from '../water/liquids/oil'
import { illuminationDefaults } from '../light/illumination'
import { moonlight } from '../sky/moon/moonlight'
import { skyDefaults } from '../sky/sky'
import { splashDefaults } from '../water/splash'
import { insertDefaults } from '../sound/mixer/insert-design'
import { audioDefaults, audioPresets } from '../sound/audio-design'
import { effectKeys } from '../picture/zone-effects'
import { gradeKeys, isGradeKey } from '../picture/zones'
import { colorDefaults, colorTargets, harmonies } from '../picture/color/color'
import { designerDefaults } from '../water/designer/designer'
import { riverProfiles } from '../core/environment'
import { category } from './collections/gallery'
import { lifeDefaults, mushrooms } from '../objects/life'
import { shroomTraits } from '../plants/mushrooms/shroom-traits'
import { pond } from '../water/pool/pond'
import { headworksDefaults } from '../water/headworks/headworks-design'
import { floodDefaults } from '../water/flood/flood-memory'
import { lampDefaults } from '../light/beams/lighting'
import { opticsDefaults } from '../camera/lens/optics'
import { pourDefaults } from '../water/pour/pour'
import { ingredientDials, lava } from '../water/lava/lava'
import { mixtureDefaults } from '../water/liquids/liquid-mix'
import { nozzle } from '../water/falls/nozzle'
import { cascadeDefaults } from '../water/falls/cascade'
import { reliefs } from '../land/reliefs'
import { terraces } from '../buildings/terraces'
import { relics } from '../buildings/ruins/relics'
import { orreryDefaults } from '../sky/orrery/orrery'
import { planetarium } from '../sky/orrery/planetarium'
import { foundry } from '../buildings/foundry/foundry'
import { effluent } from '../water/outfall/effluent'
import { liminal } from '../buildings/halls/liminal'
import { resortDefaults } from '../buildings/resort/resort'
import { machines } from '../buildings/machines/machines'
import { suns } from '../sky/sun/suns'
import { printmaking } from '../picture/printmaking'
import { mask } from '../buildings/mask/mask'
import { palace } from '../buildings/palace'
import { drawing } from '../picture/drawing'
import { stability } from '../water/stability'
import { waterLight } from '../water/water-light'
import { glassDefaults, glassKeys } from '../camera/lens/lens-profiles'
import { closeFocus } from '../camera/close-focus'
import { syrup } from '../water/liquids/syrup'
import { evergreen } from '../plants/evergreen'
import { airjet } from '../air/airjet'
import { orbits } from '../picture/demo/orbits'
import { checker } from '../objects/checker'
import { industrial } from '../buildings/machines/industrial'
import { webWorld } from '../buildings/worlds/vr-world'
import { idle } from '../picture/idle'
import { growth } from '../plants/growth'
import { wetPatterns } from '../water/patterns/wet-patterns'
import { dyeDefaults } from '../water/dye/dye'
import { flightControls } from '../water/decompression'
import { nappe } from '../water/falls/nappe'
import { neon } from '../light/neon'
import { whitewater } from '../water/whitewater/whitewater'
import { fallsLook } from '../water/falls/real-falls'
import type { Lock } from '../settings/setting-group'
import { lockedBy, unshuffled } from '../settings/setting-groups'
import { surgeKinds, surgeShape } from '../water/surges/surge-kinds'
import { scriptureWordsDefaults } from '../instruments/scripture/scripture-words'
import { veil } from '../sky/veil'
import { sandDefaults } from '../land/sand'
import { whirlDefaults } from '../water/pool/whirlpool'
import { rippleDefaults } from '../water/ripples/ripples'
import { isMacro, macroKeys } from '../modulation/macros/macro-dials'
import { chainDefaults } from '../modulation/sidechain/sidechain-design'
import { skipDefaults } from '../water/skipping/skipping'
import { steamDefaults } from '../fire/steam'
import { fireDefaults } from '../fire/fire'
import { stationDefaults } from '../buildings/station/station'
import { waterfrontDefaults } from '../buildings/waterfront/waterfront'
import { textureDefaults, prints, printRecipe, type StudioLook } from '../picture/textures/textures'
import {
  channels,
  controls,
  defaults,
  lfoDials,
  palette,
  preset,
  presets,
  withLiquid,
  type Parameter,
  type Settings,
} from '../settings/settings'

const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]
// Keep the original distribution for saved seeds. Morels and the new
// sculpting dials are available through SHROOMZ and its own Vary button.
const groveKinds = mushrooms.filter((kind) => kind !== 'Morel')
const settings = keys(defaults)
const dials = keys(controls).filter((key) => !isMacro(key))
const display = ['size', 'quality', 'model', 'hdr', 'aa', 'ao', 'trace', 'shadows'] as const
const audio = [...keys(audioDefaults), ...keys(insertDefaults), ...keys(scriptureWordsDefaults)]
const input = keys(chainDefaults)
const tips = ['tipDelay', 'tipWidth', 'tipOpacity', 'tipSize'] as const
const lfo = channels.flatMap((id) =>
  [...keys(lfoDials), 'sync', 'shape', 'envelope', 'loop'].map((k) => (k + id) as keyof Settings),
)

// Group by what the artist sees. Only the explicit opt-ins below can change
// device settings or sound. Every other setting belongs to exactly one lock.
export const lockGroups = {
  Landscape: [
    ...lockedBy('Landscape'),
    'terrainSeed',
    'region',
    'bed',
    'shelter',
    'courseHeight',
    'ruinWear',
    'monumentGold',
    'monumentHeight',
    'monumentSpacing',
    'tiers',
    'caveHeight',
    'stackHeight',
    'windows',
    ...keys(stationDefaults),
    ...keys(terraces.defaults),
    ...keys(relics.defaults),
    ...keys(reliefs.defaults),
    ...keys(foundry.defaults),
    'hallBypass',
    ...keys(liminal.defaults),
    ...keys(resortDefaults),
    ...keys(machines.defaults),
    ...keys(mask.defaults),
    ...keys(palace.defaults),
    ...keys(waterfrontDefaults),
    'rockHeight',
    'rockTilt',
    'rockWidth',
    'efflorescence',
    'crystalScale',
    'mineralHeight',
    'mineralGlint',
    'horizonStyle',
    'horizonHeight',
    'horizonDepth',
    'horizonDistance',
    'horizonRoughness',
    'horizonTurn',
    'strata',
    'basin',
    'opening',
    'depth',
    'bankStart',
    'wetness',
    ...keys(wetPatterns.defaults),
    ...altarKeys,
  ],
  'Falls & river': [
    ...keys(designerDefaults),
    'riverEnabled',
    'riverLinked',
    'riverGrade',
    'riverRiffles',
    'riverShear',
    'riverSilt',
    'riverVelocity',
    'riverTurbulence',
    'riverChop',
    'riverFoam',
    'riverWidth',
    'riverDepth',
    'riverSpeed',
    'meander',
    'rapids',
    'riverLength',
    ...keys(whitewater.defaults),
    ...keys(nappe.defaults),
    ...lockedBy('Falls & river'),
    ...keys(flightControls.defaults),
    ...keys(dyeDefaults),
    ...keys(cascadeDefaults),
    ...keys(nozzle.defaults),
    'flow',
    'lip',
    'reach',
    'breakup',
    'attack',
    'hold',
    'decay',
    'pulse',
    'beads',
    'stretch',
    'variance',
    'dropMin',
    'dropMax',
    'dropBias',
    ...keys(beadShape.defaults),
    'turbulence',
    'plunge',
    'foamLife',
    'spray',
    'foam',
  ],
  Liquid: [
    ...lockedBy('Liquid'),
    ...keys(syrup.defaults),
    ...keys(suspension.defaults),
    ...keys(waterLight.defaults).filter((key) => key.startsWith('metal')),
    ...keys(oilDefaults),
    ...keys(effluent.defaults),
    ...keys(sandDefaults),
    ...keys(mixtureDefaults),
    ...keys(ingredientDials.defaults),
    ...keys(lava.defaults),
    ...keys(withLiquid('Water')),
    'gravity',
    'fluidity',
    'filmNm',
    'oilShine',
    'necking',
    'resinBubbles',
    'magmaHeat',
    'crust',
    'sugar',
    'airTemp',
    'iceHours',
    'iceGrowth',
    'iceGrain',
    'iceFissure',
    'iceScatter',
    'iceGlaze',
    'iceRidge',
    'iceVeins',
    'iceDrip',
    'freeze',
    'icicles',
    'frost',
    'translucency',
    'temperature',
    'boilingPoint',
    'ventCount',
    'ventSpread',
    'ventZ',
    'bubble',
    'boilRate',
    'boilKick',
    'vapor',
    'clay',
    'mineral',
  ],
  Pool: [
    ...lockedBy('Pool'),
    'hardFloor',
    ...keys(floodDefaults),
    ...keys(headworksDefaults),
    'floorDrain',
    'floorRelief',
    ...keys(splashDefaults),
    ...keys(rippleDefaults),
    ...keys(whirlDefaults),
    'shoreFoam',
    'clearWater',
    'sprayLight',
    'sprayThickness',
    'waterfallFoam',
    'wake',
    'splashSize',
    'crown',
    'swell',
    'glass',
    'caustics',
    'current',
    'waveK',
    'phase',
    'harmonic',
    'chaos',
    'damping',
    'ripple',
    'travel',
    'reflection',
    'normal',
    'chop',
  ],
  'Sky & weather': [
    ...lockedBy('Sky & weather'),
    ...keys(veil.defaults),
    ...keys(planetarium.defaults),
    ...keys(orreryDefaults),
    ...keys(suns.defaults),
    ...keys(skyDefaults),
    'sky',
    'backdrop',
    'skyYaw',
    'skyRise',
    'skyPower',
    'skyDrift',
    'skyContrast',
    'skySaturation',
    'skyBlur',
    'earthClouds',
    'earthLongitude',
    'earthTilt',
    'planetType',
    'moonType',
    'planet',
    'longitude',
    'latitude',
    'orbitSpeed',
    'rotation',
    'rings',
    'ringTilt',
    'planetPhase',
    'moon',
    'moonX',
    'moonY',
    'moonPhase',
    'moonSpeed',
    'stars',
    'craters',
    'haze',
    'weather',
    ...cycleKeys,
    'boltType',
    'boltRate',
    'flashDuration',
    'branches',
    'boltWidth',
    'boltReach',
    'boltX',
    'boltSpread',
    'boltColor',
    'sheetGlow',
    'chainLinks',
    'rain',
    'slant',
    'fallSpeed',
    'flakes',
    'fluff',
    'lightning',
    'wind',
    'mist',
    'breeze',
    'bearing',
    'gust',
    'gustPeriod',
    'flutter',
    'windScale',
    'mistDrift',
    'eddies',
  ],
  'Light & fire': [
    ...lockedBy('Light & fire'),
    ...keys(airjet.defaults),
    ...keys(moteDefaults),
    ...keys(steamDefaults),
    ...keys(fireDefaults),
    ...keys(lampDefaults),
    ...keys(waterLight.defaults).filter((key) => !key.startsWith('metal')),
    ...keys(illuminationDefaults),
    ...keys(moonlight.defaults),
    'moonLight',
    'planetLight',
    'starlight',
    'ambient',
    'penumbra',
    'shadowFloor',
    'sunRelief',
    'bankLightmap',
    'contactShade',
    'sunRadius',
    'sunHalo',
    'sun',
    'elevation',
    'sunlight',
    'bloom',
    'shafts',
    'highlights',
    'fire',
    'flameRadius',
    'flameSpeed',
    'fireCurl',
    'fireDensity',
    'sparkSpeed',
    'sparkDrag',
    'smokeLift',
    'coalGlow',
    'firePower',
    'flame',
    'warmth',
    'flicker',
    'embers',
    'smoke',
    'steam',
  ],
  Wildlife: [
    ...lockedBy('Wildlife'),
    ...keys(lifeDefaults),
    ...keys(pond.defaults),
    'bats',
    'batSpeed',
    'batSize',
    'birdDetail',
    'birds',
    'spacing',
    'flight',
    'altitude',
    'wingbeat',
    'plumage',
    'flockWidth',
    'macawSize',
    'birdGlow',
    'fungi',
    'fungusSize',
    'alienHue',
    'bioGlow',
    'tendrils',
    'spores',
  ],
  Plants: [
    ...keys(evergreen.defaults),
    ...lockedBy('Plants'),
    ...keys(orbits.defaults),
    ...keys(industrial.defaults),
    ...keys(webWorld.defaults),
    ...keys(growth.defaults),
    'foliage',
    'palmGirth',
    'palmTaper',
    'palmCurve',
    'palmBark',
    'palmFronds',
    'palmReach',
    'palmWidth',
    'palmDroop',
    'palmSplits',
    'palmRibs',
    'palmSway',
    'palmTempo',
    'palmTint',
    'palmDry',
    'palmLight',
    'palmTwist',
    'palms',
    'palmHeight',
    'palmLean',
    'leafSize',
    'leafCurl',
    'leafSpread',
    'leafGold',
    'leafDepth',
    'leafLift',
    'leafClusters',
    'fernFlex',
    'grassFlex',
    'hempFlex',
    'leafSpeed',
    'twirl',
    'swirl',
    'plantLayout',
    'plantVariation',
    'rootShade',
    'shrubs',
    'grass',
    'hemp',
    'hempHeight',
    'hempLeaf',
    'hempForm',
    'hempWidth',
    'hempFlower',
    'hempResin',
    'hempFiber',
    'hempTint',
    'sway',
    'leafFall',
    'leafTransmission',
    'leafScatter',
    'biolumeFalloff',
    'autumn',
  ],
  Camera: [
    ...lockedBy('Camera'),
    ...framingKeys,
    ...diveKeys,
    'path',
    'inverted',
    'bars',
    'fov',
    ...keys(closeFocus.defaults),
    ...glassKeys,
    'lensMm',
    'exposureLink',
    'exposureTime',
    'neutralDensity',
    'bankGuard',
    'bankLookahead',
    'bankSpace',
    'intro',
    'settle',
    'breath',
    'breathPeriod',
    'panArc',
    'tiltArc',
    'rollArc',
    'push',
    'crane',
    'zoomRise',
    'roll',
    'focus',
    'followFocus',
    'aperture',
    'drift',
    'smoothing',
    ...keys(stability.defaults),
    'foreground',
    'bokeh',
    'fStop',
    'blades',
    'irisAngle',
    'roundIris',
    'stretchLens',
    'tiltFocus',
    'focusPull',
    'pullRate',
    'sensor',
    'iso',
    'exposure',
  ],
  Textures: [
    ...lockedBy('Textures'),
    ...keys(printmaking.defaults),
    ...keys(drawing.defaults),
    ...keys(textureDefaults),
    'look',
    'textureScale',
    'relief',
    'microDetail',
    'ink',
    'hatching',
    'inkLevels',
    'blockSize',
    'rasterLines',
    'vertexSnap',
    'dither',
    'gilding',
    'veil',
    'detailGain',
    'detailScale',
    'detailDrift',
    'detailLayers',
  ],
  Color: [
    ...lockedBy('Color'),
    ...keys(colorDefaults),
    ...gradeKeys,
    ...effectKeys,
    'stock',
    'grainSize',
    'grainColor',
    'bloomScatter',
    'bloomReach',
    'filmBypass',
    'filmRate',
    'contrast',
    'localContrast',
    'halation',
    'filmMix',
    'filmWet',
    'grain',
    'vibrance',
  ],
  Effects: [
    ...lockedBy('Effects'),
    ...keys(idle.defaults),
    ...keys(checker.defaults),
    'saverBypass',
    ...keys(saverDefaults),
    ...keys(night.defaults),
    ...keys(terminal.defaults),
    ...keys(opticsDefaults),
    'demoBypass',
    'juliaBypass',
    'julia',
    'juliaX',
    'juliaY',
    'juliaZoom',
    'demo',
    'demoMix',
    'demoRate',
    'demoScale',
    'demoFolds',
    'glitch',
    'tear',
    'split',
    'blockLoss',
    'scramble',
    'glitchSeed',
    'bashBypass',
    'bashHeight',
    'bashWidth',
    'bashBits',
    'bashFlip',
    'bashTrail',
    'bashJitter',
    ...keys(neon.defaults),
    'filter',
    'philterBypass',
    'filterMix',
    'pixel',
    'space',
    'warp',
    'pi',
    'folds',
    'rate',
    'amplitude',
    'frequency',
    'pattern',
  ],
  Modulation: [...lockedBy('Modulation'), ...lfo, ...macroKeys, 'macroMap', 'macroLibrary', 'timeScale', 'tempo', 'routes', 'routeAmounts', 'routeRanges', 'chainLanes', 'lfoClock'],
  Tools: [
    ...lockedBy('Tools'),
    ...keys(pourDefaults),
    ...keys(skipDefaults),
    'skipMist',
    'ball',
    'radius',
    'dropHeight',
    'bounce',
    'force',
    'spin',
    'buoyancy',
    'discharge',
  ],
  Interface: [
    ...lockedBy('Interface'),
    ...keys(palette('Lagoon')),
    'desktopRelief',
    'desktopStripe',
    'desktopOpen',
    'desktopShade',
    'lettering',
    'macroLook',
    ...tips,
  ],
} satisfies Record<Lock, (keyof Settings)[]>

export type { Lock }
export const motionModes = ['Scene', 'Drift', 'Pulse', 'Off'] as const
export interface Shuffle {
  wild: boolean
  strength: number
  tilt: number
  shape: number
  includeDisplay: boolean
  includeAudio?: boolean
  seed?: string | number
  locks?: readonly Lock[]
  recipe?: Recipe
  motion?: (typeof motionModes)[number]
  remix?: boolean
  currentIndex?: number
}

export const shuffleDefaults: Shuffle = {
  wild: false,
  strength: 1,
  tilt: 0,
  shape: 1,
  includeDisplay: false,
  recipe: 'Any scene',
  motion: 'Scene',
  locks: [],
}

// The first draw selects an index from the matching scenes. Adding even
// one scene to the list changes most of those indices for existing seeds.
export const seedPrefix = '1.14-'
const originalSceneCount = 582

// FNV-1a followed by Mulberry32. A text seed travels through the same path
// for the inexpensive studio preview and the final scene.
export function seeded(seed: string | number) {
  let state = 2166136261
  const text = String(seed)
  for (let i = 0; i < text.length; ++i) state = Math.imul(state ^ text.charCodeAt(i), 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let x = Math.imul(state ^ (state >>> 15), 1 | state)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

type Sound = keyof typeof audioPresets
type Style = {
  groups: string[]
  hues: number[]
  sounds: Sound[]
}
export const recipes = {
  'Any scene': { groups: [], hues: [], sounds: keys(audioPresets) },
  Headwaters: {
    groups: ['Natural wonders', 'Nature', 'World falls', 'Field studies'],
    hues: [154, 173, 194],
    sounds: ['Falls', 'High tides'],
  },
  'Living reef': {
    groups: ['Living water'],
    hues: [167, 190, 223],
    sounds: ['Rain glass', 'Deep current'],
  },
  'Moonlit grove': {
    groups: ['Living water', 'Nightfall'],
    hues: [244, 288, 318],
    sounds: ['Ambient drift', 'Drones'],
  },
  'Ice shelf': {
    groups: ['Weather', 'Natural wonders', 'Field studies'],
    hues: [188, 201, 228],
    sounds: ['Rain glass', 'Ambient drift'],
  },
  Monsoon: {
    groups: ['Weather', 'Nature', 'Motion'],
    hues: [145, 181, 202],
    sounds: ['High tides', 'Rain glass'],
  },
  'Molten rock': {
    groups: ['Geothermal'],
    hues: [8, 20, 43],
    sounds: ['Deep current', 'Drones'],
  },
  'Lost temples': {
    groups: ['Ruins', 'Briarfall'],
    hues: [37, 121, 163],
    sounds: ['Rain glass', 'Drones'],
  },
  'Orbital tide': {
    groups: ['Space', 'Topology'],
    hues: [196, 260, 319],
    sounds: ['Ambient drift', 'Tape dub'],
  },
  'Print studio': {
    groups: ['Game worlds', 'Cinema', 'Showpieces'],
    hues: [29, 177, 332],
    sounds: ['Tape dub', 'Ambient drift'],
  },
  'Neon rhythm': {
    groups: ['Electronica', 'Demoscene', 'Dual LFO', 'Math'],
    hues: [175, 275, 332],
    sounds: ['IDM', 'Tape dub'],
  },
} satisfies Record<string, Style>
export type Recipe = keyof typeof recipes

type Pick = <T>(values: readonly T[]) => T
const range = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
function snap(key: Parameter, value: number) {
  const [, lo, hi, step] = controls[key]
  return Number(range(lo + Math.round((value - lo) / step) * step, lo, hi).toFixed(4))
}

function compose(s: Settings, recipe: Recipe, pick: Pick) {
  switch (recipe) {
    case 'Headwaters':
      Object.assign(s, pick(Object.values(riverProfiles)), withLiquid('Water'), {
        riverEnabled: true,
        riverLinked: true,
        iceHours: 0,
        iceGrowth: 0,
        freeze: 0,
        frost: 0,
      })
      s.waterfallShape = pick(['Veil', 'Horsetail', 'Horseshoe', 'Multnomah', 'Victoria'])
      break
    case 'Living reef':
      Object.assign(s, {
        fish: pick([14, 26, 43, 59]),
        rays: pick([0, 1, 2, 4]),
        jellies: pick([0, 4, 9, 14]),
        glass: 0.48,
        normal: 24,
        reflection: 42,
        clearWater: 3.8,
        depth: 3.6,
        swimDepth: 0.52,
        schoolZ: 3.7,
        seaGlow: 1.12,
        animalSize: 1.32,
        opening: 2.2,
        foam: 42,
        mist: 11,
        spray: 25,
      })
      s.region = pick(['Sea arch', 'Open highlands', 'Cedar ravine'])
      s.sky = pick(['Sunlight', 'Sunset', 'Moonlight'])
      s.bed = pick(['Sand', 'Jade', 'Opal'])
      break
    case 'Moonlit grove':
      Object.assign(s, withLiquid('Water'), {
        bed: pick(['Mossy basalt', 'Jade', 'Slate']),
        freeze: 0,
        iceGrowth: 0,
        iceHours: 0,
        frost: 0,
        mushroom: pick(groveKinds),
        fungi: pick([24, 36, 50, 65]),
        fungusSize: 1.6,
        capGlow: 1.32,
        bioGlow: 1.4,
        capWave: 0.74,
        spores: 56,
        sky: 'Moonlight',
        region: pick(['Bamboo grove', 'Cedar ravine', 'Cavern']),
        bloom: 32,
      })
      break
    case 'Ice shelf':
      Object.assign(s, {
        bed: 'Glacial ice',
        weather: pick(['Snow', 'Blizzard', 'Clear']),
        sky: pick(['Sunlight', 'Moonlight']),
        freeze: pick([28, 46, 64]),
        frost: 65,
        icicles: 1.68,
        airTemp: -9,
        lightning: 0,
        iceHours: 0,
        iceGrowth: 0,
        backdrop: pick(['Snowy park', 'Aurora']),
        foliage: false,
      })
      break
    case 'Monsoon':
      Object.assign(s, {
        weather: pick(['Rain', 'Sideways rain']),
        region: pick(['Bamboo grove', 'Sea arch', 'Cedar ravine']),
        bed: 'Mossy basalt',
        rain: 75,
        mist: 42,
        flow: 18,
        foam: 120,
        spray: 110,
        freeze: 0,
        frost: 0,
        iceHours: 0,
        iceGrowth: 0,
        foliage: true,
        wetness: 100,
      })
      break
    case 'Molten rock':
      Object.assign(s, withLiquid('Magma'), {
        region: pick(['Cavern', 'Basalt needles', 'Mud flats']),
        bed: pick(['Lava rock', 'Obsidian']),
        flow: 7,
        magmaHeat: 1.46,
        foam: 0,
        spray: 9,
        foliage: false,
        bloom: 35,
        temperature: 115,
        boilingPoint: 195,
        fire: true,
      })
      break
    case 'Lost temples':
      s.region = pick(['Ancient ruins', 'Pyramids'])
      s.bed = pick(['Marble', 'Jade', 'Sandstone'])
      s.sky = pick(['Sunset', 'Moonlight'])
      s.monumentGold = pick([0.35, 0.6, 0.91])
      s.fire = true
      break
    case 'Orbital tide':
      Object.assign(s, {
        region: pick(['Outer space', 'Frozen moon', 'Lunar surface']),
        sky: 'Nebula',
        backdrop: 'Deep space',
        planet: pick([8, 12, 17]),
        moon: 4,
        latitude: 16,
        longitude: -12,
        moonX: 19,
        moonY: 12,
        stars: 2,
        gravity: pick([1.62, 2.43, 3.72]),
        foliage: false,
        haze: 0.4,
      })
      break
    case 'Print studio': {
      const look: StudioLook = pick(keys(prints))
      const variants: Record<string, Partial<Settings>> = prints[look]
      Object.assign(s, printRecipe(look, pick(Object.values(variants))), {
        look,
        filter: 'None',
        glitch: 0,
      })
      break
    }
    case 'Neon rhythm':
      Object.assign(s, {
        look: 'Pulse',
        pulseAmount: 0.84,
        pulseLight: 0.94,
        pulseRate: 0.12,
        waterfallShape: pick(['Corkscrew', 'Split fan', 'Hourglass', 'Serpentine']),
        demo: pick(['Kaleidoscope', 'Copper bars', 'Tunnel', 'Liquid glass']),
        demoMix: 0.38,
        filter: 'None',
        glitch: 0,
        aperture: 0,
        bloom: 26,
        intro: 0,
        pulse: 0,
      })
      break
  }
}

// Keep exposure paired with film speed and preserve quiet moments, dormant
// effects, mathematical constants and programmed oscillator relationships.
const fixed = new Set<keyof Settings>([
  ...shroomTraits,
  // Keep the seeded draw order for older scenes. Altar and glow still roll.
  ...keys(altarDefaults),
  ...keys(relics.defaults),
  ...framingKeys,
  ...diveKeys,
  ...gradeKeys,
  ...effectKeys,
  ...keys(closeFocus.defaults),
  ...glassKeys,
  ...keys(resortDefaults),
  ...keys(floodDefaults),
  ...keys(headworksDefaults),
  ...keys(pond.defaults),
  ...keys(neon.defaults),
  'shimmerAir',
  'stormClouds',
  ...keys(moonlight.defaults),
  ...keys(orreryDefaults),
  ...keys(flightControls.defaults),
  'sunRelief',
  'bankLightmap',
  'contactShade',
  'localContrast',
  'bloomReach',
  ...input,
  ...audio,
  ...lockGroups.Interface,
  ...lockGroups.Modulation,
  'iso',
  'pi',
  'boilingPoint',
  'temperature',
  'iceGrowth',
  'iceHours',
])
// Both shuffle modes used one draw per dial. Keep later settings on the
// same draws for existing seeds after removing seven observatory dials.
function* shuffleDials(offset: () => number) {
  for (const key of dials) {
    if (fixed.has(key) || unshuffled.has(key)) continue
    yield key
    if (key === 'palaceIvory') for (let i = 0; i < 7; i++) offset()
  }
}
function vary(s: Settings, offset: () => number) {
  for (const key of shuffleDials(offset)) {
    const [, lo, hi] = controls[key]
    const v = s[key]
    const u = offset()
    if (v === 0 && lo === 0) continue
    if (key === 'density' || key === 'viscosity' || key === 'gravity' || key === 'flow') {
      s[key] = snap(key, v * 1.34 ** u)
      continue
    }
    const span = hi - lo
    const scale =
      key === 'roll'
        ? 4
        : key === 'fallTwist'
          ? 14
          : key === 'exposure'
            ? 0.42
            : key === 'focus'
              ? 1.4
              : lo >= 0
                ? Math.min(span * 0.12, Math.max(v, 0.05) * 0.3)
                : span * 0.085
    s[key] = snap(key, v + u * scale)
  }
}

/** Kinds of surges came late. They roll after everything else, so that a seed
 * keeps the rest of its scene. A scene without surges has nothing to roll. */
function rollSurges(s: Settings, wild: boolean, offset: () => number, pick: Pick) {
  if (fallsLook(s) !== 'Surge' && fallsLook(s) !== 'Kinds') return
  if (wild) s.surgeKind = pick(surgeKinds)
  for (const key of keys(surgeShape.defaults)) {
    const [, lo, hi] = controls[key], v = s[key], u = offset()
    if (wild || v !== 0) s[key] = snap(key, v + u * (u > 0 ? hi - v : v - lo) * (wild ? .5 : .15))
  }
}

function colorize(s: Settings, hue: number, strength: number, pick: Pick) {
  const rotations = pick(Object.values(harmonies))
  const [leaf, shadow, base, sky, accent] = rotations
  const hues = [base, shadow, leaf, sky, accent, shadow, base, accent].map((x) => (x + hue + 360) % 360)
  colorTargets.forEach((target, i) => {
    s[`tint${target}Hue`] = hues[i]!
    s[`tint${target}Amount`] = Math.round(strength * (i < 5 ? pick([16, 23, 37]) : pick([5, 8, 12])))
  })
  s.seaHue = s.alienHue = s.pulseHue = (hue + pick([144, 180, 210])) % 360
}

// Suppress unrelated competing full-screen effects. Re-scale the most
// sensitive dials using the same shaped draw, so tilt and strength still work.
function wildMix(s: Settings, offset: () => number, pick: Pick, random: () => number) {
  const between = (a: number, b: number) => a + (b - a) * range(0.5 + offset() / 2, 0, 1)
  for (const key of shuffleDials(offset)) {
    const [, lo, hi] = controls[key]
    const logarithmic = key === 'viscosity' || key === 'density'
    s[key] = snap(key, logarithmic ? lo * (hi / lo) ** between(0, 1) : between(lo, hi))
  }
  Object.assign(s, palette(s.theme))
  s.iso = pick([50, 100, 200, 400, 800])
  s.exposure = snap('exposure', between(-1.65, 0.25) - Math.log2(s.iso / 100))
  s.grain = Math.round(between(0, 22))
  s.bloom = Math.round(between(4, 73))
  s.mist = Math.round(between(0, 64))
  s.flow = snap('flow', between(2.1, 24))
  s.lensMm = 0
  s.fov = Math.round(between(37, 78))
  s.roll = Math.round(between(-24, 24))
  s.aperture = Math.round(between(0, 39))
  s.focus = snap('focus', between(8, 18))
  s.intro = snap('intro', between(0, 0.58))
  s.breath = snap('breath', between(0, 0.46))
  s.inverted = random() < 0.09
  s.shutter = random() < 0.23 ? snap('shutter', between(0.05, 0.7)) : 0
  // In a random composition leave room for the fall behind the lenses.
  if (random() < .84) s.orbCount = 0
  else {
    s.orbCount = Math.round(between(1, 11))
    s.orbRadius = snap('orbRadius', between(.21, 1.35))
    s.orbSatellites = Math.round(between(0, 16))
    s.orbX = snap('orbX', between(-2, 2))
    s.orbY = snap('orbY', between(1.4, 4.2))
    s.orbZ = snap('orbZ', between(.8, 4))
  }
  s.bubbleRadius = random() < 0.12 ? Math.round(between(9, 29)) : 0
  s.glitch = random() < 0.2 ? snap('glitch', between(0.03, 0.32)) : 0
  if (random() < 0.88) Object.assign(s, saverDefaults, night.defaults, checker.defaults, idle.defaults)
  s.julia = random() < 0.18 ? snap('julia', between(0.1, 0.58)) : 0
  s.filterMix = snap('filterMix', between(0.12, 0.72))
  s.demoMix = snap('demoMix', between(0.08, 0.5))
  if (random() < 0.52) s.filter = 'None'
  if (s.filter !== 'None' || random() < 0.5) s.demo = 'Off'
  if (s.weather === 'Clear' || random() < 0.6) s.lightning = 0
  if (s.bed !== 'Glacial ice') s.freeze = s.frost = s.iceGrowth = s.iceHours = 0
  if (s.liquid !== 'Mud' && random() < 0.85) s.temperature = Math.min(s.temperature, s.boilingPoint - 1)
  for (const k of [
    'fish',
    'rays',
    'jellies',
    'bats',
    'birds',
    'palms',
    'fungi',
    'tendrils',
    'spores',
  ] as const)
    if (random() < 0.65) s[k] = 0
  for (const k of ['keyPower', 'fillPower', 'rimPower'] as const)
    s[k] = random() < 0.55 ? 0 : snap(k, between(2, 32))
  for (const k of colorTargets) {
    const key = `tint${k}Amount` as const
    s[key] = Math.round(s[key] * (['Shadows', 'Midtones', 'Highlights'].includes(k) ? 0.22 : 0.7))
  }
}

function animate(s: Settings, mode: Shuffle['motion'], pick: Pick, strength: number) {
  if (mode === 'Scene' || !mode) return
  s.routes = {}
  s.routeAmounts = {}
  s.routeRanges = {}
  s.lfoClock = structuredClone(defaults.lfoClock)
  if (mode === 'Off') return
  const pulse = mode === 'Pulse'
  s.tempo = pick(pulse ? [84, 100, 112, 128, 140] : [60, 72, 90])
  channels.forEach((id, i) => {
    s[`sync${id}`] = true
    s[`division${id}`] = (pulse ? [1, 4, 3, 16] : [8, 12, 16, 24])[i]!
    s[`phase${id}`] = pick([0, 90, 180, 270])
    s[`depth${id}`] = Math.round(strength * (pulse ? 14 : 8))
    s[`shape${id}`] = pick(pulse ? ['Sine', 'Triangle', 'Saw'] : ['Sine', 'Smooth random'])
    s[`envelope${id}`] = false
  })
  const route = (key: Parameter, bit: number, amount: number) => {
    s.routes[key] = (s.routes[key] ?? 0) | bit
    s.routeAmounts[key] = { ...s.routeAmounts[key], [bit]: amount }
  }
  route(pick(['lip', 'flow', 'breakup']), 1, 0.76)
  route('fallFlare', 1, -0.58)
  route(pick(['ripple', 'chop', 'swell']), 2, 0.64)
  route('fallBend', 4, 0.6)
  route('fallBend', 8, -0.36)
  route(pick(['sun', 'mist', 'bloom']), 8, -0.45)
}

type Choices = Partial<Record<keyof Settings, readonly string[]>>
export function generateScene(current: Settings, options: Shuffle, choices: Choices, rng: () => number) {
  const { wild, strength, tilt, shape, seed, remix } = options
  const random = seed === undefined ? rng : seeded(seed)
  const pick: Pick = (values) => values[Math.floor(random() * values.length)]!
  const recipe = wild || remix ? 'Any scene' : (options.recipe ?? 'Any scene')
  const style: Style = recipes[recipe]
  const catalog = seed === undefined || String(seed).startsWith(seedPrefix)
    ? presets
    : presets.slice(0, originalSceneCount)
  const candidates = catalog.flatMap(({ name }, i) =>
    !style.groups.length || style.groups.includes(category(name)) ? [i] : [],
  )
  const index = remix && presets[options.currentIndex ?? -1] ? options.currentIndex! : pick(candidates)
  const s = structuredClone(remix ? current : preset(index))
  const offset = () => {
    const u = random() * 2 - 1
    return (Math.sign(u) * Math.abs(u) ** shape + tilt) * strength
  }

  if (wild) {
    for (const key of keys(choices))
      if (!isGradeKey(key) && !Object.hasOwn(glassDefaults, key) && !Object.hasOwn(altarDefaults, key) &&
        !unshuffled.has(key))
        // Adding a new option must not change which value an existing seed rolls.
        Object.assign(s, { [key]: pick(key === 'mushroom' ? groveKinds : choices[key]!.filter((value) => value !== 'Lake cliff')) })
    for (const key of settings)
      if (
        typeof defaults[key] === 'boolean' && key !== 'resortEnabled' && key !== 'followFocus'
        && !Object.hasOwn(glassDefaults, key) && !Object.hasOwn(orreryDefaults, key)
        && !Object.hasOwn(diveDefaults, key) && !isGradeKey(key)
      ) Object.assign(s, { [key]: random() < 0.5 })
    wildMix(s, offset, pick, random)
  } else {
    compose(s, recipe, pick)
    if (strength > 0) vary(s, offset)
    if (recipe === 'Living reef') {
      s.clearWater = Math.max(3, s.clearWater)
      s.swimDepth = Math.min(0.7, s.swimDepth)
    }
    if (style.hues.length)
      colorize(s, (pick(style.hues) + Math.round(11 * offset()) + 360) % 360, strength, pick)
  }

  let motion = options.motion ?? 'Scene'
  if (motion === 'Scene' && wild) motion = pick(['Drift', 'Pulse', 'Off'])
  if (motion === 'Scene' && recipe === 'Neon rhythm' && strength > 0) motion = 'Pulse'
  animate(s, motion, pick, strength)
  const sound = options.includeAudio ? pick(style.sounds) : undefined
  if (sound) Object.assign(s, audioPresets[sound])
  if (wild || strength > 0) rollSurges(s, wild, offset, pick)

  // Apply locks last so a lock, sound or display change never consumes an
  // extra random number or alters the roll for any other group.
  const keep = new Set<keyof Settings>([...input, 'audioLevel', 'effectChains', ...tips])
  if (!wild || !options.includeDisplay) for (const key of display) keep.add(key)
  if (!options.includeAudio) for (const key of audio) keep.add(key)
  for (const group of options.locks ?? []) for (const key of lockGroups[group]) keep.add(key)
  for (const key of keep) {
    const value = current[key]
    Object.assign(s, { [key]: typeof value === 'object' ? structuredClone(value) : value })
  }
  if (sound && motion === 'Pulse') s.audioTempo = snap('audioTempo', s.tempo)
  if (!keep.has('routes') && !(remix && motion === 'Scene' && !options.locks?.length)) {
    // Never add a microphone feed or modulation to a protected destination.
    // Preserve an existing sidechain, including signed per-route depths.
    s.chainLanes = { ...current.chainLanes }
    const targets = new Set([
      ...keys(current.routes),
      ...keys(s.routes),
      ...keys(s.routeAmounts),
      ...keys(s.routeRanges),
    ])
    for (const key of targets) {
      const mic = (current.routes[key] ?? 0) & 16
      const mask = keep.has(key) ? 0 : (s.routes[key] ?? 0) & 15
      if (!mask) {
        delete s.routes[key]
        delete s.routeAmounts[key]
        delete s.routeRanges[key]
      }
      if (mic || mask) s.routes[key] = mask | mic
      const range = current.routeRanges[key]?.[16]
      if (mic && range) s.routeRanges[key] = { ...s.routeRanges[key], 16: { ...range } }
      if (mic && current.routeAmounts[key]?.[16] !== undefined)
        s.routeAmounts[key] = { ...s.routeAmounts[key], 16: current.routeAmounts[key]![16]! }
    }
  }
  return { index, settings: s, sound }
}
