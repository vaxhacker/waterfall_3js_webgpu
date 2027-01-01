import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, TrackLevels, audioTrackLimit,
  fresh, catalog, channelHeading, channelTitle, mixerBuses, players, renderDevices, stripHeading, stripTitle,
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

test('naming a full mixer reads each gate once and follows the next routing edit', t => {
  const project = desk(t, 16, 1)
  const gate = mixerBuses.find(bus => bus.id !== 'Wf33')
  project.receive(gate.id, 3)
  project.routeAudio(3, project.tracks.audio[0])
  const channel = project.channel.bind(project)
  const reads = []
  project.channel = id => {
    reads.push(id)
    return channel(id)
  }
  assert.equal(stripTitle(project, project.tracks.audio[0]), gate.name + ' gate')
  assert.equal(reads.length, new Set(reads).size)
  project.receive(gate.id, 6)
  assert.equal(channelTitle(project, 3), 'MIDI 3')
  assert.equal(channelTitle(project, 6), gate.name + ' gate')
})

test('MIDI levels reuse the scene while program, tempo and patch edits reach the desk', t => {
  const p = desk(t)
  const s = p.sequence
  p.receive('Wf33', 1)
  s.setChannel(1, { program: 1 })
  const before = p.settings
  s.setChannel(1, { volume: 73, pan: 25, expression: 60 })
  s.hold([{ channel: 1, field: 'pan', value: 77 }])
  s.setChannel(2, { program: 3 })
  assert.ok(p.settings === before)
  s.hold([{ channel: 1, field: 'program', value: 3 }])
  assert.equal(p.settings.audioWf33Sound, 3)
  s.hold([])
  assert.equal(p.settings.audioWf33Sound, 1)
  s.setChannel(1, { program: 2 })
  assert.equal(p.settings.audioWf33Sound, 2)
  assert.equal(before.audioWf33Sound, 1)
  s.clock(137)
  assert.equal(p.settings.tempo, 137)
  assert.equal(p.settings.audioTempo, 137)
  p.tune({ audioLevel: 0.37 })
  assert.equal(p.settings.audioLevel, 0.37)
  s.setChannel(1, { program: 123 })
  assert.equal(p.settings.audioWf33Sound, p.receiver.authoredSound)
})

test('MIDI From recognises a private Piano Roll only while its notes are enabled', async t => {
  const { musicDesk } = await import('./midi/desk-page.mjs')
  const { desk: { project, sequence, transport }, window } = musicDesk(t)
  while (project.tracks.midi.length < 2) project.addMidiTrack()
  sequence.installRoll(1)
  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport })
  window.document.body.append(mixer)
  await mixer.updateComplete
  const strip = mixer.shadowRoot.querySelectorAll('.strip')[1]
  const from = [...strip.querySelectorAll('music-route-menu')].find(menu => menu.caption === 'MIDI From')
  const source = () => from.rows().find(row => row.id === 'track:1')
  assert.ok(source().empty)
  const blank = from.rows
  sequence.setNotes(1, { length: 16, notes: [{ at: 1, note: 60, velocity: 95, length: 1 }] })
  await mixer.updateComplete
  assert.notEqual(from.rows, blank, 'An open menu refreshes when the roll starts playing')
  assert.equal(source().detail, 'Piano Roll')
  assert.equal(source().empty, false)
  sequence.setRollStage(1, { ...sequence.rollStage(1), bypass: true })
  await mixer.updateComplete
  assert.ok(source().empty)
  assert.equal(source().detail, undefined)
  assert.equal(sequence.written(1).notes.length, 1)
  mixer.remove()
})

