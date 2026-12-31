import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, TrackLevels, audioTrackLimit,
  catalog, generators, channelHeading, channelTitle, players, renderDevices, stripHeading, stripTitle,
} from './midi/workstation.mjs'

const synth = catalog().find(row => row.kind === 'instrument').key.slice('chain:'.length)

function desk(t, midi = 3, audio = 2) {
  const project = new MusicProject()
  t.after(() => project.close())
  for (let i = 0; i < midi; i++) project.addMidiTrack()
  for (let i = 0; i < audio; i++) project.addAudioTrack()
  return project
}

function documents(t, project) {
  const transport = new MusicTransport(project)
  t.after(() => transport.close())
  return new MusicDocuments(project, transport)
}

test('a channel is named after what it plays until the user names it', t => {
  const p = desk(t)
  const s = p.sequence
  const names = () => [1, 2, 3].map(n => channelTitle(p, n))
  assert.deepEqual(names(), ['MIDI 1', 'MIDI 2', 'MIDI 3'])
  assert.equal(channelHeading(p, 2), 'MIDI 2')
  s.setStep(2, 1, { note: 41, velocity: 99 })
  p.receive('Wf33', 1)
  assert.deepEqual(names(), ['WF-33', 'PX-24XXL', 'MIDI 3'])
  s.editChain(2, { add: synth })
  s.editChain(3, { add: synth })
  const device = players(p, 2)[0].title
  assert.deepEqual(names(), ['WF-33', device, device + ' 2'])
  s.editChain(2, { bypass: synth, off: true })
  assert.equal(channelTitle(p, 2), device, 'Bypass must not rename a track')
  s.renameChannel(3, 'WF-33')
  s.renameChannel(1, '')
  assert.deepEqual(names(), ['WF-33 2', device, 'WF-33'], 'A typed name stays and the default makes room')
  s.renameChannel(1, 'Drums')
  assert.equal(channelHeading(p, 1), 'CH 01 · Drums')
  s.renameChannel(1, '')
  assert.equal(channelTitle(p, 1), 'WF-33 2', 'An empty name returns to the default')
})

test('an audio strip takes the name of the tracks that play into it', t => {
  const p = desk(t, 4)
  const [first, second] = p.tracks.audio
  assert.equal(stripTitle(p, second), 'Audio 2')
  assert.equal(stripHeading(p, second), 'Audio 2')
  p.receive('Wf33', 1)
  p.routeAudio(1, first)
  assert.equal(stripTitle(p, first), 'WF-33')
  p.sequence.renameChannel(1, 'Drums')
  assert.equal(stripHeading(p, first), 'Audio 01 · Drums')
  for (const n of [2, 3]) {
    p.sequence.renameChannel(n, ['', 'Bass', 'Keys'][n - 1])
    p.sequence.editChain(n, { add: synth })
    p.routeAudio(n, first)
  }
  assert.equal(stripTitle(p, first), 'Drums + Bass +1')
  p.sequence.editChain(2, { bypass: synth, off: true })
  assert.match(stripTitle(p, first), /Bass|\+1/, 'A bypassed instrument still belongs to its strip')
  p.renameAudio(1, 'Band')
  assert.equal(stripTitle(p, first), 'Band')
})

test('default names are never saved', t => {
  const project = desk(t)
  const docs = documents(t, project)
  const before = docs.save()
  for (const n of project.tracks.midi) channelTitle(project, n)
  assert.equal(docs.save(), before)
  project.receive('Wf33', 1)
  channelTitle(project, 1)
  const song = JSON.parse(docs.save())
  assert.ok(song.mixer?.midiNames?.every?.(name => !name) ?? true)
  assert.ok(!docs.save().includes('"WF-33"'))
})

test('a route that would run in a circle is named before it is chosen', t => {
  const s = desk(t).sequence
  const listen = source => ({ feed: { source, stage: 'channel', onStrip: true } })
  s.setRouting(1, { to: 2 })
  assert.equal(s.routeLoop(2, { to: 3 }), undefined)
  assert.deepEqual(s.routeLoop(2, { to: 1 }), [1, 2, 1])
  assert.throws(() => s.setRouting(2, { to: 1 }), /cycle/i)
  assert.ok(s.routeLoop(1, { ...s.routing(1), ...listen(2) })?.length)
  assert.throws(() => s.setRouting(1, { ...s.routing(1), ...listen(2) }), /cycle/i)
  // Every answer agrees with the edit itself.
  for (const n of [1, 2, 3]) for (const to of [1, 2, 3]) {
    const before = s.routing(n)
    const loop = s.routeLoop(n, { to })
    if (loop) assert.throws(() => s.setRouting(n, { to }), /cycle/i)
    else {
      s.setRouting(n, { to })
      s.setRouting(n, before)
    }
  }
})

