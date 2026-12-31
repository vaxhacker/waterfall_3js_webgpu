import { wireModel } from './music-devices/wire-model.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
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
  for(const key of ['studio','transport','project','controllers','sequence','receiver','ui','desktop','clips','wave','appearance','routing','midi-routing'])
    assert.match(exports['./'+key],/^\.\/(?:waterfallmusic\/)?[\w-]+\.ts$/)
  assert.ok(Object.keys(exports).every(k=>!k.includes('*')))
  // Music plays its own sounds. Nothing may link or decode an outside file.
  for(const key of ['library','sample-shelf','legowelt'])assert.equal(exports['./'+key],undefined)
  const wireFiles = Object.keys(result.metafile.inputs)
  assert.ok(wireFiles.every(path => path === '<stdin>' || wireModel(path)),
    'A wire consumer must not import Lit, the desktop or Web Audio: ' + wireFiles.join(', '))
  await assert.rejects(build({stdin:{contents:"import '@waterfallmusic/sdk/waterfallmusic/project.ts'",resolveDir:entry},logLevel:'silent',bundle:true,write:false}), /Could not resolve/)
  assert.deepEqual(notes(new StepSequence()),[])
})

test('every score downbeat wraps exactly, including odd lengths at fractional beat times',()=>{
  const s=new StepSequence()
  for (const tempo of [30,117,131,299,300]) for (const span of [1,2,7,17,23,24]) {
    s.clock(tempo,span)
    for (const lap of [0,1,2,3,11,113,4799]) {
      const t=lap*span*15/tempo
      assert.equal(s.patternTime(t),0)
      assert.ok(Math.abs(s.patternTime(t+1/48000)-1/48000)<1e-10)
      if(lap)assert.ok(Math.abs(s.patternTime(t-1/48000)-s.seconds+1/48000)<1e-10)
    }
  }
  assert.equal(s.patternTime(-1),0)
  for(const value of [NaN,Infinity,-Infinity]) assert.throws(()=>s.patternTime(value),RangeError)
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

const sender = await build({
  stdin:{contents:"export * from '@waterfallmusic/sdk/midi-output'",resolveDir:entry},
  bundle:true,write:false,platform:'node',format:'esm',
})
const {MidiQueue,MidiOutput}=await import('data:text/javascript;base64,'+Buffer.from(sender.outputFiles[0].contents).toString('base64'))

// Model the timestamped port independently of the scheduler. clear() drops
// only unsent messages, making duplicate attacks and stuck notes observable.
function midiPort() {
  let time=0
  const sent=[]
  const queued=[]
  return {
    id:'test-only', name:'Lab output', state:'connected', sent, queued, opens:0,
    async open(){this.opens++}, async close(){this.opens--},
    send(bytes,at=time){
      const item={bytes:[...bytes],at}
      if(at<=time)sent.push(item)
      else queued.push(item)
    },
    advance(ms){
      time=ms
      while(queued.length && queued[0].at<=ms)sent.push(queued.shift())
    },
    clear(){queued.length=0},
  }
}

test('MIDI output follows every post-FX note, sends setup once and truncates a partial last lap',()=>{
  for (const [tempo,length] of [[300,1],[117,7],[133,24]]) {
    const score=new StepSequence(), port=midiPort()
    score.clock(tempo,length)
    score.setChannel(16,{program:71,pan:33})
    for(const track of [1,2]){
      score.setTrack(track,{channel:16,transpose:track})
      for(let step=1;step<=length;step++)score.setStep(track,step,{note:52,velocity:90,gate:100})
    }
    score.setEffects(2,{offsetMs:3,gateScale:50})
    score.setStep(4,1,{velocity:99})
    const origin=.055,end=origin+score.seconds*3.5
    const queue=new MidiQueue(port,score,{origin,start:origin,end},new Set([16]))
    for(let ms=0;ms<end*1000;ms+=17) {
      port.advance(ms)
      queue.schedule(ms/1000,ms)
    }
    port.advance(end*1000+1)
    queue.stop(end*1000+1)
    const events=score.messages().filter(e=>(e.bytes[0]&15)===15)
    assert.deepEqual(port.sent.slice(0,4).map(e=>e.bytes),events.slice(0,4).map(e=>e.bytes))
    const expected=[]
    for(let lap=0;lap<4;lap++){
      const base=origin+lap*score.seconds
      const live=new Set()
      for(const e of events.slice(4)){
        if(e.bytes[0]>>4===9){
          if(base+e.seconds>=end-1e-9)continue
          live.add(e.voice)
        }else if(!live.has(e.voice))continue
        expected.push({bytes:e.bytes,at:Math.min(base+e.seconds,end)*1000})
      }
    }
    const actual=port.sent.slice(4)
    const canonical=rows=>rows.map(e=>[Math.round(e.at*1e4),...e.bytes].join('/')).sort()
    assert.deepEqual(canonical(actual),canonical(expected))
    assert.ok(port.sent.every((e,i)=>!i||e.at>=port.sent[i-1].at))
    assert.equal(port.queued.length,0)
  }
})

test('MIDI seek chases held unisons, then fader, mute, late refill and stop respect live ownership',()=>{
  const score=new StepSequence(), port=midiPort()
  score.clock(60,2)
  for(const track of [1,2]){
    score.setTrack(track,{channel:3})
    score.setStep(track,1,{note:43,velocity:90,gate:100})
  }
  const queue=new MidiQueue(port,score,{origin:-.05,start:.05,end:Infinity},new Set([3]))
  const run=ms=>{port.advance(ms);queue.schedule(ms/1000,ms)}
  const notes=()=>port.sent.filter(e=>[8,9].includes(e.bytes[0]>>4)).map(e=>e.bytes)
  run(0)
  assert.deepEqual(port.sent,[])
  run(60)
  const on=[146,43,90],off=[130,43,0]
  assert.deepEqual(notes(),[on,on])
  score.setChannel(3,{volume:29})
  run(90)
  assert.deepEqual(port.sent.at(-1).bytes,[178,7,29])
  assert.deepEqual(notes(),[on,on])
  score.hold([{field:'volume',channel:3,value:75}])
  run(92)
  assert.deepEqual(port.sent.at(-1).bytes,[178,7,75])
  score.hold([])
  run(95)
  assert.deepEqual(port.sent.at(-1).bytes,[178,7,29])
  assert.deepEqual(notes(),[on,on])
  score.setTrack(1,{mute:true})
  run(105)
  assert.deepEqual(notes(),[on,on,off])
  run(500)
  assert.deepEqual(notes(),[on,on,off,off,on])
  queue.stop(510)
  port.advance(2000)
  assert.deepEqual(notes(),[on,on,off,off,on,off])
  assert.equal(port.queued.length,0)
})

test('MIDI output requires a port and armed channels, forgets a hot unplug and contains send errors',async()=>{
  const score=new StepSequence(), port=midiPort(), output=new MidiOutput(score)
  const clock={origin:0,start:0,end:Infinity}
  const access=Object.assign(new EventTarget(),{outputs:new Map([[port.id,port]])})
  await output.connect(async()=>access)
  assert.equal(port.opens,0)
  assert.throws(()=>output.arm(1,true))
  await assert.rejects(output.select('unknown'),RangeError)
  await output.select(port.id)
  assert.equal(port.opens,1)
  output.schedule(clock,0,0)
  assert.equal(port.sent.length,0)
  assert.throws(()=>output.arm(17,true),RangeError)
  output.arm(1,true)
  assert.deepEqual(output.describe(),{connected:true,armed:[1]})
  output.schedule(clock,0,0)
  assert.equal(port.sent.length,4)
  port.state='disconnected'
  access.dispatchEvent(new Event('statechange'))
  assert.equal(port.opens,0)
  assert.deepEqual(output.describe(),{connected:false,armed:[]})
  port.state='connected'
  access.dispatchEvent(new Event('statechange'))
  assert.deepEqual(output.describe(),{connected:false,armed:[]})
  await output.select(port.id)
  output.arm(2,true)
  port.send=()=>{throw Error('unplug')}
  output.schedule(clock,0,0)
  assert.match(output.error,/failed/)
  assert.equal(port.opens,0)
  let finish
  const late=output.connect(()=>new Promise(resolve=>{finish=resolve}))
  output.disconnect()
  finish(access)
  await late
  assert.deepEqual(output.ports(),[])
  await output.connect(async()=>{throw Error('denied')})
  assert.match(output.error,/permission/)
  assert.equal(output.pending,false)
  output.disconnect()
})

test('disarming one MIDI channel cancels pending attacks and releases held notes without touching its neighbor',async t=>{
  let now=0
  t.mock.method(performance,'now',()=>now)
  for(const clear of [true,false])for(const held of [false,true]){
    now=0
    const score=new StepSequence(),port=midiPort(),output=new MidiOutput(score)
    if(!clear)delete port.clear
    const access=Object.assign(new EventTarget(),{outputs:new Map([[port.id,port]])})
    const clock={origin:.025,start:.025,end:1}
    const advance=ms=>{now=ms;port.advance(ms)}
    const notes=()=>port.sent.map(e=>e.bytes[0]).filter(status=>[8,9].includes(status>>4))
    try{
      await output.connect(async()=>access)
      await output.select(port.id)
      for(const channel of [1,2]){
        score.setTrack(channel,{channel})
        score.setStep(channel,1,{note:60,velocity:85,gate:100})
        output.arm(channel,true)
      }
      output.schedule(clock,0,now)
      advance(held?26:22)
      if(held)output.schedule(clock,.026,now)
      output.arm(1,false)
      assert.deepEqual(output.describe().armed,[2])
      if(held)assert.deepEqual(notes(),[144,145,128])
      advance(28)
      if(clear&&!held)assert.deepEqual(notes(),[145])
      output.schedule(clock,.028,now)
      assert.deepEqual(notes(),held?[144,145,128]:[145])
      output.stop()
      assert.deepEqual(notes(),held?[144,145,128,129]:[145,129])
    }finally{
      output.disconnect()
    }
  }
})

test('a port without queue cancellation never receives a future attack after Stop',async()=>{
  const s=new StepSequence()
  s.setStep(1,1,{velocity:85,gate:100})
  const log=[]
  const port={send(bytes,at){assert.equal(at,undefined);log.push([...bytes])}}
  const q=new MidiQueue(port,s,{origin:.025,start:.025,end:1},new Set([1]))
  q.schedule(0)
  assert.deepEqual(log,[])
  q.stop()
  await new Promise(resolve=>setTimeout(resolve,40))
  assert.deepEqual(log,[])
  q.schedule(.04)
  assert.deepEqual(log.at(-1),[144,60,85])
  q.stop()
  assert.deepEqual(log.at(-1),[128,60,0])
})

test('opening a MIDI port can be cancelled before it finishes',async()=>{
  const output=new MidiOutput(new StepSequence()),port=midiPort()
  const access=Object.assign(new EventTarget(),{outputs:new Map([[port.id,port]])})
  await output.connect(async()=>access)
  let finish
  port.open=()=>new Promise(resolve=>{port.opens++;finish=resolve})
  const selecting=output.select(port.id)
  output.disconnect()
  finish()
  await selecting
  assert.equal(port.opens,0)
  assert.equal(output.pending,false)
  assert.deepEqual(output.describe(),{connected:false,armed:[]})
})

test('a release and the next downbeat share a window across 924 tempo, length, seek and origin combinations',()=>{
  for(const tempo of [30,90,113,117,120,137,144,200,240,299,300]) for(const length of [1,2,3,7,16,23,24]){
    const s=new StepSequence()
    s.clock(tempo,length)
    for(let i=1;i<=length;i++)s.setStep(1,i,{velocity:80,gate:100})
    for(const skip of [0,1,3,13]) for(const start of [0,.055,7.002]){
      const span=s.seconds
      const clock={origin:start-span*skip,start,end:start+span*5}
      const notes=[]
      const queue=new MidiQueue({
        send([status],ms){if([8,9].includes(status>>4))notes.push([status>>4,ms])},
        clear(){},
      },s,clock,new Set([1]))
      for(let ms=0;ms<5*span*1000;ms+=20)queue.schedule(start+ms/1000,ms)
      const where=JSON.stringify({tempo,length,skip,start})
      assert.equal(notes.length,length*10,where)
      for(const [i,[cmd,ms]] of notes.entries()){
        assert.equal(cmd,i%2?8:9,where)
        assert.ok(Math.abs(ms-Math.ceil(i/2)*15000/tempo)<1e-6,where)
      }
    }
  }
})

test('WaterfallMusic ships separate 4K stills and small previews under both host modes', async () => {
  const { mixerPage } = await import('../build/host.mjs')
  const catalog = html => JSON.parse(html.match(/<script id="desktop-pictures" type="application\/json">([^<]+)<\/script>/)[1])
  const hosted = catalog(await mixerPage('waterfallmusic'))
  const offline = catalog(await mixerPage('waterfallmusic','data:image/webp;base64,'))
  assert.deepEqual(Object.keys(hosted), Object.keys(offline))
  for (const name of ['Waterfall','Dusk','Campfire','Ice','Lightning','Amber gorge']) assert.ok(hosted[name])
  assert.equal(new Set(Object.values(hosted).map(image => image.src)).size, 15)
  for (const [name, image] of Object.entries(hosted)) {
    for (const key of ['src','preview']) {
      assert.match(image[key], /^wallpapers\/[a-z-]+\.webp$/)
      const file = await readFile('public/' + image[key])
      assert.ok(offline[name][key] === 'data:image/webp;base64,' + file.toString('base64'), name)
      // Extended WebP canvas sizes are 24-bit little-endian values minus one.
      assert.equal(file.toString('ascii',12,16), 'VP8X')
      assert.deepEqual([file.readUIntLE(24,3)+1, file.readUIntLE(27,3)+1],
        key === 'src' ? [3840,2160] : [480,270],name)
    }
  }
})


test('MIDI queue repeats timed CC changes and recenters expression after seek and stop',()=>{
  const score=new StepSequence()
  score.clock(120,2)
  const first=score.messages.bind(score)
  score.messages=()=>[
    ...first(),
    {seconds:.025,automation:true,bytes:[0xb0,74,35]},
    {seconds:.08,automation:true,bytes:[0xb0,74,73]},
    {seconds:.09,automation:true,bytes:[0xe0,20,83]},
    {seconds:.1,automation:true,bytes:[0xd0,98]},
  ]
  const port=midiPort()
  const queue=new MidiQueue(port,score,{origin:0,start:0,end:1},new Set([1]))
  for(let ms=0;ms<400;ms+=20) {
    port.advance(ms)
    queue.schedule(ms/1000,ms)
  }
  const changes=port.sent.filter(e=>e.bytes[1]===74)
  assert.deepEqual(changes.map(e=>[Math.round(e.at),e.bytes[2]]),[[25,35],[80,73],[275,35],[330,73]])
  queue.stop(400)
  assert.deepEqual(port.sent.slice(-2).map(e=>e.bytes),[[0xe0,0,64],[0xd0,0]])
  assert.equal(port.queued.length,0)
  const chase=midiPort()
  const next=new MidiQueue(chase,score,{origin:0,start:.15,end:1},new Set([1]))
  next.schedule(.15,0)
  assert.deepEqual(chase.sent.filter(e=>e.bytes[1]===74).map(e=>e.bytes[2]),[73])
  next.disarm(1,0)
  assert.deepEqual(chase.sent.slice(-2).map(e=>e.bytes),[[0xe0,0,64],[0xd0,0]])
  next.stop(0)
})

test('channel score pairs different gates without reordering simultaneous attacks',()=>{
  const s=new StepSequence()
  s.clock(137,4)
  s.setTrack(6,{channel:4})
  s.setStep(4,1,{note:64,gate:84,velocity:96})
  s.setStep(6,1,{note:48,gate:25,velocity:77})
  assert.deepEqual(s.score(4).notes.map(h=>[h.note,Math.round(h.length*100)]),[[64,84],[48,25]])
  s.editChain(4,{add:'pitch'})
  s.editChain(4,{set:{semitones:7}})
  assert.deepEqual(s.score(4).notes.map(h=>h.note),[71,55])
  assert.deepEqual(s.messages().filter(e=>e.bytes[0]===0x93).map(e=>e.bytes[1]),[71,55])
})

test('PX-24XXL keeps seventeen independent patterns per track and rotates every visible row together',()=>{
  const s=new StepSequence()
  s.clock(120,4)
  s.setStep(1,1,{velocity:64,note:63,time:3,delayMs:4})
  s.setStep(1,24,{velocity:88,gate:93})
  s.setStep(16,1,{velocity:41})
  const wire=notes(s), version=s.performanceVersion
  let plays=0, edits=0
  s.addEventListener('change',()=>plays++)
  s.addEventListener('pattern-edit',()=>edits++)
  for(let slot=0;slot<=16;slot++)if(slot!==1) {
    s.copyPattern(1,1,slot)
    s.setNotePattern(1,slot,{baseNote:36+slot,durationMs:25})
    s.rotatePattern(1,slot,1)
  }
  assert.equal(edits,48)
  assert.equal(s.performanceVersion,version)
  assert.equal(plays,0)
  assert.deepEqual(notes(s),wire)
  assert.equal(s.patternBank(1).other.length,16)
  const snapshot = s.notePattern(1,16)
  snapshot.steps[1].velocity=0
  s.launch(1,16)
  assert.equal(plays,1)
  assert.deepEqual(s.steps(1)[1],s.steps(1,1)[0])
  assert.equal(s.steps(1)[23].velocity,88)
  assert.deepEqual(notes(s).filter(e=>e.bytes[0]===144).map(e=>e.bytes),[[144,55,64]])
  assert.deepEqual(notes(s).filter(e=>e.bytes[0]===159),wire.filter(e=>e.bytes[0]===159))
  const copy=new StepSequence()
  copy.replaceFrom(s)
  s.rotatePattern(1,16,-1)
  assert.deepEqual(s.steps(1),s.steps(1,1))
  assert.equal(copy.steps(1)[1].velocity,64)
  assert.equal(copy.steps(1,0)[1].velocity,64)
  assert.equal(copy.playingSlot(16),1)
})

test('PX-24XXL combines per-step Bar and Shift, duration, note and track delay before channel processing',()=>{
  const s=new StepSequence()
  s.clock(120,4)
  s.setStep(1,1,{note:67,velocity:90,bar:2,shift:1,time:3,delayMs:12})
  s.setStep(1,2,{note:58,velocity:40,bar:3})
  s.setTrack(1,{channel:4,transpose:1})
  s.setTrackDelay(1,8)
  s.setNotePattern(1,1,{baseNote:48,durationMs:30})
  s.setStep(2,4,{velocity:83,gate:100})
  assert.equal(s.bars,6)
  assert.equal(s.seconds,3)
  const wire=notes(s)
  const ms=e=>Math.round(e.seconds*1000)
  assert.deepEqual(wire.filter(e=>e.bytes[0]===147).map(e=>[ms(e),e.bytes[1]]),
    [[133,47],[520,56],[1520,56],[1633,47],[2520,56]])
  assert.deepEqual(wire.filter(e=>e.bytes[0]===131).map(ms),[163,610,1610,1663,2610])
  assert.equal(new Set(wire.map(e=>e.voice)).size,11)
  assert.equal(s.score(4).length,24)
  assert.equal(s.score(4).notes.length,5)
  assert.deepEqual(wire.filter(e=>e.bytes[0]===129).map(ms),[500,1000,1500,2000,2500,3000])
  for(let pass=0;pass<12;pass++){
    assert.equal(s.barNumber(pass/2),1+pass%6)
    assert.equal(s.barTime(pass/2),0)
    assert.equal(s.patternTime(pass/2),pass%6/2)
  }
  s.launch(1,0)
  assert.equal(s.bars,1)
  assert.equal(notes(s).length,2)
  s.launch(1,1)
  assert.deepEqual(notes(s),wire)
})

test('PX-24XXL rejects impossible cycles and invalid slot edits without partial launches',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{velocity:70,bar:4})
  s.setStep(2,1,{velocity:80,bar:5},0)
  s.setStep(2,24,{velocity:82,bar:7})
  const saved=s.describe()
  for(const fn of [
    ()=>s.launch(2,0),()=>s.launch(2,-1),()=>s.launch(0,1),()=>s.launch(1,17),
    ()=>s.clock(130,24),()=>s.setStep(2,1,{velocity:90,bar:9}),()=>s.copyPattern(2,0,1),
    ()=>s.setTrackDelay(1,128),()=>s.setNotePattern(1,1,{steps:[]}),
    ()=>s.setNotePattern(1,3,{durationMs:10000}),()=>s.setNotePattern(1,3,{baseNote:-1}),
    ...[{time:0},{bar:0},{shift:17},{delayMs:500},{time:2.4},{extra:false}].map(p=>()=>s.setStep(1,2,p,16)),
  ]){
    assert.throws(fn)
    assert.deepEqual(s.describe(),saved)
  }
})

