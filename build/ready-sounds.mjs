// Every ready-made sound a window offers, and every single layer. Bundled for
// the browser by sound-levels.mjs and for Node by the level tests.
import { applyPatch } from '../src/simulation/settings/recipe'
import { defaults } from '../src/simulation/settings/settings'
import { steelPresets } from '../src/simulation/instruments/steel-pan/steel-pan-design'
import { dronePresets } from '../src/simulation/instruments/didgeridoo/didgeridoo-design'
import { spiritPresets } from '../src/simulation/instruments/spirit/spirit-design'
import { tekherPresets } from '../src/simulation/instruments/tekher/tekher-design'
import { rainmakerPresets } from '../src/simulation/instruments/rainmaker/rainmaker-design'
import { sankyokuPresets } from '../src/simulation/instruments/sankyoku/sankyoku-design'
import { panFordPresets } from '../src/simulation/instruments/pan-ford/pan-ford-design'
import { brinPresets } from '../src/simulation/instruments/brin/brin-design'
import { cityPresets } from '../src/simulation/instruments/city/city-design'
import { wfSounds } from '../src/simulation/instruments/wf2080/wf2080-design'
import { wf33Sounds } from '../src/simulation/instruments/wf33/wf33-design'
import { scripturePresets } from '../src/simulation/instruments/scripture/scripture-design'
import { apolloGenesis, apolloPresets } from '../src/simulation/instruments/apollo/apollo-design'
import { loops } from '../src/simulation/instruments/infinity/infinity-design'
import { fieldRecordings } from '../src/simulation/instruments/field/field-design'
import { chantPresets } from '../src/simulation/instruments/chant/chant-score'
import { synthPresets } from '../src/simulation/sound/sequencer'
import { drumDials, drumLooks } from '../src/simulation/instruments/drums/break-score'
import { mushikagoPresets } from '../src/simulation/instruments/mushikago/mushikago'
import { aviaryPresets } from '../src/simulation/instruments/aviary/aviary'
import { metalTones } from '../src/simulation/instruments/metal/metal-design'
import { choirVowels, droneTones } from '../src/simulation/instruments/drone/slow-tones'
import { carrierRecipes } from '../src/interface/instruments/carrier/carrier-tuning'

const list = (bank) => Array.isArray(bank) ? bank : Object.entries(bank).map(([name, patch]) => ({ name, patch }))
const choices = (key, names) => names.map((name, value) => ({ name, patch: { [key]: value } }))

/** By the setting that makes the instrument heard. */
export const readySounds = {
  audioSteel: steelPresets,
  audioDidgeridoo: list(dronePresets),
  audioSpirit: spiritPresets,
  audioTekher: tekherPresets,
  audioRainmaker: rainmakerPresets,
  audioSankyoku: sankyokuPresets,
  audioPanFord: panFordPresets,
  audioBrin: brinPresets,
  audioCity: cityPresets,
  audioWf2080: choices('audioWf2080Sound', wfSounds.map(({ name }) => name)),
  audioWf33: choices('audioWf33Sound', wf33Sounds.map(({ name }) => name)),
  audioScripture: scripturePresets,
  audioApollo: [...apolloPresets, apolloGenesis],
  audioInfinity: choices('audioInfinityLoop', loops),
  audioField: choices('audioFieldTake', fieldRecordings.map(({ name }) => name)),
  audioChant: list(chantPresets),
  audioSynth: list(synthPresets),
  audioBeat: drumLooks.map(({ name, patch }) => ({ name, patch: { ...drumDials.defaults, ...patch } })),
  audioCrickets: list(mushikagoPresets),
  audioBirdsong: aviaryPresets,
  audioNoise: list(metalTones),
  audioChoir: list(choirVowels),
  audioPad: list(droneTones),
  audioCarrier: carrierRecipes,
}
/** What else can be sounding when a new one comes in. */
const layers = ['audioRoar', 'audioSpray', 'audioDrops', 'audioCalls', 'audioGrains', 'audioBells', 'audioPulse',
  'audioEuclid', 'audioFlame', 'audioTimber', 'audioEmbers']
const silent = Object.fromEntries([...Object.keys(readySounds), ...layers, 'audioHammer', 'audioMacaw'].map((key) => [key, 0]))

/** One sound by itself: water off, and at its own level wherever the camera is. */
export const alone = (key, patch, level) =>
  applyPatch(defaults, { ...silent, audioResponse: 0, ...patch, [key]: level })
export const bank = [
  ...Object.entries(readySounds).flatMap(([key, sounds]) =>
    [{ key, name: '', patch: {} }, ...sounds.map(({ name, patch }) => ({ key, name, patch }))]),
  ...layers.map((key) => ({ key, name: '', patch: {} })),
]
