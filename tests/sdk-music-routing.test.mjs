import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, TrackLevels, audioTrackLimit,
  catalog, channelHeading, channelTitle, players, stripHeading, stripTitle,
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
