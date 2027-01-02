/**
 * What every setting is called, where it is listed and which words find it.
 */
import { eqEngines, eqOversampling, numberEditor } from '@waterfallsim/studio/ui/number-editors'
import { once } from '@waterfallsim/studio/scene/once'
import { masteringKeys } from '@waterfallsim/studio/scene/insert-design'
import { calderaFireKeys, calderaKeys, galliumKeys } from '@waterfallsim/studio/scene/material-studio'
import { sphereKeys } from '@waterfallsim/studio/ui/spheres-layout'
import { worldKeys } from '@waterfallsim/studio/ui/wrlds-settings'
import { headworksKeys } from '@waterfallsim/studio/scene/headworks-design'
import { floodKeys } from '@waterfallsim/studio/ui/flood-cycle'
import { icicleKeys } from '@waterfallsim/studio/ui/ice-forms'
import { ripplezKeys } from '@waterfallsim/studio/scene/ripples'
import { filmKeys, liquidKeys, walkerKeys } from '@waterfallsim/studio/ui/liquid-programs'
import { altarForms, altarMarks, altarStones } from '@waterfallsim/studio/scene/altar'
import { demoKeys, juliaKeys, ridgeDials } from '@waterfallsim/studio/scene/post-programs'
import { lensProfiles, opticalFilters } from '@waterfallsim/studio/scene/lens-profiles'
import { legacyControlKey } from '@waterfallsim/studio/scene/legacy-controls'
import { inkDefaults, inkWeaves } from '@waterfallsim/studio/scene/paint-cycle'
import { isPrintKey } from '@waterfallsim/studio/scene/print-curve'
import { gradeKeys, gradeSwitches, paletteAxes } from '@waterfallsim/studio/scene/zones'
import { growroomKeys } from '@waterfallsim/studio/ui/growroom-settings'
import { hempForms, horizonStyles, plantLayouts } from '@waterfallsim/studio/scene/scenery'
import { groupChoices, groupWords } from '@waterfallsim/studio/scene/setting-groups'
import {
  themes,
  planetTypes,
  moonTypes,
  boltTypes,
  stocks,
  beds,
  filters,
  distortions,
  dropObjects,
  shelters,
  horizons,
  looks,
  demos,
  plumageLevels,
  lettering,
  paths,
  regions,
  weatherTypes,
  detail,
  liquids,
  models,
  sizes,
  skies,
  spaces,
  controls,
  shapes,
  channels,
  envelopeTargets,
  type Parameter,
  type Settings,
} from '@waterfallsim/studio/scene/settings'

import { dyeFeeds } from '@waterfallsim/studio/scene/dye'
import { waterfallShapes } from '@waterfallsim/studio/scene/designer'
import { nozzles } from '@waterfallsim/studio/scene/pour'
import { skipPatterns } from '@waterfallsim/studio/scene/skipping'
import { stoneColors, stoneShapes } from '@waterfallsim/studio/scene/stone'
import { mushrooms } from '@waterfallsim/studio/scene/life'
import { destination } from '@waterfallsim/studio/scene/modulation'
import { macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macros, unassignedMacro } from '@waterfallsim/studio/scene/macros'
import { beamAliases } from '@waterfallsim/studio/ui/lighting'
import { fixtures, lampParts } from '@waterfallsim/studio/scene/lighting'
import type { Field, SettingKey } from '@waterfallsim/studio/ui/fields'
import { searchPaths } from '@waterfallsim/studio/ui/paths'
import { stationControls, stationRoof } from '@waterfallsim/studio/scene/station'
import { diveSwitches } from '@waterfallsim/studio/scene/dive-design'
import { orrerySwitches } from '@waterfallsim/studio/scene/orrery'
import { wetPatterns } from '@waterfallsim/studio/scene/wet-patterns'
import { waterfrontControls } from '@waterfallsim/studio/scene/waterfront'
import { palace } from '@waterfallsim/studio/scene/palace'
import { relics } from '@waterfallsim/studio/scene/relics'
import { textureTerms } from '@waterfallsim/studio/scene/texture-programs'

