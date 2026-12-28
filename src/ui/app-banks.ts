import { apolloGenesis, apolloPresets } from '../sim/apollo-design'
import { aviaryPresets } from '../sim/aviary'
import { bashPrograms } from '../sim/bash-programs'
import { drumDials, drumLooks } from '../sim/break-score'
import { brinPresets } from '../sim/brin-design'
import { directionRecipes } from '../sim/cascade'
import { chantPresets } from '../sim/chant-score'
import { cityPresets } from '../sim/city-design'
import { macroKit } from '../sim/close-focus'
import { bandLooks } from '../sim/color-recipes'
import { darkroomPrograms } from '../sim/darkroom-programs'
import { ribbonRecipes } from '../sim/designer'
import { dronePresets } from '../sim/didgeridoo-design'
import { dropPrograms } from '../sim/drop-programs'
import { dyeRecipes } from '../sim/dye'
import { waterfallPresets } from '../sim/environmental-design'
import { fireRecipes } from '../sim/fire'
import { floodRecipes } from '../sim/flood-memory'
import { grainKeys, grainStudies } from '../sim/grain-studies'
import { hallPrograms, tubePrograms } from '../sim/hall-programs'
import { hydraulicPrograms } from '../sim/headworks-design'
import { compressorRecipes } from '../sim/input-compressor'
import { primeKit, irisKit } from '../sim/lens'
import { calderaPrograms, galliumPrograms } from '../sim/material-studio'
import { metalTones } from '../sim/metal-design'
import { moonbeamPrograms } from '../sim/moonlight'
import { moteRecipes } from '../sim/motes'
import { mushikagoPresets } from '../sim/mushikago'
import { codeRecipes, terminal } from '../sim/night-effects'
import { oilRecipes } from '../sim/oil'
import { orreryPrograms } from '../sim/orrery-programs'
import { panFordPresets } from '../sim/pan-ford-design'
import { demoPrograms, juliaPrograms } from '../sim/post-programs'
import { pourDefaults, pourRecipes } from '../sim/pour'
import { rainmakerPresets } from '../sim/rainmaker-design'
import { regionalWeather } from '../sim/regional-weather'
import { resortPrograms } from '../sim/resort-programs'
import { beatPresets } from '../sim/rhythm'
import { sankyokuPresets } from '../sim/sankyoku-design'
import { saverPrograms } from '../sim/saver-programs'
import { scripturePresets } from '../sim/scripture-design'
import { synthPatterns, synthPresets } from '../sim/sequencer'
import type { Settings } from '../sim/settings'
import { skipRecipes } from '../sim/skipping'
import { icePrograms, skyboxPrograms, airPrograms, sunlightPrograms } from '../sim/skybox-programs'
import { droneTones, choirVowels } from '../sim/slow-tones'
import { spiritPresets } from '../sim/spirit-design'
import { splashDefaults, splashRecipes } from '../sim/splash'
import { steelPresets } from '../sim/steel-pan-design'
import { sphereRecipes, suspension } from '../sim/suspended'
import { tekherPresets } from '../sim/tekher-design'
import { texturePrograms } from '../sim/texture-programs'
import { webRecipes, webWorld } from '../sim/vr-world'
import { wfSounds } from '../sim/wf2080-design'
import { wf33Sounds } from '../sim/wf33-design'
import { curtainRecipes, foamRecipes } from '../sim/whitewater'
import type { AppId } from './app-directory'
import { fireBase } from './campfire-design'
import { carrierRecipes } from './carrier-tuning'
import { nozzlePrograms, waterfallPrograms } from './designer-programs'
import { seaLooks } from './fathomz-settings'
import { palmLooks } from './frondz-settings'
import { hushLooks } from './hush-settings'
import { whirlChoices } from './hydro-settings'
import { beamPrograms } from './lighting'
import { blends, syrups } from './liquid-programs'
import { soundPrograms } from './mix-programs'
import { muddLooks } from './mudd-settings'
import { plantTrees, treeLooks } from './old-growth-settings'
import { faceLooks } from './open-wide-settings'
import { peltLooks } from './pelt-settings'
import type { RecipeBank as Bank } from './recipes'
import { riverRecipes } from './river-settings'
import { moves, shotBase } from './shot-programs'
import { shroomLooks } from './shroomz-settings'
import { bellMixes, fallsMixes, fireSounds } from './sound-programs'
import { tinselLooks } from './tinsel-settings'
import { toxicLooks } from './toxic-settings'
import { videoEffectLooks } from './video-programs'

