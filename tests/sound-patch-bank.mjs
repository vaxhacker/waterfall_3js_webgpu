// Browser fixture. Use the same recipes and patch application as the picker.
import { soundPrograms } from '../src/ui/mix-programs'
import { arrival } from '../src/sim/arrival'
import { applyPatch } from '../src/sim/recipe'
import { defaults } from '../src/sim/settings'
import { audioPresets } from '../src/sim/audio-design'
import { dubNotes } from '../src/sim/dub-sessions'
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
import { fieldRecordings } from '../src/sim/field-design'
import { chantPresets } from '../src/sim/chant-score'
import { carrierPresets } from '../src/sim/carrier'
import { synthPresets } from '../src/sim/sequencer'
import { beatPresets } from '../src/sim/rhythm'
import { naturePresets } from '../src/sim/wildlife'
import { drumLooks } from '../src/sim/break-score'

function instruments() {
  const tones = {
    Steel: steelPresets,
    Didgeridoo: dronePresets,
    Spirit: spiritPresets,
    Tekher: tekherPresets,
    Rainmaker: rainmakerPresets,
    Sankyoku: sankyokuPresets,
    PanFord: panFordPresets,
    Brin: brinPresets,
    City: cityPresets,
    Wf2080: wfSounds.map(({ name }, audioWf2080Sound) => ({ name, patch: { audioWf2080Sound } })),
    Wf33: wf33Sounds.map(({ name }, audioWf33Sound) => ({ name, patch: { audioWf33Sound } })),
    LeakyPipe: leakyPipePresets,
    NoiseMachine: noiseMachinePresets,
    Apollo: [...apolloPresets, apolloGenesis],
    Scripture: scripturePresets,
    Field: fieldRecordings.map(({ name }, audioFieldTake) => ({ name, patch: { audioFieldTake } })),
    Chant: chantPresets,
    Carrier: carrierPresets,
    Synth: synthPresets,
    Rings: beatPresets,
    Birds: naturePresets,
    Drums: drumLooks,
  }
  const solo = { audioField: 0, audioRoar: 0, audioSpray: 0, audioDrops: 0, audioResponse: 0 }
  const silent = applyPatch(defaults, solo)
  return Object.entries(tones).flatMap(([group, bank]) => {
    const recipes = Array.isArray(bank) ? bank : Object.entries(bank).map(([name, patch]) => ({ name, patch }))
    const key = group === 'Rings' ? 'audioEuclid' : group === 'Drums' ? 'audioBeat' : `audio${group}`
    return recipes.map(({ name, patch }) => {
      // Compare timbres at one level. Wildlife balances two strips and
      // PAN•FORD compensates for deep sines, so use its solo picker level.
      const volume = group === 'PanFord' ? arrival(silent, 'audioPanFord', name) : 64
      const level = group === 'Birds' ? {} : { [key]: volume }
      return { name: `${group} / ${name}`, patch: { ...solo, ...patch, ...level } }
    })
  })
}

export function soundBank(mode) {
  const programs = mode === 'voice' ? instruments() : soundPrograms.filter(p => p.name in audioPresets)
  return programs.map(({ name, patch }) => ({
    name,
    dub: Object.hasOwn(dubNotes, name),
    settings: applyPatch(defaults, mode === 'mix' ? audioPresets[name] : patch),
  }))
}