// Share control definitions across tabs, search results and pinned settings.
export const choices = {
  lensProfile: ['Lens profile', lensProfiles],
  opticalFilter: ['Optical filter', opticalFilters],
  paletteWeave: ['Dither pattern', inkWeaves],
  paletteAxis: ['Palette source', paletteAxes],
  path: ['Camera path', paths],
  pattern: ['Distortion', distortions],
  liquid: ['Liquid', Object.keys(liquids)],
  liquidB: ['Liquid B', Object.keys(liquids)],
  liquidC: ['Liquid C', Object.keys(liquids)],
  liquidD: ['Liquid D', Object.keys(liquids)],
  ball: ['Drop object', dropObjects],
  region: ['Landscape', regions],
  backdrop: ['Skybox', horizons],
  horizonStyle: ['Distant terrain', horizonStyles],
  plantLayout: ['Planting pattern', plantLayouts],
  altarForm: ['Shrine form', altarForms],
  altarStone: ['Shrine finish', altarStones],
  altarMark: ['Sigil', altarMarks],
  hempForm: ['Hemp appearance', hempForms],
  ...groupChoices,
  bed: ['Surface', beds],
  space: ['Space', spaces],
  birdDetail: ['Macaw detail', plumageLevels],
  planetType: ['Planet style', planetTypes],
  moonType: ['Moon style', moonTypes],
  boltType: ['Lightning style', boltTypes],
  weather: ['Weather', weatherTypes],
  shelter: ['Fire setting', shelters],
  sky: ['Lighting', skies],
  look: ['Texture mode', looks],
  filter: ['Filter', filters],
  demo: ['Demoscene effect', demos],
  theme: ['Window theme', themes],
  lettering: ['Text mode', lettering],
  stock: ['Stock emulation', stocks],
  size: ['Resolution · longest edge', sizes],
  quality: ['Wave mesh & particles', detail],
  model: ['Shading view', models],
  waterfallShape: ['Waterfall shape', waterfallShapes],
  dyeFeed: ['Dye feed', dyeFeeds],
  nozzle: ['Nozzle shape', nozzles],
  skipPattern: ['Throw pattern', skipPatterns],
  skipShape: ['Rock shape', stoneShapes],
  skipColor: ['Rock color', stoneColors],
  mushroom: ['Mushroom variety', mushrooms],
  shapeA: ['LFO A · Waveform', shapes],
  shapeB: ['LFO B · Waveform', shapes],
  shapeC: ['LFO C · Waveform', shapes],
  shapeD: ['LFO D · Waveform', shapes],
  shapeE: ['LFO E · Waveform', shapes],
  shapeF: ['LFO F · Waveform', shapes],
  shapeG: ['LFO G · Waveform', shapes],
  shapeH: ['LFO H · Waveform', shapes],
  fmFromA: ['LFO A · FM from', channels],
  fmFromB: ['LFO B · FM from', channels],
  fmFromC: ['LFO C · FM from', channels],
  fmFromD: ['LFO D · FM from', channels],
  fmFromE: ['LFO E · FM from', channels],
  fmFromF: ['LFO F · FM from', channels],
  fmFromG: ['LFO G · FM from', channels],
  fmFromH: ['LFO H · FM from', channels],
  envelopeToA: ['LFO A · Envelope moves', envelopeTargets],
  envelopeToB: ['LFO B · Envelope moves', envelopeTargets],
  envelopeToC: ['LFO C · Envelope moves', envelopeTargets],
  envelopeToD: ['LFO D · Envelope moves', envelopeTargets],
  envelopeToE: ['LFO E · Envelope moves', envelopeTargets],
  envelopeToF: ['LFO F · Envelope moves', envelopeTargets],
  envelopeToG: ['LFO G · Envelope moves', envelopeTargets],
  envelopeToH: ['LFO H · Envelope moves', envelopeTargets],
} as const satisfies Record<SettingKey<string>, readonly [string, readonly string[]]>

export const switches = {
  ...gradeSwitches,
  weatherCycle: 'Repeat storm',
  ...diveSwitches,
  ...orrerySwitches,
  philterBypass: 'Bypass PHiLTER',
  demoBypass: 'Bypass SCENE.EXE',
  juliaBypass: 'Bypass JUL1A FRACTER',
  rackBypass: 'Bypass VideoRack',
  rackSyncOff: 'Bypass Receiver',
  rackAirOff: 'Bypass Aerial',
  rackColorOff: 'Bypass Spectra',
  rackFoldOff: 'Bypass Thorns',
  rackPatternOff: 'Bypass Lattice',
  rackLoopOff: 'Bypass Reprise',
  rackFreeze: 'Hold feedback frame',
  rackRiftOff: 'Bypass RIFT',
  bashBypass: 'Bypass Glitch & Bash',
  saverBypass: 'Bypass Screensavers',
  hallBypass: 'Bypass Liminal Spaces',
  resortEnabled: 'Swimming pool',
  filmBypass: 'Bypass Darkroom',
  followFocus: 'Follow waterfall',
  opticsBypass: 'Bypass added optics',
  profileBypass: 'Bypass lens profile',
  filterBypass: 'Bypass optical filter',
  chainCompress: 'Compress external input',
  altar: 'Stone altar',
  fire: 'Campfire',
  foliage: 'Vegetation',
  hdr: 'HDR output',
  bars: 'Cinema bars',
  inverted: 'Upside down',
  trace: 'Ray-traced refraction',
  aa: 'Anti-aliasing · FXAA',
  ao: 'Ambient occlusion',
  shadows: 'Sun shadows',
  worksEnabled: 'HEADWORKS',
  worksDivider: 'Flow divider',
  floodEnabled: 'Flood memory',
  hardFloor: 'Hard floor',
  pourLocked: 'Continuous pour',
  autoSkip: 'Auto-skip stones',
  dyeEnabled: 'Dye tracers',
  dyeHold: 'Hold print',
  riverEnabled: 'Upstream river',
  riverLinked: 'Link to waterfall',
  syncA: 'LFO A · Sync to tempo',
  envelopeA: 'LFO A · ADSR envelope',
  loopA: 'LFO A · Loop envelope',
  syncB: 'LFO B · Sync to tempo',
  envelopeB: 'LFO B · ADSR envelope',
  loopB: 'LFO B · Loop envelope',
  syncC: 'LFO C · Sync to tempo',
  envelopeC: 'LFO C · ADSR envelope',
  loopC: 'LFO C · Loop envelope',
  syncD: 'LFO D · Sync to tempo',
  envelopeD: 'LFO D · ADSR envelope',
  loopD: 'LFO D · Loop envelope',
  syncE: 'LFO E · Sync to tempo',
  envelopeE: 'LFO E · ADSR envelope',
  loopE: 'LFO E · Loop envelope',
  syncF: 'LFO F · Sync to tempo',
  envelopeF: 'LFO F · ADSR envelope',
  loopF: 'LFO F · Loop envelope',
  syncG: 'LFO G · Sync to tempo',
  envelopeG: 'LFO G · ADSR envelope',
  loopG: 'LFO G · Loop envelope',
  syncH: 'LFO H · Sync to tempo',
  envelopeH: 'LFO H · ADSR envelope',
  loopH: 'LFO H · Loop envelope',
} satisfies Record<SettingKey<boolean>, string>

