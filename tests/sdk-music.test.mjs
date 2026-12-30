import { createRequire } from 'node:module'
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
  for(const key of ['studio','transport','project','controllers','sequence','receiver','ui','desktop','clips','appearance'])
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

test('Stop, disarm and device removal release sustain and restore strip volume', () => {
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
    assert.notEqual(cc(7), 100)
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

// Play the real transport on a hand-turned clock. Sources follow the Web Audio
// rules: read from the start offset, then repeat the span between the loop points.
async function studio(t){
  const studioPackage = createRequire(resolve('src/package.json'))
  const {outputFiles}=await build({
    plugins:[{name:'studio-exports',setup(builder) {
      builder.onResolve({filter:/^@waterfallsim\/studio\//},({path})=>({path:studioPackage.resolve(path)}))
    }}],
    stdin:{contents:"export * from '@waterfallmusic/sdk/transport';export * from '@waterfallmusic/sdk/project';export * from '@waterfallmusic/sdk/devices/bank'",resolveDir:entry},
    bundle:true,write:false,platform:'node',format:'esm',logLevel:'error',loader:{'.css':'text','.svg':'text','.wgsl':'text','.webp':'dataurl','.bin':'dataurl'},
  })
  const sdk=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
  const rate=48000, timers=[], saved={window:globalThis.window,AudioBuffer:globalThis.AudioBuffer,clearInterval:globalThis.clearInterval}
  t.after(()=>Object.assign(globalThis,saved))
  globalThis.window={setTimeout:f=>timers.push(f),setInterval:()=>0}
  globalThis.clearInterval=()=>{}
  globalThis.AudioBuffer=class{
    constructor({length,numberOfChannels}){
      this.length=length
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
      // Run the edit timer at a chosen moment of the song.
      at(seconds){context.currentTime=transport.start+seconds;for(const f of timers.splice(0))f()},
      hear(seconds){
        const out=new Float64Array(seconds*rate)
        for(const s of context.sources)if(!s.buffer.synth){
          const data=s.buffer.getChannelData(0), end=Math.min(data.length,s.loopEnd*rate)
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
// The step into sample i is no larger than the ones on either side of it.
function smooth(a,i,label){
  const step=n=>Math.abs(a[n]-a[n-1])
  let most=0
  for(let n=i-480;n<=i+480;n++)if(n!==i)most=Math.max(most,step(n))
  assert.ok(step(i)<=most*1.01,label+' steps by '+step(i)+' beside '+most)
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
        s.setStep(1,14,{note:64,velocity:96,gate:100})
        s.setStep(1,16,{note:57,velocity:112,gate:100})
        s.editChain(1,{add:id})
        s.editChain(1,{configure:id,patch:{...sdk.defaultsFor(device),...patch}})
      }
      const once=open(play,false)
      await once.transport.play()
      assert.ok(once.context.sources.every(s=>!s.loopStart),label+' has one kind of pass without a loop')
      const single=once.hear(2).subarray(0,early)
      const loop=open(play)
      await loop.transport.play()
      const heard=loop.hear(6)
      const lap=n=>heard.subarray(n*pass,(n+1)*pass)
      assert.equal(furthest(lap(0).subarray(0,early),single),0,label+' opens clean')
      assert.equal(furthest(lap(1),lap(2)),0,label+' settles')
      for(const n of [1,2])smooth(heard,n*pass,label+' join '+n)
      const tail=furthest(lap(1).subarray(0,early),single)
      if(tail>most)[most,edit,song]=[tail,play,heard]
    }
    assert.ok(most>.01,id+' rings on')

    const cued=open(edit)
    cued.transport.seek(1.25)
    await cued.transport.play()
    assert.equal(furthest(cued.hear(4),song.subarray(1.25*rate)),0,id+' joins at the first downbeat after a seek')
    for(const seconds of [1.5,2,3.5]){
      const edited=open(edit)
      await edited.transport.play()
      // An unrelated track changes, so the sound must carry on as it was.
      edited.project.sequence.setTrack(9,{transpose:1})
      edited.at(seconds)
      assert.equal(edited.context.sources.length,4)
      assert.equal(furthest(edited.hear(6),song),0,id+' survives an edit at '+seconds+' s')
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
  const {transport,hear}=open(s=>{
    s.setStep(1,16,{note:57,velocity:112,gate:100})
    s.editChain(1,{add:id})
    s.editChain(1,{add:'lag'})
  })
  await transport.play()
  // The independent WF-33 strip receives its own effect pass.
  assert.deepEqual(seen,[2*rate,2*rate,2*rate])
  const song=hear(6)
  for(const n of [1,2])smooth(song,n*2*rate,'join '+n)
})

async function padDesk() {
  // Give each recording a different impulse. No local files or browser are needed.
  const stub = `
    class AudioBuffer {
      constructor({length,sampleRate,numberOfChannels}) {
        Object.assign(this,{length,sampleRate,numberOfChannels})
        this.data = Array.from({length:numberOfChannels},()=>new Float32Array(length))
      }
      getChannelData(side) {return this.data[side]}
    }
    const document = {getElementById(id) {
      if (id !== 'legowelt-pads') return null
      return {textContent:JSON.stringify(Array.from({length:48},(_,i)=>[
        btoa(String.fromCharCode(0,i+1,0,i+1)),
        btoa(String.fromCharCode(0,48-i,0,48-i)),
      ]))}
    }}
  `
  const {outputFiles} = await build({
    stdin: {resolveDir:entry,contents:`
      export * from '@waterfallmusic/sdk/devices/legowelt-pads'
      export * from '@waterfallmusic/sdk/devices/pad-input'
      export * from '@waterfallmusic/sdk/devices/pad-voice'
      export * from '@waterfallmusic/sdk/sequence'
      export * from '@waterfallmusic/sdk/devices/audio'
    `},
    bundle:true,write:false,platform:'node',format:'esm',banner:{js:stub},
  })
  return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
}

test('Legowelt presets replace all sixteen fixed notes on just the owning mixer strip',async()=>{
  const {StepSequence,pads,renderDevices}=await padDesk()
  assert.deepEqual(pads.presets.map(p=>p.name),['Ruby Dub','Miami Laser','FM Arcade'])
  assert.deepEqual(pads.dials.map(d=>d.key),['preset'])
  const sequence=new StepSequence()
  sequence.clock(120,1)
  const desk={sequence,receiver:{tuning:440},sampler:{instrumentSources:()=>[]}}
  const render=()=>renderDevices(desk,desk,[])
  const note=(channel,pitch)=>sequence.setStep(channel,1,{note:pitch,velocity:127,gate:70})
  const add=n=>{
    sequence.editChain(n,{add:pads.id})
    sequence.setChannel(n,{volume:127})
  }
  const preset=(n,i)=>sequence.editChain(n,{configure:pads.id,patch:{preset:i}})
  const sample=(strip,side=0)=>render().find(p=>p.channel===strip)?.buffer.getChannelData(side)[0]??0
  add(4)
  note(5,36)
  assert.equal(sample(4),0)
  add(5)
  preset(5,2)
  for(let program=0;program<3;program++){
    preset(4,program)
    for(let pad=0;pad<16;pad++){
      note(4,36+pad)
      const slot=program*16+pad
      assert.equal(sample(4),(slot+1)/128)
      assert.equal(sample(4,1),(48-slot)/128)
    }
    assert.equal(sample(5),33/128)
  }
  for(const pitch of [35,52]) {note(4,pitch);assert.equal(sample(4),0)}
  sequence.editChain(4,{add:'pitch'})
  sequence.editChain(4,{set:{semitones:-1}})
  assert.equal(sample(4),48/128)
  sequence.editChain(4,{bypass:pads.id,off:true})
  assert.equal(sample(4),0)
  sequence.setChannel(5,{mute:true})
  assert.equal(sample(5),0)
  assert.throws(()=>preset(4,3),RangeError)
  assert.throws(()=>sequence.editChain(4,{configure:pads.id,patch:{channel:1}}),RangeError)
})

test('Legowelt hats choke on the next attack and preserve other simultaneous voices',async()=>{
  const {pads}=await padDesk()
  const frame={left:new Float32Array(4),right:new Float32Array(4),rate:48000,tempo:120,
    notes:[{note:41,at:0,velocity:127},{note:36,at:0,velocity:127},{note:40,at:1/6000,velocity:127}]}
  pads.render({preset:0},frame)
  assert.deepEqual([...frame.left],[7/128,6/128,5/128,0])
})

test('pad input follows the strip without a selected editor, port request or transport start',async()=>{
  const {StepSequence,connectPads,pads}=await padDesk()
  const sequence=new StepSequence()
  const project=Object.assign(new EventTarget(),{sequence,destination:()=> 'Synth'})
  sequence.addEventListener('change',()=>project.dispatchEvent(new Event('change')))
  const voices=[]
  const node=()=>({connect:next=>next,disconnect(){}})
  const output={
    context:{
      createGain:()=>({...node(),gain:{}}),
      createStereoPanner:()=>({...node(),pan:{}}),
      createBufferSource:()=>({...node(),start(){voices.push(this)},stop(){this.stopped=true}}),
    },
  }
  project.audio={input:()=>output}
  const transport=Object.assign(new EventTarget(),{project,playing:true})
  let input
  const controls={monitor(fn){input=fn;return ()=>{input=null}}}
  const life=new AbortController()
  connectPads(new EventTarget(),controls,transport,life.signal)
  const send=(ch,note,level=1)=>input({source:'midi:1:'+ch+':note'+note,level},1)
  sequence.editChain(4,{add:pads.id})
  send(1,36);send(4,52);send(4,36,0)
  assert.equal(voices.length,0)
  send(4,36)
  sequence.editChain(4,{remove:pads.id})
  assert.ok(voices[0].stopped)
  sequence.editChain(7,{add:pads.id})
  send(4,36);send(7,36)
  assert.equal(voices.length,2)
  sequence.editChain(7,{configure:pads.id,patch:{preset:1}})
  assert.ok(voices[1].stopped)
  send(7,36)
  assert.notEqual(voices[2].buffer,voices[1].buffer)
  life.abort()
  assert.equal(input,null)
  assert.ok(voices[2].stopped)
})

test('each pad retains independent playback settings on its strip without changing the source',async()=>{
  const {StepSequence,pads,padSettings,padSound,plain}=await padDesk()
  const desk=new StepSequence()
  for (const ch of [4,5]) desk.editChain(ch,{add:pads.id})
  const current=ch=>desk.chain(ch).patches.legowelt
  const edit=patch=>desk.editChain(4,{configure:pads.id,patch})
  const original=padSound(0,36)
  edit({'p0.play':2,'p0.loopStart':27,'p0.chop':8,'p0.cut1':7.25,'p0.curve':32})
  edit({preset:2})
  edit({'p32.reverse':1,'p32.chop':4})
  edit({preset:0})
  const kick=padSettings(current(4),0)
  assert.deepEqual([kick.play,kick.loopStart,kick.chop,kick.cut1,kick.curve,kick.reverse],[2,27,8,7.25,32,0])
  assert.equal(padSettings(current(4),32).reverse,1)
  assert.equal(plain(padSettings(current(4),1)),true)
  assert.equal(plain(padSettings(current(5),0)),true)
  assert.equal(padSound(0,36),original)
  for(const key of ['p0.assetHi','p1.file','p0.note','p48.reverse','p9.channel','p0.cut16'])
    assert.throws(()=>edit({[key]:1}),RangeError)
  assert.throws(()=>edit({'p1.chop':17}),RangeError)
})

test('chop finds attacks inside the trim and varies only on accepted strikes',async()=>{
  const {padSettings,cuts,detectCuts,response,strike}=await padDesk()
  const audio=new Float32Array(12800)
  for(const n of [0,3200,6400,9600]) audio.fill(1,n,n+120)
  const p={...padSettings({},0),chop:4}
  assert.deepEqual(detectCuts(audio,p),{cut1:25,cut2:50,cut3:75})
  assert.deepEqual(detectCuts(audio,{...p,start:25,end:75,chop:2}),{cut1:50})
  assert.deepEqual(cuts({...p,cut1:99,cut2:14}),[0,97,98,99,100])
  assert.equal(strike({...p,slice:3},54,7).voice.start,50)
  assert.deepEqual([0,1,2,3,4].map(t=>strike({...p,pick:1},41,t).slice),[0,1,2,3,0])
  assert.deepEqual([1,33,66,127].map(v=>strike({...p,pick:2},v,0).slice),[0,1,2,3])
  const random={...p,pick:3,drift:200,jitter:12}
  const roll=t=>strike(random,85,t)
  const a=Array.from({length:16},(_,i)=>roll(i))
  assert.deepEqual(a,a.map((_,i)=>roll(i)))
  assert.ok(new Set(a.map(hit=>hit.slice)).size>1)
  assert.ok(a.every(hit=>hit.voice.start>=hit.slice*25&&hit.voice.start<hit.voice.end))
  assert.equal(response({...p,sensitivity:30},29),0)
  assert.ok(response({...p,curve:50},60)>60)
  assert.ok(response({...p,curve:-50},60)<60)
})

test('one-shot, gate and loop use the same reader and respond independently to release and modulation',async()=>{
  const {PadVoice,padSettings}=await padDesk()
  const audio=[Float32Array.from({length:2048},(_,i)=>0.45*Math.sin(i/9))]
  const start=patch=>new PadVoice(48000,{audio,patch:{...padSettings({},0),release:4,...patch},
    note:36,velocity:108,turn:0,tempo:120,root:440})
  function read(v,n) {
    const left=new Float32Array(n)
    v.render(left,new Float32Array(n))
    assert.ok(left.every(Number.isFinite))
    return left
  }
  const looping=start({play:2,pingPong:1})
  assert.ok(read(looping,8192).slice(-128).some(x=>x!==0))
  looping.message({type:'up'})
  assert.ok(read(looping,512).slice(-128).every(x=>x===0))
  assert.equal(looping.active,false)
  for(const play of [0,1]){
    const v=start({play})
    read(v,128)
    v.message({type:'up'})
    read(v,512)
    assert.equal(v.active,play===0)
  }
  const settings={bits:6,holdFrames:11,crush:100}
  const split=start(settings)
  const whole=read(start(settings),1024)
  assert.deepEqual([...read(split,128),...read(split,896)],[...whole])
  assert.notDeepEqual(whole,read(start({...settings,bitVelocity:6}),1024))
  assert.ok(whole.every((x,i)=>i%11===0 || x===whole[i-1]))
  const dry=read(start({}),1024)
  for(const edit of [settings,{accent:-500},{reverse:1},{filter:1,cutoff:400},{pitchEnv:1},{fm:1},
    {route1Source:1,route1Target:1,route1Depth:72},{chop:4,slice:2}]) {
    const wet=read(start(edit),1024)
    assert.ok(wet.some(x=>x!==0)&&wet.some((x,i)=>Math.abs(x-dry[i])>0.005),JSON.stringify(edit))
  }
})

test('edited pads keep release and expression while the audio processor loads and cancel removed hits',async()=>{
  const {StepSequence,connectPads,pads}=await padDesk()
  const sequence=new StepSequence()
  let ready, input
  let calls=0
  const prepared=new Promise(resolve=>{ready=resolve})
  const voices=[]
  const wire=()=>({connect:n=>n,disconnect(){}})
  const context={
    createGain:()=>({...wire(),gain:{}}),createStereoPanner:()=>({...wire(),pan:{}}),
    audioWorklet:{addModule:()=>{calls++;return prepared}},
  }
  const project=Object.assign(new EventTarget(),{sequence,destination:()=> 'Synth',
    audio:{input:()=>({context})},receiver:{tuning:440}})
  sequence.addEventListener('change',()=>project.dispatchEvent(new Event('change')))
  const transport=Object.assign(new EventTarget(),{project,playing:true})
  const life=new AbortController()
  const previous=globalThis.AudioWorkletNode
  globalThis.AudioWorkletNode=class {
    constructor(ctx,name,{processorOptions}) {
      assert.equal(ctx,context)
      assert.equal(name,'legowelt-strike')
      this.opts=processorOptions
      voices.push(this)
    }
    messages=[]
    port={postMessage:m=>this.messages.push(m),close(){}}
    connect(){}
    disconnect(){}
  }
  try {
    connectPads(new EventTarget(),{monitor(fn){input=fn;return ()=>{input=null}}},transport,life.signal)
    const send=(ch,action,level)=>input({source:'midi:1:'+ch+':'+action,level},1)
    for(const ch of [4,5]){
      sequence.editChain(ch,{add:pads.id})
      sequence.editChain(ch,{configure:pads.id,patch:{'p0.play':2,'p0.sensitivity':20,'p0.pick':1,'p0.chop':3}})
      send(ch,'note36',0.05)
      send(ch,'note36',0.8)
    }
    send(4,'cc1',0.5)
    send(4,'poly36',0.75)
    send(4,'note36',0)
    sequence.editChain(5,{remove:pads.id})
    assert.equal(voices.length,0)
    ready()
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(calls,1)
    assert.equal(voices.length,1)
    assert.equal(voices[0].opts.turn,0)
    assert.equal(voices[0].opts.patch.play,2)
    assert.ok(voices[0].messages.some(m=>m.type==='expression'&&m.pressure===0.75&&m.wheel===50))
    assert.ok(voices[0].messages.some(m=>m.type==='up'))
    input(undefined,1)
    assert.equal(voices[0].messages.at(-1).type,'stop')
  }finally{
    life.abort()
    if(previous)globalThis.AudioWorkletNode=previous
    else delete globalThis.AudioWorkletNode
  }
})

test('one incoming note plays every assigned pad and chokes only its own group',async()=>{
  const {StepSequence,pads,padNote,padsFor}=await padDesk()
  const desk=new StepSequence()
  desk.editChain(4,{add:pads.id})
  const edit=patch=>desk.editChain(4,{configure:pads.id,patch})
  const settings=()=>desk.chain(4).patches.legowelt
  const sample=note=>{
    const frame={left:new Float32Array(8),right:new Float32Array(8),root:440,rate:48000,tempo:120,
      notes:[{note,at:0,velocity:127,length:1}]}
    pads.render(settings(),frame)
    return [frame.left[0],frame.right[0]]
  }
  assert.equal(padNote(settings(),0),36)
  edit({note0:60,note1:60})
  assert.deepEqual(padsFor(settings(),60),[0,1])
  assert.deepEqual(sample(60),[3/128,95/128])
  assert.deepEqual(sample(36),[0,0])
  edit({'p0.group':3,'p1.group':3})
  assert.deepEqual(sample(60),[2/128,47/128])
  edit({preset:2})
  assert.deepEqual(sample(60),[67/128,31/128])
  edit({note0:0,note1:127})
  assert.deepEqual(sample(0),[33/128,16/128])
  assert.deepEqual(sample(127),[34/128,15/128])
  for(const patch of [{note0:-1},{note1:128},{note15:2.4},{note16:2}])assert.throws(()=>edit(patch),RangeError)
})

test('pad transpose changes playback speed while Preserve and Fit beats keep independent duration',async()=>{
  const {PadVoice,padSettings}=await padDesk()
  const audio=[Float32Array.from({length:12000},(_,i)=>Math.sin(i/40)*0.4)]
  function duration(warp,transpose){
    const patch={...padSettings({},0),warp,transpose,warpBeats:1,warpAnchor:35,warpTarget:63}
    const voice=new PadVoice(48000,{audio,patch,note:36,velocity:127,turn:0,tempo:120,root:440})
    const l=new Float32Array(64),r=new Float32Array(64)
    let age=0,peak=0
    while(voice.active&&age<60000){
      voice.render(l,r)
      age+=64
      for(const value of l)peak=Math.max(peak,Math.abs(value))
    }
    assert.ok(peak>0&&Number.isFinite(peak))
    return age
  }
  for(const [mode,tune,expected] of [[0,12,6000],[0,-12,24000],[1,12,12000],[2,12,24000],[3,12,12000]])
    assert.ok(Math.abs(duration(mode,tune)-expected)<=64,mode+' / '+tune)
})
