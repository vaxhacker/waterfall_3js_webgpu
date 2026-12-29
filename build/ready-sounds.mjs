// Every ready-made sound a window offers, and every single layer. Bundled for
// the browser by sound-levels.mjs and for Node by the level tests.
import { applyPatch } from '../src/sim/recipe'
import { defaults } from '../src/sim/settings'
import { steelPresets } from '../src/sim/steel-pan-design'
import { dronePresets } from '../src/sim/didgeridoo-design'
import { spiritPresets } from '../src/sim/spirit-design'
import { tekherPresets } from '../src/sim/tekher-design'
import { rainmakerPresets } from '../src/sim/rainmaker-design'
import { sankyokuPresets } from '../src/sim/sankyoku-design'
import { panFordPresets } from '../src/sim/pan-ford-design'
import { brinPresets } from '../src/sim/brin-design'
import { cityPresets } from '../src/sim/city-design'
import { wfSounds } from '../src/sim/wf2080-design'
import { wf33Sounds } from '../src/sim/wf33-design'
import { leakyPipePresets } from '../src/sim/leaky-pipe-design'
import { noiseMachinePresets } from '../src/sim/noise-machine-design'
import { scripturePresets } from '../src/sim/scripture-design'
import { apolloGenesis, apolloPresets } from '../src/sim/apollo-design'
import { loops } from '../src/sim/infinity-design'
import { fieldRecordings } from '../src/sim/field-design'
import { chantPresets } from '../src/sim/chant-score'
import { synthPresets } from '../src/sim/sequencer'
import { drumDials, drumLooks } from '../src/sim/break-score'
import { mushikagoPresets } from '../src/sim/mushikago'
import { aviaryPresets } from '../src/sim/aviary'
import { metalTones } from '../src/sim/metal-design'
import { choirVowels, droneTones } from '../src/sim/slow-tones'
import { carrierRecipes } from '../src/ui/carrier-tuning'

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
  audioLeakyPipe: leakyPipePresets,
  audioNoiseMachine: noiseMachinePresets,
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