export const isChoice = (key: Field): key is keyof typeof choices => Object.hasOwn(choices, key)
export const isSwitch = (key: Field): key is keyof typeof switches => Object.hasOwn(switches, key)

// Lamp and oscillator controls repeat the same labels inside their own groups.
const lampLabels = new Map<Parameter, string>()
for (const lamp of fixtures) {
  const name = lamp[0]!.toUpperCase() + lamp.slice(1) + ' light'
  for (const part of lampParts) {
    const key = `${lamp}${part}` as const
    lampLabels.set(key, name + ' · ' + controls[key][0])
  }
}
export const sliderLabel = (key: Parameter) => lampLabels.get(key) ?? destination(key)

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** Settings kept as one short text, and the window that writes each of them. */
export const textSettings = { routerBank: ['Routing memories', 'Video Router'], audioTekherLoop: ['Freeze pattern', 'BAD MATH'], mushroomPatches: ['Mushroom patches', 'SHROOMZ'], lipPlan: ['Lip layout', 'Waterfall Designer'], rocks: ['Boulders', 'Boulder'], horses: ['Horses', 'Hey Dude!'], deer: ['Deer', 'HUSH'], xmasTrees: ['Christmas trees', 'TINSEL'], scriptureWords: ['SCRIPTURE words', 'SCRIPTURE'], surgePattern: ['Repeating pushes', 'Stacks'] } as const
export type TextSetting = keyof typeof textSettings
export const isText = (key: string): key is TextSetting => Object.hasOwn(textSettings, key)

export const isField = (key: string): key is Field =>
  Object.hasOwn(controls, key) || Object.hasOwn(choices, key) || Object.hasOwn(switches, key) || isText(key)

export const settingLabel = (key: Field) =>
  isText(key) ? textSettings[key][0] : isChoice(key) ? choices[key][0] : isSwitch(key) ? switches[key] : sliderLabel(key)

/** The editor is part of the parameter description. Scene storage stays
 * unchanged, including for switches and choices represented by numbers. */
export function settingEditor(key: Field) {
  if (isText(key)) return { kind: 'structured', key, app: textSettings[key][1] } as const
  if (isChoice(key)) return { kind: 'select', key, options: choices[key][1] } as const
  if (isSwitch(key)) return { kind: 'switch', key } as const
  return numberEditor(key)
}