test('a new audio track is refused at 16 until one is removed', t => {
  const p = desk(t, 1, 0)
  for (let i = 0; i < audioTrackLimit; i++) p.addAudioTrack()
  assert.equal(p.tracks.audio.length, 16)
  assert.throws(() => p.addAudioTrack(), /16\/16/)
  p.removeAudioTrack(p.tracks.audio.at(-1))
  p.addAudioTrack()
  assert.equal(p.tracks.audio.length, 16)
})

test('a menu meter reads the notes of one track before and after its effects', t => {
  const s = desk(t).sequence
  s.setStep(1, 1, { note: 48, velocity: 100 })
  const levels = new TrackLevels(s)
  assert.equal(levels.read(1, 'post', undefined), 0)
  assert.equal(levels.read(1, 'post', 0.01), 100)
  assert.equal(levels.read(2, 'post', 0.01), 0)
  s.setTrack(1, { mute: true })
  assert.equal(levels.read(1, 'post', 0.01), 0, 'A muted track sends nothing on')
})

test('a late MIDI output cannot take over a rerouted or recycled track', async t => {
  const { desk, window, errors } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, sequence, transport } = desk
  const { midi } = transport
  project.addMidiTrack()
  project.addMidiTrack()
  let finish
  const port = {
    id: 'slow', name: 'Slow port', state: 'connected',
    open: () => new Promise(done => { finish = done }),
    async close() {}, send() { assert.fail('No track has permission to send') },
  }
  const access = Object.assign(new EventTarget(), { outputs: new Map([[port.id, port]]) })
  await midi.connect(async () => access)
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport, output: midi })
  window.document.body.append(mixer)
  t.after(() => mixer.remove())
  const menu = () => [...mixer.shadowRoot.querySelectorAll('music-route-menu')].find(row => row.label === 'MIDI channel 1 MIDI To')
  const choose = id => menu().dispatchEvent(new window.CustomEvent('route-choose', { detail: { id } }))
  for (const action of ['reroute', 'cancel', 'replace', 'permission']) {
    if (action === 'permission') {
      midi.disconnect()
      const connect = midi.connect.bind(midi)
      t.mock.method(midi, 'connect', () => connect(() => new Promise(done => { finish = () => done(access) })))
    }
    await mixer.updateComplete
    choose(action === 'permission' ? 'find' : 'port:slow')
    assert.equal(midi.pending, true)
    if (action === 'reroute' || action === 'permission') choose('2')
    if (action === 'cancel') {
      assert.ok(menu().rows().find(row => row.id === '2').reselect)
      choose('2')
    }
    if (action === 'replace') {
      project.removeMidiTrack(1)
      assert.equal(project.addMidiTrack(), 1)
      sequence.setRouting(1, window.structuredClone({ to: 2 }))
    }
    finish()
    await new Promise(done => setTimeout(done))
    assert.equal(midi.pending, false)
    assert.equal(midi.selected, undefined, action)
    assert.equal(midi.describe().armed.length, 0, action)
    assert.equal(sequence.routing(1).to, 2, action)
    assert.deepEqual(errors.map(e => e.message), [])
  }
})

