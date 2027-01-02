import { horizonStyles, plantLayouts } from '@waterfallsim/studio/scene/scenery'
import { waterfallShapes } from '@waterfallsim/studio/scene/designer'
import { readDial } from '@waterfallsim/studio/scene/configured-dials'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { liquids, withLiquid, type Liquid } from '@waterfallsim/studio/scene/liquids'
import { videoDefaults } from '@waterfallsim/studio/scene/video-rack'
import {
  beds, boltTypes, demos, detail, distortions, dropObjects, filters, horizons, lettering, lfoDials, looks,
  models, moonTypes, paths, planetTypes, plumageLevels, regions, shapes, shelters, sizes, skies, spaces, stocks,
  themes, weatherTypes, channels, envelopeTargets, laterDials, type LfoKey,
} from '@waterfallsim/studio/scene/setting-options'
import { firstChannels, laterChannels } from '@waterfallsim/studio/scene/lfo-sources'
import startup from './config/startup.json'
import camera from './config/camera.json'
import effects from './config/effects.json'
import desktop from './config/interface.json'
import landscape from './config/landscape.json'
import lighting from './config/lighting.json'
import water from './config/water.json'
import weather from './config/weather.json'

const coreChoices = {
  shelter: shelters,
  backdrop: horizons,
  demo: demos,
  birdDetail: plumageLevels,
  lettering,
  theme: themes,
  shapeA: shapes,
  shapeB: shapes,
  shapeC: shapes,
  shapeD: shapes,
  shapeE: shapes,
  shapeF: shapes,
  shapeG: shapes,
  shapeH: shapes,
  fmFromA: channels,
  fmFromB: channels,
  fmFromC: channels,
  fmFromD: channels,
  fmFromE: channels,
  fmFromF: channels,
  fmFromG: channels,
  fmFromH: channels,
  envelopeToA: envelopeTargets,
  envelopeToB: envelopeTargets,
  envelopeToC: envelopeTargets,
  envelopeToD: envelopeTargets,
  envelopeToE: envelopeTargets,
  envelopeToF: envelopeTargets,
  envelopeToG: envelopeTargets,
  envelopeToH: envelopeTargets,
  planetType: planetTypes,
  moonType: moonTypes,
  boltType: boltTypes,
  stock: stocks,
  filter: filters,
  pattern: distortions,
  liquid: Object.keys(liquids) as Liquid[],
  look: looks,
  region: regions,
  weather: weatherTypes,
  ball: dropObjects,
  path: paths,
  bed: beds,
  space: spaces,
  sky: skies,
  size: sizes,
  quality: detail,
  model: models,
}

export const sceneChoices = {
  ...coreChoices,
  waterfallShape: waterfallShapes,
  horizonStyle: horizonStyles,
  plantLayout: plantLayouts,
}

type Choices = typeof coreChoices
type Startup = typeof startup & { [K in keyof Choices]: Choices[K][number] }

function readStartup(): Startup {
  for (const [key, choices] of Object.entries<readonly string[]>(coreChoices)) {
    if (!choices.includes(startup[key as keyof Choices])) throw Error(`Invalid startup choice: ${key}`)
  }
  const numeric = new Set<string>()
  for (const [name, [, min, max]] of Object.entries(lfoDials)) {
    for (const id of channels) {
      const key = `${name}${id}` as LfoKey
      numeric.add(key)
      const value = startup[key]
      if (!Number.isFinite(value) || value < min || value > max) throw Error(`Invalid startup value: ${key}`)
    }
  }
  for (const [key, value] of Object.entries(startup)) {
    if (!Object.hasOwn(coreChoices, key) && !numeric.has(key) && typeof value !== 'boolean')
      throw Error(`Invalid startup switch: ${key}`)
  }
  return startup as Startup
}

const start = readStartup()
export const initialLiquid = withLiquid(start.liquid)

// Pick in saved order even when the JSON has been sorted alphabetically.
export function initial<K extends keyof Startup>(...keys: K[]) {
  const values = {} as Pick<Startup, K>
  for (const key of keys) {
    if (!Object.hasOwn(start, key)) throw Error(`Missing startup value: ${key}`)
    values[key] = start[key]
  }
  return values
}

const oscillatorFields = [
  'shape', 'sync', 'rate', 'depth', 'phase', 'division', 'envelope', 'loop',
  'attack', 'decay', 'sustain', 'hold', 'release',
] as const
export const initialOscillators = initial(
  ...oscillatorFields.flatMap(field => firstChannels.map(id => `${field}${id}` as const)),
)
/** E to H, and on all eight what bends the wave and its envelope. They are off
 * or unconnected at these values, so a scene from before them stays as it was. */
