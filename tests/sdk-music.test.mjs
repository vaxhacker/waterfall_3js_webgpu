import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

// Resolve through the example package map. A browser or simulated document
// here would hide an unwanted dependency on desktop startup in the wire model.
const entry = resolve('examples/mixer')
const result = await build({
  stdin: {contents:"export * from '@waterfallmusic/sdk/sequence'",resolveDir:entry},
  bundle:true,write:false,platform:'node',format:'esm',metafile:true,
})
const {StepSequence,channelNumbers}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const notes=s=>s.messages().filter(e=>e.voice!==undefined)

test('the SDK has explicit subpaths and the wire model loads without UI or audio',async()=>{
  const {exports}=JSON.parse(await readFile(entry+'/package.json','utf8'))
  for(const key of ['studio','transport','project','controllers','sequence','receiver','ui','desktop','clips'])
    assert.match(exports['./'+key],/^\.\/(?:waterfallmusic\/)?[\w-]+\.ts$/)
  assert.ok(Object.keys(exports).every(k=>!k.includes('*')))
  assert.equal(Object.keys(result.metafile.inputs).length,3)
  await assert.rejects(build({stdin:{contents:"import '@waterfallmusic/sdk/waterfallmusic/project.ts'",resolveDir:entry},logLevel:'silent',bundle:true,write:false}), /Could not resolve/)
  assert.deepEqual(notes(new StepSequence()),[])
})

test('the complete 16 × 24 grid has one distinct release for each voice',()=>{
  const s=new StepSequence()
  s.clock(117,24)
  for(const t of channelNumbers)for(let i=1;i<=24;i++)s.setStep(t,i,{note:60,velocity:t,gate:100})
  const wire=notes(s)
  assert.equal(wire.length,16*24*2)
  const active=new Map()
  const seen=new Set()
  let time=0
  for(const e of wire){
    assert.ok(e.seconds>=time && e.seconds<=s.seconds+1e-9)
    time=e.seconds
    const [status,key,v]=e.bytes
    if(status>>4===9){
      assert.equal(v,(status&15)+1)
      assert.ok(!seen.has(e.voice))
      seen.add(e.voice)
      active.set(e.voice,[status-16,key,0])
    }else{
      assert.deepEqual(active.get(e.voice),e.bytes)
      active.delete(e.voice)
    }
  }
  assert.equal(seen.size,384)
  assert.equal(active.size,0)
  assert.ok(Math.abs(time-s.seconds)<1e-9)
  assert.deepEqual(wire.slice(16,32).map(e=>e.bytes[0]>>4),Array(16).fill(8))
})

test('setup precedes overlapping notes and shared-channel solo filters retain independent releases',()=>{
  const s=new StepSequence()
  s.setChannel(16,{program:77,volume:15,pan:35,expression:78})
  for(const track of [1,2]){
    s.setTrack(track,{channel:16})
    s.setStep(track,1,{velocity:91,gate:25*track})
  }
  const part=s.messages().filter(e=>(e.bytes[0]&15)===15)
  assert.deepEqual(part.slice(0,4).map(e=>e.bytes),[[207,77],[191,7,15],[191,10,35],[191,11,78]])
  assert.deepEqual(part.slice(4).map(e=>e.seconds),[0,0,0.03125,0.0625])
  s.setTrack(2,{solo:true})
  assert.equal(notes(s).length,2)
  s.setTrack(2,{mute:true})
  assert.deepEqual(notes(s),[])
  s.setTrack(2,{solo:false})
  assert.equal(notes(s).length,2)
  s.setChannel(1,{solo:true})
  assert.equal(notes(s).length,0)
  s.setChannel(16,{solo:true})
  assert.equal(notes(s).length,2)
  s.setChannel(16,{mute:true})
  assert.equal(notes(s).length,0)
})

test('MIDI FX omit out-of-range notes and clamp hits without corrupting the authored grid',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{velocity:100,note:120})
  s.setTrack(1,{transpose:8})
  assert.deepEqual(notes(s),[])
  s.setTrack(1,{transpose:7,velocityScale:200})
  assert.deepEqual(notes(s)[0].bytes,[144,127,127])
  s.setTrack(1,{velocityScale:0})
  assert.deepEqual(notes(s),[])
  assert.deepEqual(s.steps(1)[0],{velocity:100,note:120,gate:85})
  s.setStep(1,24,{note:0,velocity:1})
  s.clock(300,1)
  s.clock(30,24)
  s.setTrack(1,{transpose:0,velocityScale:100})
  assert.equal(notes(s).length,4)
  assert.equal(notes(s)[2].seconds,11.5)
})

test('bad edits and incomplete held-controller batches do not mutate or publish anything',()=>{
  const s=new StepSequence()
  const changes=[]
  s.addEventListener('change',()=>changes.push(s.version))
  s.setChannel(1,{volume:43})
  s.hold([{field:'volume',channel:1,value:91}])
  const before=s.describe()
  for(const edit of [
    ()=>s.clock(29),()=>s.clock(301),()=>s.clock(90,0),()=>s.clock(90,25),
    ()=>s.setStep(17,1,{}),()=>s.setStep(0,1,{}),()=>s.setStep(1,-1,{}),()=>s.setStep(1,1.25,{}),
    ()=>s.setStep(1,1,{velocity:NaN}),()=>s.setStep(1,1,{note:-1}),()=>s.setStep(1,1,{gate:0}),
    ()=>s.setTrack(1,{channel:0}),()=>s.setTrack(1,{velocityScale:201}),()=>s.setTrack(1,{mute:1}),
    ()=>s.setChannel(1,{expression:128}),()=>s.setChannel(1,{solo:1}),()=>s.setChannel(1,{unknown:1}),
    ()=>s.hold([{field:'volume',channel:1,value:0},{field:'volume',channel:16,value:500}]),
  ])assert.throws(edit)
  assert.deepEqual(changes,[1,1])
  assert.deepEqual(s.describe(),before)
  before.tracks[0].steps[0].note=3
  before.channels[0].volume=0
  assert.equal(s.steps(1)[0].note,60)
  assert.equal(s.channel(1).volume,91)
  s.hold([])
  assert.equal(s.channel(1).volume,43)
  assert.equal(s.version,1)
})

test('replacing a sequence publishes once, owns its cells and leaves physical holds out',()=>{
  const source=new StepSequence(), target=new StepSequence()
  source.clock(103,24)
  source.setEffects(16,{curve:23})
  source.setTrack(16,{channel:8})
  source.setStep(16,24,{velocity:99})
  source.setChannel(8,{pan:7})
  source.hold([{channel:8,field:'pan',value:33}])
  target.hold([{channel:8,field:'pan',value:63}])
  const snapshots=[]
  target.addEventListener('change',()=>snapshots.push(target.describe()))
  target.replaceFrom(source)
  assert.equal(snapshots.length,1)
  assert.equal(snapshots[0].tracks[15].steps[23].velocity,99)
  assert.equal(target.tempo,103)
  source.setEffects(16,{curve:0})
  assert.equal(target.effects(16).curve,23)
  assert.equal(target.channel(8).pan,7)
  source.setStep(16,24,{velocity:1})
  source.setChannel(8,{pan:1})
  assert.equal(target.channel(8).pan,7)
  assert.equal(target.steps(16)[23].velocity,99)
  assert.throws(()=>target.replaceFrom({}),TypeError)
  assert.equal(snapshots.length,1)
})
