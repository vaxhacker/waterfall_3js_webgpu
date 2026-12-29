import { spaceLabels, isSpace } from '@waterfallsim/studio/scene/space-design'
import { colorLabels, isColor } from '@waterfallsim/studio/scene/color-design'
import { analog } from '@waterfallsim/studio/scene/analog-design'
import { type Bus, mixerOwners } from '@waterfallsim/studio/scene/mixer'
import { type TrackId, type Processor, insertOwners, trackName } from '@waterfallsim/studio/scene/insert-design'
import { instruments, instrumentFor, type InstrumentSpec } from '@waterfallsim/studio/ui/instrument-catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { reverbDefaults } from '@waterfallsim/studio/scene/reverb-design'
import { areaReverb } from '@waterfallsim/studio/scene/environmental-design'
import { tapeLane } from '@waterfallsim/studio/scene/tape-design'
import { outputOwners, type OutputStage } from '@waterfallsim/studio/scene/master-output'

export type Editor = Processor | 'Source' | 'ReturnReverb' | 'Echo' | 'Converter' | OutputStage
export interface MixerAddress {
  track:TrackId
  device?:Editor
}

const otherSources:readonly [RegExp,Bus][]=[
  [/^audio(?:Euclid|Humanize|Accent|PanMotion|Rhythm|Ring)/,'Rings'],
]

/** Link the name in search to the same owner the console opens. */
export function mixerAddress(key:string):MixerAddress | undefined {
  if (key === 'audioResponse' || key.startsWith('audioWaterMute') || key === 'audioWaterTone') return
  if(!key.startsWith('audio') || ['audioTempo','audioSwing','audioRoot'].includes(key))return
  const insert=insertOwners.get(key)
  if(insert)return{track:insert.id,device:insert.device}
  const strip=mixerOwners.get(key)??analog.owners.get(key)
  if(strip)return {track:strip}
  if(key==='audioLevel')return {track:'Master'}
  if(key.startsWith('audioReturnEcho'))return{track:'TapeA',device:'Echo'}
  if(key==='audioTapeAHeadBypass'||key==='audioTapeBHeadBypass')
    return{track:key==='audioTapeAHeadBypass'?'TapeA':'TapeB',device:'Tape'}
  if(key.startsWith('audioConverter'))return{track:'Master',device:'Converter'}
  const output = outputOwners.get(key)
  if(output)return{track:'Master',device:output}
  if(key.startsWith('audioGlue'))return{track:'Master',device:'Glue'}
  if(key.startsWith('audioEq'))return{track:'Master',device:'EQ'}
  const tape = tapeLane(key)
  if(tape){
    if(tape==='Tape')return {track:'Master',device:'Tape'}
    if(/(Mute|Level|Solo|Room|Pan)$/.test(key))return{track:tape}
    return {track:tape,device:'Tape'}
  }
  if(key==='audioReturnReverbBypass'||Object.hasOwn(reverbDefaults,key)||Object.hasOwn(areaReverb.defaults,key))
    return{track:'TapeB',device:'ReturnReverb'}
  const app=instrumentFor(key as Field)
  if(app){
    const spec:InstrumentSpec=instruments[app]
    if(spec.bus)return{track:spec.bus,device:'Source'}
  }
  const bus=otherSources.find(([pattern])=>pattern.test(key))?.[1]
  if(bus)return{track:bus,device:'Source'}
}

export function mixerPath(key:string){
  const item=mixerAddress(key)
  if (!item) return
  const title = item.device === 'ReturnReverb' ? 'Reverb'
    : item.device === 'Reverb' ? 'Reverb insert'
    : item.device === 'Converter' ? 'Bitcrusher'
    : item.device && isSpace(item.device) ? spaceLabels[item.device]
    : item.device && isColor(item.device) ? colorLabels[item.device] : item.device
  return ['Mixer', trackName(item.track), title].filter(Boolean).join(' › ')
}