test('routed gestures and timed controllers reach the same score as local playback exactly once', t => {
  const p = desk(t)
  const s = p.sequence
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100, gate: 100 })
  s.setChannel(1, { volume: 23, pan: 10, expression: 37, program: 6 })
  s.editChain(1, { add: 'conduit' })
  s.editChain(1, { configure: 'conduit', patch: { bend: 200, pressure: 93, wheel: 64 } })
  const source = s.score(1)
  const moves = n => s.messages().filter(e => e.automation && (e.bytes[0] & 15) === n - 1)
    .map(({seconds,bytes}) => [seconds,bytes[0] >> 4,...bytes.slice(1)])
  const expected = moves(1)
  assert.equal(expected.length, 7)
  const check = n => {
    const received = s.score(n)
    assert.deepEqual(received.controls, source.controls)
    assert.deepEqual(received.notes, source.notes)
    assert.deepEqual(moves(n), expected)
    assert.equal(received.expression, 127)
    assert.equal(s.channel(n).pan, 64)
    assert.equal(s.channel(n).program, 0)
  }
  s.setRouting(1, { to: 2 })
  check(2)
  s.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  check(2)
  s.setRouting(1, {})
  check(2)
  s.setRouting(2, { to: 3, feed: { source: 1, stage: 'channel', onStrip: true } })
  check(3)
  s.setChannel(1, { mute: true })
  assert.deepEqual(moves(2), [])
  assert.deepEqual(moves(3), [])
  s.setChannel(1, { mute: false })
  s.setRouting(2, { feed: { source: 1, stage: 'channel-pre', onStrip: true } })
  assert.deepEqual(moves(2), [])
  assert.equal(s.score(2).notes[0].bend, undefined)
})

test('a high rate pitch gesture keeps all 32 periods on the scheduled wheel', t => {
  const s = desk(t).sequence
  s.editChain(1, { add: 'baylight' })
  s.editChain(1, { configure: 'baylight', patch: { wave: 0, shift: 0, attack: 0, decay: 0, shape: 0,
    speed: 7, target: 0, range: 2, amount: 25, base: 0 } })
  for (const tempo of [90, 120, 180, 240]) {
    s.clock(tempo, 16)
    s.setStep(1, 1, { note: 60, velocity: 100, gate: 100, time: 4 })
    let high = false, cycles = 0
    for (const {bytes:[status,lo,hi]} of s.messages()) {
      if (status !== 224) continue
      const v = (lo + 128 * hi - 8192) / 4096
      if (v > .25 && !high) { high = true; cycles++ }
      if (v < -.25) high = false
    }
    assert.equal(cycles, 32, String(tempo))
  }
})

test('CC74 takeover leaves one owner after post-device routing and preserves the per-note curve', t => {
  const s = desk(t).sequence
  s.clock(120, 16)
  s.setNotePattern(1, 1, {durationMs: 1500})
  s.setStep(1, 1, {note: 60, velocity: 100})
  s.editChain(1, {add:'baylight'})
  s.editChain(1, {configure:'baylight',patch:{target:1,delivery:1,base:50,amount:40,shift:0,attack:0,decay:0,speed:3}})
  s.setRouting(1, {to: 2})
  s.editChain(2, {add:'foamcurve'})
  s.editChain(2, {configure:'foamcurve',patch:{takeover:1,cc1:74,depth:0,smooth:0}})
  assert.ok(s.score(2).notes[0].curves.timbre.length > 1)
  assert.deepEqual(s.messages().filter(e => e.bytes[0] === 177 && e.bytes[1] === 74).map(e => e.bytes[2]), [64])
})

test('linking a specific rack reader to session pads is reversible and invalidates dry renders', t => {
  const p = desk(t)
  const s = p.sequence
  const saved = globalThis.AudioBuffer
  globalThis.AudioBuffer = class {
    constructor({length,sampleRate,numberOfChannels}) {
      Object.assign(this,{length,sampleRate,numberOfChannels})
      this.sides=Array.from({length:numberOfChannels},()=>new Float32Array(length))
    }
    getChannelData(i){return this.sides[i]}
  }
  t.after(()=>{if(saved)globalThis.AudioBuffer=saved;else delete globalThis.AudioBuffer})
  s.clock(120,4)
  s.setStep(1, 1, {note:60,velocity:100,gate:100})
  s.editChain(1, {add:'overtonemill'})
  s.editChain(1, {configure:'overtonemill',patch:{source:1,wet:0}})
  const play=()=>renderDevices(p,p,[])[0].buffer.getChannelData(0)
  const stock=play()
  assert(stock.some(x=>Math.abs(x)>.0001))
  p.sampler.loadBuffer(1,new AudioBuffer({length:16384,sampleRate:48000,numberOfChannels:1}))
  assert.deepEqual(play(),stock)
  s.editChain(1,{sampler:'overtonemill',linked:true})
  assert(play().every(x=>x===0))
  const doc=documents(t,p), bytes=doc.save()
  s.editChain(1,{sampler:'overtonemill',linked:false})
  assert.deepEqual(play(),stock)
  doc.load(bytes)
  assert.deepEqual(s.chain(1).samplerPads,['overtonemill'])
  assert(play().every(x=>x===0))
  p.sampler.clear(1)
  assert.deepEqual(play(),stock)
  s.editChain(1,{remove:'overtonemill'})
  assert.equal(s.chain(1).samplerPads,undefined)
  assert.throws(()=>s.editChain(1,{sampler:'overtonemill',linked:true}))
})

