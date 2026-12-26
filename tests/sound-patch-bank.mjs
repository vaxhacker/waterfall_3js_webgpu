// Browser fixture. Use the same recipes and patch application as the picker.
import { soundPrograms } from '../src/interface/sound/mixer/mix-programs'
import { applyPatch } from '../src/simulation/settings/recipe'
import { defaults } from '../src/simulation/settings/settings'
import { audioPresets } from '../src/simulation/sound/audio-design'
import { dubNotes } from '../src/simulation/tours/built-in/dub-sessions'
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
import { fieldRecordings } from '../src/simulation/instruments/field/field-design'
import { chantPresets } from '../src/simulation/instruments/chant/chant-score'
import { carrierPresets } from '../src/simulation/instruments/carrier/carrier'
import { synthPresets } from '../src/simulation/sound/sequencer'
import { beatPresets } from '../src/simulation/instruments/rhythm/rhythm'
import { naturePresets } from '../src/simulation/instruments/aviary/wildlife'
import { drumLooks } from '../src/simulation/instruments/drums/break-score'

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
  return Object.entries(tones).flatMap(([group, bank]) => {
    const recipes = Array.isArray(bank) ? bank : Object.entries(bank).map(([name, patch]) => ({ name, patch }))
    const key = group === 'Rings' ? 'audioEuclid' : group === 'Drums' ? 'audioBeat' : `audio${group}`
    // Compare timbres at one level. Wildlife mixes already balance two strips.
    const level = group === 'Birds' ? {} : { [key]: 64 }
    return recipes.map(({ name, patch }) => ({
      name: `${group} / ${name}`,
      patch: { ...solo, ...patch, ...level },
    }))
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
