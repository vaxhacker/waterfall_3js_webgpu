import { altarKeys, darkInscription } from '../../simulation/buildings/altar/altar'
import { fieldDials } from '../../simulation/instruments/field/field-design'
import { micKeys } from '../../simulation/instruments/field/field-mic-design'
import { textureEntry, textureKeys } from '../../simulation/picture/textures/texture-programs'
import type { Field } from '../settings/fields'
import { designerKeys } from '../water/designer/designer-programs'
import { calderaFireKeys, calderaKeys, galliumKeys, materialInDose } from '../../simulation/water/liquids/material-studio'
import { sphereKeys } from '../water/spheres/spheres-layout'
import { headworksKeys } from '../../simulation/water/headworks/headworks-design'
import { floodKeys } from '../water/flood/flood-cycle'
import { ripplezKeys } from '../../simulation/water/ripples/ripples'
import { curtainKeys } from '../../simulation/water/whitewater/whitewater'
import { foamAppKeys } from '../water/foam/foam-settings'
import { settingLabel } from '../settings/catalog'
import { riverKeys } from '../water/river/river-settings'
import { icicleKeys } from '../water/ice/ice-forms'
import { channels, lfoDials, type Parameter, type Settings } from '../../simulation/settings/settings'
import { sendFor, spatialActive } from '../../simulation/picture/zone-effects'
import { metalDials } from '../../simulation/instruments/metal/metal-design'
import { campfireKeys } from '../fire/campfire/campfire-design'
import { moteKeys } from '../../simulation/air/motes/mote-layers'
import { fireSound } from '../../simulation/instruments/fire/fire-sound'
import { desktopFor } from '../../simulation/windows/desktops'
import { appearanceKeys } from '../../simulation/windows/appearance'
import { beamKeys } from '../light/beams/lighting'
import { orreryKeys } from '../sky/orrery/sky-bodies'
import { worldKeys } from '../buildings/worlds/wrlds-settings'
import { rhythmControls } from '../../simulation/instruments/rhythm/rhythm'
import { infinity } from '../../simulation/instruments/infinity/infinity-design'
import { drumDials, drumKeys } from '../../simulation/instruments/drums/break-score'
import { skyboxEntry, skyboxKeys, sunoKeys } from '../../simulation/sky/skybox/skybox-programs'
import { moonbeamKeys, moonEntry } from '../../simulation/sky/moon/moonlight'
import { saverKeys } from '../../simulation/picture/saver/saver-programs'
import { hallKeys } from '../../simulation/buildings/halls/hall-programs'
import { resortKeys } from '../../simulation/buildings/resort/resort'
import { activeProfile, lensKeys, zoomProfile } from '../../simulation/camera/lens/lens'
import { darkroomKeys } from '../../simulation/picture/film/darkroom-programs'
import { philterKeys } from '../../simulation/picture/film/philter'
import { demoKeys, juliaKeys, radial } from '../../simulation/picture/demo/post-programs'
import { bashKeys } from '../../simulation/picture/bash/bash-programs'
import { mushikagoKeys } from '../../simulation/instruments/mushikago/mushikago'
import { grainKeys } from '../../simulation/instruments/grains/grain-studies'
import { chantControls } from '../../simulation/instruments/chant/chant-score'
import { aviaryKeys } from '../../simulation/instruments/aviary/aviary'
import { sensorKeys } from '../modulation/sensors/sensor-layout'
import { detailGate, growroomKeys } from '../plants/growroom/growroom-settings'
import { definedSpecs } from './apps'
import { oldGrowthKeys } from '../plants/redwoods/old-growth-settings'
import { peltKeys } from '../plants/moss/pelt-settings'
import { hushKeys } from '../objects/deer/hush-settings'
import { tinselKeys } from '../plants/christmas/tinsel-settings'
import { chromaKeys, gripKeys } from '../camera/moves/motion-layout'
import { forecastKeys } from '../../simulation/air/weather/regional-weather'
import { liquidGate, liquidKeys, walkerKeys } from '../water/liquids/liquid-programs'
import { dropletKeys } from '../../simulation/water/droplets/drop-programs'
import { carrierControls } from '../../simulation/instruments/carrier/carrier'
import { steelPan } from '../../simulation/instruments/steel-pan/steel-pan-design'
import { sankyoku } from '../../simulation/instruments/sankyoku/sankyoku-design'
import { panFord } from '../../simulation/instruments/pan-ford/pan-ford-design'
import { apollo } from '../../simulation/instruments/apollo/apollo-design'
import { inTime, scripture, scriptureRhythm } from '../../simulation/instruments/scripture/scripture-design'
import { brin } from '../../simulation/instruments/brin/brin-design'
import { city } from '../../simulation/instruments/city/city-design'
import { wf2080 } from '../../simulation/instruments/wf2080/wf2080-design'
import { rainmaker } from '../../simulation/instruments/rainmaker/rainmaker-design'
import { tekher } from '../../simulation/instruments/tekher/tekher-design'
import { spirit } from '../../simulation/instruments/spirit/spirit-design'
import { didgeridoo } from '../../simulation/instruments/didgeridoo/didgeridoo-design'
import { synthControls } from '../../simulation/sound/sequencer'
import type { MonitoredVoice, VoiceId } from '../../simulation/sound/voice'
import type { Bus } from '../../simulation/sound/mixer/strip-catalog'