/** App-owned setting recipes only. Whole scenes and actions like saving a
 * custom program never belong in the list of things a click can recall. */
export const appBanks = {
  hydro: { recipes: whirlChoices },
  flood: { recipes: floodRecipes },
  shroomz: { recipes: shroomLooks },
  chroma: {
    recipes: [
      { name: 'Kingfisher', patch: dyeRecipes.Kingfisher, description: 'Continuous turquoise, amber and green over the lip. Enables the river.' },
      { name: 'Madder', patch: dyeRecipes.Madder, description: 'Release warm pulses into the river and watch each arrival. Enables the river.' },
      { name: 'Porcelain', patch: dyeRecipes.Porcelain, description: 'Spread cobalt and gold across a pale ground. Enables the river.' },
    ],
    preserve: ['dyeMask'],
  },
  panford: { recipes: panFordPresets, level: 'audioPanFord' },
  wf33: { recipes: wf33Sounds.map(({ name }, audioWf33Sound) => ({ name, patch: { audioWf33Sound } })), level: 'audioWf33' },
  wf2080: { recipes: wfSounds.map(({ name }, audioWf2080Sound) => ({ name, patch: { audioWf2080Sound } })), level: 'audioWf2080' },
  speed: { recipes: [0.05, 0.1, 0.25, 0.5, 1, 2].map(timeScale => ({ name: timeScale + '×', patch: { timeScale } })) },
  skip: { recipes: skipRecipes.map(({ name, description, options }) => ({ name, description, patch: options })) },
  spheres: { recipes: sphereRecipes, base: suspension.defaults },
  fathomz: { recipes: seaLooks },
  mudd: { recipes: muddLooks },
  toxic: { recipes: toxicLooks },
  frondz: { recipes: palmLooks },
  openwide: { recipes: faceLooks },
  pelt: { recipes: peltLooks },
  oldgrowth: { recipes: Object.entries(treeLooks).map(([name, look]) => ({ name, patch: { ...look, space: 'Gorge' as const },
    resolve: (s: Settings) => plantTrees(s, look) })) },
  wrlds: { recipes: webRecipes, base: webWorld.defaults },
  orrery: { recipes: orreryPrograms },
  moonbeamz: { recipes: moonbeamPrograms },
  videofx: { recipes: videoEffectLooks },
  demo: { recipes: demoPrograms },
  julia: { recipes: juliaPrograms },
  saver: { recipes: saverPrograms },
  bells: { recipes: bellMixes },
  falls: { recipes: fallsMixes },
  fire: { recipes: fireSounds },
  apollo: { recipes: [...apolloPresets, apolloGenesis], level: 'audioApollo' },
  birds: { recipes: aviaryPresets },
  drone: { recipes: droneTones },
  grip: { recipes: moves, base: shotBase, preserve: ['diveMuffle', 'diveCutoff'] },
  input: { recipes: compressorRecipes, base: { chainCompress: true } },
  gallium: { recipes: galliumPrograms },
  caldera: { recipes: calderaPrograms },
  designer: { recipes: waterfallPrograms },
  headworks: { recipes: hydraulicPrograms },
  river: { recipes: riverRecipes },
  whitewater: { recipes: curtainRecipes },
  foam: { recipes: foamRecipes },
  liquid: { recipes: blends },
  walker: { recipes: syrups },
  droplets: { recipes: dropPrograms },
  resort: { recipes: resortPrograms },
  pour: { recipes: pourRecipes, base: pourDefaults, preserve: ['pourLocked', 'pourX', 'pourZ'] },
  splash: { recipes: splashRecipes, base: splashDefaults },
  hush: { recipes: hushLooks },
  tinsel: { recipes: tinselLooks },
  campfire: { recipes: fireRecipes, base: fireBase },
  dryft: { recipes: moteRecipes },
  beamz: { recipes: beamPrograms },
  suno: { recipes: sunlightPrograms },
  forecast: { recipes: regionalWeather },
  skybox: { recipes: airPrograms },
  hall: { recipes: hallPrograms },
  color: { recipes: bandLooks },
  lens: { recipes: irisKit },
  textures: { recipes: texturePrograms },
  darkroom: { recipes: darkroomPrograms },
  bash: { recipes: bashPrograms },
  sensor: { recipes: waterfallPresets },
  drums: { recipes: drumLooks, base: drumDials.defaults, level: 'audioBeat', preserve: ['audioBreakKit'] },
  agate: {
    recipes: beatPresets,
    preserve: ['audioTempo', 'audioSwing', 'audioBeat', ...Object.keys(drumDials.controls) as (keyof typeof drumDials.controls)[]],
  },
  tekher: { recipes: tekherPresets, level: 'audioTekher' },
  synth: {
    recipes: Object.entries(synthPresets).map(([name, patch]) => ({
      name, patch, group: synthPatterns[patch.audioSynthPattern]?.acid ? 'Acid generator' : 'Bass and keys',
    })).sort((a, b) => a.group.localeCompare(b.group)),
    level: 'audioSynth', preserve: ['audioSynth', 'audioSynthWave'],
  },
  steel: { recipes: steelPresets, level: 'audioSteel' },
  didgeridoo: { recipes: dronePresets, level: 'audioDidgeridoo' },
  rainmaker: { recipes: rainmakerPresets, level: 'audioRainmaker' },
  sankyoku: { recipes: sankyokuPresets, level: 'audioSankyoku' },
  chant: { recipes: chantPresets, level: 'audioChant', preserve: ['audioChant'] },
  choir: { recipes: choirVowels, level: 'audioChoir' },
  brin: { recipes: brinPresets, level: 'audioBrin' },
  city: { recipes: cityPresets, level: 'audioCity' },
  carrier: { recipes: carrierRecipes, level: 'audioCarrier' },
  crickets: { recipes: mushikagoPresets, level: 'audioCrickets' },
  scripture: { recipes: scripturePresets, level: 'audioScripture' },
  mixer: { recipes: soundPrograms },
  grains: { recipes: grainStudies.map(study => ({
    ...study, patch: Object.fromEntries(grainKeys.filter(key => key in study.patch).map(key => [key, study.patch[key]])),
  })) },
  metal: { recipes: metalTones, level: 'audioNoise' },
  spirit: { recipes: spiritPresets, level: 'audioSpirit' },
} satisfies Partial<Record<AppId, Bank>>

export const extraBanks = {
  designer: [
    { label: 'Ribbons', recipes: ribbonRecipes }, { label: 'Nozzle', recipes: nozzlePrograms },
    { label: 'Direction', recipes: directionRecipes },
  ],
  suno: [{ label: 'Ice', recipes: icePrograms }],
  skybox: [{ label: 'Sky', recipes: skyboxPrograms }, { label: 'Digital sky', recipes: codeRecipes, base: terminal.defaults }],
  hall: [{ label: 'Tube', recipes: tubePrograms }],
  liquid: [{ label: 'Oil', recipes: oilRecipes }],
  lens: [{ label: 'Focal length', recipes: primeKit }, { label: 'Macro', recipes: macroKit }],
} satisfies Partial<Record<AppId, Bank[]>>

export function banksFor(app: AppId): readonly Bank[] {
  const primary = (appBanks as Partial<Record<AppId, Bank>>)[app]
  const extra = (extraBanks as Partial<Record<AppId, Bank[]>>)[app] ?? []
  return primary ? [primary, ...extra] : extra
}
