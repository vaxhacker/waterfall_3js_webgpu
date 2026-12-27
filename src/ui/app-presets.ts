import type { Settings } from '../sim/settings'
import type { Source } from '../sim/arrival'
import { bashPrograms } from '../sim/bash-programs'
import { drumDials, drumLooks } from '../sim/break-score'
import { brinPresets } from '../sim/brin-design'
import { chantPresets } from '../sim/chant-score'
import { cityPresets } from '../sim/city-design'
import { bandLooks } from '../sim/color-recipes'
import { darkroomPrograms } from '../sim/darkroom-programs'
import { dronePresets } from '../sim/didgeridoo-design'
import { dropPrograms } from '../sim/drop-programs'
import { waterfallPresets } from '../sim/environmental-design'
import { fireRecipes } from '../sim/fire'
import { grainStudies } from '../sim/grain-studies'
import { hallPrograms } from '../sim/hall-programs'
import { hydraulicPrograms } from '../sim/headworks-design'
import { irisKit } from '../sim/lens'
import { metalTones } from '../sim/metal-design'
import { moteRecipes } from '../sim/motes'
import { mushikagoPresets } from '../sim/mushikago'
import { pourDefaults, pourRecipes } from '../sim/pour'
import { rainmakerPresets } from '../sim/rainmaker-design'
import { regionalWeather } from '../sim/regional-weather'
import { resortPrograms } from '../sim/resort-programs'
import { beatPresets } from '../sim/rhythm'
import { sankyokuPresets } from '../sim/sankyoku-design'
import { scripturePresets } from '../sim/scripture-design'
import { synthPresets } from '../sim/sequencer'
import { airPrograms, sunlightPrograms } from '../sim/skybox-programs'
import { choirVowels } from '../sim/slow-tones'
import { splashDefaults, splashRecipes } from '../sim/splash'
import { spiritPresets } from '../sim/spirit-design'
import { steelPresets } from '../sim/steel-pan-design'
import { tekherPresets } from '../sim/tekher-design'
import { texturePrograms } from '../sim/texture-programs'
import { curtainRecipes, foamRecipes } from '../sim/whitewater'
import type { AppId } from './app-directory'
import { fireBase } from './campfire-design'
import { carrierRecipes } from './carrier-tuning'
import { waterfallPrograms } from './designer-programs'
import { hushLooks } from './hush-settings'
import { beamPrograms } from './lighting'
import { blends, syrups } from './liquid-programs'
import { soundPrograms } from './mix-programs'
import { asList, prepareRecipe, recallRecipe, type Recipe, type Recipes } from './recipes'
import { riverRecipes } from './river-settings'
import { tinselLooks } from './tinsel-settings'

/** App-owned setting recipes only. Whole scenes and actions like saving a
 * custom program never belong in the list of things a click can recall. */
interface Bank {
  recipes: Recipes<Settings>
  base?: Partial<Settings>
  preserve?: readonly (keyof Settings)[]
  level?: Source
}

const banks: Partial<Record<AppId, Bank>> = {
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
  drums: { recipes: drumLooks, base: drumDials.defaults, level: 'audioBeat' },
  agate: { recipes: beatPresets },
  tekher: { recipes: tekherPresets, level: 'audioTekher' },
  synth: { recipes: synthPresets, level: 'audioSynth', preserve: ['audioSynth'] },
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
  grains: { recipes: grainStudies },
  metal: { recipes: metalTones, level: 'audioNoise' },
  spirit: { recipes: spiritPresets, level: 'audioSpirit' },
}

export interface AppPreset extends Recipe {
  app: AppId
  recall: (settings: Settings) => Partial<Settings>
}

function programs(app: AppId, bank: Bank): AppPreset[] {
  return asList(bank.recipes).map(entry => {
    const recipe = prepareRecipe(entry, bank.base, bank.preserve)
    return { ...recipe, app, recall: settings => recallRecipe(recipe, settings, bank.preserve, bank.level) }
  })
}

/** The launcher loads the banks together on demand, without mounting any editors. */
export const appPresets: ReadonlyMap<AppId, readonly AppPreset[]> = new Map(
  Object.entries(banks).map(([id, bank]) => [id as AppId, programs(id as AppId, bank)]),
)