test('PX-24XXL inactive edits leave the MIDI queue intact, then launch releases only the changed pitch',()=>{
  const s=new StepSequence(), port=midiPort()
  s.clock(120,2)
  s.setStep(1,1,{velocity:95,gate:100,note:60})
  s.setStep(1,2,{velocity:70,gate:100,note:63})
  s.setStep(2,1,{velocity:88,gate:100,note:55})
  s.setTrack(2,{channel:1})
  const q=new MidiQueue(port,s,{origin:0,start:0,end:1},new Set([1]))
  const advance=ms=>{port.advance(ms);q.schedule(ms/1000,ms)}
  advance(0)
  advance(15)
  assert.ok(port.queued.length)
  const pending=structuredClone(port.queued)
  s.copyPattern(1,1,2)
  s.setStep(1,1,{note:64},2)
  s.setStep(1,2,{note:67},2)
  advance(20)
  assert.deepEqual(port.queued,pending)
  s.launch(1,2)
  advance(25)
  advance(125)
  port.advance(126)
  q.stop(126)
  assert.deepEqual(port.sent.filter(e=>e.bytes[0]===144).map(e=>[e.at,e.bytes[1]]),[[0,60],[0,55],[25,64],[125,67]])
  assert.deepEqual(port.sent.filter(e=>e.bytes[0]===128).map(e=>[e.at,e.bytes[1]]),[[25,60],[125,64],[125,55],[126,67]])
})

