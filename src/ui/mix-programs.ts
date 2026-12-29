import { resetChannels, stripDefaults } from '@waterfallsim/studio/scene/strip-reset'
import { divineNotes, divinePresets, environmentPresets, sessionNotes, sessionPresets, studioPresets, type AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { analog } from '@waterfallsim/studio/scene/analog-design'
import { mixerKeys, mixerPresets } from '@waterfallsim/studio/scene/mixer'
import { tapeKeys } from '@waterfallsim/studio/scene/tape-design'
import { savedConverterKeys } from '@waterfallsim/studio/scene/converter-design'
import { outputOwners } from '@waterfallsim/studio/scene/master-output'
import { resetReturn } from '@waterfallsim/studio/scene/return-design'
import { glueKeys } from '@waterfallsim/studio/scene/glue-design'
import { outputEQDefaults } from '@waterfallsim/sdk/audio/eq/bands'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Recipe } from '@waterfallsim/studio/ui/preset-picker'
import { landscapeEffects } from '@waterfallsim/studio/ui/landscape-effects'
import { naturePresets } from '@waterfallsim/studio/scene/wildlife'

const notes: Record<keyof typeof environmentPresets, string> = {
  'Dawn canopy': 'A pair of birds calls across the water in Wheldrake Wood.',
  'Spore print': 'High, scattered rain grains fall between hollow wooden taps.',
  'Stone radio': 'A warm choir and resonant water answer a seventeen-step wood pattern.',
  'Night relay': 'A slow broken beat carries flecks of metal through a reactor hall.',
  Sounding: 'Low voices move below the swell of water pitched down almost two octaves.',
  'Airless sea': 'Reversed water shimmers above a bright choir in a vaulted church.',
  'Ice memory': 'Bells ring through frozen, narrow slices of the water recording.',
  'Green return': 'Birdsong returns over a slow, open vowel and a receding tide.',
}

// Every full sound preset is a set of instrument and space values. Keep
// downstream processing, channel routing and the listener's volume.
const returns = { ...resetReturn('TapeA'), ...resetReturn('TapeB') }
const keep = new Set(['audioLevel', ...mixerKeys, ...Object.keys(analog.defaults), ...tapeKeys, ...glueKeys, ...savedConverterKeys,
  ...Object.keys(outputEQDefaults), ...outputOwners.keys(), ...Object.keys(returns)])
const arrangements=(group:string, bank:Record<string,AudioDesign>, details?:Record<string,string>):Recipe[] =>
  Object.entries(bank).map(([name,values])=>({name,group,
    patch:Object.fromEntries(Object.entries(values).filter(([key])=>!keep.has(key))),
    description:(details?.[name]??'')+' Changes sounds, space and tempo ('+values.audioTempo+' BPM). Keeps strips, Master and picture.'
  }))
export const soundPrograms:Recipe[] = [
  ...arrangements('Studio',studioPresets),
  ...arrangements('Sessions',sessionPresets,sessionNotes),
  ...arrangements('Divine Moment of Truth',divinePresets,divineNotes),
  ...arrangements('Environments',environmentPresets,notes),
  ...landscapeEffects,
  ...Object.entries(naturePresets).map(([name,patch])=>({name,patch,partial:true,group:'Birds and crickets only',
    description:'Changes bird and cricket voices together. Keeps all other sounds.'})),
  ...Object.entries(mixerPresets).map(([name,patch])=>({name,patch,partial:true,group:'Channel balances only',
    description:'Changes source strip levels, pan and reverb sends only. Keeps the sound generators, Master and picture.'})),
  {name:'Reset strips and returns',partial:true,group:'Utilities',
    patch:stripDefaults,
    resolve:s=>resetChannels(s),
    description:'Restore channel faders, mutes, solos, sends, racks, Echo and the Return B room to their defaults. Keep generators and Master.'}
]
