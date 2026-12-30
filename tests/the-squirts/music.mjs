// Exercise the installed Music processor and wire formats without a speaker,
// a MIDI port or any recordings. Use --only ID to replay a single unit.
// Pass --focused to run its device-specific interaction and boundary checks too.
import assert from 'node:assert/strict'
import {checkRack,deviceChecks} from '../music-devices/rack.mjs'
import { mkdir,writeFile } from 'node:fs/promises'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {build} from 'esbuild'
import {source,probes} from './probes.mjs'
import {wavePrograms} from './one-wave-bank.mjs'
import {checkOneWave} from './one-wave.mjs'
import {measure,validate,columns} from './response.mjs'

const {values:{only,out,quick,focused,grid}}=parseArgs({options:{only:{type:'string'},out:{type:'string'},quick:{type:'boolean'},focused:{type:'boolean'},grid:{type:'string'}}})
let shard
if(grid!==undefined){
  if(!focused||only!=='onewave'||!/^\d+:[1-9]\d*$/.test(grid))
    throw Error('Use --only onewave --focused --grid FIRST:COUNT with nonnegative FIRST and positive COUNT')
  const [start,length]=grid.split(':').map(BigInt)
  shard={start,length}
}
const bundle=await build({
  alias:{'@waterfallmusic/sdk/devices/one-assets':resolve('tests/the-squirts/one-wave-bank.mjs')},
  stdin:{contents:`
    export * from '@waterfallmusic/sdk/devices/bank'
    export {StepSequence} from '@waterfallmusic/sdk/sequence'
    export {MidiOutput} from '@waterfallmusic/sdk/midi-output'
    export {PianoController} from '@waterfallmusic/sdk/piano-controller'
    export {bank} from '@waterfallmusic/sdk/devices/one-assets'
    export {idFor} from '@waterfallmusic/sdk/devices/one-model'
    export {WaveState} from '@waterfallmusic/sdk/devices/one-state'
    export {Reader,settingsFor,buildTable} from '@waterfallmusic/sdk/devices/one-engine'
  `,resolveDir:resolve('examples/mixer')},
  platform:'node',format:'esm',bundle:true,write:false,
})
const kit=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const {deviceBank,defaultsFor,patchFor,processDevice,StepSequence}=kit
if(focused)checkRack(StepSequence)
if(only&&!deviceBank.has(only))throw Error('Unknown device '+only)
if(out)await mkdir(out,{recursive:true})
let failures=0
const seed=1973
function score(length,tempo=120) {
  const notes=[0,.25,1,1,2.75,4.5,6.99].filter(at=>at<length).map((at,i)=>({
    at,length:Math.min([.125,.5,1][i%3],length-at),note:[0,60,64,67,127,54,59][i],velocity:[1,66,127,91][i%4],
    pressure:80,bend:.4,timbre:30
  }))
  return {notes,controls:[{at:0,cc:1,value:63}],length,tempo,channel:4}
}
function timedBytes(events){
  return events.map(({seconds,bytes})=>[Math.round(seconds*1e9),...bytes])
}
function probeEvents(d,patch,length){
  const input=score(length),copy=structuredClone(input)
  const val=d.process?.(patch,input)??{notes:input.notes}
  assert.deepEqual(input,copy)
  assert.ok(val.notes.length<=512)
  for(const h of val.notes){
    assert.ok(Number.isInteger(h.note)&&h.note>=0&&h.note<=127)
    assert.ok(Number.isInteger(h.velocity)&&h.velocity>0&&h.velocity<=127)
    assert.ok(h.at>=0&&h.length>0&&h.at+h.length<=length+1e-7,JSON.stringify(h))
  }
  const output=processDevice(d,patch,input)
  assert.deepEqual(output,processDevice(d,patch,copy))
  const s=new StepSequence()
  s.clock(137,length)
  s.setStep(4,1,{note:64,gate:84,velocity:96})
  const dry=s.messages()
  s.editChain(4,{add:d.id})
  s.editChain(4,{configure:d.id,patch})
  const wire=s.messages()
  const changed=JSON.stringify(timedBytes(wire))!==JSON.stringify(timedBytes(dry))
  if(d.kind==='monitor')assert.equal(changed,false)
  const sounding=new Set()
  const automated=wire.filter(e=>e.automation)
  for(const m of automated) {
    assert.ok([11,13,14].includes(m.bytes[0]>>4))
    assert.equal(m.bytes[0]&15,3)
    assert.ok(m.bytes.slice(1).every(n=>Number.isInteger(n)&&n>=0&&n<=127))
    if(m.bytes[0]>>4===11)assert.ok(m.bytes[1]<120)
  }
  const audible=s.score(4).notes
  const attacks=wire.filter(e=>e.bytes[0]===0x93)
  assert.equal(audible.length,attacks.length)
  for(const [index,h] of audible.entries()) {
    const on=attacks[index]
    assert.deepEqual(on.bytes.slice(1),[h.note,h.velocity])
    assert.ok(Math.abs(on.seconds-h.at*15/137)<1e-8)
  }
  for(const e of wire){
    assert.ok(e.seconds>=0&&e.seconds<=s.seconds+1e-8)
    if(e.voice===undefined)continue
    const key=[e.voice,e.bytes[1]].join('/')
    assert.equal(e.bytes[0]&15,3)
    if(e.bytes[0]>>4===9){assert(!sounding.has(key));sounding.add(key)}
    else assert.ok(sounding.delete(key))
  }
  assert.equal(sounding.size,0)
  const next=new StepSequence()
  next.replaceFrom(s)
  assert.deepEqual(next.messages(),wire)
  next.editChain(4,{bypass:d.id,off:true})
  assert.deepEqual(next.messages(),dry)
  return {length,wireNotes:attacks.length,automation:automated.length,pressure:automated.filter(e=>e.bytes[0]>>4===13).length,bend:automated.filter(e=>e.bytes[0]>>4===14).length,hits:output.notes.length,controls:output.controls.length,first:output.notes[0]?.at,last:output.notes.at(-1)?.at,velocity:Math.max(0,...output.notes.map(h=>h.velocity)),changed}
}
function probeAudio(d,patch,probe,rate){
  const input=source({rate,seed,probe,field:'stereo',seconds:1.27,active:.91})
  if(d.id==='onewave'){
    const pcm=rate===48000?input:source({rate:48000,seed,probe,field:'stereo',seconds:1.27,active:.91})
    kit.bank.audio.set(kit.idFor(patch),[pcm.l,pcm.r])
  }
  const frames=input.l.length
  const slot=(n)=>({id:'pad-'+n,rate,left:input.l.slice(),right:input.r.slice()})
  const test=score(10,150/1.27)
  const rest=probe==='silence'
  const play=rest?{...test,notes:[],controls:[]}:processDevice(d,patch,test)
  const voice=d.kind!=='effect'
  const left=voice?new Float32Array(frames):input.l.slice()
  const right=voice?new Float32Array(frames):input.r.slice()
  d.render(patch,{...play,scheduled:true,left,right,rate,root:440,sources:rest?[]:[slot(1),slot(2),slot(3),slot(4)]})
  // An instrument scheduled after a rejecting note filter must not
  // regenerate a private pattern. Keep the sample pool populated.
  if(voice&&!rest&&probe==='impulse'&&!d.continuous?.(patch)){
    const a=new Float32Array(frames),b=new Float32Array(frames)
    d.render(patch,{...play,notes:[],scheduled:true,left:a,right:b,rate,root:440,sources:[slot(1),slot(2),slot(3)]})
    assert.ok(a.every(x=>x===0)&&b.every(x=>x===0),'downstream filter leaked sound')
  }
  const row=measure(input,{l:left,r:right,stop:input.stop},rate)
  const continuous=rest&&d.kind==='instrument'&&d.continuous?.(patch)
  validate(row,continuous?'sustained':probe)
  return {probe,rate,continuous,...Object.fromEntries(columns.map((k,i)=>[k,row[i]]))}
}
for(const d of deviceBank.values()){
  if(only&&only!==d.id)continue
  const report={id:d.id,title:d.title,help:d.help,parameters:d.dials.map(f=>f.label),seed,kind:d.kind,controls:d.dials.length,errors:[],programs:[]}
  try{
    const oneWave=d.id==='onewave'
    if(focused){
      if(oneWave)report.focused=await checkOneWave(kit,d,shard)
      else await deviceChecks[d.id]()
    }
    const programs=oneWave?wavePrograms:d.presets
    assert.ok(programs.length>=3)
    assert.equal(new Set(d.dials.map(f=>f.key)).size,d.dials.length)
    for(const f of d.dials)if(f.choices&&f.min<f.max)assert.throws(()=>patchFor(d,{[f.key]:f.min+.5}),RangeError)
    for(const program of [{name:'Initial',patch:defaultsFor(d)},...programs]){
      const patch=patchFor(d,program.patch)
      const result={name:program.name,events:[],responses:[]}
      report.programs.push(result)
      for(const length of quick?[1,7,16,24]:Array.from({length:24},(_,i)=>i+1))result.events.push(probeEvents(d,patch,length))
      if(d.render)for(const rate of quick?[48000]:[44100,48000,96000]){
        for(const probe of quick?['impulse','blips','silence']:probes){
          try{result.responses.push(probeAudio(d,patch,probe,rate))}
          catch(e){report.errors.push([program.name,rate,probe,e.message.slice(0,160)])}
        }
      }
      if(oneWave)for(const row of result.responses)if(row.probe!=='silence'&&row.peak<=1e-7)report.errors.push([program.name,row.rate,row.probe,'No measurable audio'])
    }
  }catch(e){report.errors.push([e.message.slice(0,220),e.stack.split('\n').find(s=>/the-squirts\/.*mjs:/.test(s))?.slice(0,145)])}
  const audio=report.programs.flatMap(p=>p.responses)
  const ordinary=audio.filter(r=>r.probe!=='overload'&&r.peak>1)
  report.ordinaryPeaks=ordinary.length
  if(audio.length&&!audio.some(r=>r.peak>1e-7))report.errors.push(['No measurable audio in any program'])
  if(report.errors.length)failures++
  if(out)await writeFile(resolve(out,d.id+'.json'),JSON.stringify(report,null,2)+'\n')
  console.log(d.id,'programs',report.programs.length,'events',report.programs.flatMap(p=>p.events).length,'signals',audio.length,'ordinary peaks',ordinary.length,'errors',report.errors.length,JSON.stringify(report.errors[0]??''))
}
if(failures)process.exitCode=1