test('selecting a mixer channel edits its own source without touching playback or the other channel',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{note:42,velocity:97})
  s.editChain(2,{add:'pitch'})
  s.editChain(2,{set:{semitones:7}})
  const before=s.performanceVersion, first=s.messages()
  let count=0
  s.addEventListener('channel-select',()=>count++)
  s.selectChannel(2)
  s.selectChannel(2)
  assert.equal(count,1)
  assert.equal(s.editorSource,2)
  assert.deepEqual(s.messages(),first)
  assert.equal(s.performanceVersion,before)
  s.setStep(s.editorSource,1,{note:60,velocity:96})
  const attacks=()=>notes(s).filter(m=>m.bytes[0]>>4===9).map(m=>m.bytes)
  assert.deepEqual(attacks(),[[144,42,97],[145,67,96]])
  s.setChannel(2,{mute:true})
  assert.deepEqual(attacks(),[[144,42,97]])
  s.setChannel(2,{mute:false})
  s.selectChannel(1)
  assert.equal(s.steps(s.editorSource)[0].note,42)
  assert.throws(()=>s.selectChannel(17),RangeError)
  assert.equal(s.selectedChannel,1)
})

test('a saved source routed away from its original index cannot write notes to the wrong MIDI channel',()=>{
  const s=new StepSequence()
  s.setTrack(2,{channel:3})
  s.selectChannel(2)
  assert.equal(s.editorSource,undefined)
  s.setTrack(16,{channel:2})
  assert.equal(s.editorSource,16)
  s.setStep(s.editorSource,1,{velocity:80})
  assert.deepEqual(notes(s).map(m=>m.bytes[0]),[145,129])
})

test('a last-moment One Drop recall replaces the already queued downbeat exactly once', async () => {
  const bank = await build({
    stdin: { contents: "export * from '@waterfallmusic/sdk/generators/bank'", resolveDir: entry },
    bundle: true, write: false, platform: 'node', format: 'esm',
  })
  const { generators, generatorDefaults } = await import('data:text/javascript;base64,' + Buffer.from(bank.outputFiles[0].contents).toString('base64'))
  for (const length of [15, 16, 24]) {
    const score = new StepSequence(), port = midiPort()
    score.clock(120, length)
    const original = generatorDefaults(generators.onedrop)
    const choose = patch => score.setGenerator(1, { active: 'onedrop', patches: { onedrop: patch } })
    choose(original)
    const queue = new MidiQueue(port, score, { origin: 0, start: 0, end: Infinity }, new Set([1]))
    const lap = score.seconds * 1000
    const refill = ms => {
      port.advance(ms)
      score.advanceGenerators(ms / 1000)
      queue.schedule(ms / 1000, ms)
    }
    for (let ms = 0; ms < lap - 25; ms += 20) refill(ms)
    const downbeat = rows => rows.filter(e => Math.abs(e.at - lap) < .001 && e.bytes[0] === 144).map(e => e.bytes[1])
    assert.deepEqual(downbeat(port.queued), [50])
    const queued = { ...original, cue: 2, armed: length - .1, boundary: length }
    choose(queued)
    refill(lap - 12)
    assert.deepEqual(downbeat(port.queued), [47])
    assert.equal(score.generator(1).patches.onedrop.cue, 2)
    choose(original)
    refill(lap - 8)
    assert.deepEqual(downbeat(port.queued), [50])
    choose(queued)
    refill(lap - 4)
    refill(lap + 2)
    assert.deepEqual(downbeat(port.sent), [47])
    assert.equal(score.generator(1).patches.onedrop.cue, 0)
    queue.stop(lap + 2)
  }
})

test('edits before held notes in a rack do not reattack either unison', () => {
  const score = new StepSequence(), port = midiPort()
  score.editChain(1, { add: 'lightlog' })
  for (const track of [1, 2]) {
    score.setTrack(track, { channel: 1 })
    score.setStep(track, 3, { note: 62, velocity: 97, gate: 100 })
  }
  const queue = new MidiQueue(port, score, { origin: 0, start: 0, end: Infinity }, new Set([1]))
  queue.schedule(.26, 0)
  const attacks = () => port.sent.filter(e => e.bytes[0] === 144).length
  assert.equal(attacks(), 2)
  for (let i = 1; i <= 8; i++) {
    score.setStep(1, 1, { note: 60, velocity: i % 2 ? 80 : 0 })
    port.advance(i)
    queue.schedule(.26 + i / 1000, i)
    assert.equal(attacks(), 2)
  }
  queue.stop(10)
  assert.equal(port.sent.filter(e => e.bytes[0] === 128).length, 2)
})

test('Stop, disarm and device removal release sustain and leave strip volume alone', () => {
  for (const action of ['stop', 'disarm', 'remove']) {
    const score = new StepSequence(), port = midiPort()
    score.setStep(1, 1, { velocity: 100, gate: 100 })
    score.editChain(1, { add: 'tideglass' })
    score.editChain(1, { configure: 'tideglass', patch: { route1: 65, route2: 8, base: 0 } })
    const queue = new MidiQueue(port, score, { origin: 0, start: 0, end: Infinity }, new Set([1]))
    queue.schedule(0, 0)
    port.advance(36)
    const cc = n => port.sent.findLast(e => e.bytes[0] === 176 && e.bytes[1] === n)?.bytes[2]
    assert.ok(cc(64) > 0)
    // Output 2 asks for CC 7. The strip keeps it.
    assert.equal(cc(7), score.channel(1).volume, action)
    if (action === 'stop') queue.stop(36)
    if (action === 'disarm') queue.disarm(1, 36)
    if (action === 'remove') {
      score.editChain(1, { remove: 'tideglass' })
      queue.schedule(.036, 36)
    }
    port.advance(200)
    assert.equal(cc(64), 0, action)
    assert.equal(cc(7), score.channel(1).volume, action)
  }
})

// The song written out lap by lap, without the sequencer's own wrapping. A
// delayed note lands on whichever lap is running and stops at that lap's end.
function delayedAttacks(score, end) {
  const tick = 15 / score.tempo, attacks = []
  for (let lap = 0; lap * score.seconds < end; lap++)
    for (let bar = 0; bar < score.bars; bar++)
      for (let track = 1; track <= 2; track++)
        score.steps(track).slice(0, score.length).forEach((s, i) => {
          if (!s.velocity || (bar - (s.shift ?? 0)) % (s.bar ?? 1)) return
          const delay = (score.trackDelay(track) + (s.delayMs ?? 0)) / 1000
          const at = lap * score.seconds + (bar * score.length + i) * tick + delay
          if (at < end - 1e-9) attacks.push([Math.round(at * 1e4), s.note])
        })
  return attacks.sort((a, b) => a[0] - b[0] || a[1] - b[1])
}
function playOut(score, laps, step = 7) {
  const port = midiPort(), end = laps * score.seconds
  const queue = new MidiQueue(port, score, { origin: 0, start: 0, end }, new Set([1, 2]))
  for (let ms = 0; ms < end * 1000 + step; ms += step) {
    port.advance(ms)
    queue.schedule(ms / 1000, ms)
  }
  port.advance(end * 1000)
  return port.sent
}

test('a note delayed past the end of the cycle plays in the next lap and never in the first', () => {
  const score = new StepSequence()
  score.setStep(1, 16, { note: 60, velocity: 90, delayMs: 300 })
  assert.deepEqual(notes(score).map(e => Math.round(e.seconds * 1e4)), [1750, 2813])
  const laps = score.laps(() => notes(score).length)
  assert.deepEqual(laps, [0, 2])
  assert.deepEqual(score.laps(() => score.score(1).notes.length), [0, 1])
  assert.deepEqual(score.laps(() => 0, 5), [0])
  const attacks = playOut(score, 3).filter(e => e.bytes[0] === 144)
  assert.deepEqual(attacks.map(e => Math.round(e.at)), [2175, 4175])
  score.setStep(1, 16, { delayMs: 125 })
  assert.equal(notes(score)[0].seconds, 0, 'a delay of exactly one step lands on the downbeat')
  score.setStep(1, 16, { delayMs: 124 })
  assert.equal(score.laps(() => 0).length, 1)
})

test('MIDI output matches a written-out song for delays that cross one or many laps', () => {
  for (const [tempo, length, delays] of [
    [120, 16, [300, 0]], [300, 16, [0, 127]], [260, 1, [499, 127]], [300, 1, [499, 60]], [137, 5, [499, 127]], [300, 3, [250, 20]],
  ]) {
    const score = new StepSequence()
    score.clock(tempo, length)
    for (let step = 1; step <= length; step++) {
      score.setStep(1, step, { note: 48 + step, velocity: 80, gate: 100, delayMs: delays[0] })
      if (step % 2) score.setStep(2, step, { note: 80 + step, velocity: 70, time: 3, delayMs: 11 })
    }
    if (length > 1) score.setStep(1, length, { bar: 3, shift: 2 })
    score.setTrackDelay(1, delays[1])
    const laps = Math.max(4, score.laps(() => 0).length + 2)
    const sent = playOut(score, laps)
    const on = sent.filter(e => e.bytes[0] >> 4 === 9)
    const heard = on.map(e => [Math.round(e.at * 10), e.bytes[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const due = delayedAttacks(score, laps * score.seconds)
    assert.equal(heard.length, due.length, tempo + '/' + length)
    due.forEach(([at, note], i) => {
      assert.ok(Math.abs(heard[i][0] - at) <= 1, tempo + '/' + length + ' at ' + at + ' heard ' + heard[i][0])
      assert.equal(heard[i][1], note)
    })
    assert.equal(sent.filter(e => e.bytes[0] >> 4 === 8).length, on.length)
  }
})

test('edits, seeks and Stop never leave a carried note hanging', () => {
  let seed = 11
  const pick = n => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return (seed >>> 8) % n
  }
  for (let run = 0; run < 60; run++) {
    const score = new StepSequence(), port = midiPort()
    score.clock(120 + pick(181), 1 + pick(6))
    if (run % 3 === 0) score.editChain(1, { add: 'rockecho' })
    const clock = { origin: 0, start: pick(3) * .4, end: run % 2 ? Infinity : 2.2 }
    const queue = new MidiQueue(port, score, clock, new Set([1, 2]))
    let ms = clock.start * 1000
    const end = 2400
    while (ms < end) {
      if (!pick(4)) score.setStep(1 + pick(2), 1 + pick(6), { note: 50 + pick(12), velocity: pick(3) * 50, gate: 100, delayMs: pick(500) })
      if (!pick(20)) score.setTrackDelay(1, pick(128))
      port.advance(ms)
      queue.schedule(ms / 1000, ms)
      ms += 5 + pick(30)
    }
    port.advance(ms)
    queue.stop(ms)
    const held = new Map()
    for (const { bytes } of port.sent) {
      const key = (bytes[0] & 15) + '/' + bytes[1], type = bytes[0] >> 4
      if (type === 9) held.set(key, (held.get(key) ?? 0) + 1)
      if (type === 8) held.set(key, (held.get(key) ?? 0) - 1)
    }
    assert.ok([...held.values()].every(n => n === 0), 'run ' + run + ' ' + JSON.stringify([...held]))
  }
})

const listen = (source, stage = 'post', monitor = 'in', armed = false) => ({
  feed: { source, stage, monitor, armed },
})

test('track taps isolate one contributor before a shared channel combines and processes both', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setStep(1, 1, { note: 60, velocity: 80, gate: 100 })
  s.setTrack(2, { channel: 1, transpose: 2 })
  s.setStep(2, 2, { note: 60, velocity: 90, gate: 100 })
  s.setEffects(2, { gateScale: 50 })
  s.editChain(1, { add: 'pitch' })
  s.editChain(1, { set: { semitones: 7 } })
  const original = s.messages()
  assert.deepEqual(s.tap(2, 'pre'), [{ note: 62, velocity: 90, start: .125, end: .25 }])
  assert.deepEqual(s.tap(2, 'post'), [{ note: 62, velocity: 90, start: .125, end: .1875 }])
  assert.deepEqual(s.tap(1, 'channel').map(hit => hit.note), [67, 69])
  s.setTrack(3, { transpose: -12 })
  s.setRouting(3, listen(2))
  s.setRouting(4, listen(1, 'channel'))
  assert.deepEqual(s.tap(3, 'post'), [{ note: 50, velocity: 90, start: .125, end: .1875 }])
  assert.deepEqual(s.score(4).notes.map(hit => hit.note), [67, 69])
  const channelOne = e => (e.bytes[0] & 15) === 0
  assert.deepEqual(s.messages().filter(channelOne), original.filter(channelOne))
  s.setChannel(1, { mute: true })
  assert.deepEqual(s.tap(4, 'post'), [])
  assert.equal(s.tap(3, 'post').length, 1)
  s.setTrack(2, { mute: true })
  assert.deepEqual(s.tap(3, 'post'), [])
})

test('In, Auto and Off choose the input, the local pattern or silence without doubling', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 48, velocity: 80 })
  for (const local of [false, true]) for (const armed of [false, true]) {
    s.setStep(2, 1, { note: 72, velocity: local ? 90 : 0 })
    for (const monitor of ['in', 'auto', 'off']) {
      s.setRouting(2, listen(1, 'post', monitor, armed))
      const input = monitor === 'in' || (monitor === 'auto' && armed && !local)
      const received = notes(s).filter(e => e.bytes[0] === 0x91).map(e => e.bytes[1])
      assert.deepEqual(received, input ? [48] : local ? [72] : [], JSON.stringify({ monitor, armed, local }))
    }
  }
})

