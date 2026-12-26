import { colorNames } from '../sim/color-design'
import { analog } from '../sim/analog-design'
import { type Bus, mixerOwners } from '../sim/mixer'
import { type TrackId, type Processor, insertOwners, isReturn, trackName } from '../sim/insert-design'
import { instruments, instrumentFor, type InstrumentSpec } from './instrument-catalog'
import type { Field } from './fields'
import { reverbDefaults } from '../sim/reverb-design'
import { areaReverb } from '../sim/environmental-design'
import { tapeLane } from '../sim/tape-design'

export type Editor = Processor | 'Source' | 'ReturnReverb' | 'Echo' | 'Converter' | 'Limiter' | 'Sound'
export interface MixerAddress {
  track:TrackId
  device?:Editor
}
export function editors(id:TrackId):readonly Editor[] {
  if(id==='Master') return ['Sound','Tape','EQ','Glue','Converter','Reverb','BLKH0LE','FUMAR0LE','AUDIOWARMER','Gate',...colorNames,'Limiter']
  if(isReturn(id))return [id==='TapeA'?'Echo':'ReturnReverb','Tape','EQ','Glue','Converter','Reverb','BLKH0LE','FUMAR0LE','AUDIOWARMER','Gate',...colorNames]
  return ['Source','Tape','EQ','Glue','Converter','Reverb','BLKH0LE','FUMAR0LE','AUDIOWARMER','Gate',...colorNames]
}

const otherSources:readonly [RegExp,Bus][]=[
  [/^audio(?:Euclid|Humanize|Accent|PanMotion|Rhythm|Ring)/,'Rings'],
]

/** Link the name in search to the same owner the console opens. */
export function mixerAddress(key:string):MixerAddress | undefined {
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
  if(key.startsWith('audioLimiter'))return{track:'Master',device:'Limiter'}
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
  return {track:'Master',device:'Sound'}
}

export function mixerPath(key:string){
  const item=mixerAddress(key)
  if (!item) return
  const title = item.device === 'Sound' ? 'Master sound'
    : item.device === 'ReturnReverb' ? 'Reverb'
    : item.device === 'Reverb' ? 'Reverb insert' : item.device === 'Converter' ? 'Bitcrusher' : item.device
  return ['Mixer', trackName(item.track), title].filter(Boolean).join(' › ')
}
