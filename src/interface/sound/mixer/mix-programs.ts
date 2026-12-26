import { divineNotes, divinePresets, environmentPresets, sessionNotes, sessionPresets, studioPresets, type AudioDesign } from '../../../simulation/sound/audio-design'
import { analog, resetAnalog } from '../../../simulation/effects/analog-design'
import { insertDefaults, channelIds } from '../../../simulation/sound/mixer/insert-design'
import { mixerDefaults, mixerKeys, mixerPresets } from '../../../simulation/sound/mixer/mixer'
import { resetTape, tapeKeys } from '../../../simulation/effects/tape/tape-design'
import { converterKeys } from '../../../simulation/effects/converter/converter-design'
import { limiter } from '../../../simulation/effects/compressors/limiter-design'
import { resetReturn } from '../../../simulation/effects/echo/return-design'
import { glueKeys } from '../../../simulation/effects/compressors/glue-design'
import { outputEQDefaults } from '../../../simulation/effects/equalizer/equalizer'
import type { Recipe } from '../../settings/preset-picker'
import { naturePresets } from '../../../simulation/instruments/aviary/wildlife'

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
const keep = new Set(['audioLevel', ...mixerKeys, ...Object.keys(analog.defaults), ...tapeKeys, ...glueKeys, ...converterKeys,
  ...Object.keys(outputEQDefaults), ...Object.keys(limiter.defaults), ...Object.keys(returns)])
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
  ...Object.entries(naturePresets).map(([name,patch])=>({name,patch,partial:true,group:'Birds and crickets only',
    description:'Changes bird and cricket voices together. Keeps all other sounds.'})),
  ...Object.entries(mixerPresets).map(([name,patch])=>({name,patch,partial:true,group:'Channel balances only',
    description:'Changes source strip levels, pan and reverb sends only. Keeps the sound generators, Master and picture.'})),
  {name:'Reset strips and returns',partial:true,group:'Utilities',
    patch:{...mixerDefaults,...insertDefaults,...Object.assign({}, ...channelIds.map(resetAnalog)),...resetTape('TapeA'),...resetTape('TapeB'),...returns},
    description:'Reset all channel faders, mutes, solos, sends and channel processors. Keep generators and Master.'}
]