test('a rejected track or channel cycle leaves the entire running score intact', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 90 })
  s.setRouting(2, listen(1))
  s.setRouting(3, listen(2, 'channel'))
  const before = s.messages(), version = s.version
  const routes = channelNumbers.map(n => s.routing(n))
  routes[0] = listen(3, 'pre', 'off')
  assert.throws(() => s.setRouting(1, listen(1)), /cycle/i)
  assert.throws(() => s.replaceRouting(routes), /cycle/i)
  assert.throws(() => s.setTrack(3, { channel: 2 }), /cycle/i)
  assert.equal(s.version, version)
  assert.equal(s.track(3).channel, 3)
  assert.deepEqual(s.routing(1), {})
  assert.deepEqual(s.messages(), before)
})

test('armed input prints while monitoring is off and a take replaces playback without reapplying FX', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setStep(1, 2, { note: 48, velocity: 80, gate: 50 })
  s.setStep(2, 1, { note: 60, velocity: 90 })
  s.setTrack(2, { transpose: 12 })
  s.editChain(2, { add: 'pitch' })
  s.editChain(2, { set: { semitones: 7 } })
  s.setRouting(2, listen(1, 'post', 'off'))
  assert.throws(() => s.printTrack(2, 'input'))
  s.setRouting(2, listen(1, 'post', 'off', true))
  const original = s.messages()
  s.printTrack(2, 'input')
  assert.deepEqual(s.messages(), original)
  assert.deepEqual(s.routing(2).take, {
    length: 4, active: false, notes: [{ at: 1, length: .5, note: 48, velocity: 80 }],
  })
  s.activateTake(2, true)
  assert.deepEqual(s.tap(2, 'channel'), [{ start: .125, end: .1875, note: 55, velocity: 80 }])
  const edit = s.routing(2)
  edit.take.notes[0].note = 50
  assert.equal(s.routing(2).take.notes[0].note, 48)
  s.setRouting(2, edit)
  assert.equal(s.tap(2, 'channel')[0].note, 57)
  const copy = new StepSequence()
  copy.replaceFrom(s)
  assert.equal(s.canUndoRouting, true)
  s.undoRouting()
  assert.equal(s.tap(2, 'channel')[0].note, 55)
  assert.equal(copy.tap(2, 'channel')[0].note, 57)
  copy.clearTake(2)
  assert.deepEqual(copy.messages(), original)
})

test('printing a merged input preserves overlapping gates and rejects invalid take edits atomically', () => {
  const s = new StepSequence()
  s.clock(120, 1)
  s.setTrack(2, { channel: 1 })
  s.setStep(1, 1, { note: 48, velocity: 80, gate: 100 })
  s.setStep(2, 1, { note: 55, velocity: 80, gate: 25 })
  s.setRouting(3, listen(1, 'channel', 'off', true))
  s.printTrack(3, 'input')
  const original = s.routing(3)
  assert.deepEqual(original.take.notes.map(h => [h.note, h.length]), [[48, 1], [55, .25]])
  const edit = s.routing(3)
  for (const duration of [0, -1, 1.1, NaN, Infinity]) {
    edit.take.notes[1].length = duration
    assert.throws(() => s.setRouting(3, edit))
  }
  assert.deepEqual(s.routing(3), original)
  s.undoRouting()
  assert.deepEqual(s.routing(3), listen(1, 'channel', 'off', true))
})

test('a printed track keeps fractional gates and releases before a simultaneous retrigger', () => {
  const s = new StepSequence()
  s.clock(120, 3)
  for (const step of [1, 2]) s.setStep(1, step, { note: 60, velocity: 80, gate: 100 })
  s.setEffects(1, { offsetMs: 25 })
  const played = s.tap(1, 'post')
  s.printTrack(1)
  s.activateTake(1, true)
  assert.deepEqual(s.tap(1, 'post'), played)
  const wire = notes(s)
  assert.deepEqual(wire.map(e => e.bytes[0]), [144, 128, 144, 128])
  assert.equal(wire[1].seconds, wire[2].seconds)
  assert.equal(wire[1].voice, wire[0].voice)
  assert.equal(wire[3].voice, wire[2].voice)
})

test('muting one unison contributor keeps the surviving grouped voice and release', () => {
  const s = new StepSequence()
  s.setTrack(2, { channel: 1 })
  s.setStep(1, 1, { note: 60, velocity: 90, gate: 100 })
  s.setStep(2, 1, { note: 60, velocity: 90, gate: 50 })
  s.editChain(1, { add: 'glassfin' })
  const [a, b, firstOff, lastOff] = notes(s)
  assert.notEqual(a.voice, b.voice)
  assert.equal(firstOff.voice, b.voice)
  assert.equal(lastOff.voice, a.voice)
  s.setTrack(1, { mute: true })
  assert.deepEqual(notes(s), [b, firstOff])
})

test('moving a sounding track releases its old channel without retriggering its neighbour', () => {
  const score = new StepSequence(), port = midiPort()
  score.clock(60, 4)
  for (const track of [1, 2]) score.setStep(track, 1, { note: 60, velocity: 99, gate: 100 })
  const queue = new MidiQueue(port, score, { origin: 0, start: 0, end: 1 }, new Set([1, 2, 3]))
  const notes = () => port.sent.filter(e => e.bytes[0] >> 4 === 9 || e.bytes[0] >> 4 === 8).map(e => e.bytes)
  queue.schedule(0, 0)
  port.advance(65)
  score.setTrack(1, { channel: 3 })
  queue.schedule(.065, 65)
  assert.deepEqual(notes(), [[144, 60, 99], [145, 60, 99], [128, 60, 0], [146, 60, 99]])
  port.advance(120)
  queue.stop(120)
  assert.deepEqual(notes().slice(4), [[129, 60, 0], [130, 60, 0]])
  assert.equal(port.queued.length, 0)
})

test('parallel sends copy a single track after its effects and before each destination chain', () => {
  const score = new StepSequence()
  score.setTrack(2,{channel:1})
  score.setStep(1,1,{note:60,velocity:90})
  score.setStep(2,3,{note:60,velocity:90})
  score.setStep(2,4,{note:48,velocity:90})
  score.setEffects(2,{lowNote:50})
  score.editChain(1,{add:'pitch'})
  score.editChain(1,{set:{semitones:7}})
  const layers = [10]
  score.setLayers(2,layers)
  layers[0] = 12
  const attacks = s => s.messages().filter(e => e.bytes[0] >> 4 === 9)
    .map(e => [e.seconds, e.bytes[0] - 143, e.bytes[1]])
  assert.deepEqual(attacks(score),[[0,1,67],[.25,1,67],[.25,10,60]])
  const snapshot = new StepSequence()
  snapshot.replaceFrom(score)
  for (const invalid of [[1],[0],[17],[10,10],[1.5],null,'10'])
    assert.throws(()=>score.setLayers(2,invalid))
  assert.deepEqual(score.layerChannels(2),[10])
  score.setChannel(1,{mute:true})
  assert.equal(score.enabled(2),true)
  assert.deepEqual(attacks(score),[[.25,10,60]])
  score.setTrack(2,{mute:true})
  assert.deepEqual(attacks(score),[])
  score.setTrack(2,{mute:false,channel:10})
  assert.deepEqual(score.layerChannels(2),[])
  assert.deepEqual(attacks(score),[[.25,10,60]])
  assert.deepEqual(attacks(snapshot),[[0,1,67],[.25,1,67],[.25,10,60]])
})

test('removing one held layer keeps the primary and the other copy sounding', () => {
  const score = new StepSequence(), port = midiPort()
  score.clock(60,4)
  score.setStep(1,1,{note:69,velocity:99,gate:100})
  score.setLayers(1,[2,3])
  const queue = new MidiQueue(port,score,{origin:0,start:0,end:1},new Set([1,2,3]))
  const received = () => port.sent.filter(e=>[8,9].includes(e.bytes[0]>>4)).map(e=>e.bytes[0])
  queue.schedule(0,0)
  port.advance(40)
  score.setLayers(1,[3])
  queue.schedule(.04,40)
  assert.deepEqual(received(),[144,145,146,129])
  port.advance(60)
  score.setTrack(1,{channel:3})
  queue.schedule(.06,60)
  assert.deepEqual(received(),[144,145,146,129,128])
  queue.stop(60)
  assert.deepEqual(received(),[144,145,146,129,128,130])
})

test('a parallel send cannot close a channel feedback loop in either edit order', () => {
  const score = new StepSequence()
  score.setLayers(3, [2, 4])
  score.setRouting(1, listen(2, 'channel'))
  assert.throws(() => score.setRouting(3, listen(1)), /cycle/i)
  assert.deepEqual(score.routing(3), {})
  score.setLayers(3, [4])
  score.setRouting(3, listen(1))
  assert.throws(() => score.setLayers(3, [4, 2]), /cycle/i)
  assert.throws(() => score.setTrack(3, { channel: 2 }), /cycle/i)
  assert.deepEqual(score.layerChannels(3), [4])
  assert.equal(score.track(3).channel, 3)
  score.undoRouting()
  assert.deepEqual(score.routing(3), {})
})