import { toolApps } from './tools/tool-catalog'

export interface InstrumentSpec {
  title: string
  group: 'Tools' | 'Water' | 'Sky' | 'World' | 'Video' | 'Sound' | 'Interface' | 'Modulation' | 'Educational' | 'Timekeeping'
  bus?: Bus
  voice?: VoiceId
  monitor?: MonitoredVoice
  keys: readonly string[]
  /** The face covers its whole window, so only the title bar needs glass. */
  opaque?: boolean
  /** The face has its own channel controls, so its window leaves out the
   * strip and the rack. Both stay in the Mixer. */
  console?: boolean
}

/** Shared by Apps, parameter search and the source strip. Metadata does not
 * depend on any custom element or live sound context. */
export const instruments = {
  ...toolApps,
  encascada: { title: 'Encascada', group: 'Educational', keys: [] },
  achievements: { title: 'ACHIEV~1.EXE', group: 'Interface', keys: [] },
  history: { title: 'History', group: 'Interface', keys: [] },
  ditto: {title:'DITT0', group:'Interface', keys:[]},
  lisp: { title: 'WaterfallLISP', group: 'Interface', keys: [] },
  events: { title: 'Event Viewer', group: 'Interface', keys: [] },
  orbita: { title: 'Орбита', group: 'Timekeeping', keys: ['audioTempo', 'audioSwing', 'audioRoot'] },
  designer: { title: 'Waterfall Designer', group: 'Water', keys: designerKeys },
  gallium: { title: 'Gallium', group: 'Water', keys: [...galliumKeys.filter(k => k.startsWith('metal')), 'metalTension'] },
  caldera: { title: 'Caldera', group: 'Water', keys: [...calderaKeys.filter(k => k !== 'viscosity' && k !== 'fluidity'), ...calderaFireKeys, 'magmaViscosity'] },
  boulder: { title: 'Boulder', group: 'World', keys: ['rocks'] },
  headworks: { title: 'HEADWORKS', group: 'Water', keys: headworksKeys },
  flood: { title: 'Flood Memory', group: 'Water', keys: floodKeys, opaque: true },
  ripplez: { title: 'RiPPLEZ', group: 'Water', keys: ripplezKeys },
  stacks: { title: 'Stacks', group: 'Water', keys: ['surgePattern'], opaque: true },
  whitewater: { title: 'WHITEWATER', group: 'Water', keys: curtainKeys },
  foam: { title: 'Foam', group: 'Water', keys: foamAppKeys, opaque: true },
  waterway: { title: 'WATERWAY', group: 'Water', keys: ['waterwaySource', 'waterwayEntry'], opaque: true },
  river: { title: 'Upstream River', group: 'Water', keys: riverKeys },
  icicle: { title: 'Icicle', group: 'Water', keys: icicleKeys, opaque: true },
  spheres: { title: 'Spheres', group: 'Water', keys: sphereKeys, opaque: true },
  sensor: { title: 'Sens0R', group: 'Modulation', keys: sensorKeys },
  lfo: {
    title: 'LFO Studio',
    group: 'Modulation',
    keys: ['tempo', ...channels.flatMap(id =>
      ['shape', 'envelope', 'loop', 'sync', ...Object.keys(lfoDials)].map(key => key + id))],
  },
  spectra: { title: 'SPECTRASCOPE', group: 'Sound', keys: [] },
  interface: { title: 'UI Settings', group: 'Interface', keys: appearanceKeys },
  beamz: { title: 'Beamz', group: 'Sky', keys: beamKeys },
  orrery: { title: 'Orrery', group: 'Sky', keys: orreryKeys },
  suno: { title: 'SunO)))', group: 'Sky', keys: sunoKeys },
  wrlds: { title: 'WRLDS.WRL', group: 'World', keys: worldKeys, opaque: true },
  moonbeamz: { title: 'Moonbeamz', group: 'Sky', keys: moonbeamKeys },
  growroom: { title: 'Growroom', group: 'World', keys: growroomKeys },
  ...definedSpecs,
  pelt: { title: 'PELT', group: 'World', keys: peltKeys, opaque: true },
  hush: { title: 'HUSH', group: 'World', keys: hushKeys, opaque: true },
  oldgrowth: { title: 'OLD GROWTH', group: 'World', keys: oldGrowthKeys },
  tinsel: { title: 'TINSEL', group: 'World', keys: tinselKeys, opaque: true },
  chroma: { title: 'Chroma Flow', group: 'Water', keys: chromaKeys },
  grip: { title: 'GR1PH4ND', group: 'Video', keys: gripKeys },
  forecast: { title: 'Local Forecast', group: 'Sky', keys: forecastKeys },
  skybox: { title: 'SKYYB0X1000', group: 'Sky', keys: skyboxKeys },
  saver: { title: 'Screensavers', group: 'Video', keys: saverKeys },
  onair: { title: 'ON AIR', group: 'Interface', keys: [] },
  hall: { title: 'Liminal Spaces', group: 'Video', keys: hallKeys },
  lens: { title: 'LENS', group: 'Video', keys: lensKeys },
  darkroom: { title: 'Darkroom', group: 'Video', keys: darkroomKeys },
  textures: { title: 'Textures', group: 'Video', keys: textureKeys },
  philter: { title: 'PHiLTER', group: 'Video', keys: philterKeys },
  demo: { title: 'SCENE.EXE', group: 'Video', keys: demoKeys },
  julia: { title: 'JUL1A FRACTER', group: 'Video', keys: juliaKeys },
  bash: { title: 'Glitch & Bash', group: 'Video', keys: bashKeys },
  campfire: { title: 'Campfire', group: 'World', keys: campfireKeys },
  dryft: { title: 'DRYFT', group: 'World', keys: moteKeys },
  fire: { title: 'FireSound', group: 'Sound', bus:'Fire', keys:Object.keys(fireSound.controls) },
  metal: { title: 'Metal', group: 'Sound', bus: 'Metal', keys: ['audioNoise',...Object.keys(metalDials.controls)] },
  drone: { title: 'Strata', group: 'Sound', bus: 'Drone', monitor: 'Strata', keys: ['audioPad','audioPadEnter','audioDrift','audioDetune'] },
  brin: { title: 'Brïn Éo', group: 'Sound', bus: 'Brin', voice: 'Brin', keys: Object.keys(brin.controls) },
  city: { title: '2815', group: 'Sound', bus: 'City', voice: 'City', keys: Object.keys(city.controls) },
  wf2080: { title: 'WF-2080', group: 'Sound', bus: 'Wf2080', voice: 'Wf2080', keys: Object.keys(wf2080.controls), opaque: true, console: true },
  choir: { title: 'Choir', group: 'Sound', bus: 'Choir', keys: ['audioChoir','audioVowel'] },
  bells: { title: 'Belfry', group: 'Sound', bus: 'Bells', keys: ['audioBells','audioHammer','audioBellWidth'] },
  falls: { title: 'Falls', group: 'Sound', bus: 'Falls', keys: ['audioRoar','audioSpray','audioDrops','audioSwell','audioCycle'] },
  birds: { title: 'Aviary', group: 'Sound', bus: 'Birds', keys: aviaryKeys },
  grains: { title: 'Grains', group: 'Sound', bus: 'Grains', keys: grainKeys },
  chant: { title: 'Chant', group: 'Sound', bus: 'Chant', monitor: 'Chant', keys: Object.keys(chantControls) },
  synth: { title: 'Tiny Acid', group: 'Sound', bus: 'Synth', monitor: 'Synth', keys: Object.keys(synthControls) },
  field: { title: 'Field recorder', group: 'Sound', bus: 'Field', keys: ['audioField', ...Object.keys(fieldDials.controls), ...micKeys], opaque: true },
  apollo: { title: 'APOLLO', group: 'Sound', bus: 'Apollo', voice: 'Apollo', keys: Object.keys(apollo.controls) },
  scripture: { title: 'SCRIPTURE', group: 'Sound', bus: 'Scripture', voice: 'Scripture', keys: [...Object.keys(scripture.controls), 'scriptureWords'] },
  crickets: { title: 'Mushikago', group: 'Sound', bus: 'Crickets', keys: mushikagoKeys },
  liquid: { title: 'Liquid Love', group: 'Water', keys: liquidKeys },
  walker: { title: 'Walker House', group: 'Water', keys: walkerKeys },
  altar: { title: 'ALT4R', group: 'World', keys: altarKeys },
  droplets: { title: 'Droplets', group: 'Water', keys: dropletKeys },
  resort: { title: 'Riveria', group: 'Water', keys: resortKeys },
  drums: {title:'Rivet',group:'Sound',bus:'Drums',keys:drumKeys},
  infinity: {title:'∞', group:'Sound', bus:'Infinity', keys:Object.keys(infinity.controls)},
  agate: {
    title: 'Agate',
    group: 'Sound',
    bus: 'Rings',
    keys: Object.keys(rhythmControls).filter(key=>!Object.hasOwn(drumDials.controls,key)),
  },
  carrier: {title:'Divine Moment of Truth',group:'Sound',bus:'Carrier',keys:Object.keys(carrierControls)},
  steel: {
    title: 'Steel pan',
    group: 'Sound',
    bus: 'Steel',
    voice: 'Steel',
    keys: [...Object.keys(steelPan.controls), 'audioSteelStrike', 'audioSteelNote'],
  },
  sankyoku: {
    title: 'Sankyoku', group: 'Sound', bus: 'Sankyoku', voice: 'Sankyoku',
    keys: [...Object.keys(sankyoku.controls), 'audioSankyokuStrike', 'audioSankyokuString'],
  },
  rainmaker: {title:'Rainmaker',group:'Sound',bus:'Rainmaker',voice:'Rainmaker',keys:Object.keys(rainmaker.controls)},
  tekher: {title:'BAD MATH',group:'Sound',bus:'Tekher',voice:'Tekher',keys:Object.keys(tekher.controls)},
  spirit: {title:'SP1R1TB0X',group:'Sound',bus:'Spirit',voice:'Spirit',keys:Object.keys(spirit.controls)},
  didgeridoo: {
    title: 'Didgeridoo',
    group: 'Sound',
    bus: 'Didgeridoo',
    voice: 'Didgeridoo',
    keys: [...Object.keys(didgeridoo.controls), 'audioDidgeridooStrike'],
  },
  panford: {
    title: 'PAN•FORD', group: 'Sound', bus: 'PanFord', voice: 'PanFord', console: true,
    keys: [...Object.keys(panFord.controls), 'audioPanFordStrike'],
  },
} as const satisfies Record<string, InstrumentSpec>
export type InstrumentId = keyof typeof instruments
export const instrumentIds = Object.keys(instruments) as InstrumentId[]
export const isInstrument = (id: string): id is InstrumentId => Object.hasOwn(instruments, id)
export const isOpaque = (id: InstrumentId) => !!(instruments[id] as InstrumentSpec).opaque
const owners = new Map<Field, InstrumentId>()
const sources = new Map<Bus, InstrumentId>()
for (const id of instrumentIds) {
  const spec: InstrumentSpec = instruments[id]
  for (const key of spec.keys) owners.set(key as Field, id)
  if (spec.bus) sources.set(spec.bus, id)
}
export const instrumentFor = (key: Field, s?: Settings) =>
  key === 'rasterLines' && s?.filter === 'CRT' && s.look !== 'PlayStation' ? 'philter'
    : key === 'tension' && s && liquidGate(key, s) ? 'liquid' : owners.get(key)
