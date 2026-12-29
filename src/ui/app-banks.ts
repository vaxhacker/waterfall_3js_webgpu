import { dubLooks, penLooks } from '../sim/picture-devices'
import { apolloGenesis, apolloPresets } from '../sim/apollo-design'
import { aviaryPresets } from '../sim/aviary'
import { bashPrograms } from '../sim/bash-programs'
import { drumDials, drumLooks } from '../sim/break-score'
import { brinPresets } from '../sim/brin-design'
import { directionRecipes } from '../sim/cascade'
import { chantPresets } from '../sim/chant-score'
import { cityPresets } from '../sim/city-design'
import { macroKit } from '../sim/close-focus'
import { bandLooks, paletteFrom, paletteLooks } from '../sim/color-recipes'
import { darkroomPrograms } from '../sim/darkroom-programs'
import { debrisPresets } from '../sim/debris-presets'
import { ribbonRecipes } from '../sim/designer'
import { dronePresets } from '../sim/didgeridoo-design'
import { dropPrograms } from '../sim/drop-programs'
import { dyeRecipes } from '../sim/dye'
import { waterfallPresets } from '../sim/environmental-design'
import { fireRecipes } from '../sim/fire'
import { floodRecipes } from '../sim/flood-memory'
import { forecastAt, forecastPatterns, stormOffset } from '../sim/forecast-cycle'
import { grainKeys, grainStudies } from '../sim/grain-studies'
import { hallPrograms, tubePrograms } from '../sim/hall-programs'
import { hydraulicPrograms } from '../sim/headworks-design'
import { compressorRecipes } from '../sim/input-compressor'
import { leakyPipePresets } from '../sim/leaky-pipe-design'
import { primeKit, irisKit } from '../sim/lens'
import { calderaPrograms, galliumPrograms, materialEdit, type MaterialKind } from '../sim/material-studio'
import { metalTones } from '../sim/metal-design'
import { slabDefaults, slabLooks } from '../sim/monolith'
import { moods } from '../sim/mood-design'
import { moonbeamPrograms } from '../sim/moonlight'
import { moteRecipes } from '../sim/motes'
import { mushikagoPresets } from '../sim/mushikago'
import { codeRecipes, terminal } from '../sim/night-effects'
import { oilRecipes } from '../sim/oil'
import { orreryPrograms } from '../sim/orrery-programs'
import { panFordPresets } from '../sim/pan-ford-design'
import { demoPrograms, juliaPrograms } from '../sim/post-programs'
import { pourDefaults, pourRecipes } from '../sim/pour'
import { printLooks } from '../sim/print-curve'
import { rainmakerPresets } from '../sim/rainmaker-design'
import { regionalWeather } from '../sim/regional-weather'
import { resortPrograms } from '../sim/resort-programs'
import { agateKeys, beatPresets } from '../sim/rhythm'
import { sankyokuPresets } from '../sim/sankyoku-design'
import { saverPrograms } from '../sim/saver-programs'
import { scripturePresets } from '../sim/scripture-design'
import { synthPatterns, synthPresets, tinyAcidVoice } from '../sim/sequencer'
import type { Settings } from '../sim/settings'
import { impactPresets } from '../sim/sidechain-design'
import { skipRecipes } from '../sim/skipping'
import { icePrograms, skyboxPrograms, airPrograms, sunlightPrograms } from '../sim/skybox-programs'
import { droneTones, choirVowels } from '../sim/slow-tones'
import { spiritPresets } from '../sim/spirit-design'
import { splashDefaults, splashRecipes } from '../sim/splash'
import { steelPresets } from '../sim/steel-pan-design'
import { sphereRecipes, suspension } from '../sim/suspended'
import { tekherPresets } from '../sim/tekher-design'
import { texturePrograms } from '../sim/texture-programs'
import { waterLooks } from '../sim/underwater-looks'
import { rackPerformance, rackProgram, rackVoices } from '../sim/video-rack'
import { webRecipes, webWorld } from '../sim/vr-world'
import { wfSounds } from '../sim/wf2080-design'
import { wf33Sounds } from '../sim/wf33-design'
import { curtainRecipes, foamRecipes } from '../sim/whitewater'
import { designs } from './altar-programs'
import type { AppId } from './app-directory'
import { fireBase } from './campfire-design'
import { carrierRecipes } from './carrier-tuning'
import { nozzlePrograms, waterfallPrograms } from './designer-programs'
import { seaLooks } from './fathomz-settings'
import { palmLooks } from './frondz-settings'
import { hushLooks } from './hush-settings'
import { whirlChoices } from './hydro-settings'
import { beamPrograms, fluorescentBank } from './lighting'
import { blends, syrups } from './liquid-programs'
import { soundPrograms } from './mix-programs'
import { muddLooks } from './mudd-settings'
import { plantTrees, treeLooks } from './old-growth-settings'
import { faceLooks } from './open-wide-settings'
import { peltLooks } from './pelt-settings'
import { bank as px24Programs } from './px24-bank'
import type { RecipeBank as Bank } from './recipes'
import { riverRecipes } from './river-settings'
import { moves, shotBase } from './shot-programs'
import { shroomLooks } from './shroomz-settings'
import { bellMixes, fallsMixes, fireSounds } from './sound-programs'
import { calmPatch, fallPatch, fallSettings, fullLip, namedFalls, shapePatch } from './surge-patches'
import { tinselLooks } from './tinsel-settings'
import { toxicLooks } from './toxic-settings'
import { videoEffectLooks } from './video-programs'

