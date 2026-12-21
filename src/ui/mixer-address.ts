import { type Bus, mixerOwners } from '../sim/mixer'
import { type TrackId, type Processor, insertOwners, isReturn, trackName } from '../sim/insert-design'
import { instruments, instrumentFor, type InstrumentSpec } from './instrument-catalog'
import type { Field } from './fields'
import { reverbDefaults } from '../sim/reverb-design'
import { areaReverb } from '../sim/environmental-design'
import { tapeLane } from '../sim/tape-design'

export type Editor = Processor | 'Source' | 'Reverb' | 'Echo' | 'Converter' | 'Limiter' | 'Sound'
export interface MixerAddress {
  track:TrackId
  device?:Editor
}
export function editors(id:TrackId):readonly Editor[] {
  if(id==='Master') return ['Sound','Tape','EQ','Glue','Converter','Limiter']
  if(isReturn(id))return [id==='TapeA'?'Echo':'Reverb','Tape','EQ','Glue']
  return ['Source','Tape','EQ','Glue']
}

const otherSources:readonly [RegExp,Bus][]=[
  [/^audio(?:Euclid|Humanize|Accent|PanMotion|Rhythm|Ring)/,'Rings'],
]

/** Link the name in search to the same owner the console opens. */
export function mixerAddress(key:string):MixerAddress | undefined {
  if(!key.startsWith('audio') || ['audioTempo','audioSwing','audioRoot'].includes(key))return
  const insert=insertOwners.get(key)
  if(insert)return{track:insert.id,device:insert.device}
  const strip=mixerOwners.get(key)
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
    return{track:'TapeB',device:'Reverb'}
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
  return item ? ['Mixer',trackName(item.track),item.device==='Sound'?'Master sound':item.device].filter(Boolean).join(' › ') : undefined
}