export const instrumentOn = (bus: Bus) => sources.get(bus)

const delayDials: readonly Field[] = [
  'audioScriptureWidth','audioScriptureLeft','audioScriptureRight','audioScriptureDuck',
  'audioScriptureFeedback','audioScriptureAttack','audioScriptureRelease',
  'audioScriptureLeftNote','audioScriptureRightNote',
]
const timedDials: readonly string[] = [...Object.keys(scriptureRhythm.controls), 'scriptureWords'].filter(key => key !== 'audioScriptureTiming')
const echoNotes: Partial<Record<Field, Parameter>> = {
  audioScriptureLeft: 'audioScriptureLeftNote', audioScriptureRight: 'audioScriptureRightNote',
}
/** Why Timing leaves a control idle, and the control that wakes it. */
export function scriptureRhythmIdle(key: Field, s: Settings): { focus: Field; hint: string } | undefined {
  const timed = inTime(s) || !!s.routes.audioScriptureTiming
  if (!timed) return timedDials.includes(key)
    ? { focus: 'audioScriptureTiming', hint: 'Choose In time to use this.' } : undefined
  if (key === 'audioScriptureGap') return { focus: 'audioScriptureBars', hint: 'In time counts its pause in bars.' }
  const note = echoNotes[key]
  if (note && (s[note] || s.routes[note])) return { focus: note, hint: 'This echo follows a note. Choose In ms to set it here.' }
}
export function scriptureTimingIdle(key: Field, s: Settings) {
  const mode = Math.round(s.audioScriptureMode)
  if (mode && (key === 'audioScriptureJitter' || key === 'audioScriptureGap' || key === 'audioScriptureBars' || key === 'audioScriptureSpread'))
    return 'Select Continuous playback to use this stored setting.'
  if (mode === 2 && key === 'audioScriptureLead')
    return 'On cue plays immediately. Start delay applies to Continuous and Once.'
}