const lenses = [
  {
    name: 'Auto',
    patch: { lensMm: 0 },
    description: 'Use the vertical field of view and sensor height to determine the focal length.',
  },
  ...primeKit,
]

const contacts = Object.entries(impactPresets).map(([name, patch]) => ({
  name, patch,
  description: `Attack ${patch.chainAttack} ms · hold ${patch.chainHold} ms · release ${patch.chainRelease} ms · ADSR ${patch.chainAdsr}% · depth ${patch.chainDepth}%.`,
}))

const lookHelp: Record<keyof typeof paletteLooks, string> = {
  'Blue hour': 'Map dark tones to indigo, midtones to turquoise and highlights to pale gold.',
  'Sun print': 'Move from deep plum through terracotta to amber and warm white.',
  'Rose ice': 'Blend blue shadows through mauve into pink and peach highlights.',
  Forest: 'Shade the low end in deep green, then move through olive to soft yellow.',
  Ultraviolet: 'Place electric violet and magenta between near-black shadows and bright cyan greens.',
  Silver: 'Build a nearly monochrome ramp with a warm tint in the brightest tones.',
}
const palettePresets = Object.entries(paletteLooks).map(([name, colors]) => {
  const patch = paletteFrom(colors)
  if (!patch) throw Error(`Invalid built-in palette ${name}`)
  return { name, patch, description: lookHelp[name as keyof typeof paletteLooks] }
})

// Choosing a cycle halfway through a show should still reveal the storm.
// Its name follows the weather and durations, even after seeking.
const weatherPrograms = [
  ...Object.entries(forecastPatterns).map(([name, pattern]) => {
    const { stormPhase, ...patch } = pattern
    const { period } = forecastAt(pattern, 0)
    return {
      group: 'Weather cycles', name, patch,
      resolve: (_: Settings, time = 0) => ({ ...patch, stormPhase: stormOffset(time, period, stormPhase) }),
    }
  }),
  ...regionalWeather,
]

const preserveTransit = ['eclipse'] as const

function materialPrograms(kind: MaterialKind, programs: typeof galliumPrograms | typeof calderaPrograms) {
  return programs.map(item => ({
    ...item, resolve: (s: Settings) => materialEdit(kind, s, item.patch),
  }))
}

// A session can supply a sound for one app. Keep the rest of the arrangement
// out of the patch used for both recall and matching the current preset.
function instrumentPatch(keys: readonly string[], arrangement: Partial<Settings>): Partial<Settings> {
  return Object.fromEntries(Object.entries(arrangement).filter(([key]) => keys.includes(key)))
}

/** App-owned setting recipes only. Whole scenes and actions like saving a
 * custom program never belong in the list of things a click can recall. */
