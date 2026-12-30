// Exercise the installed Music processor and wire formats without a speaker,
// a MIDI port or any recordings. Use --only ID to replay a single unit.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {build} from 'esbuild'
import {source,probes} from './probes.mjs'
import {measure,validate,columns} from './response.mjs'

const {values:{only,out,quick}}=parseArgs({options:{only:{type:'string'},out:{type:'string'},quick:{type:'boolean'}}})
const bundle=await build({
  stdin:{contents:"export * from '@waterfallmusic/sdk/devices/bank';export {StepSequence} from '@waterfallmusic/sdk/sequence'",resolveDir:resolve('examples/mixer')},
  platform:'node',format:'esm',bundle:true,write:false,
})
const {deviceBank,defaultsFor,patchFor,processDevice,StepSequence}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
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
  const sounding=new Set()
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
  return {length,hits:output.notes.length,controls:output.controls.length,first:output.notes[0]?.at,last:output.notes.at(-1)?.at,velocity:Math.max(0,...output.notes.map(h=>h.velocity)),changed:JSON.stringify(wire)!==JSON.stringify(dry)}
}
function probeAudio(d,patch,probe,rate){
  const input=source({rate,seed,probe,field:'stereo',seconds:1.27,active:.91})
  const frames=input.l.length
  const slot=(n)=>({id:'pad-'+n,rate,left:input.l.slice(),right:input.r.slice()})
  const test=score(10,150/1.27)
  const rest=probe==='silence'
  const play=rest?{...test,notes:[],controls:[]}:processDevice(d,patch,test)
  const voice=d.kind!=='effect'
  const left=voice?new Float32Array(frames):input.l.slice()
  const right=voice?new Float32Array(frames):input.r.slice()
  d.render(patch,{...play,left,right,rate,root:440,sources:rest?[]:[slot(1),slot(2),slot(3),slot(4)]})
  const row=measure(input,{l:left,r:right,stop:input.stop},rate)
  validate(row,probe)
  return {probe,rate,...Object.fromEntries(columns.map((k,i)=>[k,row[i]]))}
}
for(const d of deviceBank.values()){
  if(only&&only!==d.id)continue
  const report={id:d.id,title:d.title,seed,kind:d.kind,controls:d.dials.length,errors:[],programs:[]}
  try{
    assert.ok(d.presets.length>=3)
    assert.equal(new Set(d.dials.map(f=>f.key)).size,d.dials.length)
    for(const program of [{name:'Initial',patch:defaultsFor(d)},...d.presets]){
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
    }
  }catch(e){report.errors.push([e.message.slice(0,220),e.stack.split('\n').find(s=>s.includes('music.mjs:'))?.slice(0,145)])}
  const audio=report.programs.flatMap(p=>p.responses)
  const ordinary=audio.filter(r=>r.probe!=='overload'&&r.peak>1)
  report.ordinaryPeaks=ordinary.length
  if(audio.length&&!audio.some(r=>r.peak>1e-7))report.errors.push(['No measurable audio in any program'])
  if(report.errors.length)failures++
  if(out)await writeFile(resolve(out,d.id+'.json'),JSON.stringify(report,null,2)+'\n')
  console.log(d.id,'programs',report.programs.length,'events',report.programs.flatMap(p=>p.events).length,'signals',audio.length,'ordinary peaks',ordinary.length,'errors',report.errors.length,JSON.stringify(report.errors[0]??''))
}
if(failures)process.exitCode=1