test('editing one MIDI fader keeps routing menus live without redrawing them', async t => {
  const { musicDesk } = await import('./midi/desk-page.mjs')
  const { openMenu } = await import('./music-dropdown.mjs')
  const { desk: { project, sequence, transport }, window } = musicDesk(t)
  for (let n = 1; n <= 4; n++) project.addMidiTrack()
  const bus = project.addAudioTrack()
  project.receive('Wf33', 1)
  project.routeAudio(1, bus)
  sequence.setRouting(3, window.structuredClone({ to: 2 }))
  sequence.selectChannel(1)

  const mixer = Object.assign(window.document.createElement('midi-channel-mixer'), { sequence, transport })
  window.document.body.append(mixer)
  await mixer.updateComplete
  const strips = [...mixer.shadowRoot.querySelectorAll('.strip')]
  const menu = (n, caption) => [...strips[n - 1].querySelectorAll('music-route-menu')].find(m => m.caption === caption)
  const from = menu(2, 'MIDI From')
  const to = menu(3, 'MIDI To')
  const audio = menu(1, 'Audio To')
  const original = [from.rows, to.rows, audio.rows]
  const meter = strips[0].querySelector('.meter')
  const scans = []
  const watch = (node, method) => {
    const query = node[method]
    node[method] = function (selector) {
      scans.push(selector)
      return query.call(this, selector)
    }
  }
  for (const node of [mixer.shadowRoot, ...strips]) watch(node, 'querySelectorAll')
  watch(meter, 'querySelector')
  const fader = strips[0].querySelector('.fader input')
  fader.value = '73'
  fader.dispatchEvent(new window.Event('input', { bubbles: true }))
  await mixer.updateComplete
  mixer.meters()
  for (const node of [mixer.shadowRoot, ...strips]) delete node.querySelectorAll
  delete meter.querySelector
  assert.deepEqual(scans, [], 'Moving a fader keeps its tab stops and meter elements')
  assert.equal(meter.getAttribute('aria-valuetext'), 'In 0, out 0')
  assert.equal(sequence.channel(1).volume, 73)
  assert.equal(strips[0].querySelector('.fader label b').textContent, '073')
  assert.equal(from.rows, original[0])
  assert.equal(to.rows, original[1])
  assert.equal(audio.rows, original[2])
  assert.equal(strips[0].querySelector('.fader input'), fader)

  sequence.renameChannel(2, 'Lead')
  project.renameAudio(1, 'Print')
  sequence.setRouting(2, window.structuredClone({ feed: { source: 4, stage: 'channel-pre', onStrip: true } }))
  await mixer.updateComplete
  assert.equal(to.text, 'Lead')
  assert.equal(audio.text, 'Print')
  assert.equal(from.value, 'channel:4')
  assert.equal(from.point, 'pre')
  const source = menu(4, 'MIDI From')
  await source.updateComplete
  const list = source.shadowRoot.querySelector('music-dropdown')
  const options = await openMenu(list)
  const lead = options.find(row => row.dataset.id === 'channel:2')
  assert.equal(lead.getAttribute('aria-disabled'), 'true')
  sequence.setRouting(2, window.structuredClone({}))
  await mixer.updateComplete
  await source.updateComplete
  await list.updateComplete
  assert.ok(lead.isConnected)
  assert.equal(lead.hasAttribute('aria-disabled'), false)

  sequence.selectChannel(3)
  sequence.hold([{ channel: 3, field: 'pan', value: 92 }])
  await mixer.updateComplete
  assert.equal(strips[2].getAttribute('aria-selected'), 'true')
  assert.equal(strips[2].querySelector('input[aria-label$=" Pan"]').value, '92')
  assert.equal(strips[0].getAttribute('aria-selected'), 'false')
  assert.equal(strips[0].querySelector('.fader input').value, '73')
  project.receive('Wf33', 2)
  await mixer.updateComplete
  assert.equal(strips[1].querySelector('input[aria-label$=" Program"]').tabIndex, -1, 'A new dial stays out of Tab order')
  // Slot reuse in one turn must never point a live meter at the removed track.
  const gone = strips[0].querySelector('.meter')
  project.removeMidiTrack(1)
  assert.equal(project.addMidiTrack(), 1)
  await mixer.updateComplete
  const replacement = mixer.shadowRoot.querySelector('.meter')
  assert.notEqual(gone, replacement)
  mixer.levels.observe({ source: 'midi:2:1:note60', level: 1 }, 2)
  mixer.meters()
  assert.equal(replacement.querySelector('b').textContent, '127')
  assert.equal(gone.querySelector('b').textContent, '000')
  mixer.levels.observe(undefined, 2)
  mixer.meters()
  assert.equal(replacement.querySelector('b').textContent, '000')
  mixer.remove()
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

test('a legacy song keeps its instrument and uses built-in audio without a pad link', t => {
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
  const doc = documents(t, p)
  const clean = doc.save()
  const old = JSON.parse(clean)
  old.samplerChannel = 2
  old.chains[0].samplerPads = ['overtonemill']
  s.editChain(1, { remove: 'overtonemill' })
  doc.load(JSON.stringify(old))
  assert.equal(doc.save(), clean)
  assert.deepEqual(play(), stock)
  assert.equal(p.audioInputs().size, 1)
  assert.throws(() => s.editChain(1, { sampler: 'overtonemill', linked: true }))
  assert.throws(() => s.setChain(1, old.chains[0]))
  assert.equal(doc.save(), clean)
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


test('retired instruments leave their MIDI and other instruments intact, including unused sockets', t => {
  const p = desk(t, 2)
  const doc = documents(t, p)
  p.sequence.setStep(1, 1, { note: 36, velocity: 100 })
  const empty = doc.save()
  const retired = (channel, patch) => ({ on: true, channel, level: 55, source: 'Wf33', destinations: ['', '', '', ''], patch })
  const old = JSON.parse(empty)
  old.constellation = {
    rainradarbox: retired(2, { voiceKit: 1, density: 50 }),
    junglegymbox: retired(1, { voiceKit: 1, anchors: 78 }),
    darwin: retired(1, { transpose: 12 }),
    eightings: retired(2, { gate: 70 }),
    foldwater: retired(2, { gate: 126 }),
  }
  assert.deepEqual(doc.load(JSON.stringify(old)), [1, 2])
  assert.equal(doc.save(), empty)
  const rack = { trailglass: { ...fresh('trailglass'), on: true, channel: 1 }, cascade8: fresh('cascade8') }
  rack.cascade8.destinations[1] = 'trailglass/transpose'
  p.setConstellation(rack)
  const clean = doc.save()
  const legacy = JSON.parse(clean)
  Object.assign(legacy.constellation, old.constellation)
  legacy.constellation.cascade8.destinations[0] = 'rainradarbox/density'
  legacy.constellation.cascade8.destinations[2] = 'foldwater/gate'
  legacy.constellation.cascade8.destinations[3] = 'darwin/transpose'
  p.setConstellation({})
  assert.deepEqual(doc.load(JSON.stringify(legacy)), [1, 2])
  assert.equal(doc.save(), clean)
  legacy.constellation.cascade8.destinations[0] = 'rainradarbox2/density'
  assert.throws(() => doc.load(JSON.stringify(legacy)), /Invalid destination/)
  old.constellation.rainradarbox.channel = 3
  assert.throws(() => doc.load(JSON.stringify(old)), /Invalid legacy instrument/)
  assert.equal(doc.save(), clean)
})

test('retired pad fields are accepted only on valid legacy tracks and chains', t => {
  const p = desk(t, 2)
  const doc = documents(t, p)
  p.sequence.editChain(1, { add: 'talus' })
  const clean = doc.save()
  const old = JSON.parse(clean)
  old.samplerChannel = 0
  doc.load(JSON.stringify(old))
  assert.equal(doc.save(), clean)
  for (const channel of [3, -1, 1.5, '1', null]) {
    assert.throws(() => doc.load(JSON.stringify({ ...old, samplerChannel: channel })))
  }
  for (const ids of [null, [], ['talus', 'talus'], ['missing'], 'talus']) {
    old.chains[0].samplerPads = ids
    assert.throws(() => doc.load(JSON.stringify(old)))
  }
  assert.equal(doc.save(), clean)
})
