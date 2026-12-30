import { stokesPresets } from '@waterfallsim/studio/scene/stokes'
import { dubLooks, penLooks } from '@waterfallsim/studio/scene/picture-devices'
import { apolloGenesis, apolloPresets } from '@waterfallsim/studio/scene/apollo-design'
import { aviaryPresets } from '@waterfallsim/studio/scene/aviary'
import { bashPrograms } from '@waterfallsim/studio/scene/bash-programs'
import { drumDials, drumLooks } from '@waterfallsim/studio/scene/break-score'
import { brinPresets } from '@waterfallsim/studio/scene/brin-design'
import { directionRecipes } from '@waterfallsim/studio/scene/cascade'
import { chantPresets } from '@waterfallsim/studio/scene/chant-score'
import { cityPresets } from '@waterfallsim/studio/scene/city-design'
import { macroKit } from '@waterfallsim/studio/scene/close-focus'
import { bandLooks, paletteFrom, paletteLooks } from '@waterfallsim/studio/scene/color-recipes'
import { darkroomPrograms } from '@waterfallsim/studio/scene/darkroom-programs'
import { debrisPresets } from '@waterfallsim/studio/scene/debris-presets'
import { ribbonRecipes } from '@waterfallsim/studio/scene/designer'
import { dronePresets } from '@waterfallsim/studio/scene/didgeridoo-design'
import { dropPrograms } from '@waterfallsim/studio/scene/drop-programs'
import { dyeRecipes } from '@waterfallsim/studio/scene/dye'
import { waterfallPresets } from '@waterfallsim/studio/scene/environmental-design'
import { fireRecipes } from '@waterfallsim/studio/scene/fire'
import { floodRecipes } from '@waterfallsim/studio/scene/flood-memory'
import { forecastAt, forecastPatterns, stormOffset } from '@waterfallsim/studio/scene/forecast-cycle'
import { grainKeys, grainStudies } from '@waterfallsim/studio/scene/grain-studies'
import { hallPrograms, tubePrograms } from '@waterfallsim/studio/scene/hall-programs'
import { hydraulicPrograms } from '@waterfallsim/studio/scene/headworks-design'
import { compressorRecipes } from '@waterfallsim/studio/scene/input-compressor'
import { leakyPipePresets } from '@waterfallsim/studio/scene/leaky-pipe-design'
import { primeKit, irisKit } from '@waterfallsim/studio/scene/lens'
import { calderaPrograms, galliumPrograms, materialEdit, type MaterialKind } from '@waterfallsim/studio/scene/material-studio'
import { metalTones } from '@waterfallsim/studio/scene/metal-design'
import { slabDefaults, slabLooks } from '@waterfallsim/studio/scene/monolith'
import { moods } from '@waterfallsim/studio/scene/mood-design'
import { moonbeamPrograms } from '@waterfallsim/studio/scene/moonlight'
import { moteRecipes } from '@waterfallsim/studio/scene/motes'
import { mushikagoPresets } from '@waterfallsim/studio/scene/mushikago'
import { codeRecipes, terminal } from '@waterfallsim/studio/scene/night-effects'
import { oilRecipes } from '@waterfallsim/studio/scene/oil'
import { orreryPrograms } from '@waterfallsim/studio/scene/orrery-programs'
import { panFordPresets } from '@waterfallsim/studio/scene/pan-ford-design'
import { demoPrograms, juliaPrograms } from '@waterfallsim/studio/scene/post-programs'
import { pourDefaults, pourRecipes } from '@waterfallsim/studio/scene/pour'
import { printLooks } from '@waterfallsim/studio/scene/print-curve'
import { rainmakerPresets } from '@waterfallsim/studio/scene/rainmaker-design'
import { regionalWeather } from '@waterfallsim/studio/scene/regional-weather'
import { resortPrograms } from '@waterfallsim/studio/scene/resort-programs'
import { agateKeys, beatPresets } from '@waterfallsim/studio/scene/rhythm'
import { sankyokuPresets } from '@waterfallsim/studio/scene/sankyoku-design'
import { saverPrograms } from '@waterfallsim/studio/scene/saver-programs'
import { scripturePresets } from '@waterfallsim/studio/scene/scripture-design'
import { synthPatterns, synthPresets, tinyAcidVoice } from '@waterfallsim/studio/scene/sequencer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { impactPresets } from '@waterfallsim/studio/scene/sidechain-design'
import { skipRecipes } from '@waterfallsim/studio/scene/skipping'
import { icePrograms, skyboxPrograms, airPrograms, sunlightPrograms } from '@waterfallsim/studio/scene/skybox-programs'
import { droneTones, choirVowels } from '@waterfallsim/studio/scene/slow-tones'
import { spiritPresets } from '@waterfallsim/studio/scene/spirit-design'
import { splashDefaults, splashRecipes } from '@waterfallsim/studio/scene/splash'
import { steelPresets } from '@waterfallsim/studio/scene/steel-pan-design'
import { sphereRecipes, suspension } from '@waterfallsim/studio/scene/suspended'
import { tekherPresets } from '@waterfallsim/studio/scene/tekher-design'
import { texturePrograms } from '@waterfallsim/studio/scene/texture-programs'
import { waterLooks } from '@waterfallsim/studio/scene/underwater-looks'
import { rackPerformance, rackProgram, rackVoices } from '@waterfallsim/studio/scene/video-rack'
import { webRecipes, webWorld } from '@waterfallsim/studio/scene/vr-world'
import { wfSounds } from '@waterfallsim/studio/scene/wf2080-design'
import { wf33Sounds } from '@waterfallsim/studio/scene/wf33-design'
import { curtainRecipes, foamRecipes } from '@waterfallsim/studio/scene/whitewater'
import { designs } from '@waterfallsim/studio/ui/altar-programs'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import { fireBase } from '@waterfallsim/studio/ui/campfire-design'
import { carrierRecipes } from '@waterfallsim/studio/ui/carrier-tuning'
import { nozzlePrograms, waterfallPrograms } from '@waterfallsim/studio/ui/designer-programs'
import { seaLooks } from '@waterfallsim/studio/ui/fathomz-settings'
import { palmLooks } from '@waterfallsim/studio/ui/frondz-settings'
import { hushLooks } from '@waterfallsim/studio/ui/hush-settings'
import { whirlChoices } from '@waterfallsim/studio/ui/hydro-settings'
import { beamPrograms, fluorescentBank } from '@waterfallsim/studio/ui/lighting'
import { blends, syrups } from '@waterfallsim/studio/ui/liquid-programs'
import { soundPrograms } from '@waterfallsim/studio/ui/mix-programs'
import { muddLooks } from '@waterfallsim/studio/ui/mudd-settings'
import { plantTrees, treeLooks } from '@waterfallsim/studio/ui/old-growth-settings'
import { faceLooks } from '@waterfallsim/studio/ui/open-wide-settings'
import { peltLooks } from '@waterfallsim/studio/ui/pelt-settings'
import { bank as px24Programs } from '@waterfallsim/studio/ui/px24-bank'
import type { RecipeBank as Bank } from '@waterfallsim/studio/ui/recipes'
import { riverRecipes } from '@waterfallsim/studio/ui/river-settings'
import { moves, shotBase } from '@waterfallsim/studio/ui/shot-programs'
import { shroomLooks } from '@waterfallsim/studio/ui/shroomz-settings'
import { bellMixes, fallsMixes, fireSounds } from '@waterfallsim/studio/ui/sound-programs'
import { calmPatch, fallPatch, fallSettings, fullLip, namedFalls, shapePatch } from '@waterfallsim/studio/ui/surge-patches'
import { pineLooks } from '@waterfallsim/studio/ui/treez-settings'
import { tinselLooks } from '@waterfallsim/studio/ui/tinsel-settings'
import { toxicLooks } from '@waterfallsim/studio/ui/toxic-settings'
import { videoEffectLooks } from '@waterfallsim/studio/ui/video-programs'
import { noiseMachinePresets } from '@waterfallsim/studio/scene/noise-machine-design'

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
  stokes: { recipes: stokesPresets },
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
  noisemachine: { recipes: noiseMachinePresets, level: 'audioNoiseMachine' },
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
    level: s => s.audioCalls || (s.routes?.audioMacawStrike && s.audioMacaw && s.audioMacawChance)
      ? undefined : 'audioBirdsong',
  },
  drone: { recipes: droneTones, level: 'audioPad' },
  grip: { recipes: moves, base: shotBase, preserve: ['diveMuffle', 'diveCutoff'] },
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
  treez: { recipes: pineLooks },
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
