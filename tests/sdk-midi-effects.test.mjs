import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Import the package like a non-browser consumer. The processor must not need
// custom elements, Web Audio, controllers, workers or any workstation startup.
const result = await build({
  stdin: {
    contents: "export * from '@waterfallmusic/sdk/midi-effects'; export { StepSequence } from '@waterfallmusic/sdk/sequence'; export * from '@waterfallmusic/sdk/devices/bank'; export * from '@waterfallmusic/sdk/devices/types'",
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const {
  StepSequence, deviceBank, inputNotes, noteLimit, processDevice, defaultsFor, patchFor, startFor, applyMidiEffects, curveVelocity, defaultMidiEffects, editMidiEffects,
} = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

const hit = Object.freeze({ note: 60, velocity: 64, start: 0.125, end: 0.25 })
const neutral = Object.freeze(defaultMidiEffects())
const apply = (patch, note = hit, duration = 1) => applyMidiEffects(editMidiEffects(neutral, patch), note, duration)
const wire = sequence => sequence.messages().filter(event => event.voice !== undefined)
const setup = sequence => sequence.messages().filter(event => event.voice === undefined)
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} differs from ${expected}`)
}

test('neutral and bypassed racks preserve wire values, including fractional times', () => {
  const note = { ...hit, start: 15 / 137, end: (1 + 0.87) * (15 / 137) }
  assert.deepEqual(apply({}, note), note)
  assert.deepEqual(apply({
    bypass: true, lowNote: 90, highNote: 91, curve: 70, offsetMs: 80, gateScale: 40,
  }, note), note)
  const sequence = new StepSequence()
  sequence.clock(137, 3)
  sequence.setStep(1, 2, { note: 60, velocity: 64, gate: 87 })
  const before = sequence.messages()
  const [on, off] = wire(sequence)
  assert.equal(on.seconds, note.start)
  assert.equal(off.seconds, note.end)
  sequence.setEffects(1, { bypass: true, offsetMs: 75, highNote: 40 })
  assert.deepEqual(sequence.messages(), before)
  sequence.setEffects(1, { bypass: false })
  assert.deepEqual(wire(sequence), [])
  sequence.setEffects(1, defaultMidiEffects())
  assert.deepEqual(sequence.messages(), before)
})

test('velocity curves are monotonic with fixed endpoints and never turn a strike into a release', () => {
  for (let curve = -100; curve <= 100; curve++) {
    let last = 0
    assert.equal(curveVelocity(0, curve), 0)
    for (let n = 1; n <= 127; n++) {
      const value = curveVelocity(n, curve)
      assert.ok(Number.isInteger(value) && value >= Math.max(1, last) && value <= 127)
      if (!curve) assert.equal(value, n)
      else assert.ok(curve > 0 ? value >= n : value <= n)
      last = value
    }
    assert.equal(last, 127)
  }
  assert.equal(curveVelocity(64, 100), 90)
  assert.equal(curveVelocity(64, -100), 32)
  assert.equal(apply({ curve: 100 }, { ...hit, velocity: 0 }), undefined)
})

test('inclusive pitch limits, gate scaling and signed offsets respect both loop edges', () => {
  assert.deepEqual(apply({lowNote: 60, highNote: 60}), hit)
  assert.equal(apply({lowNote: 61}), undefined)
  assert.equal(apply({highNote: 59}), undefined)
  const attack = apply({offsetMs: -100, gateScale: 200}, {...hit,start: 0.02, end: 0.07})
  assert.equal(attack.start, 0)
  near(attack.end, 0.1)
  const cut = apply({offsetMs: 100, gateScale: 200}, hit, 0.25)
  near(cut.start, 0.225)
  assert.equal(cut.end, 0.25)
  assert.equal(apply({offsetMs: 100}, {...hit,start: 0.95,end: 1}), undefined)
  const short = apply({offsetMs: -20, gateScale: 10})
  near(short.start, 0.105)
  near(short.end, 0.1175)
})

test('a timing shift preserves release-before-retrigger order on adjacent steps', () => {
  const s = new StepSequence()
  s.clock(137, 3)
  s.setStep(1,1,{velocity:64,gate:100})
  s.setStep(1,2,{velocity:64,gate:100})
  s.setEffects(1,{offsetMs:37})
  const [first,release,next] = wire(s)
  assert.equal(release.voice,first.voice)
  assert.equal(release.seconds,next.seconds)
  assert.equal(release.bytes[0],0x80)
  assert.equal(next.bytes[0],0x90)
})

test('an instrument that can play by itself does so when it is added, and older songs keep theirs', () => {
  // Other devices start with newer settings too. These also start without notes.
  const starters = [...deviceBank.values()].filter(
    d => d.start && d.continuous?.(startFor(d)) && !d.continuous(defaultsFor(d)))
  assert.deepEqual(starters.map(d => d.id).sort(), ['brackish', 'cirrusbay', 'driftbank'])
  // The app hands every instrument its sixteen built-in sounds.
  const tone = Float32Array.from({ length: 12000 }, (_, i) => Math.sin(i / 9) * 0.5)
  const sources = Array.from({ length: 16 }, (_, i) => ({ id: 'sound' + i, rate: 12000, left: tone, right: tone }))
  const peak = (d, patch, notes = []) => {
    const left = new Float32Array(24000), right = new Float32Array(24000)
    d.render(patch, { rate: 12000, root: 440, length: 16, tempo: 120, channel: 1, notes, controls: [], sources, left, right })
    return { peak: Math.max(...left.map(Math.abs)), left }
  }
  for (const d of starters) {
    const sequence = new StepSequence()
    sequence.editChain(1, { add: d.id })
    const added = sequence.chain(1).patches[d.id]
    assert.deepEqual(added, startFor(d), d.id)
    assert.ok(d.continuous(added), d.id)
    assert.deepEqual(added, patchFor(d, d.presets[0].patch), d.id + ' starts on its first program')
    assert.ok(peak(d, added).peak > 0.01, d.id + ' sounds without notes')
    assert.equal(peak(d, defaultsFor(d)).peak, 0, d.id + ' in an older song still waits for notes')
  }
  // Keys steer the pitch of a drone and do not restart it.
  const cirrus = deviceBank.get('cirrusbay')
  const alone = peak(cirrus, startFor(cirrus)).left
  const steered = peak(cirrus, startFor(cirrus), [{ at: 8, length: 2, note: 72, velocity: 100 }]).left
  assert.deepEqual(steered.slice(0, 11000), alone.slice(0, 11000))
  assert.notDeepEqual(steered.slice(13000), alone.slice(13000))
  assert.ok(steered.slice(20000).some(v => Math.abs(v) > 0.01))
  for (const d of deviceBank.values()) if (!d.start) assert.deepEqual(startFor(d), defaultsFor(d), d.id)
})

test('invalid edits fail atomically, including patches sent while bypassed', () => {
  const sequence = new StepSequence()
  const before = sequence.describe()
  let events = 0
  sequence.addEventListener('change', () => events++)
  for (const patch of [
    {lowNote:-1}, {highNote:128}, {lowNote:55, highNote:54}, {curve:-101}, {curve:100.5},
    {offsetMs:Infinity}, {offsetMs:-101}, {gateScale:9}, {gateScale:201}, {gateScale:NaN},
    {bypass:1}, {bypass:true, curve:110}, {lowNote:undefined}, {channel:1}, {volume:9},
  ]) {
    assert.throws(() => sequence.setEffects(1, patch))
  }
  for (const track of [0, 16.5, 17]) {
    assert.throws(() => sequence.effects(track))
    assert.throws(() => sequence.setEffects(track, { curve: 5 }))
  }
  assert.throws(() => editMidiEffects(neutral, []))
  assert.throws(() => editMidiEffects(neutral, null))
  assert.throws(() => apply({}, {...hit,start:NaN}))
  assert.throws(() => apply({}, {...hit,end:hit.start}))
  assert.throws(() => apply({}, {...hit,velocity:128}))
  assert.throws(() => apply({}, hit, 0))
  assert.equal(events, 0)
  assert.deepEqual(sequence.describe(), before)
})

test('racks operate after track scale and transpose but before tracks share a channel', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setTrack(1, { channel: 16, transpose: 2, velocityScale: 50 })
  s.setStep(1,1,{note:58,velocity:127,gate:100})
  s.setStep(16,1,{note:60,velocity:64,gate:100})
  const canonical = setup(s)
  const authored = s.steps(1)
  s.setEffects(1,{ lowNote:60,highNote:60,curve:100,gateScale:200,offsetMs:25 })
  const [a,b,aOff,bOff] = wire(s)
  assert.deepEqual(a.bytes,[0x9f,60,64])
  assert.deepEqual(b.bytes,[0x9f,60,90])
  assert.equal(a.voice,aOff.voice)
  assert.equal(b.voice,bOff.voice)
  assert.notEqual(a.voice,b.voice)
  assert.deepEqual(aOff.bytes,[0x8f,60,0])
  assert.deepEqual(bOff.bytes,[0x8f,60,0])
  near(a.seconds,0)
  near(b.seconds,0.025)
  near(aOff.seconds,0.125)
  near(bOff.seconds,0.275)
  assert.deepEqual(s.steps(1),authored)
  assert.deepEqual(setup(s),canonical)
  s.setEffects(1,{lowNote:61,highNote:61})
  assert.deepEqual(wire(s),[a,aOff])
  s.setTrack(16,{mute:true})
  assert.deepEqual(wire(s),[])
})

test('each transformed attack has one release, even with retriggers, early offsets and truncated final hits', () => {
  const s = new StepSequence()
  s.clock(300, 24)
  for (let n = 1; n <= 16; n++) {
    s.setTrack(n,{channel:1})
    s.setEffects(n,{offsetMs:n%2 ? -100 : 100, gateScale:n%3 ? 200 : 10})
    for (let step=1; step<=24; step++) s.setStep(n,step,{velocity:1,gate:100})
  }
  const pending = new Map()
  let previous = 0, attacks = 0
  for (const {seconds,bytes,voice} of wire(s)) {
    assert.ok(seconds >= previous && seconds <= s.seconds)
    previous = seconds
    if (bytes[0] === 0x90) {
      assert.ok(!pending.has(voice))
      pending.set(voice,seconds)
      attacks++
    } else {
      assert.deepEqual(bytes,[0x80,60,0])
      assert.ok(pending.get(voice) < seconds)
      pending.delete(voice)
    }
  }
  assert.equal(pending.size,0)
  assert.equal(attacks,8 * (24 + 22))
})

test('replacing the score takes an independent copy of each rack and publishes it once', () => {
  const source = new StepSequence()
  const target = new StepSequence()
  const patch = {curve:40,offsetMs:-30}
  source.setEffects(16,patch)
  patch.curve = 20
  const read = source.effects(16)
  read.curve = -10
  assert.equal(source.effects(16).curve,40)
  const changes = []
  target.addEventListener('change', () => changes.push(target.effects(16)))
  target.replaceFrom(source)
  source.setEffects(16,{offsetMs:0})
  assert.deepEqual(changes,[{...neutral,curve:40,offsetMs:-30}])
  assert.deepEqual(target.effects(16),changes[0])
  assert.deepEqual(target.effects(1),neutral)
})

test('MIDI channels process in order after track edits while paired releases and source steps survive', () => {
  const s=new StepSequence()
  s.setTrack(2,{channel:1,transpose:-1})
  s.setStep(1,1,{note:60,velocity:64})
  s.setStep(2,1,{note:61,velocity:110})
  s.setStep(3,1,{note:60,velocity:17})
  const raw=s.messages()
  const original=s.steps(2)
  s.editChain(1,{add:'pitch'})
  s.editChain(1,{add:'range'})
  s.editChain(1,{set:{semitones:12,lowNote:70,highNote:75}})
  const paired=wire(s).filter(e=>(e.bytes[0]&15)===0)
  assert.deepEqual(paired.map(e=>e.bytes[1]),[72,72,72,72])
  for(const attack of paired.slice(0,2))assert.ok(paired.some(e=>e.voice===attack.voice&&e.bytes[0]===128))
  assert.deepEqual(s.messages('input'),raw)
  s.editChain(1,{move:'range',to:0})
  assert.equal(wire(s).length,2)
  assert.deepEqual(wire(s).map(e=>e.bytes[1]),[60,60])
  s.editChain(1,{bypass:'range',off:true})
  assert.equal(wire(s).length,6)
  s.editChain(1,{remove:'pitch'})
  assert.deepEqual(s.messages(),raw)
  s.editChain(1,{add:'pitch'})
  assert.equal(wire(s)[0].bytes[1],72)
  s.setChannel(1,{mute:true})
  assert.equal(wire(s).length,2)
  assert.equal(s.messages('input').filter(e=>e.bytes[0]===144).length,2)
  assert.deepEqual(s.steps(2),original)
})

test('MIDI chain validation is atomic and settings are isolated across replacement',()=>{
  const s=new StepSequence()
  s.setStep(1,1,{velocity:32,gate:80})
  for(const add of ['velocity','length','timing'])s.editChain(1,{add})
  s.editChain(1,{set:{curve:100,gateScale:50,offsetMs:10}})
  const [hit,end]=wire(s)
  assert.ok(hit.bytes[2]>32)
  near(hit.seconds,.01)
  near(end.seconds-hit.seconds,15/s.tempo*.4)
  const copy=new StepSequence()
  copy.replaceFrom(s)
  const before=copy.describe()
  const invalid=[{add:'timing'},{add:'bogus'},{move:'length',to:9},{move:'pitch',to:1},{set:{curve:101}},{set:{lowNote:120,highNote:66}},{set:{semitones:-49}},{bypass:'pitch',off:true},{remove:'pitch'}]
  for(const edit of invalid)assert.throws(()=>copy.editChain(1,edit))
  copy.chain(1).order.pop()
  s.editChain(1,{remove:'length'})
  assert.deepEqual(copy.describe(),before)
  assert.notDeepEqual(copy.messages(),s.messages())
})

test('every device plays through the last bar of a sixteen-bar cycle',()=>{
  const build=id=>{
    const s=new StepSequence()
    for(let track=1;track<=3;track++){
      s.setTrack(track,{channel:1})
      for(let step=1;step<=16;step++)s.setStep(track,step,{note:40+track*7+step%5,velocity:90})
    }
    s.setStep(1,1,{bar:16})
    s.editChain(1,{add:id})
    return s
  }
  // The first bar has one extra input. A carrying echo gains its
  // late taps only on the repeat. Pin each actual bar in both passes.
  const repeat=values=>Array.from({length:16},(_,i)=>values[i%values.length])
  const after=(first,rest)=>[first,...Array(15).fill(rest)]
  const incoming=after(48,47)
  const expected={
    cellarium:[repeat([35,34])],
    orbitloom:[repeat([16,15,17,16]),repeat([16,15,17,16])],
    orbitrain:[repeat([23,24,24,25]),repeat([23,24,24,25])],
    rockecho:[after(90,159),after(165,159)],
    foamcurve:[incoming], ribbonbend:[incoming], windsock:[incoming,incoming], tideglass:[incoming,incoming],
  }
  for(const [id,d] of deviceBank){
    const s=build(id)
    const passes=s.laps(()=>wire(s))
    if(expected[id])assert.equal(passes.length,expected[id].length,id)
    for(const [lap,messages] of passes.entries()){
      const bars=Array(16).fill(0)
      const on=messages.filter(e=>e.bytes[0]===144),off=messages.filter(e=>e.bytes[0]===128)
      for(const e of on)bars[Math.floor(e.seconds/2+1e-9)]++
      if(expected[id])assert.deepEqual(bars,expected[id][lap],id+' lap '+lap)
      else if(!d.process)assert.deepEqual(bars,incoming,id)
      else if(id==='rainweir')assert.ok(bars.every(n=>n>=11),id)
      else {
        // Only the input to bar one differs. Check it and the rest
        // of the first run as well as each subsequent run.
        const run=d.cycle?.(startFor(d))??1
        assert.ok(bars.every(n=>n>0),id+' '+bars)
        for(let i=1;i+run<bars.length;i++)assert.equal(bars[i],bars[i+run],id+' bar '+(i+1))
      }
      assert.equal(new Set(on.map(e=>e.voice)).size,on.length,id)
      assert.equal(off.length,on.length,id)
      assert.deepEqual(new Set(off.map(e=>e.voice)),new Set(on.map(e=>e.voice)),id)
    }
  }
  const swell=build('tideglass').messages().filter(e=>e.automation)
  assert.ok(swell.length>1024)
  assert.ok(swell.some(e=>e.seconds>31))
})

test('Jet Steps repeats its span in every bar',()=>{
  const s=new StepSequence()
  s.setStep(2,1,{velocity:80,bar:16})
  s.editChain(1,{add:'jetsteps'})
  const bar=n=>s.score(1).notes.filter(h=>Math.floor(h.at/16)===n).map(h=>[h.at-n*16,h.note,h.velocity,h.length])
  assert.ok(bar(0).length>4)
  for(let n=1;n<16;n++)assert.deepEqual(bar(n),bar(0))
})

test('an overfull cycle gives up the end of each bar instead of its last bars',()=>{
  const dense=bars=>({
    bars,length:16*bars,tempo:120,channel:1,controls:[],
    notes:Array.from({length:700*bars},(_,i)=>({at:i*16/700,length:.02,note:i%128,velocity:90})),
  })
  assert.deepEqual(inputNotes(dense(1)),dense(1).notes.slice(0,512))
  const four=dense(4), counts=Array(4).fill(0)
  assert.equal(noteLimit(four),2048)
  for(const h of inputNotes(four))counts[Math.floor(h.at/16)]++
  assert.deepEqual(counts,[512,512,512,512])
  // Spare room in quiet bars goes to busy ones.
  const busy={...four,notes:dense(1).notes}
  assert.equal(inputNotes(busy).length,700)
  for(const [id,d] of deviceBank)if(d.process)
    assert.ok(processDevice(d,defaultsFor(d),four).notes.length<=2048,id)
})

test('velocity processing preserves a held note across a bar without extending the song', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  s.setStep(1, 16, { velocity: 90, gate: 100, time: 3, bar: 2 })
  const expected = s.score(1).notes
  assert.deepEqual(expected.map(h => [h.at, h.length]), [[15, 3]])
  const before = wire(s)
  s.editChain(1, { add: 'airbrush' })
  s.editChain(1, { configure: 'airbrush', patch: { amount: 0 } })
  assert.deepEqual(s.score(1).notes, expected)
  assert.deepEqual(wire(s), before)
})