export const appBanks = {
  hydro: { recipes: whirlChoices },
  underwater: { recipes: waterLooks },
  stacks: { recipes: namedFalls.map(({ name }) => ({
    name, patch: fallSettings(name),
    resolve(s: Settings) {
      const patch = fallPatch(s, name, s, fullLip(s))
      return shapePatch(s, calmPatch(s, patch).patch).patch
    },
  })) },
  debris: { recipes: debrisPresets },
  altar: { recipes: designs },
  px24: { recipes: px24Programs },
  leakypipe: { recipes: leakyPipePresets, level: 'audioLeakyPipe' },
  puremoods: { recipes: moods.map(({ name }, i) => ({ name, patch: { audioMood: i + 1 } })) },
  videorack: { recipes: rackVoices.map(([name], i) => ({
    name, patch: rackProgram(i), resolve: (s: Settings) => rackPerformance(i, s),
  })) },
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
  videodub: { recipes: dubLooks },
  lightwriter: { recipes: penLooks },
  videofx: { recipes: videoEffectLooks },
  demo: { recipes: demoPrograms },
  julia: { recipes: juliaPrograms },
  saver: { recipes: saverPrograms },
  bells: { recipes: bellMixes },
  falls: { recipes: fallsMixes },
  fire: { recipes: fireSounds },
  apollo: { recipes: [...apolloPresets, apolloGenesis], level: 'audioApollo' },
  birds: {
    recipes: aviaryPresets,
    level: s => s.audioCalls || (Math.round(s.birds) && s.flight && s.audioMacaw && s.audioMacawChance)
      ? undefined : 'audioBirdsong',
  },
  drone: { recipes: droneTones, level: 'audioPad' },
  grip: { recipes: moves, base: shotBase },
  input: { recipes: compressorRecipes, base: { chainCompress: true } },
  gallium: { recipes: materialPrograms('gallium', galliumPrograms) },
  caldera: { recipes: materialPrograms('caldera', calderaPrograms) },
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
  forecast: { recipes: weatherPrograms },
  skybox: { recipes: airPrograms },
  hall: { recipes: hallPrograms },
  color: { recipes: bandLooks },
  lens: { recipes: irisKit },
  textures: { recipes: texturePrograms },
  darkroom: { recipes: darkroomPrograms },
  bash: { recipes: bashPrograms },
  sensor: { recipes: waterfallPresets },
  drums: { recipes: drumLooks, base: drumDials.defaults, level: 'audioBeat', preserve: ['audioBreakKit'] },
  agate: { recipes: Object.entries(beatPresets).map(([name, patch]) => ({
    name, patch: instrumentPatch(agateKeys, patch),
  })) },
  tekher: { recipes: tekherPresets, level: 'audioTekher' },
  synth: {
    recipes: Object.entries(synthPresets).map(([name, patch]) => ({
      name, patch: { ...patch, ...tinyAcidVoice }, group: synthPatterns[patch.audioSynthPattern]?.acid ? 'Acid' : 'Classic',
    })).sort((a, b) => a.group.localeCompare(b.group)),
    level: 'audioSynth', preserve: ['audioSynth', 'audioSynthWave', 'audioSynthWidth'],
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
  grains: { recipes: grainStudies.map(({ name, description, patch }) => ({
    name, description, patch: instrumentPatch(grainKeys, patch),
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
  skybox: [{ label: 'Sky', recipes: skyboxPrograms, preserve: s => s.orreryEnabled ? preserveTransit : undefined }, { label: 'Digital sky', recipes: codeRecipes, base: terminal.defaults }],
  hall: [{ label: 'Tube', recipes: tubePrograms }],
  liquid: [{ label: 'Oil', recipes: oilRecipes }],
  altar: [{ label: 'Monolith', recipes: slabLooks, base: { ...slabDefaults, altarForm: 'Monolith' } }],
  color: [{ label: 'Palette', recipes: palettePresets }, { label: 'Tone curve', recipes: printLooks }],
  sensor: [{ label: 'Impact', recipes: contacts }],
  beamz: [{ label: 'Circuit', recipes: fluorescentBank.recipes }],
  lens: [{ label: 'Focal length', recipes: lenses }, { label: 'Macro', recipes: macroKit }],
} satisfies Partial<Record<AppId, Bank[]>>

export function banksFor(app: AppId): readonly Bank[] {
  const primary = (appBanks as Partial<Record<AppId, Bank>>)[app]
  const extra = (extraBanks as Partial<Record<AppId, Bank[]>>)[app] ?? []
  return primary ? [primary, ...extra] : extra
}