test('printing post-device notes produces a muted editable roll without duplicating the source', t => {
  const p=desk(t), s=p.sequence
  s.clock(120,16)
  s.setStep(1,3,{note:60,velocity:98,time:2,gate:100})
  s.editChain(1,{add:'pitch'})
  s.editChain(1,{set:{semitones:7}})
  const original=s.tap(1,'channel')
  const [n]=p.printMidi(1)
  assert.equal(s.track(n).mute,true)
  assert.deepEqual(s.tap(n,'channel'),[])
  assert.deepEqual(s.written(n).notes.map(h=>h.note),[67])
  s.setTrack(n,{mute:false})
  assert.deepEqual(s.tap(n,'channel'),original)
  assert.deepEqual(s.tap(1,'channel'),original)
  s.setNotes(n,{length:16,notes:[]})
  assert.deepEqual(s.tap(1,'channel'),original)
  s.editChain(2,{add:'orbitrain'})
  const generated=s.tap(2,'channel')
  assert(generated.length>0)
  const [copy]=p.printMidi(2)
  assert.equal(s.written(copy).notes.length,generated.length)
  const before=p.tracks.midi.length
  assert.throws(()=>p.printMidi(3),/No notes/)
  assert.equal(p.tracks.midi.length,before)
})

test('print parts keeps voices separate and a full desk rejects the entire operation', t => {
  for(const id of ['braided','forklight','fourfalls','pebblegrid','roadbook']){
    const p=desk(t,1), s=p.sequence
    s.setGenerator(1,{active:id,patches:{}})
    const before=s.generator(1)
    const added=p.printMidi(1,1)
    const expected=generators[id].parts(before.patches[id],s.length).filter(line=>line.length)
    assert.equal(added.length,expected.length,id)
    assert.deepEqual(added.map(n=>s.written(n).notes.length),expected.map(line=>line.length),id)
    assert.ok(added.length>1)
    assert.ok(added.every(n=>s.track(n).mute))
    assert.ok(added.some(n=>s.written(n).notes.length))
    assert.deepEqual(s.generator(1),before)
  }
  const p=desk(t,15)
  p.sequence.setGenerator(1,{active:'braided',patches:{}})
  assert.throws(()=>p.printMidi(1,1),/free MIDI tracks/)
  assert.equal(p.tracks.midi.length,15)
  const [only]=p.printMidi(1,1,2)
  assert.equal(only,16)
  assert.ok(p.sequence.written(only).notes.length)
})

test('print, edit and reopen keep the key-up value and independent note curves',t=>{
  const p=desk(t,2),s=p.sequence
  s.clock(120,16)
  const key={at:1,length:3,note:60,velocity:108,releaseVelocity:27,curves:{bend:[0,1.5,-1],pressure:[20,80]}}
  s.setNotes(1,{length:16,notes:[structuredClone(key)]})
  const [copy]=p.printMidi(1)
  const notes=s.written(copy).notes
  assert.throws(()=>{notes[0].curves.bend[1]=5},TypeError)
  s.setNotes(copy,{length:16,notes:[{...notes[0],note:63}]})
  s.setTrack(copy,{mute:false})
  const doc=documents(t,p)
  doc.load(doc.save())
  assert.deepEqual(s.written(copy).notes,[{...key,note:63}])
  const midi=s.messages().filter(e=>(e.bytes[0]&15)===copy-1)
  assert.deepEqual(midi.find(e=>e.bytes[0]>>4===8).bytes,[128+copy-1,63,27])
  assert.ok(midi.some(e=>e.bytes[0]>>4===14 && e.bytes[2]!==64))
  assert.ok(midi.some(e=>e.bytes[0]>>4===13 && e.bytes[1]===20))
  s.editChain(copy,{add:'reedgate'})
  s.editChain(copy,{configure:'reedgate',patch:{trigger:1,balance:100,decay:0}})
  assert.equal(s.tap(copy,'channel')[0].velocity,27)
  for(const change of [{releaseVelocity:128},{releaseVelocity:-1},{curves:{pressure:[129]}},{curves:{bend:[NaN]}},{curves:{other:[1]}}]){
    assert.throws(()=>s.setNotes(1,{length:16,notes:[{...key,...change}]}))
  }
  assert.deepEqual(s.written(1).notes,[key])
})