const fields = Object.keys({ ...controls, ...choices, ...switches, ...textSettings }) as Field[]
function colorTerms(key: string) {
  if (isPrintKey(key)) return 'color tone curve print curve curves'
  if (key.startsWith('eq')) return 'color eq equalizer band'
  if (key.startsWith('zone')) return 'color zone material' + (key.includes('Crayon') ? ' wax k0lors kolors' : '')
  if (key.startsWith('palette') && key in inkDefaults) return 'color palette cycling rotate deluxe paint indexed inks dither'
  if (key.startsWith('palette')) return 'color palette ramp gradient'
  if (key.startsWith('neutral')) return 'color eq neutral gray grey'
  return 'color master grade'
}
const synonyms: Partial<Record<Field, string>> = {
  ...Object.fromEntries(liquidKeys.map(key => [key, 'fluid liquid mixer'])),
  tension: 'fluid liquid mixer liquid love water surface tension cohesion pendant drop capillary length',
  ...Object.fromEntries(filmKeys.map(key => [key, 'fluid liquid mixer oil rainbow film iridescence slick'])),
  ...Object.fromEntries(walkerKeys.map(key => [key, 'fluid honey maple molasses syrups'])),
  rocks: 'boulder bouncer stone stones obstacle drop place under falls splash',
  scriptureWords: 'scripture bible verse reading word words repeat rest mute bars beats rhythm landing',
  altar: 'world altar and bats shrine temple alt4r stepped stone monument',
  altarForm: 'shrine altar silhouette pillars arch altar structure sculpture',
  altarStone: 'shrine altar material stone finish surface metal patina',
  altarMark: 'shrine altar engraving symbol sigil upright pentagram star seal carving',
  sigil: 'shrine altar sigil brightness engraving light intensity',
  ...Object.fromEntries(demoKeys.map(key => [key, 'render demo demoscene screen effects scene exe'])),
  ...Object.fromEntries(juliaKeys.map(key => [key, 'render julia set fractal orbit mandelbrot'])),
  ...Object.fromEntries(ridgeDials.map(key => [key, 'render julia fractal detail surface ridges texture'])),
  orbitFold: 'julia fractal burning ship absolute fold',
  orbitTrap: 'julia fractal trap radius light',

  ...Object.fromEntries(Object.keys(relics.defaults).map((key) => [key, 'flooded city sunken meridian ruins archaeology temple'])),
  weather: 'world weather storms preset forecast precipitation rain snow hail blizzard showers',
  rain: 'weather storms rainfall precipitation intensity downpour',
  slant: 'weather storms precipitation drift rain snow',
  fallSpeed: 'weather storms precipitation fall speed rain snow',
  flakes: 'weather storms precipitation particle size rain snow hail',
  fluff: 'weather storms precipitation snow fluffiness snowflake softness',
  wind: 'weather storms wind gusts shared air currents',
  gust: 'weather wind gusts',
  gustPeriod: 'weather wind gusts',
  breeze: 'weather wind gusts sway speed',
  mistDrift: 'weather water mist wind drift',
  mist: 'weather storms fog',
  haze: 'weather celestial light haze',
  wetness: 'weather storms damp wet stone',
  lightning: 'weather storm flashes bolt brightness',
  sunlight: 'sun suno solar sunlight brightness world sky daylight intensity',
  sunHalo: 'sun solar halo corona glow',
  shadows: 'render sun shadows shadow map',
  halo: 'ice crystals ring solar halo',
  pillar: 'ice crystals column sun pillar',
  sun: 'sky sunlight azimuth lens flare spray rainbows sun azimuth',
  elevation: 'sky sunlight lens flare spray rainbows',
  followFocus: 'autofocus automatic focus af tracking target lock follow waterfall',
  focus: 'manual focus distance pick once',
  lensMm: 'camera zoom prime wide angle telephoto',
  lensProfile: 'interchangeable lenses objective wide angle portrait macro telephoto',
  opticalFilter: 'photographic filters neutral density graduated nd polariser polarizer cpl amber warming cooling blue glass',
  lensCharacter: 'barrel pincushion vignetting corner shading falloff distortion',
  fStop: 'iris aperture f stop diaphragm',
  aperture: 'depth of field defocus dof blur',
  sundogs: 'double sun dogs mock suns parhelia parhelion ice crystals',
  sunBPower: 'double sun binary twin stars companion star',
  sunBTrack: 'orrery sidereal motion binary companion drift',
  sunCTrack: 'orrery sidereal motion companion drift',
  bowGain: 'methane rainbow liquid droplets spray double bow',
  backdrop: 'world digital sky',
  skyYaw: 'world horizon panorama rotate',
  skyRise: 'world horizon panorama',
  skyPower: 'world horizon',
  skyDrift: 'world horizon',
  skyContrast: 'world horizon',
  skySaturation: 'world horizon',
  skyBlur: 'world horizon',
  orreryEnabled: 'antikythera planetary clock astronomical mechanics celestial eclipse orbits',
  orreryTide: 'ocean spring neap high low lunar waterline',
  orreryShadow: 'lunar eclipse umbra penumbra',
  orrerySun: 'sun solar eclipse transit',
  orreryYear: 'orbit annual orbital period',
  orreryTilt: 'season obliquity',
  orreryHour: 'time longitude sunrise noon sunset',
  orreryMoonMean: 'phase orbital position',
  orreryPlanetMean: 'phase orbital position',
  foliage: 'vegetation and hemp greenhouse grow room growth vines evergreen plants bank',
  plantLayout: 'plant layout vegetation bank grove planting',
  hemp: 'vegetation and hemp fan leaf plants cannabis marijuana',
  hempForm: 'cannabis marijuana weed forest canopy cultivar strain',
  hempFlower: 'cannabis marijuana buds budding maturity flowers clusters',
  hempResin: 'cannabis trichomes resin frost sparkle gloss',
  hempFiber: 'hemp fibres fibers hairs pistils stalk',
  hempTint: 'hemp foliage palette purple plum gold',
  ...groupWords,
  growthWet: 'dampness wet shade moss lichen mold',
  propGrowth: 'overgrown structures ruins walls masonry moss lichen',
  ...Object.fromEntries(Object.keys(wetPatterns.controls).map(key => [
    key, 'reaction diffusion gray scott wet patterns',
  ])),
  ...Object.fromEntries(fields.filter((key) => /^branch[A-Z]/.test(key)).map((key) => [key, 'branches'])),
  ...Object.fromEntries(gradeKeys.map((key) => [key, 'colour ' + colorTerms(key)])),
  ...Object.fromEntries(macroKeys.map((key) => [key, 'scene macros macro sessions fader'])),
  ...Object.fromEntries(Object.keys(waterfrontControls).map((key) => [key, 'waterfront'])),
  signalTower: 'waterfront lighthouse beacon',
  ...Object.fromEntries(Object.keys(palace.controls).map(key => [key, 'palace towers gates castle observatory stone spire'])),
  tideWheel: 'waterfront waterwheel water wheel mill',
  skiff: 'waterfront boat rowboat dinghy ferry',
  ...Object.fromEntries(
    ['stackHeight', 'windows', ...Object.keys(stationControls)].map((key) => [
      key,
      'power station substation',
    ]),
  ),
  roofWorkers: 'power station substation factory mill rooftop workers people walking crew',
  roofInterval: 'power station substation factory mill rooftop workers walking crew cadence',
  theme: 'Interface Windows Workbench Amiga Atari ST GEOS Mac OS X macOS Macintosh XP Vista desktop DOS ASCII ANSI BBS VGA text mode terminal UNIX workstations CDE dtwm Solaris Sun OpenWindows Open Look NeWS Motif mwm NeXTSTEP SGI IRIX Indigo Magic 4Dwm OS/2 Warp Workplace Shell Presentation Manager',
  ...textureTerms,
  filter: 'PHiLTER video format JPEG GIF Interlaced BBS ANSI CRT Game Boy VHS Halftone DOS VGA',
  look: 'Guild classic Briarfall drawing style animation oils VRML shading',
  gasPressure: 'vacuum gravity air drag Moon lunar spray freezing boiling decompression atmosphere',
  jetTemp: 'pressure freeze evaporation ice water temperature cooling',
  escapeRate: 'vapor water vacuum vapour evaporation boiling ice',
  skinDepth: 'pressure cold spray freezing ice exposed thickness',
  ...Object.fromEntries(galliumKeys.filter(k => k.startsWith('metal')).map(k => [k, 'gallium liquid metal mercury silver chrome beads drop specular reflection'])),
  ...Object.fromEntries(calderaFireKeys.map(k => [k, 'caldera magma lava fire flames burning gas sparks embers spatter'])),
  ...Object.fromEntries(calderaKeys.filter(k => k.startsWith('magma') || k === 'crust').map(k => [k, 'caldera magma hot lava cooling thermal crust basalt molten rock'])),
  ...Object.fromEntries(icicleKeys.map(key => [key, 'icicle ice waterfall frozen freeze winter'])),
  ...Object.fromEntries(sphereKeys.map(key => [key, 'spheres suspended orbs balls lens chrome'])),
  ...Object.fromEntries(ripplezKeys.map(key => [key, 'ripplez fluid ripples waves swell hydrodynamics advanced physics pool shoreline surface' + (key === 'oceanSwell' ? ' ' + groupWords.oceanSwell : '')])),
  ...Object.fromEntries(worldKeys.map(key => [key, 'wrlds wrl vrml sgi irix virtual world model'])),
  ...Object.fromEntries(headworksKeys.map(key => [key, 'headworks hydraulics engineering reservoir dam sluice weir flood control river storage outlet volume overflow'])),
  ...Object.fromEntries(floodKeys.map(key => [key, 'flood memory high water waterline wet rock drying'])),
  floodEnabled: 'flood memory surge river overflow soak shore drying drawdown high water marks waterline tide wet rocks moss reservoir pool',
  hardFloor: 'solid dry ground collision bounce puddles checkerboard',
  floorRelief: 'hard floor depression puddles',
  floorDrain: 'hard floor drainage flooding runoff drain',
  checkerFloor: 'checkerboard checker floor water pattern',
  skipShape: 'stone',
  skipColor: 'stone colour',
  size: 'device limits laptop macbook cap battery frame rate fps performance',
  quality: 'gpu laptop device limits quality cap rendering',
  skipRadius: 'rock size',
  skipEnglish: 'rock stone spin curve',
  spin: 'rock skip',
  chainDepth: 'audio visualizer visualiser side chain music motion strength',
  chainGain: 'audio visualizer visualiser gain mic microphone tab audio loopback audio file',
  chainAdapt: 'music volume sensitivity mic microphone tab audio',
  chainHysteresis: 'gate closing margin',
  chainAdsr: 'trigger blend envelope',
  senseContacts: 'water impacts sensors sens0r sensor',
  sceneGain: 'sens0r sensor sidechain scene sensors scene activity trigger follower',
  audioLevel: 'sound master volume playback speakers',
  audioTempo: 'music tempo bpm',
  audioConverterRate: 'sampler resampling downsample decimate clock frequency',
  audioConverterBits: 'sampler bitcrusher bit crush resolution quantization',
  audioConverterFold: 'aliasing anti alias low pass',
  audioConverterImages: 'sample hold reconstruction',
  audioTapeSpeed: 'tape simulation simulator tape speed IPS cassette reel',
  glitch: 'glitch bash display digital tear video effects bit crush',
  neonFall: 'synthwave retro wave vaporwave outrun wireframe light lines neon waterfall',
  neonRidge: 'synthwave chillwave neon wireframe skyline line mountain ridges',
  neonSun: 'synthwave sunset miami striped outrun',
  sheetLocal: 'waterfall material mirror liquid specular nearby trees lamps local reflections bank',
  sheetBeam: 'lamp rim key fill rear glow stage light waterfall underwater lighting',
  bankLightmap: 'light map baked skylight terrain rocks foliage ambient occlusion',
  shadowFloor: 'world celestial light',
  penumbra: 'world celestial light',
  starlight: 'world celestial light',
  ambient: 'world celestial light',
  sunColumns: 'volumetric sunlight pillars sun shafts god rays dust motes scattering',
  shafts: 'world celestial light sun solar god rays sunshine light shafts render light texture',
  moonShafts: 'world celestial light lunar moonlight moon beams moon shafts rays moonbeamz',
  moonGlint: 'moonbeamz lunar moonlight reflection specular silver water',
  moonCorona: 'moonbeamz lunar moonlight corona halo aureole',
  moonRing: 'moonbeamz lunar moonlight ice halo 22 degree ring',
  moonBeamWidth: 'moonbeamz lunar moon shafts rays spread',
  moonBeamSoftness: 'moonbeamz lunar moon shafts rays edge blur',
  moonBeamReach: 'moonbeamz lunar moon shafts rays length distance',
  moonBeamShade: 'moonbeamz lunar moon shafts rays occlusion shadow',
  moonBeamMist: 'moonbeamz lunar moon shafts rays spray scattering',
  moonWarmth: 'moonbeamz lunar moonlight color temperature tint',
  lampFlare: 'render lens flare',
  audioTapeSaturation: 'tape distortion magnetic drive',
  audioTapeTubePre: 'preamp valve pre gain',
  audioTapeTubePost: 'valve post gain',
}