test('a listener keeps its held unison voice through two subscriptions when a sibling is removed', () => {
  const s = new StepSequence()
  s.setTrack(2, { channel: 1 })
  s.setStep(1, 1, { note: 60, velocity: 90, gate: 100 })
  s.setStep(2, 1, { note: 60, velocity: 90, gate: 50 })
  s.setRouting(3, listen(1, 'channel'))
  s.setRouting(4, listen(3))
  const branch = () => notes(s).filter(e => (e.bytes[0] & 15) === 3)
  const [, b, firstOff] = branch()
  s.setTrack(1, { mute: true })
  assert.deepEqual(branch(), [b, firstOff])
})

test('stop, disarm and removal release only sustain pedals held by this queue', () => {
  for (const action of ['stop', 'disarm', 'remove']) {
    const s = new StepSequence(), port = midiPort()
    const messages = s.messages.bind(s)
    let pedal = true
    s.messages = () => [...messages(), ...(pedal ? [
      { seconds: 0, automation: true, bytes: [176, 64, 127] },
      { seconds: 0, automation: true, bytes: [177, 64, 0] },
    ] : [])]
    const queue = new MidiQueue(port, s, { origin: 0, start: 0, end: 1 }, new Set([1, 2]))
    queue.schedule(0, 0)
    port.sent.length = 0
    if (action === 'stop') queue.stop(0)
    if (action === 'disarm') queue.disarm(1, 0)
    if (action === 'remove') {
      pedal = false
      queue.invalidate()
      queue.schedule(0, 0)
    }
    assert.deepEqual(port.sent.map(e => e.bytes), [[176, 64, 0]], action)
  }
})

test('one pass prints all armed inputs atomically and an undo returns the whole group', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 90, note: 61 })
  s.setRouting(5, listen(1, 'pre', 'off', true))
  s.setRouting(7, listen(2, 'channel', 'off', true))
  const before = s.version
  assert.deepEqual(s.armedInputs, [5, 7])
  assert.throws(() => s.printArmedInputs(), /Track 7/)
  assert.equal(s.version, before)
  assert.ok(!s.routing(5).take)
  s.setStep(2, 3, { velocity: 72, note: 70 })
  const original = s.messages()
  s.printArmedInputs()
  assert.equal(s.routing(5).take.notes[0].note, 61)
  assert.equal(s.routing(7).take.notes[0].note, 70)
  assert.deepEqual(s.messages(), original)
  assert.throws(() => s.printArmedInputs(), /has a take/)
  s.undoRouting()
  assert.ok(!s.routing(5).take && !s.routing(7).take)
  assert.deepEqual(s.armedInputs, [5, 7])
})

test('undo of a primary move restores a deduplicated layer and preserves later mix edits', () => {
  const s = new StepSequence()
  s.setLayers(1, [2, 4])
  s.setTrack(1, { channel: 4 })
  assert.deepEqual(s.layerChannels(1), [2])
  s.setTrack(1, { mute: true })
  s.undoRouting()
  assert.equal(s.track(1).channel, 1)
  assert.deepEqual(s.layerChannels(1), [2, 4])
  assert.equal(s.track(1).mute, true)
  s.setLayers(1, [])
  s.undoRouting()
  assert.deepEqual(s.layerChannels(1), [2, 4])
})

// Resolve only public Studio exports even when the example hasn't installed Studio yet.
const studioExports = createRequire(resolve('src/package.json'))
const studioPlugin = {
  name: 'studio-exports',
  setup(builder) {
    builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studioExports.resolve(path) }))
  },
}

// One shared import keeps the custom element registry valid across the
// project and transport tests.
let publicStudio
async function loadStudio() {
  if (publicStudio) return publicStudio
  const {outputFiles}=await build({
    plugins:[studioPlugin],
    stdin:{contents:"export * from '@waterfallmusic/sdk/transport';export * from '@waterfallmusic/sdk/project';export * from '@waterfallmusic/sdk/devices/bank';export {createClipDeck} from '@waterfallmusic/sdk/clip-transport'",resolveDir:entry},
    bundle:true,write:false,platform:'node',format:'esm',logLevel:'error',loader:{'.css':'text','.svg':'text','.webp':'dataurl','.bin':'dataurl','.wgsl':'text'},
  })
  publicStudio=import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
  return publicStudio
}

test('a Music project refuses outside audio even on a deck that allowed it', async () => {
  const {MusicProject,createClipDeck} = await loadStudio()
  const deck = createClipDeck()
  const file = {arrayBuffer() { throw Error('The file must never be read') }}
  // Duet keeps its file import. A stub in place of the decoder shows the deck really tries to read.
  const before = globalThis.OfflineAudioContext
  globalThis.OfflineAudioContext = class { decodeAudioData() {} }
  try {
    await assert.rejects(deck.loadClip(0,file),/must never be read/)
    const project = new MusicProject(deck)
    try {
      for (const slot of [0,1]) await assert.rejects(project.clips.loadClip(slot,file),/internal recordings only/)
    } finally { project.close() }
    await assert.rejects(deck.loadClip(0,file),/internal recordings only/,'Closing the project must not allow files again')
  } finally { globalThis.OfflineAudioContext = before }
})

test('WaterfallMusic starts empty and MIDI instruments feed only the chosen audio strips', async () => {
  const {MusicProject} = await loadStudio()
  const project = new MusicProject()
  try {
    assert.equal(project.audio.haptics,undefined)
    assert.equal(project.receiver.channel,0)
    assert.equal(project.sampler.routing.channel,0)
    assert.deepEqual(project.routedStrips(),[])
    assert.equal(project.settings.audioMixWf33TapeB,-60)
    assert.equal(project.settings.audioMixWf2080TapeB,-60)
    project.sequence.setStep(3,1,{note:62,velocity:100})
    project.sequence.setRouting(3,{to:5})
    const downstream=()=>project.sequence.tap(5,'channel').map(hit=>hit.note)
    assert.deepEqual(downstream(),[62])
    project.receive('Wf33',3)
    assert.deepEqual(downstream(),[], 'Loading an instrument switches MIDI To to Audio To')
    project.sampler.route({channel:3})
    project.receive('Wf33',0)
    assert.deepEqual(downstream(),[], 'Removing only one instrument must leave the MIDI send parked')
    project.sampler.route({channel:0})
    assert.deepEqual(downstream(),[62])
    project.sequence.setRouting(3,{})
    project.tune({audioRoar:90})
    assert.equal(project.audioInputs().size,0)
    project.receive('Wf33',3)
    project.routeAudio(3,'Drone')
    assert.deepEqual([...project.audioInputs()],[['Drone',['MIDI 03 · WF-33']]])
    project.sequence.renameChannel(3,'Keys + lead · stage')
    assert.deepEqual(project.audioInputSources().get('Drone'),[
      {title:'MIDI 03 · Keys + lead · stage · WF-33',label:'WF-33',channel:3},
    ])
    project.sequence.renameChannel(3,'')
    project.sampler.route({channel:3})
    assert.equal(project.audioInputSources().get('Drone').length,2)
    assert.deepEqual(project.audioInputs().get('Drone'),['MIDI 03 · WF-33','MIDI 03 · Sampler'])
    project.routeAudio(3,'off')
    assert.equal(project.destination(3,'Wf33'),undefined)
    assert.deepEqual(project.routedStrips(),[])
    assert.equal(project.receiver.channel,3)
    assert.equal(project.sampler.routing.channel,3)
    project.undoInput()
    assert.equal(project.audioTo(3),'Drone')
    assert.equal(project.canUndoInput,false)
    project.listenTo('Birds','Drone','pre')
    assert.equal(project.canRouteStrip('Birds','Drone'),false)
    assert.equal(project.canRouteStrip('Drone','Birds'),false)
    assert.deepEqual(project.audioInputs().get('Birds'),['Audio 06 · Pre FX'])
    assert.throws(()=>project.routeStrip('Birds','Drone'),/cycle/)
    assert.throws(()=>project.listenTo('Drone','Birds'),/cycle/)
    project.undoSubmix()
    assert.deepEqual(project.stripFeeds,{})
    for (const [monitor,armed,active] of [
      ['off',true,false],['off',false,false],['auto',false,false],
      ['auto',true,true],['in',false,true],['in',true,true],
    ]) {
      project.listenTo('Birds','Drone','post',monitor,armed)
      assert.equal(!!project.activeStripFeeds().Birds,active)
      assert.throws(()=>project.routeStrip('Birds','Drone'),/cycle/)
      project.listenTo('Birds','Drone','mixer')
      assert.deepEqual(project.stripFeeds.Birds,{bus:'Drone',stage:'mixer',monitor,armed})
      assert.ok(Object.isFrozen(project.stripFeeds.Birds))
    }
    const stored=project.stripFeeds
    for(const bad of [{monitor:'other'},{armed:1},{midi:true},{stage:'channel'},{bus:'Birds'}]){
      assert.throws(()=>project.replaceSubmix({},false,project.sendModes,{Birds:{...stored.Birds,...bad}}))
      assert.deepEqual(project.stripFeeds,stored)
    }
    project.listenTo('Birds')
    project.routeStrip('Field','Birds')
    project.routeStrip('Birds','Drone')
    assert.equal(project.canRouteStrip('Drone','Field'),false)
    assert.equal(project.canRouteStrip('Field','Field'),false)
    assert.equal(project.canRouteStrip('Field','Drone'),true)
    assert.throws(()=>project.routeStrip('Drone','Field'),/cycle/)
    project.replaceSubmix({})
    project.routeAudio(3,'Birds')
    assert.deepEqual(project.routedStrips(),['Birds'])
    project.receive('Wf33',0)
    project.sampler.route({channel:0})
    assert.deepEqual(project.routedStrips(),[])
    project.sequence.editChain(3,{add:'glassfin'})
    assert.deepEqual(project.audioInputs().get('Birds'),['MIDI 03 · Glassfin'])
    project.sequence.editChain(3,{bypass:'glassfin',off:true})
    assert.deepEqual(project.routedStrips(),[])
    project.routeClip(0,'Drums')
    project.routeClip(0,'off')
    assert.equal(project.clipTo(0),'off')
    project.undoInput()
    assert.equal(project.clipTo(0),'Drums')
    assert.throws(()=>project.routeClip(1,'unknown'))
    assert.equal(project.audioInputs().size,0,'A recording output alone is not an input')
    const clipBuffer = project.clips.clipBuffer
    try {
      project.clips.clipBuffer = slot => slot === 0 ? {} : undefined
      assert.deepEqual(project.routedStrips(),['Drums'])
      project.routeClip(0,'off')
      assert.deepEqual(project.routedStrips(),[],'No Output must not appear as a receiver')
      project.undoInput()
      assert.deepEqual(project.audioInputs().get('Drums'),['Clip 1'])
    } finally {
      project.clips.clipBuffer = clipBuffer
    }
  } finally {
    project.close()
  }
})