export function scriptureDelayIdle(s: Settings) {
  return s.audioScriptureWet || s.routes.audioScriptureWet
    ? undefined : 'Raise Echo level to enable the delay.'
}

/** Search may arrive before an effect is enabled. Lead to the one control
 * that exposes its settings without silently changing the user's scene. */
export function instrumentEntry(key: Field, s: Settings): { focus: Field; hint?: string } {
  if (instrumentFor(key) === 'river' && key !== 'riverEnabled') {
    if (!s.riverEnabled) return { focus: 'riverEnabled', hint: `Turn on Upstream river to set ${settingLabel(key)}.` }
    if (key === 'riverSpeed' && !s.riverLinked)
      return { focus: 'riverLinked', hint: 'Turn on Link to waterfall to set Feed velocity.' }
    if (s.riverLinked && ['riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'].includes(key))
      return { focus: 'riverLinked', hint: `Turn off Link to waterfall to set ${settingLabel(key)}.` }
  }
  if (key === 'metalTension' && !materialInDose('gallium', s))
    return { focus: 'tension', hint: 'Gallium uses the base liquid’s tension. Use Liquid metal in a secondary inlet to edit its tension separately.' }
  if (key === 'magmaViscosity' && !materialInDose('caldera', s))
    return { focus: 'viscosity', hint: 'Caldera uses the base liquid’s viscosity. Use Magma in a secondary inlet to edit its viscosity separately.' }
  if (key === 'worksCrest' && !s.worksSpill && !s.routes.worksSpill)
    return { focus: 'worksSpill', hint: 'Raise Spillway width to set the crest.' }
  if (key === 'dropHertz' && !s.dropPulse && !s.routes.dropPulse)
    return { focus: 'dropPulse', hint: 'Raise Pulse to set its rate.' }
  if (key === 'stretch' && !s.variance && !s.routes.variance)
    return { focus: 'variance', hint: 'Raise Variation to stretch the drops.' }
  if (key === 'dropBias' && s.dropMin === s.dropMax && !s.routes.dropMin && !s.routes.dropMax)
    return { focus: 'dropMin', hint: 'Set two different radii to use Size bias.' }
  const rhythm = scriptureRhythmIdle(key, s)
  if (rhythm) return rhythm
  const reason = scriptureTimingIdle(key, s)
  if (reason) return { focus: 'audioScriptureMode', hint: reason }
  if (delayDials.includes(key)) {
    const hint = scriptureDelayIdle(s)
    if (hint) return { focus: 'audioScriptureWet', hint }
  }
  if (instrumentFor(key, s) === 'liquid') {
    const gate = liquidGate(key, s)
    if (gate) return gate
  }
  for (const id of channels) {
    if (key === 'division' + id && !s[`sync${id}`])
      return { focus: `sync${id}`, hint: 'Switch on Sync to edit beats per cycle.' }
    if (key === 'rate' + id && s[`sync${id}`])
      return { focus: `sync${id}`, hint: 'Switch off Sync to edit the free rate.' }
  }
  if (key === 'lensZoom' && activeProfile(s) !== zoomProfile)
    return { focus: 'lensProfile', hint: 'Fit the 80–200 mm Tele zoom to use the zoom ring.' }
  if (key === 'lensMm' && activeProfile(s) === zoomProfile) return { focus: 'lensZoom', hint: 'The zoom ring sets the focal length of this lens.' }
  if (key === 'lensCharacter' && s.lensProfile === 'Original')
    return { focus: 'lensProfile', hint: 'Choose a lens profile to adjust its character.' }
  if ((key === 'gradStops' || key === 'gradPosition' || key === 'gradSoftness') && s.opticalFilter !== 'Graduated ND')
    return { focus: 'opticalFilter', hint: 'Fit the graduated ND filter to adjust the gradient.' }
  if (key === 'filterAngle' && s.opticalFilter !== 'Graduated ND' && s.opticalFilter !== 'Circular polarizer')
    return { focus: 'opticalFilter', hint: 'Graduated ND and the circular polarizer can rotate.' }
  if (key === 'filterStrength' && s.opticalFilter === 'None')
    return { focus: 'opticalFilter', hint: 'Choose an optical filter to adjust its strength.' }
  if (instrumentFor(key, s) === 'textures' && key !== 'look') return textureEntry(key as Parameter, s)
  if (instrumentFor(key) === 'growroom') {
    const gate = detailGate(key, s)
    if (gate) return gate
  }
  if (instrumentFor(key) === 'altar' && darkInscription(s, key))
    return { focus: 'sigil', hint: 'Raise Altar glow to show the engraving and edge light.' }
  const sky = skyboxEntry(key, s) ?? moonEntry(key, s)
  if (sky) return sky
  if ((key === 'pixel' || key === 'filterMix') && s.filter === 'None') {
    return { focus: 'filter', hint: 'Choose a display format in PHiLTER to edit strength and pixel size.' }
  }
  if(key.startsWith('desktop') && (!desktopFor(s.theme) || key==='desktopStripe'&&!desktopFor(s.theme)?.stripes)) {
    return {focus:'theme',hint:key==='desktopStripe'?'Stripes are available in Amiga Workbench and striped desktops.':'Select a classic desktop theme to edit its window effects.'}
  }
  const fx = sendFor(key)
  if (key === 'demoFolds' && !radial(s.demo) && s.demo !== 'Off')
    return { focus: 'demo', hint: 'Choose Tunnel or Kaleidoscope for radial folds.' }
  if (fx === 'demoMix' && !spatialActive(s, fx)) {
    if (s.demoBypass || s.demo === 'Off') return { focus: 'demoBypass', hint: 'Switch SCENE.EXE on to edit material levels.' }
    return { focus: 'demoMix', hint: 'Raise Mix to edit material levels.' }
  }
  if ((fx === 'julia' || fx === 'orbitLens' || fx === 'orbitLight') && !spatialActive(s, fx)) {
    if (s.juliaBypass) return { focus: 'juliaBypass', hint: 'Switch Julia on to use material levels.' }
    if (!s.julia) return { focus: 'julia', hint: 'Raise Julia mix to use material levels.' }
    return { focus: fx, hint: fx === 'orbitLens' ? 'Raise Refraction to edit material levels.' : 'Raise Orbit light to edit material levels.' }
  }
  if (fx === 'glitch' && !spatialActive(s, fx)) {
    return s.bashBypass
      ? { focus: 'bashBypass', hint: 'Switch Distortion on to use material levels.' }
      : { focus: 'glitch', hint: 'Raise the Corruption T-bar to use material levels.' }
  }
  if (fx === 'halation' && !spatialActive(s, fx)) {
    return s.filmBypass
      ? { focus: 'filmBypass', hint: 'Switch Film on to use halation.' }
      : !s.filmWet
        ? { focus: 'filmWet', hint: 'Raise Film wet/dry to use halation.' }
        : { focus: 'halation', hint: 'Raise Halation to use material levels.' }
  }
  return { focus: key }
}