test('earlier songs gain only the new dials and never restore a held mute',t=>{
  const p=desk(t,2),s=p.sequence,doc=documents(t,p)
  const extensions={
    mossgrid:['strike'],chalkline:['slices','warp'],
    pulseforge:['reset'],spectraveil:['override'],cellarium:['seedHeight','seed31','liveHeight','live31'],
    windsock:['holdVelocity','slew',...[1,2,3,4,5].flatMap(n=>['rise'+n,'fall'+n])],
    overtonemill:['engine','tail','metal','phase'],frostmill:['freeTime','historyMs'],
    rockecho:['retrigger','gateLimit','centerSlide'],tideglass:['trigger'],lightlog:['logSource'],
  }
  for(const add of Object.keys(extensions))s.editChain(1,{add})
  s.setGenerator(1,{active:'pitchpool',patches:{}})
  s.setGenerator(2,{active:'catchwater',patches:{}})
  s.editChain(1,{configure:'overtonemill',patch:{level:21}})
  const normalized=JSON.parse(doc.save()), legacy=structuredClone(normalized)
  for(const [id,keys]of Object.entries(extensions))for(const k of keys){
    assert.ok(Object.hasOwn(legacy.chains[0].patches[id],k),id+' '+k)
    delete legacy.chains[0].patches[id][k]
  }
  legacy.tracks[0].generator.patches.pitchpool.hush=1
  const catchwater=legacy.tracks[1].generator.patches.catchwater
  delete catchwater.stepSource
  delete catchwater.memorySource
  s.setTrack(1,{mute:true})
  doc.load(JSON.stringify(legacy))
  assert.deepEqual(JSON.parse(doc.save()),normalized)
  const damaged=structuredClone(legacy)
  delete damaged.chains[0].patches.overtonemill.level
  assert.throws(()=>doc.load(JSON.stringify(damaged)))
  const partial=structuredClone(legacy)
  partial.tracks[1].generator.patches.catchwater.stepSource=1
  assert.throws(()=>doc.load(JSON.stringify(partial)))
  assert.deepEqual(JSON.parse(doc.save()),normalized)
})

test('PX Lift distinguishes missing, zero and full key-up velocity on the wire and in a reopened song',t=>{
  const p=desk(t),s=p.sequence
  for(const [i,lift] of [-1,0,127].entries())s.setStep(1,i+1,{velocity:108,releaseVelocity:lift})
  const doc=documents(t,p),file=doc.save()
  s.setStep(1,3,{releaseVelocity:-1})
  doc.load(file)
  assert.deepEqual(s.steps(1).slice(0,3).map(h=>h.releaseVelocity),[undefined,0,127])
  assert.deepEqual(s.messages().filter(e=>e.bytes[0]===128).map(e=>e.bytes[2]),[0,0,127])
  assert.throws(()=>s.setStep(1,2,{releaseVelocity:128}))
  assert.throws(()=>s.setStep(1,2,{releaseVelocity:-2}))
})


test('all eighteen rack pad readers can be linked, moved and disconnected independently',t=>{
  const s=desk(t).sequence
  const readers=['abyssal','bufferbend','chalkline','shardpad','cirrusbay','driftbank','breakdeck',
    'strataforge','octaslice','vitreous','cracklebank','rivetroll','talus','soundings','inkreef',
    'crossferry','rushcut','overtonemill']
  for(const id of readers){
    s.editChain(1,{add:id})
    s.editChain(1,{sampler:id,linked:true})
    assert.deepEqual(s.chain(1).samplerPads,[id])
    s.editChain(1,{remove:id})
    assert.equal(s.chain(1).samplerPads,undefined)
  }
  s.editChain(1,{add:'chalkline'})
  s.editChain(1,{add:'talus'})
  s.editChain(1,{sampler:'talus',linked:true})
  s.editChain(1,{move:'talus',to:0})
  assert.deepEqual(s.chain(1).samplerPads,['talus'])
  s.editChain(1,{add:'pitch'})
  assert.throws(()=>s.editChain(1,{sampler:'pitch',linked:true}))
  assert.throws(()=>s.setChain(1,{...s.chain(1),samplerPads:new Array(1)}))
})