test('channel names survive score replacement without changing routes, voices or the running clock', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 62, velocity: 90, gate: 80 })
  s.setLayers(1, [16])
  const playing = s.performanceVersion
  const before = s.messages()
  let updates = 0
  s.addEventListener('channel-name', () => updates++)
  s.renameChannel(1, '  Bass line  ')
  s.renameChannel(1, 'Bass line')
  s.renameChannel(16, 'Brass ♫')
  assert.equal(updates, 2)
  assert.equal(s.channelLabel(1), 'CH 01 · Bass line')
  assert.equal(s.channelLabel(2), 'CH 02')
  assert.equal(s.channelLabels()[15], 'CH 16 · Brass ♫')
  assert.equal(s.performanceVersion, playing)
  assert.deepEqual(s.messages(), before)
  for (const value of ['x'.repeat(33), 42, undefined, 'a\nb', 'a\tb']) {
    assert.throws(() => s.renameChannel(1, value))
  }
  for (const n of [0, 1.5, 17]) assert.throws(() => s.renameChannel(n, 'Wrong'))
  const copy = new StepSequence()
  copy.replaceFrom(s)
  s.renameChannel(1, '')
  assert.equal(copy.channelName(1), 'Bass line')
  assert.equal(s.channelLabel(1), 'CH 01')
  copy.setTrack(1, { channel: 3 })
  assert.equal(copy.channelName(1), 'Bass line')
  assert.equal(copy.channelName(3), '')
  assert.deepEqual(copy.layerChannels(1), [16])
  copy.replaceFrom(new StepSequence())
  assert.equal(copy.channelName(16), '')
})

test('MIDI To feeds post-device notes into the next channel before its FX and preserves note releases', () => {
  const s = new StepSequence()
  s.clock(120,4)
  s.setStep(1,1,{note:60,velocity:100,gate:50})
  s.setStep(2,2,{note:48,velocity:80,gate:100})
  for (const [channel,semitones] of [[1,7],[2,-12],[3,1]]) {
    s.editChain(channel,{add:'pitch'})
    s.editChain(channel,{set:{semitones}})
  }
  s.setRouting(1,{to:2})
  s.setRouting(2,{to:3})
  const keys = (n,stage='channel') => s.tap(n,stage).map(hit=>hit.note)
  assert.deepEqual(keys(2,'channel-pre'),[67,48])
  assert.deepEqual(keys(2),[55,36])
  assert.deepEqual(keys(3),[56,37])
  const delivered = s.messages().filter(e=>e.voice!==undefined && (e.bytes[0]&15)===2)
  assert.equal(delivered.length,4)
  assert.equal(new Set(delivered.map(e=>e.voice)).size,2)
  for(const on of delivered.filter(e=>e.bytes[0]===146))
    assert.ok(delivered.some(off=>off.bytes[0]===130 && off.voice===on.voice && off.seconds>on.seconds))
  s.setChannel(1,{mute:true})
  assert.deepEqual(keys(3),[37])
  s.setChannel(1,{mute:false})
  s.setRouting(1,{})
  assert.deepEqual(keys(3),[37])
  s.undoRouting()
  assert.deepEqual(keys(3),[56,37])
})

test('MIDI From follows the receiving channel and reads both sides of the source rack', () => {
  const s=new StepSequence()
  s.setStep(1,1,{note:60,velocity:99})
  s.setTrack(2,{channel:4})
  s.editChain(1,{add:'pitch'})
  s.editChain(1,{set:{semitones:5}})
  const tap = stage => s.setRouting(2,{feed:{source:1,stage,monitor:'in',armed:false,onStrip:true}})
  tap('channel-pre')
  assert.deepEqual(s.tap(2,'channel').map(hit=>hit.note),[60])
  assert.deepEqual(s.tap(4,'channel'),[])
  tap('channel')
  assert.deepEqual(s.tap(2,'channel').map(hit=>hit.note),[65])
  assert.deepEqual(s.tap(1,'channel').map(hit=>hit.note),[65])
  assert.throws(()=>s.setRouting(1,{feed:{source:2,stage:'channel-pre',monitor:'off',armed:false,onStrip:true}}), /cycle/)
  assert.deepEqual(s.routing(1),{})
})

test('reject cyclic, malformed and out-of-range channel outputs before publishing a routing change',()=>{
  const s=new StepSequence()
  for (let n=1;n<16;n++) s.setRouting(n,{to:n+1})
  s.setStep(1,1,{note:53,velocity:100})
  const initial=s.messages()
  assert.equal(s.tap(16,'channel')[0].note,53)
  for(const to of [16,1,15,0,17,-1,NaN,null,'2',3.5,undefined]){
    assert.throws(()=>s.setRouting(16,{to}))
    assert.deepEqual(s.routing(16),{})
  }
  assert.throws(()=>s.setRouting(1,{to:2,...listen(16,'channel','off')}),/cycle/)
  assert.deepEqual(s.messages(),initial)
})

test('all 240 MIDI channel pairs transmit once, preserve the source tap and reject a feedback edge',()=>{
  for (const from of channelNumbers) for (const to of channelNumbers) {
    if (from===to) continue
    const s=new StepSequence()
    s.setStep(from,1,{note:60+from,velocity:100})
    s.setRouting(from,{to})
    const original=s.tap(from,'channel')
    assert.equal(original.length,1)
    assert.deepEqual(s.tap(to,'channel-pre'),original)
    assert.throws(()=>s.setRouting(to,{to:from}),/cycle/)
    assert.deepEqual(s.tap(from,'channel'),original)
    s.setRouting(from,{})
    assert.deepEqual(s.tap(to,'channel-pre'),[])
  }
})

test('an armed copy records the chosen source, independently of direct sends and output mute',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{note:61,velocity:74})
  s.setStep(2,1,{note:72,velocity:94})
  s.setRouting(1,{to:3})
  s.setRouting(3,{feed:{source:2,stage:'channel',monitor:'off',armed:true,onStrip:true}})
  assert.deepEqual(s.tap(3,'channel').map(hit=>hit.note),[61])
  s.setChannel(3,{mute:true})
  s.printTrack(3,'input')
  assert.deepEqual(s.routing(3).take.notes.map(hit=>hit.note),[72])
  assert.deepEqual(s.tap(3,'channel'),[])
  s.setChannel(3,{mute:false})
  s.activateTake(3,true)
  assert.deepEqual(s.tap(3,'channel').map(hit=>hit.note).sort(),[61,72])
})

const stripInput=(source,monitor='in',stage='channel')=>({source,stage,monitor,armed:true,onStrip:true})
const deliveredKeys=(s,ch)=>s.messages().filter(e=>e.bytes[0]===143+ch).map(e=>e.bytes[1]).sort((a,b)=>a-b)

test('a soloed MIDI sender keeps only its routed notes through a submix and an instrument',()=>{
  const s=new StepSequence()
  for(const n of [1,2,3,4,5])s.setStep(n,1,{note:50+n,velocity:90})
  s.setRouting(1,{to:3})
  s.setRouting(2,{to:3})
  s.setRouting(3,{to:4})
  s.setRouting(5,{to:4})
  s.setInstrumentChannels(new Set([4]))
  s.editChain(3,{add:'pitch'})
  s.editChain(3,{set:{semitones:7}})
  s.setChannel(1,{solo:true})
  assert.deepEqual(deliveredKeys(s,4),[58])
  assert.deepEqual(deliveredKeys(s,2),[])
  assert.deepEqual(deliveredKeys(s,5),[])
  s.setChannel(2,{solo:true})
  assert.deepEqual(deliveredKeys(s,4),[58,59])
  s.setChannel(3,{mute:true})
  assert.deepEqual(deliveredKeys(s,4),[])
  s.setChannel(3,{mute:false})
  s.setInstrumentChannels(new Set([1,4]))
  assert.deepEqual(deliveredKeys(s,4),[59])
  s.setChannel(2,{solo:false})
  assert.deepEqual(deliveredKeys(s,4),[])
  s.setInstrumentChannels(new Set([4]))
  s.setChannel(1,{solo:false})
  s.setChannel(3,{solo:true})
  assert.deepEqual(deliveredKeys(s,4),[58,59,60])
  s.setChannel(3,{solo:false})
  s.setChannel(4,{solo:true})
  assert.deepEqual(deliveredKeys(s,4),[54,55,58,59,60])
  assert.deepEqual(deliveredKeys(s,1),[])
  s.setChannel(1,{mute:true})
  assert.deepEqual(deliveredKeys(s,4),[54,55,59,60])
})

test('a soloed instrument pulls its monitored Post FX source without unmuting its source output',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{note:56,velocity:90})
  s.editChain(1,{add:'pitch'})
  s.editChain(1,{set:{semitones:4}})
  s.setRouting(2,{feed:stripInput(1)})
  s.setInstrumentChannels(new Set([1,2]))
  s.setChannel(2,{solo:true})
  assert.deepEqual(deliveredKeys(s,2),[60])
  assert.deepEqual(deliveredKeys(s,1),[])
  s.setChannel(1,{mute:true})
  assert.deepEqual(deliveredKeys(s,2),[])
  s.setRouting(2,{feed:stripInput(1,'in','channel-pre')})
  assert.deepEqual(deliveredKeys(s,2),[56])
})

test('matching MIDI To and monitored Post FX From deliver one attack and release for each actual voice',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{note:62,velocity:90,gate:55})
  s.setStep(3,1,{note:62,velocity:88,gate:90})
  s.setRouting(1,{to:2})
  s.setRouting(3,{to:2})
  for(const monitor of ['in','auto','off']){
    s.setRouting(2,{feed:stripInput(1,monitor)})
    const wire=notes(s).filter(e=>(e.bytes[0]&15)===1)
    assert.deepEqual(deliveredKeys(s,2),[62,62])
    assert.equal(wire.length,4)
    assert.equal(new Set(wire.map(e=>e.voice)).size,2)
    for(const hit of wire.slice(0,2))assert.ok(wire.some(e=>e.voice===hit.voice && e.seconds>hit.seconds))
  }
  s.setRouting(2,{feed:stripInput(1)})
  s.setTrack(2,{transpose:3})
  assert.deepEqual(deliveredKeys(s,2),[62,65])
  s.setChannel(1,{solo:true})
  assert.deepEqual(deliveredKeys(s,2),[65])
  s.setChannel(1,{solo:false})
  s.setTrack(2,{transpose:0})
  s.editChain(1,{add:'pitch'})
  s.editChain(1,{set:{semitones:7}})
  s.setRouting(2,{feed:stripInput(1,'in','channel-pre')})
  assert.deepEqual(deliveredKeys(s,2),[62,62,69])
})

test('Monitor In temporarily overrides a printed take and runs live input through the track effects',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{note:60,velocity:95,gate:80})
  s.setRouting(2,{feed:stripInput(1,'off')})
  s.printTrack(2,'input')
  s.activateTake(2,true)
  const take=s.routing(2).take
  s.setTrack(2,{transpose:2})
  s.setEffects(2,{gateScale:50})
  s.setStep(1,1,{note:65})
  for(const monitor of ['off','in','auto','in','off']){
    s.setRouting(2,{...s.routing(2),feed:stripInput(1,monitor)})
    assert.deepEqual(deliveredKeys(s,2),monitor==='in'?[67]:[60])
    assert.equal(s.tap(2,'post')[0].end,monitor === 'in' ? .05 : .1)
    assert.deepEqual(s.routing(2).take,take)
  }
})