// A section search should lead with a useful starting control. Exact labels
// and full paths still take precedence, including scene-specific macro names.
const startingControls: Partial<Record<Field, string[]>> = {
  tension: ['tension', 'water tension', 'water surface tension', 'cohesion', 'capillary length'],
  altar: ['altar', 'alt4r', 'shrine', 'stone altar', 'altar and bats', 'altar bats'],
  altarMark: ['sigil', 'pentagram', 'upright star', 'altar engraving'],
  demo: ['scene exe', 'demoscene', 'demo effect', 'tunnel', 'kaleidoscope', 'copper bars', 'liquid glass'],
  julia: ['julia', 'julia set', 'jul1a fracter', 'julia fracter', 'fractal', 'fractal orbit'],
  detailGain: ['fractal detail', 'surface ridges'],
  orbitPlane: ['mandelbrot'],
  orbitFold: ['burning ship'],

  palaceHeight: ['observatory', 'palace', 'castle', 'towers'],
  relicGate: ['flooded city', 'sunken meridian', 'ibis gate', 'archaeology'],
  relicGauge: ['flood gauges', 'flood gauge', 'waterline ruler'],
  look: ['textures', 'texture', 'material finish', 'drawing style'],
  lensMm: ['lens', 'camera lens', 'focal length'],
  followFocus: ['autofocus', 'auto focus', 'follow waterfall', 'af'],
  focus: ['pick once', 'manual focus'],
  backdrop: ['skyyb0x1000', 'skybox1000', 'skybox 1000', 'panorama', 'stadium sky'],
  keyPower: ['beamz', 'lighting', 'studio lights', 'key light'],
  fillPower: ['fill light'],
  rimPower: ['rim light'],
  mistfallBankLeft: ['riverbank', 'river bank mist', 'bank fog', 'shore mist'],
  mistfall: ['farbank', 'far bank', 'mistfall', 'mist fall', 'falling mist', 'falling fog', 'waterfall fog'],
  lampMist: ['haze', 'lamp mist'],
  tubeMotion: ['fluorescent circuits', 'circuit'],
  sheetBeam: ['backlit water', 'backlighting'],
  sunlight: ['suno', 'sunlight', 'sun light', 'solar lighting'],
  sun: ['sun bearing'],
  elevation: ['sun height', 'height of the sun'],
  shafts: ['sun beams', 'sun shafts', 'god rays'],
  moonShafts: ['moon shafts', 'lunar beams', 'moonbeamz', 'moonbeams'],
  bowMoon: ['lunar rainbow'],
  orreryEnabled: ['orrery', 'antikythera', 'eclipse', 'planetary mechanics'],
  gradeMix: ['color', 'colour', 'color grading'],
  toneMix: ['tone', 'tone curve', 'print curve', 'curves', 'color tone'],
  zoneSheetCrayon: ['k0lors', 'kolors', 'wax', 'crayons', 'crayon', 'waterfall color', 'waterfall colour'],
  paletteAmount: ['palette', 'color palette', 'colour palette'],
  audioLevel: ['mixer', 'channel mixer', 'master volume'],
  audioEqEngine: ['tideglass', 'mastering eq', 'linear phase', 'minimum phase', 'linear phase eq', 'minimum phase eq'],
  audioEqOversample: ['tideglass oversampling', 'eq oversampling'],
  chainGain: [
    'mic', 'microphone', 'microphone input', 'connect mic', 'audio input', 'audio input sidechain', 'open audio input sidechain',
    'audio visualizer', 'audio visualiser', 'open audio visualizer', 'visualizer', 'visualiser', 'music visualizer', 'music visualiser',
    'tab audio', 'share tab audio', 'audio file', 'local audio file', 'mix input', 'loopback', 'other inputs', 'list inputs',
  ],
  audioLimiterOversample: ['true peak', 'intersample', 'dBTP', 'mastering limiter'],
  audioLimiterAlgorithm: ['adaptive release', 'punch', 'classic limiter', 'studio', 'dual stage'],
  audioLimiterLink: ['independent', 'stereo image', 'dual mono'],
  audioLimiterMasking: ['psychoacoustic', 'audibility', 'enhancement'],
  audioLimiterTransient: ['clip', 'predict', 'lookahead'],
  audioLimiterRecon: ['true peak', 'intersample', 'peak meter'],
  audioFieldRigEnable: ['mics', 'field mics', 'microphones', 'parabolic dish', 'dynamic mic', 'ribbon mic', 'shotgun mic', 'hydrophone', 'glass rain', '4d', 'quad recording', 'microphonezz', 'm1crophonezz'],
  audioFieldRigSpace: ['field reverb', 'field recorder reverb', 'scene ir', 'impulse response'],
  audioFieldRigResponse: ['mic response', 'microphone response', 'proximity effect', 'off-axis treble'],
  audioBreakKit: ['legowelt', 'punch', 'mutant', 'drum samples', 'drumnibus'],
  audioFieldMic1Model: ['360 mic', 'shotgun mic', 'vintage mic', 'hydrophone'],
  audioConverterBypass: ['converter', 'bitcrusher', 'bit crush', 'resampler', 'sampler'],
  audioGrains: ['grain', 'grains', 'granular', 'granular synth', 'grain synth', 'grain links'],
  foliage: ['growroom', 'grow room', 'vegetation and hemp', 'vegetation hemp', 'greenhouse', 'plants'],
  hemp: ['hemp', 'cannabis'],
  poppies: ['poppy', 'opium', 'opium poppy'],
  palms: ['palm', 'palm trees', 'fronds'],
  mossKind: ['moss', 'cushion moss', 'peat moss'],
  lichenKind: ['lichen', 'beard lichen', 'old man\'s beard'],
  horses: ['horse', 'ranch', 'equine', 'grazing'],
  deer: ['stag', 'buck', 'doe', 'fawn', 'antlers', 'wildlife'],
  redwoods: ['redwood', 'sequoia', 'giant redwood', 'giant sequoia', 'big trees'],
  branchCover: ['branches', 'branch score', 'branch music', 'growth accents'],
  patternMix: ['wet patterns', 'pattern music', 'reaction diffusion'],
  weatherCycle: ['forecast', 'schedule', 'pattern', 'weather clock', 'weather cycle', 'rain cycle', 'storm front'],
  snowCover: ['snowfall', 'settling', 'accumulation', 'snow depth'],
  stormPhase: ['storm timing', 'forecast offset', 'seek weather'],
  stormClouds: ['overcast', 'storm sky', 'rain clouds', 'cloud bank', 'sunshower'],
  diveEnabled: ['dive', 'waterline camera', 'underwater camera', 'submerge', 'camera dive'],
  diveHeight: ['dive height', 'scrub height', 'camera depth', 'height above water'],
  diveBubbles: ['underwater bubbles', 'dive bubbles'],
  diveCutoff: ['underwater lowpass', 'dive lowpass', 'underwater filter'],
  diveWet: ['lens drips', 'water on lens'],
  diveDry: ['drying time', 'dry lens'],
  path: ['grip', 'grip hand', 'griphand', 'gr1ph4nd', 'camera travel', 'camera motion'],
  frameRadius: ['starting view', 'framing'],
  dyeEnabled: ['chroma', 'chroma flow', 'dye', 'dye and flow prints', 'dye flow prints', 'flow prints'],
  liquid: ['liquid love', 'liquid mixer', 'fluid material'],
  mixDoseC: ['add liquid', 'beaker', 'third ingredient', 'liquid lab', 'volume'],
  mixDoseD: ['add liquid', 'beaker', 'fourth ingredient', 'liquid lab', 'volume'],
  liquidMix: ['liquid lab', 'beaker', 'liquid blend', 'liquid ratio', 'mix liquids', 'blend ratio'],
  viscosity: ['thickness', 'liquid thickness', 'fluid viscosity'],
  syrupResistance: ['walker house', 'honey', 'syrups', 'molasses', 'honey maple molasses'],
  syrupTransmission: ['maple syrup', 'maple grade'],
  weather: ['forecast', 'local forecast', 'weather preset', 'weather storms', 'precipitation', 'hail', 'rain', 'snow', 'blizzard'],
  wind: ['wind gusts', 'wind'],
  shapeA: ['lfo', 'low frequency oscillator'],
}
// Keep the numerical mixer addresses for automation. Reuse the picker
// names in search and in settings that show a saved or live value.
export { eqEngines, eqOversampling }
export function masteringLabels(key: Field) {
  if (masteringKeys.has(key)) return key.endsWith('Engine') ? eqEngines : eqOversampling
}
const searchable = once(() => fields.filter(key => !legacyControlKey(key)))
function describe(key: Field) {
  const label = normalize(settingLabel(key))
  const names = masteringLabels(key)
  const options = isChoice(key) ? choices[key][1].join(' ') : names
    ? 'Tideglass mastering equalizer ' + names.join(' ') +
      (names === eqEngines ? ' linear phase FIR IIR resolution' : ' 2x double rate')
    : ''
  const qualified = searchPaths(key).map((path) => normalize(path) + ' ' + label)
  const section = growroomKeys.some(field => field === key) ? 'world vegetation hemp' :
    key.startsWith('dye') && key !== 'dyeMask' ? 'fluid dye flow prints' :
    key.startsWith('frame') ? 'motion camera starting view' :
    qualified.some(path => path.startsWith('apps gr1ph4nd')) ? 'motion camera travel grip hand griphand' : ''
  const text = normalize([...qualified, section, key, synonyms[key], beamAliases.get(key), ...(startingControls[key] ?? []), key.replace(/[A-Z]/g, ' $&'), options].join(' '))
  return { key, label, qualified, text }
}
const described: ReturnType<typeof describe>[] = []
/** Describe one more setting for the search, until none are left. */
export function indexNextSetting() {
  const key = searchable()[described.length]
  if (key) described.push(describe(key))
  return described.length < searchable().length
}
function searchIndex() {
  while (indexNextSetting());
  return described
}

