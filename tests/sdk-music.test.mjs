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
  const wireFiles = Object.keys(result.metafile.inputs)
  assert.ok(wireFiles.every(path => path === '<stdin>' || /^examples\/mixer\/waterfallmusic\/(?:sequence|midi-effects|(?:generators|devices)\/[a-z0-9-]+)\.ts$/.test(path)),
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

async function sampleModules() {
  const lib = await build({
    stdin: {
      contents: "export * from '@waterfallmusic/sdk/legowelt';export * from '@waterfallmusic/sdk/library'",
      resolveDir: entry,
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    metafile: true,
  })
  assert.equal(
    Object.keys(lib.metafile.inputs).length,
    3,
    'Reading a bank should not pull in Studio, the UI or a player',
  )
  return import('data:text/javascript;base64,' + Buffer.from(lib.outputFiles[0].contents).toString('base64'))
}

test('the six Legowelt banks identify 80 individual sounds from 19 packs without audio or local paths', async () => {
  const { legoweltBanks, SampleLibrary } = await sampleModules()
  const library = new SampleLibrary(legoweltBanks)
  assert.deepEqual(
    library.describe().map(b => b.total),
    [16, 16, 12, 12, 12, 12],
  )
  assert.ok(library.describe().every(b => b.linked === 0))
  const all = library.banks.flatMap(b => b.sounds)
  assert.equal(new Set(all.map(s => s.pack)).size, 19)
  assert.equal(new Set(all.map(s => s.sha256)).size, 80)
  assert.equal(all.filter(s => s.credit === 'Legowelt and Elektrovolt' && s.pack === 'jv2080').length, 2)
  assert.doesNotMatch(JSON.stringify(library.banks), /\.wav|file:|data:|[/\\]/i)
  for (const bank of library.banks.slice(0, 2)) {
    assert.deepEqual(
      bank.sounds.filter(s => s.choke).map(s => s.role),
      ['Closed hat', 'Open hat'],
    )
    assert.deepEqual(
      library.sounds(bank.id).map(s => s.slot),
      channelNumbers,
    )
  }
  assert.ok(library.sounds('bass').every(s => s.root === 36))
  assert.ok(library.sounds('leads-keys').some(s => s.root === 72))
  assert.throws(() => library.sample('bass', 1), /Link/)
  assert.throws(() => library.sample('bass', 13), RangeError)
  assert.throws(() => library.sounds('other'), RangeError)
  assert.throws(() => (library.banks[0].sounds[0].root = 40), TypeError)
})

test('a local library rejects unusable mappings before requesting a decoder', async () => {
  const { legoweltBanks, SampleLibrary } = await sampleModules()
  const first = legoweltBanks[0]
  for (const wrong of [
    { id: 'pas/th' },
    { name: '' },
    { sounds: [] },
    { sounds: [...first.sounds, ...first.sounds] },
  ])
    assert.throws(() => new SampleLibrary([{ ...first, ...wrong }]), RangeError)
  assert.throws(() => new SampleLibrary([first, first]), RangeError)
  for (const wrong of [
    { role: '' },
    { bytes: 1e9 },
    { root: 128 },
    { root: 1.2 },
    { cents: 2500 },
    { sha256: 'bad' },
  ])
    assert.throws(() => new SampleLibrary([{ ...first, sounds: [{ ...first.sounds[0], ...wrong }] }]), RangeError)
  const library = new SampleLibrary([first])
  const other = {
    size: 1,
    arrayBuffer() {
      throw Error('Must not read unrelated files')
    },
  }
  const different = new Blob([new Uint8Array(first.sounds[0].bytes)])
  assert.deepEqual(await library.link([other, different]), { added: 0, linked: 0 })
  const signal = AbortSignal.abort()
  await assert.rejects(library.link([different], signal), { name: 'AbortError' })
  const earlier = library.link([different])
  library.clear()
  await assert.rejects(earlier, { name: 'AbortError' })
  assert.equal(library.describe()[0].linked, 0)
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