// Play the real transport on a hand-turned clock. Sources follow the Web Audio
// rules: read from the start offset, then repeat the span between the loop points.
async function studio(t){
  const sdk=await loadStudio()
  const rate=48000, timers=[], saved={window:globalThis.window,AudioBuffer:globalThis.AudioBuffer,clearInterval:globalThis.clearInterval}
  t.after(()=>Object.assign(globalThis,saved))
  globalThis.window={setTimeout:f=>timers.push(f),clearTimeout(){},setInterval:()=>0}
  globalThis.clearInterval=()=>{}
  globalThis.AudioBuffer=class{
    constructor({length,numberOfChannels}){
      this.length=length
      this.numberOfChannels=numberOfChannels
      this.sampleRate=rate
      this.duration=length/rate
      this.data=Array.from({length:numberOfChannels},()=>new Float32Array(length))
    }
    getChannelData(i){return this.data[i]}
  }
  const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}})
  const open=(edit,loop=true)=>{
    const context={currentTime:1,sources:[]}
    const node=()=>({context,gain:param(),pan:param(),connect:n=>n,disconnect(){}})
    Object.assign(context,{createGain:node,createStereoPanner:node,createBufferSource(){
      const source={...node(),end:Infinity,start(when,offset){Object.assign(source,{when,offset})},stop(at=context.currentTime){source.end=Math.min(source.end,at)}}
      context.sources.push(source)
      return source
    }})
    const project=new sdk.MusicProject()
    project.receive('Wf33',1)
    const strips=new Proxy({},{get:(all,id)=>all[id]??=node()})
    for(const id of ['Synth','Wf33','Grains','Field'])strips[id]
    project.instruments.patch(strips)
    const synth=project.receiver.render.bind(project.receiver)
    project.receiver.render=(...args)=>Object.assign(synth(...args),{synth:true})
    const audio={context,resume:async()=>{},input:id=>strips[id]}
    Object.defineProperty(project,'audio',{value:new Proxy(audio,{get:(a,key)=>key in a||key==='lost'?a[key]:()=>{}})})
    const transport=new sdk.MusicTransport(project)
    transport.loop=loop
    edit(project.sequence)
    return {
      project,transport,context,
      // The transport reports a failed start and never throws it.
      async play(){
        await transport.play()
        assert.equal(transport.error,'')
        assert.ok(transport.playing)
      },
      // Run the edit timer at a chosen moment of the song.
      at(seconds){context.currentTime=transport.start+seconds;for(const f of timers.splice(0))f()},
      hear(seconds,side=0){
        const out=new Float64Array(seconds*rate)
        for(const s of context.sources)if(!s.buffer.synth){
          const data=s.buffer.getChannelData(side), end=Math.min(data.length,s.loopEnd*rate)
          let i=Math.round(s.offset*rate)
          const stop=Math.min(out.length,Math.round((s.end-transport.start)*rate))
          for(let n=Math.round((s.when-transport.start)*rate);n<stop;n++){
            out[n]+=data[i++]
            if(i>=end)i-=end-s.loopStart*rate
          }
        }
        return out
      },
    }
  }
  return {sdk,open,rate}
}
const furthest=(a,b)=>a.reduce((most,v,i)=>Math.max(most,Math.abs(v-b[i])),0)
const loudest=a=>a.reduce((most,v)=>Math.max(most,Math.abs(v)),0)
// A carried tail changes the next pass. Compare the central 17 steps
// against the surrounding 10 ms, keeping the join out of its reference.
// Silence is smooth too, so both passes have to sound.
function smooth(a,i,label,pass=96000){
  for(const lap of [a.subarray(i-pass,i),a.subarray(i,i+pass)])assert.ok(loudest(lap)>.001,label+' has a silent pass')
  const near=maxStep(a,i-8,i+9)
  const normal=Math.max(maxStep(a,i-480,i-8),maxStep(a,i+9,i+481))
  assert.ok(near<=normal*1.01,label+' steps by '+near+' beside '+normal)
}

test('the first pass opens clean and every later pass carries the tail of the one before',async t=>{
  const {sdk,open,rate}=await studio(t)
  const ringing=[...sdk.deviceBank.values()].filter(d=>d.rings)
  assert.ok(ringing.length)
  const pass=2*rate
  // Only the last strikes differ between the two ways to play a first pass.
  // They are cut short when nothing follows.
  const early=1.5*rate
  for(const device of ringing){
    const {id}=device
    let most=0,edit,song
    for(const {name,patch} of device.presets){
      const label=id+' '+name
      const play=s=>{
        // The pad instrument listens only to its sixteen assigned notes.
        s.setStep(1,14,{note:id==='legowelt'?41:64,velocity:96,gate:100})
        s.setStep(1,16,{note:id==='legowelt'?51:57,velocity:112,gate:100})
        s.editChain(1,{add:id})
        s.editChain(1,{configure:id,patch:{...sdk.defaultsFor(device),...patch}})
      }
      const once=open(play,false)
      await once.play()
      assert.ok(once.context.sources.every(s=>!s.loopStart),label+' has one kind of pass without a loop')
      const loop=open(play)
      await loop.play()
      for(const side of [1,0]){
        const single=once.hear(2,side).subarray(0,early)
        const heard=loop.hear(6,side)
        const lap=n=>heard.subarray(n*pass,(n+1)*pass)
        assert.equal(furthest(lap(0).subarray(0,early),single),0,label+' opens clean')
        assert.equal(furthest(lap(1),lap(2)),0,label+' settles')
        for(const n of [1,2])smooth(heard,n*pass,label+' side '+side+' join '+n)
        const tail=furthest(lap(1).subarray(0,early),single)
        if(!side&&tail>most)[most,edit,song]=[tail,play,heard]
      }
    }
    assert.ok(most>.01,id+' rings on')

    const cued=open(edit)
    cued.transport.seek(1.25)
    await cued.play()
    assert.equal(furthest(cued.hear(4),song.subarray(1.25*rate)),0,id+' joins at the first downbeat after a seek')
    for(const seconds of [1.5,2,3.5]){
      const edited=open(edit)
      await edited.play()
      // An unrelated track changes, so the same sources play on.
      edited.project.sequence.setTrack(9,{transpose:1})
      edited.at(seconds)
      assert.equal(edited.context.sources.length,2)
      assert.equal(furthest(edited.hear(6),song),0,id+' survives an edit at '+seconds+' s')
    }
    // An edit of this channel starts both of its receivers anew, at the same place in the sound.
    const turn=s=>s.setChannel(1,{pan:90})
    const turned=open(s=>{edit(s);turn(s)})
    await turned.transport.play()
    const after=turned.hear(6)
    for(const seconds of [1.5,2,3.5]){
      const edited=open(edit)
      await edited.transport.play()
      turn(edited.project.sequence)
      edited.at(seconds)
      assert.equal(edited.context.sources.length,4)
      const from=(seconds+.1)*rate
      assert.equal(furthest(edited.hear(6).subarray(from),after.subarray(from)),0,id+' moves over at '+seconds+' s')
    }
  }
})

test('an effect that restarts on each pass leaves no step under a ringing note',async t=>{
  const {sdk,open,rate}=await studio(t)
  const id=[...sdk.deviceBank.values()].find(d=>d.rings).id
  const seen=[]
  sdk.deviceBank.set('lag',{id:'lag',title:'Lag',kind:'effect',dials:[],presets:[],render(_,{left,right}){
    seen.push(left.length)
    for(const a of [left,right]){let y=0;for(let i=0;i<a.length;i++)a[i]=y+=.02*(a[i]-y)}
  }})
  const {play,hear,context}=open(s=>{
    s.setStep(1,16,{note:57,velocity:112,gate:100})
    s.editChain(1,{add:id})
    s.editChain(1,{add:'lag'})
  })
  await play()
  // The independent WF-33 strip receives its own effect pass.
  assert.deepEqual(seen,[2*rate,2*rate,2*rate])
  const ringing=context.sources.find(s=>s.loopStart)
  for(const side of [0,1]){
    assert.ok(loudest(ringing.buffer.getChannelData(side))>.01,'The note sounds beside the WF-33')
    const song=hear(6,side)
    for(const n of [1,2])smooth(song,n*2*rate,'side '+side+' join '+n)
  }
})

// Without a loop the pass ends untouched, so it shows what the seam changed.
async function besideOnePass({open,rate},edit,label){
  const pass=2*rate
  const once=open(edit,false),loop=open(edit)
  await once.play()
  await loop.play()
  return [0,1].map(side=>{
    const single=once.hear(2,side),heard=loop.hear(6,side)
    for(const n of [1,2])checkSeam(heard,n*pass,single,label+' side '+side+' join '+n)
    const lap=heard.subarray(pass,2*pass)
    // A fade may only reduce the gain in the 8 ms on each side.
    assert.ok(lap.every((v,i)=>Math.abs(v)<=Math.abs(single[i])),label+' gets louder')
    assert.equal(furthest(lap.subarray(384,-384),single.subarray(384,-384)),0,label+' changes away from the seam')
    return {single,lap}
  })
}

test('an instrument that stops at the loop fades out instead of clicking into the repeat',async t=>{
  const desk=await studio(t)
  const loud=[]
  let faded=0
  for(const id of ['breakdeck','stonejar']){
    const device=desk.sdk.deviceBank.get(id)
    assert.ok(!device.rings)
    for(const {name,patch} of device.presets){
      const label=id+' '+name
      const sides=await besideOnePass(desk,s=>{
        s.setStep(1,1,{note:45,velocity:110,gate:100,time:16})
        s.editChain(1,{add:id})
        s.editChain(1,{configure:id,patch})
      },label)
      for(const {single,lap} of sides){
        if(Math.abs(single.at(-1))>.01){
          faded++
          assert.ok(Math.abs(lap.at(-1)-lap[0])<1e-4,label+' comes down to the first sample')
        }
        if(lap[0]!==single[0])loud.push(name)
        assert.equal(loudest(lap.subarray(0,240)),loudest(single.subarray(0,240)),label+' keeps its attack')
      }
    }
  }
  assert.ok(faded>4,'Held notes reach the loop')
  assert.deepEqual([...new Set(loud)],['Kiln dust'],'Only this one starts at full height')
})

// An effect that keeps the last 8 ms it heard and plays everything at half level.
function half(t,sdk,id='half'){
  const heard=[]
  sdk.deviceBank.set(id,{id,title:'Half',kind:'effect',dials:[],presets:[],render(_,{left,right}){
    heard.push(left.slice(-384))
    for(const a of [left,right])for(let i=0;i<a.length;i++)a[i]*=.5
  }})
  t.after(()=>sdk.deviceBank.delete(id))
  return heard
}

test('an effect hears a note to the end of the loop and fades it once',async t=>{
  const desk=await studio(t)
  const heard=half(t,desk.sdk)
  // A held tone that the loop cuts at its crest.
  desk.sdk.deviceBank.set('held',{id:'held',title:'Held',kind:'instrument',dials:[],presets:[],render(_,{left,right}){
    for(const a of [left,right])for(let i=0;i<a.length;i++)a[i]=.3*Math.sin(2*Math.PI*110.125*i/desk.rate)
  }})
  t.after(()=>desk.sdk.deviceBank.delete('held'))
  const sides=await besideOnePass({...desk,open(edit,loop){
    const player=desk.open(edit,loop)
    player.project.receive('Wf33',0)
    return player
  }},s=>{
    s.setStep(1,1,{note:45,velocity:110,gate:100,time:16})
    for(const add of ['held','half'])s.editChain(1,{add})
  },'Held tone')
  const [once,looped]=heard
  assert.equal(heard.length,2)
  assert.ok(Math.abs(once.at(-1))>.05,'The note is cut mid-wave')
  assert.deepEqual(looped,once)
  for(const {single,lap} of sides){
    assert.ok(Math.abs(single.at(-1))>.02)
    assert.ok(Math.abs(lap.at(-1)-lap[0])<1e-4)
  }
})