export const laterOscillators = initial(
  ...[...oscillatorFields, 'chance' as const].flatMap(field => laterChannels.map(id => `${field}${id}` as const)),
  ...[...laterDials, 'fmFrom' as const, 'envelopeTo' as const].flatMap(field => channels.map(id => `${field}${id}` as const)),
)

const definitions = { ...camera, ...effects, ...desktop, ...landscape, ...lighting, ...water, ...weather }
type Name = keyof typeof definitions
// These sliders inherit the selected liquid or the video rack's migration defaults.
const inherited: Partial<Record<Name, number>> = { ...initialLiquid, ...videoDefaults }

function group<K extends Name>(...keys: K[]) {
  const entries = {} as Record<K, ReturnType<typeof readDial>>
  for (const key of keys) entries[key] = readDial(key, definitions[key], inherited[key])
  return defineDials(entries)
}

// Settings and slider order differ in older files. Keep those positions
// independent of the order of properties in the JSON files.
export const core = {
  tips: group('tipDelay', 'tipWidth', 'tipOpacity', 'tipSize'),
  altar: group('bats', 'batSpeed', 'batSize', 'sigil'),
  skyLight: group(
    'moonLight', 'planetLight', 'starlight', 'ambient', 'bankLightmap', 'skyContrast',
    'skySaturation', 'skyBlur',
  ),
  stone: group('courseHeight', 'ruinWear', 'monumentGold'),
  julia: group('julia', 'juliaX', 'juliaY', 'juliaZoom'),
  shading: group('relief', 'microDetail', 'penumbra', 'shadowFloor', 'sunRadius', 'sunHalo'),
  ink: group('ink', 'hatching', 'inkLevels', 'blockSize'),
  desktop: group(
    'desktopRelief', 'desktopStripe', 'desktopOpen', 'desktopShade', 'glassOpacity', 'glassBlur',
    'glassTint', 'accentHue', 'glassSaturation', 'glassShine', 'glassBorder', 'roundness',
  ),
  leaves: group('leafSize', 'leafCurl', 'leafSpread', 'leafGold', 'leafDepth', 'leafLift', 'leafClusters'),
  rocks: group('rockHeight', 'rockTilt', 'rockWidth', 'strata'),
  palms: group(
    'palmGirth', 'palmTaper', 'palmCurve', 'palmBark', 'palmFronds', 'palmReach', 'palmWidth',
    'palmDroop', 'palmSplits', 'palmRibs', 'palmSway', 'palmTempo', 'palmTint', 'palmDry',
    'palmLight', 'palmTwist', 'palms', 'palmHeight', 'palmLean',
  ),
  fungi: group('fungi', 'fungusSize', 'alienHue', 'bioGlow', 'tendrils', 'spores'),
  channel: group('riverWidth', 'riverDepth'),
  riverFlow: group('riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'),
  riverBed: group('riverGrade', 'riverRiffles', 'riverShear', 'riverSilt'),
  upstream: group('riverSpeed', 'meander', 'rapids', 'riverLength'),
  demo: group('demoMix', 'demoRate', 'demoScale', 'demoFolds'),
  lens: group(
    'fStop', 'blades', 'irisAngle', 'roundIris', 'stretchLens', 'tiltFocus', 'focusPull', 'pullRate',
    'sensor',
  ),
  cold: group('airTemp', 'iceHours', 'iceGrowth'),
  ice: group('iceGrain', 'iceFissure', 'iceScatter', 'iceGlaze'),
  ridge: group('iceRidge'),
  drips: group('iceVeins', 'iceDrip'),
  earth: group('earthClouds', 'earthLongitude', 'earthTilt'),
  fire: group(
    'flameRadius', 'flameSpeed', 'fireCurl', 'fireDensity', 'sparkSpeed', 'sparkDrag', 'smokeLift',
    'coalGlow',
  ),
  sky: group('skyYaw', 'skyRise', 'skyPower', 'skyDrift'),
  jets: group('turbulence', 'plunge', 'chop', 'foamLife', 'filmNm', 'oilShine', 'necking', 'resinBubbles'),
  monuments: group('monumentHeight', 'monumentSpacing', 'tiers', 'caveHeight'),
  drops: group('dropMin', 'dropMax', 'dropBias'),
  station: group('stackHeight', 'windows'),
  clocks: group('timeScale', 'tempo'),
  astronomy: group(
    'planet', 'longitude', 'latitude', 'orbitSpeed', 'rotation', 'rings', 'ringTilt', 'planetPhase',
    'moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed', 'stars', 'craters', 'haze',
  ),
  lightning: group(
    'boltRate', 'flashDuration', 'branches', 'boltWidth', 'boltReach', 'boltX', 'boltSpread',
    'boltColor', 'sheetGlow', 'chainLinks',
  ),
  boiling: group(
    'temperature', 'boilingPoint', 'ventCount', 'ventSpread', 'ventZ', 'bubble', 'boilRate',
    'boilKick', 'vapor', 'clay', 'mineral',
  ),
  film: group('iso', 'grainSize', 'grainColor', 'filmRate', 'contrast', 'halation', 'filmMix', 'filmWet'),
  glitch: group('glitch', 'tear', 'split', 'blockLoss', 'scramble'),
  raster: group('rasterLines', 'vertexSnap', 'dither', 'gilding', 'veil'),
  bash: group('glitchSeed', 'bashHeight', 'bashWidth', 'bashBits', 'bashFlip', 'bashTrail', 'bashJitter'),
  fractal: group('detailGain', 'detailScale', 'detailDrift', 'detailLayers'),
  birds: group(
    'birds', 'spacing', 'flight', 'altitude', 'wingbeat', 'plumage', 'flockWidth', 'macawSize',
    'birdGlow',
  ),
  mixtures: group('magmaHeat', 'crust', 'sugar'),
  foreground: group('foreground', 'bokeh'),
  display: group('filterMix', 'pixel', 'highlights'),
  pool: group(
    'basin', 'opening', 'depth', 'bankStart', 'shoreFoam', 'clearWater', 'wake', 'skipMist',
    'splashSize', 'crown', 'swell', 'glass', 'caustics', 'current',
  ),
  motion: group(
    'intro', 'settle', 'breath', 'breathPeriod', 'panArc', 'tiltArc', 'rollArc', 'push', 'crane',
    'zoomRise', 'bankGuard', 'bankSpace', 'bankLookahead',
  ),
  gusts: group(
    'breeze', 'bearing', 'gust', 'gustPeriod', 'flutter', 'windScale', 'fernFlex', 'grassFlex',
    'hempFlex', 'leafSpeed', 'twirl', 'swirl', 'mistDrift', 'eddies',
  ),
  waves: group('pi', 'folds', 'rate', 'amplitude', 'frequency'),
  falls: group(
    'fluidity', 'lip', 'reach', 'breakup', 'attack', 'hold', 'decay', 'pulse', 'beads', 'stretch',
    'variance',
  ),
  winter: group('freeze', 'icicles', 'frost', 'translucency'),
  rain: group('rain', 'slant', 'fallSpeed', 'flakes', 'fluff', 'lightning'),
  light: group('sunlight', 'firePower', 'flame', 'warmth', 'flicker', 'embers', 'smoke', 'steam'),
  objects: group('radius', 'dropHeight', 'bounce'),
  waveMotion: group('waveK', 'phase', 'harmonic', 'chaos', 'damping'),
  plants: group('shrubs', 'grass', 'hemp', 'hempHeight', 'hempLeaf', 'sway', 'leafFall', 'autumn'),
  view: group('roll', 'focus', 'aperture', 'drift', 'smoothing', 'grain'),
  textures: group('textureScale'),
  flow: group('flow'),
  fluid: group('viscosity', 'tension'),
  surface: group('ripple', 'travel', 'vibrance', 'foam', 'spray'),
  optics: group('ior', 'density', 'absorption'),
  physics: group('gravity', 'wind', 'wetness'),
  sun: group('sun', 'elevation', 'mist', 'exposure', 'bloom', 'shafts', 'reflection', 'normal'),
  tools: group('force', 'spin', 'buoyancy'),
  space: group('warp'),
  fov: group('fov'),
  pour: group('discharge'),
  packets: group('bashSort', 'bashBus', 'bashPlane', 'bashDither', 'bashHold', 'bashMosh'),
}

export const coreAdvice = Object.assign({}, ...Object.values(core).map(group => group.advice)) as Record<Name, string>
for (const key of Object.keys(definitions))
  if (!Object.hasOwn(coreAdvice, key)) throw Error(`Unknown dial configuration: ${key}`)