export function searchSettings(query: string, scene?: Settings) {
  const value = normalize(query)
  if (!value) return []
  // “Dye and flow prints” should include every control under “Dye & flow prints”.
  const words = value.split(' ').filter((word) => value === 'and' || word !== 'and')
  if (!words.length) return []
  // “mic” should find the microphone before “Mica glints” and “Micro normals”.
  const whole = ' ' + value + ' '
  const score = ({ key, label, qualified, text }: ReturnType<typeof searchIndex>[number]) => {
    if (label === value || qualified.includes(value)) return -1
    if (startingControls[key]?.includes(value)) return 0
    if (label.startsWith(value + ' ')) return 1
    if ((' ' + label + ' ').includes(whole)) return 2
    if ((' ' + text + ' ').includes(whole)) return 3
    if (label.startsWith(value)) return 4
    return label.includes(value) ? 5 : 6
  }
  const matches = (text: string) => words.every((word) => text.includes(word))
  const results = searchIndex().filter(({ text, key }) =>
    matches(text) && (!scene || !unassignedMacro(scene, key)) &&
    (!scene || (key !== 'roofWorkers' && key !== 'roofInterval') || stationRoof(scene)))
  // Keep both the fixed slot number and its scene-specific name searchable.
  if (scene)
    macros(scene).forEach(({ label, targets }, i) => {
      if (!targets.length) return
      const key = macroKeys[i]!
      const name = normalize(label)
      const text = name + ' macro ' + (i + 1)
      if (matches(text) && !results.some((entry) => entry.key === key))
        results.push({ key, text, label: name, qualified: [text] })
    })
  return results
    .map((entry) => ({ key: entry.key, label: entry.label, score: score(entry) }))
    .sort((a, b) => a.score - b.score || a.label.localeCompare(b.label))
    .map(({ key }) => key)
}

const storageKey = 'cascade.pins.v1'
export function readPins(): Field[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) return [...new Set(saved.filter((key): key is Field => typeof key === 'string' && isField(key) && !legacyControlKey(key)))]
  } catch {
    // Storage can be unavailable in private windows and local files.
  }
  return []
}

export function writePins(pins: readonly Field[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(pins))
  } catch {
    // Explorer still works when storage is unavailable.
  }
}