// The sampler plays two seconds on pad 1 at the original pitch.
function withPad(desk,wave){
  const buffer=new globalThis.AudioBuffer({length:2*desk.rate,numberOfChannels:2})
  Object.assign(buffer,{sampleRate:desk.rate,numberOfChannels:2})
  for(const data of buffer.data)for(let i=0;i<data.length;i++)data[i]=wave(i/desk.rate)
  return {...desk,open(...args){
    const player=desk.open(...args)
    player.project.receive('Wf33',0)
    player.project.sampler.loadBuffer(1,buffer)
    player.project.sampler.route({channel:1,keyPad:1})
    return player
  }}
}
const heldPad=edits=>s=>{
  s.setStep(1,1,{note:60,velocity:127,gate:100,time:16})
  for(const edit of edits)s.editChain(1,edit)
}
const padTone=(hz,phase=Math.PI/2)=>t=>.5*Math.sin(2*Math.PI*hz*t+phase)
const maxStep=(a,from,to)=>{
  let most=0
  for(let i=from;i<to;i++)most=Math.max(most,Math.abs(a[i]-a[i-1]))
  return most
}

// Measure both 8 ms fades against 10 ms at either end of the unmodified wave.
// Including the second step catches a jump shared across a couple of samples.
function checkSeam(heard,at,single,label){
  assert.ok(loudest(single)>.001,label+' is silent')
  const normal=Math.max(maxStep(single,1,480),maxStep(single,single.length-480,single.length))
  const peak=maxStep(heard,at-480,at+480)
  assert.ok(peak<=normal*4/3,label+' steps by '+peak+' beside '+normal)
}

for(const [route,edits] of [
  ['dry',[]],
  ['bypassed',[{add:'half'},{bypass:'half',off:true}]],
  ['beside an instrument',[{add:'silent'}]],
  ['through an effect',[{add:'half'}]],
])test('Sampler loop '+route+' keeps whole waves and joins a cut wave smoothly',async t=>{
  const desk=await studio(t)
  half(t,desk.sdk)
  desk.sdk.deviceBank.set('silent',{id:'silent',kind:'instrument',dials:[],presets:[],render(){}})
  t.after(()=>desk.sdk.deviceBank.delete('silent'))
  // 220 whole waves at 110 Hz. Also cut waves on either side of zero.
  for(const [pitch,phase] of [[110,Math.PI/2],[110,0],[110.2,Math.PI/2],[110.2,0],[110.2,-Math.PI/2],[110.09,Math.PI/2]]){
    const {open,rate}=withPad(desk,padTone(pitch,phase))
    const once=open(heldPad(edits),false),loop=open(heldPad(edits))
    await once.play()
    await loop.play()
    for(const side of [0,1]){
      const label=[route,pitch,phase,side].join(' ')
      const single=once.hear(2,side),heard=loop.hear(6,side)
      assert.ok(loudest(single)>.1,label+' plays')
      for(const n of [1,2])checkSeam(heard,n*2*rate,single,label)
      const lap=heard.subarray(2*rate,4*rate)
      assert.equal(furthest(lap,single)===0,pitch===110,label)
      assert.equal(furthest(lap.subarray(384,-384),single.subarray(384,-384)),0,label)
      assert.ok(lap.every((v,i)=>Math.abs(v)<=Math.abs(single[i])),label+' gets louder')
      for(const edge of [lap.subarray(-384,-192),lap.subarray(192,384)])
        assert.ok(loudest(edge)>.5*loudest(single),label+' loses its attack or release')
    }
  }
})

test('a Sampler attack with a silent tail stays intact',async t=>{
  const desk=await studio(t)
  half(t,desk.sdk)
  const drum=padTone(50)
  const {open}=withPad(desk,at=>at<1.5?drum(at)*Math.exp(-8*at):0)
  for(const edits of [[],[{add:'half'}]]){
    const once=open(heldPad(edits),false),loop=open(heldPad(edits))
    await once.play()
    await loop.play()
    const single=once.hear(2)
    assert.ok(single[0]>.1)
    assert.equal(furthest(loop.hear(4).subarray(single.length),single),0)
  }
})

for(const receiver of ['Sampler','WF-33'])test('Glassfin leaves the '+receiver+' reverse splice on its own bus unchanged',async t=>{
  const desk=await studio(t)
  const {open}=receiver==='Sampler'?withPad(desk,padTone(110+1/7,0)):desk
  const reverse={cellA:0,cellB:0,cellC:0,cellD:1,hold:4,window:4,direction:1,speed:100,
    capture:0,lookback:0,returnLevel:0,seam:0,grain:0,mix:100,laneAAmount:0,laneBAmount:0}
  const play=async before=>{
    const player=open(heldPad([...before,{add:'slipgate'},{configure:'slipgate',patch:{mix:0}},
      {add:'turnstile'},{configure:'turnstile',patch:reverse}]))
    player.project.sequence.setChannel(1,{volume:127})
    await player.play()
    // Only Glassfin starts with a separate opening pass.
    const parts=player.context.sources.filter(s=>!s.loopStart)
    assert.equal(parts.length,1)
    return parts[0].buffer.data
  }
  const plain=await play([]),beside=await play([{add:'glassfin'}])
  for(const side of [0,1]){
    // Step 13 reads the last samples of the original receiver signal.
    assert.ok(loudest(plain[side])>.01)
    if(receiver==='Sampler')assert.ok(plain[side][72000]>.48)
    assert.equal(beside[side][72000],plain[side][72000])
    assert.equal(furthest(beside[side],plain[side]),0)
  }
})

test('a soloed receiver prints its monitored source while the sender remains inaudible', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 58, velocity: 90 })
  s.setRouting(2, { feed: stripInput(1) })
  s.setChannel(2, { solo: true })
  assert.deepEqual(deliveredKeys(s, 2), [58])
  assert.deepEqual(deliveredKeys(s, 1), [])
  s.printTrack(2, 'input')
  assert.deepEqual(s.routing(2).take.notes.map(hit => hit.note), [58])
})

test('a track feed and direct send share one voice until routed to different channels', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 58, velocity: 90 })
  s.setRouting(2, { feed: { source: 1, stage: 'channel', monitor: 'in', armed: true } })
  s.setRouting(1, { to: 2 })
  assert.deepEqual(deliveredKeys(s, 2), [58])
  s.setTrack(2, { channel: 3 })
  assert.deepEqual(deliveredKeys(s, 2), [58])
  assert.deepEqual(deliveredKeys(s, 3), [58])
})

test('a delayed PX note survives two sends, a matching Post FX input and receiver solo', () => {
  const s = new StepSequence()
  s.clock(300, 1)
  s.setTrackDelay(1, 127)
  s.setStep(1, 1, { note: 86, velocity: 98, delayMs: 499 })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { to: 4, feed: stripInput(1) })
  s.setChannel(4, { solo: true })
  // 626 ms delay spans twelve 50 ms loops. A partial render must not
  // disturb the repeating pattern heard after the first delayed hit.
  assert.deepEqual(s.laps(() => deliveredKeys(s, 4)), [...Array(12).fill([]), [86]])
  assert.deepEqual(deliveredKeys(s, 4), [86])
  assert.deepEqual(s.laps(() => deliveredKeys(s, 4), 4, 4), [[]])
  assert.deepEqual(deliveredKeys(s, 4), [86])
})

test('three full-length tracks retain every note through a send and a tap across sixteen bars', () => {
  const s = new StepSequence()
  s.clock(120, 24)
  s.setStep(4, 1, { bar: 16, velocity: 84 })
  for (const track of [1, 2, 3]) {
    s.setTrack(track, { channel: 1 })
    for (let j = 1; j <= 24; j++) s.setStep(track, j, { note: 40 + j, velocity: 95 })
  }
  s.setRouting(1, { to: 6 })
  s.setRouting(5, { feed: stripInput(1) })
  for (const channel of [1, 5, 6]) {
    assert.equal(deliveredKeys(s, channel).length, 1152)
    assert.equal(s.tap(channel, 'channel').at(-1).start, 47.875)
    assert.equal(s.droppedNotes(channel), 0)
  }
  const wire = notes(s)
  const voices = kind => wire.filter(e => e.bytes[0] >> 4 === kind).map(e => e.voice)
  const attacks = new Set(voices(9))
  assert.equal(attacks.size, wire.length / 2)
  assert.deepEqual(new Set(voices(8)), attacks)
})

test('PX playheads follow soloed sends and monitored inputs without playing the through bus track', () => {
  const s = new StepSequence()
  s.setRouting(1, {to: 2})
  s.setRouting(2, {to: 3})
  s.setChannel(3, {solo: true})
  const enabled = () => channelNumbers.filter(n => s.enabled(n))
  assert.deepEqual(enabled(), [1, 2, 3])
  s.setChannel(2, {mute: true})
  assert.deepEqual(enabled(), [3])
  s.setChannel(2, {mute: false})
  s.setInstrumentChannels(new Set([2, 3]))
  assert.deepEqual(enabled(), [3])
  s.setRouting(3, {feed: stripInput(2)})
  assert.deepEqual(enabled(), [1, 2, 3])
  s.setRouting(3, {feed: stripInput(2, 'off')})
  assert.deepEqual(enabled(), [3])
  s.setInstrumentChannels(new Set([3]))
  s.setChannel(3, {solo: false})
  s.setChannel(1, {solo: true})
  assert.deepEqual(enabled(), [1])
})

test('Abyssal curves survive channel recall without changing the clock or sending MIDI', () => {
  const song = new StepSequence()
  song.clock(117, 24)
  song.setStep(2, 4, {note: 61, velocity: 85, gate: 75})
  const original = song.messages()
  const neighbor = song.chain(2)
  song.editChain(4, {add: 'abyssal'})
  const configure = patch => song.editChain(4, {configure: 'abyssal', patch})
  // A new one plays on for four bars. This is about a song of one.
  configure({repeats: 0, lane: 27, len27: 9, g27_0: 81, g27_15: 13, tapeRoute: 3})
  const chain = song.chain(4)
  const clone = new StepSequence()
  clone.replaceFrom(song)
  assert.deepEqual(clone.chain(4), chain)
  assert.deepEqual(clone.chain(2), neighbor)
  assert.deepEqual(clone.messages(), original)
  assert.deepEqual([clone.tempo, clone.length], [117, 24])
  for (const invalid of [{len27: 65}, {g27_16: 88}, {g27_0: -1}, {bankA: 8}, {mode: 0.5}]) {
    assert.throws(() => configure(invalid), RangeError)
    assert.deepEqual(song.chain(4), chain)
  }
  configure({len27: 0, v27: 10})
  assert.equal(song.chain(4).patches.abyssal.g27_15, 13)
  assert.deepEqual(clone.chain(4), chain)
})
