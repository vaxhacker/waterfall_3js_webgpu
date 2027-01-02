import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDevice, audioTrackLimit, mixerBuses, songHistory, MusicDocuments, SongFiles, MusicProject, MusicTransport, createMusicControllers, renderSong } from './midi/workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return new MusicDocuments(project, transport)
}

test('reopening the same file preserves position, holds and the only Swap back copy', t => {
  const docs = desk(t)
  const { project, transport } = docs
  const { sequence } = project
  while (project.tracks.midi.length < 7) project.addMidiTrack()
  // The same song, laid out by another program.
  const other = JSON.parse(docs.save())
  other.routing[2] = { to: 5 }
  const file = JSON.stringify(other, null, 2)
  sequence.setStep(1, 1, { note: 76, velocity: 91 })
  const first = docs.save()
  docs.load(file)
  const opened = docs.save()
  assert.equal(sequence.routing(3).to, 5)
  transport.seek(0.2)
  sequence.hold([{ channel: 16, field: 'volume', value: 11 }])
  const state = transport.describe()
  let changes = 0
  for (const target of [docs, project, sequence, transport])
    target.addEventListener('change', () => changes++)
  docs.load(file)
  assert.equal(changes, 0)
  assert.deepEqual(transport.describe(), state)
  assert.equal(sequence.channel(16).volume, 11)
  docs.revert()
  assert.equal(docs.save(), first)
  docs.revert()
  assert.equal(docs.save(), opened)
  sequence.setStep(1, 2, { velocity: 88 })
  const edited = docs.save()
  docs.load(file)
  assert.equal(docs.save(), opened)
  docs.revert()
  assert.equal(docs.save(), edited)
})

test('a file without a word on the No Output of an instrument opens again without a change', t => {
  const docs = desk(t)
  const { project, transport } = docs
  const n = project.addMidiTrack()
  addDevice(project, n, 'chain:driftbank')
  project.routeAudio(n, 'off')
  // Only a track on which nothing plays needs its choice written down. Without the
  // list, an instrument still stays off, so this is the same song.
  const { noOutput: _, ...song } = JSON.parse(docs.save())
  const file = JSON.stringify(song)
  docs.clear()
  const before = docs.save()
  docs.load(file)
  transport.seek(0.2)
  docs.load(file)
  assert.equal(transport.position, 0.2, 'It goes on where it was')
  docs.revert()
  assert.equal(docs.save(), before, 'Swap back still has the song from before')
})

for (const action of ['load', 'revert', 'undo', 'double swap', 'undo and redo']) test(`a slow song read loses to a later ${action}`, async t => {
  const docs = desk(t)
  const history = songHistory(t, docs)
  const song = tempo => JSON.stringify({ ...JSON.parse(docs.save()), tempo })
  const first = docs.project.sequence.tempo
  docs.load(song(107))
  const panel = new SongFiles()
  panel.documents = docs
  let finish
  const file = { size: 1, text: () => new Promise(resolve => { finish = resolve }) }
  const reading = panel.open({ currentTarget: { files: [file] } })
  if (action === 'load') docs.load(song(145))
  else if (action.startsWith('undo')) {
    assert.ok(history.undo())
    if (action === 'undo and redo') assert.ok(history.redo())
  } else {
    docs.revert()
    if (action === 'double swap') docs.revert()
  }
  const current = docs.project.scene
  const tempo = docs.project.sequence.tempo
  finish(song(93))
  await reading
  assert.equal(docs.project.sequence.tempo, tempo)
  assert.equal(docs.project.scene, current)
  docs.revert()
  assert.equal(docs.project.sequence.tempo, tempo === 107 ? first : 107)
})

test('a failed external open does not cancel a valid file in flight', async t => {
  const docs = desk(t)
  const panel = new SongFiles()
  panel.documents = docs
  const text = JSON.stringify({ ...JSON.parse(docs.save()), tempo: 93 })
  const reading = panel.open({ currentTarget: { files: [{ size: text.length, text: async () => text }] } })
  assert.throws(() => docs.load('{}'))
  docs.load(docs.save())
  await reading
  assert.equal(docs.project.sequence.tempo, 93)
})

test('jumping past Open and Swap back in History keeps the other song available', t => {
  const docs = desk(t)
  const { project } = docs
  const history = songHistory(t, docs)
  const first = project.scene
  docs.load(JSON.stringify({ ...JSON.parse(docs.save()), tempo: 107 }))
  const second = project.scene
  assert.notEqual(second, first)
  docs.revert()
  assert.equal(project.scene, first)
  assert.ok(history.go(0))
  assert.equal(project.scene, first)
  docs.revert()
  assert.equal(project.scene, second)
  assert.equal(project.sequence.tempo, 107)
  docs.revert()
  assert.equal(project.scene, first)
})

test('an inactive default generator keeps Layer steps across desks', t => {
  const docs = desk(t)
  const { sequence } = docs.project
  sequence.setStep(1, 1, { note: 114, velocity: 91 })
  sequence.setGenerator(1, { active: 'catchwater', patches: {}, layer: true })
  const layered = sequence.messages()
  sequence.setGenerator(1, { ...sequence.generator(1), active: null })
  const other = desk(t)
  other.load(docs.save())
  const copy = other.project.sequence
  assert.deepEqual(copy.generator(1), sequence.generator(1))
  assert.ok(copy.generator(1).patches.catchwater)
  copy.setGenerator(1, { ...copy.generator(1), active: 'catchwater' })
  assert.deepEqual(copy.messages(), layered)
  assert.ok(layered.some(({ bytes }) => bytes[0] === 0x90 && bytes[1] === 114))
})

// A portable MIDI-triggered modulation patch, including hidden curve points.
function rack() {
  const patch = {
    cycle: 16, points: 6, snap: 2, bend: 68, smooth: 24, mix: 0, amount: 100,
    noteSource: 1, noteFilter: 57, velocityDepth: 36, manual: 0, scan: 0, rotate: 0, selected: 0, node: 0,
  }
  for (let i = 0; i < 8; i++) {
    patch['roll' + i] = 173 + i
    for (let j = 0; j < 8; j++) patch[`point${i}_${j}`] = i * 8 + j
  }
  return {
    cascade8: {
      on: true, level: 74, source: 'Falls', channel: 9, rhythm: 3, patch,
      destinations: ['foreverfalls/rate', '', '', ''],
    },
  }
}

test('the Music rack is detached from callers and Studio, clears in a song without one and swaps back', t => {
  const docs = desk(t)
  const { project } = docs
  const blank = docs.save()
  assert.ok(!Object.hasOwn(JSON.parse(blank), 'constellation'))
  let changes = 0
  project.addEventListener('change', () => changes++)
  const edit = rack()
  project.setConstellation(edit)
  assert.equal(changes, 1)
  const song = docs.save()
  assert.deepEqual(JSON.parse(song).constellation, rack())
  assert.deepEqual(JSON.parse(song).settings, JSON.parse(blank).settings)
  edit.cascade8.patch.amount = 0
  edit.cascade8.destinations[0] = ''
  project.describe().constellation.cascade8.channel = 1
  assert.equal(docs.save(), song)

  // Offline export assigns the snapshot to another project before rendering.
  const snapshot = desk(t)
  snapshot.project.constellation = structuredClone(project.constellation)
  assert.equal(snapshot.save(), song)

  const other = desk(t)
  other.load(song)
  assert.equal(other.save(), song)
  other.load(blank)
  assert.deepEqual(other.project.constellation, {})
  other.revert()
  assert.equal(other.save(), song)
})

test('malformed rack data is rejected before changing the desk, transport or swap', t => {
  const docs = desk(t)
  const blank = docs.save()
  docs.project.setConstellation(rack())
  const song = docs.save()
  docs.load(blank)
  docs.transport.seek(0.2)
  const state = docs.transport.describe()
  const badChannel = rack()
  badChannel.cascade8.channel = 17
  const badPoint = rack()
  badPoint.cascade8.patch.point7_7 = 101
  const badTarget = rack()
  badTarget.cascade8.destinations[3] = 'unknown/dial'
  let changes = 0
  docs.project.addEventListener('change', () => changes++)
  const reject = data => {
    const text = JSON.stringify(data)
    assert.throws(() => docs.inspect(text))
    assert.throws(() => docs.load(text))
  }
  for (const value of [null, [], { unknown: {} }, badChannel, badPoint, badTarget]) {
    assert.throws(() => docs.project.setConstellation(value))
    assert.throws(() => { docs.project.constellation = value })
    reject({ ...JSON.parse(song), constellation: value })
  }
  reject({ ...JSON.parse(blank), settings: { constellation: rack() } })
  assert.equal(changes, 0)
  assert.deepEqual(docs.transport.describe(), state)
  assert.equal(docs.save(), blank)
  docs.revert()
  assert.equal(docs.save(), song)
})

test('a song keeps every free stretch style of One Wave', t => {
  const source = desk(t)
  const target = desk(t)
  const { sequence } = source.project
  sequence.editChain(4, { add: 'onewave' })
  sequence.editChain(4, { configure: 'onewave', patch: { tone: 3, mode: 1, warpBeats: 1.5, warpAnchor: 21.3, grainMs: 25 } })
  for (let warpStyle = 0; warpStyle < 6; warpStyle++) {
    sequence.editChain(4, {
      configure: 'onewave', patch: { warp: 4, warpStyle, warpRatio: 325, warpDrift: 67, warpDensity: 6 },
    })
    target.load(source.save())
    assert.deepEqual(JSON.parse(target.save()), JSON.parse(source.save()))
  }
  const before = target.save()
  for (const bad of [{ warpRatio: 24 }, { warpStyle: 6 }, { unknown: 1 }]) {
    const broken = JSON.parse(before)
    Object.assign(broken.chains[3].patches.onewave, bad)
    assert.throws(() => target.load(JSON.stringify(broken)))
    assert.equal(target.save(), before)
  }
})

test('optional mixer tracks start empty, keep addresses and release attached routes', t => {
  const docs = desk(t)
  const { project: p } = docs
  const s = p.sequence
  const empty = docs.save()
  assert.deepEqual(p.tracks, { midi: [], audio: [] })
  assert.ok(Object.isFrozen(p.tracks.audio))
  const a = p.addAudioTrack(), b = p.addAudioTrack(), c = p.addAudioTrack()
  assert.deepEqual([p.addMidiTrack(), p.addMidiTrack(), p.addMidiTrack()], [1, 2, 3])
  s.renameChannel(3, 'Lead')
  s.setStep(2, 1, {note:65, velocity:87})
  s.setRouting(1, { to: 2 })
  p.receive('Wf33', 2)
  p.removeMidiTrack(2)
  assert.equal(p.receiver.channel, 0)
  assert.deepEqual(s.routing(1), {})
  assert.deepEqual(s.messages().filter(e => (e.bytes[0] & 240) === 144), [])
  assert.equal(s.channelName(3), 'Lead')
  p.renameAudio(2, 'Old bus')
  p.routeStrip(a,b)
  p.listenTo(c,b)
  p.routeAudio(1,b)
  p.removeAudioTrack(b)
  assert.equal(p.audioTo(1), 'off')
  assert.equal(p.audioTo(3), c)
  assert.equal(p.submix[a], undefined)
  assert.equal(p.stripFeeds[c], undefined)
  assert.deepEqual(p.tracks, {midi:[1,3], audio:[a,c]})
  const sparse = docs.save()
  docs.load(empty)
  assert.deepEqual(p.tracks, {midi:[],audio:[]})
  docs.load(sparse)
  assert.equal(docs.save(), sparse)
  assert.equal(p.addAudioTrack(),b)
  assert.equal(p.audioName(2),'')
  assert.equal(p.addMidiTrack(),2)
  assert.equal(s.channelName(2),'')
  assert.equal(s.channelName(3),'Lead')
  assert.deepEqual(s.routing(1),{})
  assert.equal(p.audioTo(1),'off')
})

test('track limits and malformed layouts are checked before replacing live state', t => {
  const docs = desk(t)
  const p = docs.project
  assert.equal(p.addMidiTrack(), 1)
  assert.equal(p.audioTo(1), 'off')
  const original = docs.save()
  for (const trackLayout of [null, {midi:[0],audio:[]}, {midi:[2,2],audio:[]},
    {midi:[1],audio:['Master']}, {midi:[1],audio:[], other:true}]) {
    assert.throws(() => docs.load(JSON.stringify({...JSON.parse(original),trackLayout})))
    assert.equal(docs.save(),original)
  }
  for (const trackLayout of [undefined, { midi: [1], audio: mixerBuses.map(b => b.id) }]) {
    assert.throws(() => docs.load(JSON.stringify({ ...JSON.parse(original), trackLayout })))
    assert.equal(docs.save(), original)
  }
  while (p.tracks.midi.length < 16) p.addMidiTrack()
  while (p.tracks.audio.length < audioTrackLimit) p.addAudioTrack()
  assert.throws(() => p.addAudioTrack(), RangeError)
  assert.throws(() => p.addMidiTrack(), RangeError)
})

test('no edit goes past the audio track limit, and a refused one changes nothing', t => {
  const docs = desk(t)
  const { project: p } = docs
  p.addMidiTrack()
  const strips = Array.from({ length: audioTrackLimit }, () => p.addAudioTrack())
  const [x, y] = mixerBuses.map(b => b.id).filter(id => !strips.includes(id))
  const number = id => mixerBuses.findIndex(b => b.id === id) + 1
  const full = /16\/16 audio tracks are in use/
  const refused = {
    routeAudio: () => p.routeAudio(1, x),
    renameAudio: () => p.renameAudio(number(x), 'Extra'),
    'routeStrip from': () => p.routeStrip(x, 'sends'),
    'routeStrip to': () => p.routeStrip(strips[0], x),
    'listenTo from': () => p.listenTo(strips[0], x),
    'listenTo to': () => p.listenTo(x, strips[0]),
    replaceSubmix: () => p.replaceSubmix({ [strips[0]]: strips[1], [x]: y }),
  }
  for (const [name, edit] of Object.entries(refused)) {
    const before = docs.save()
    assert.throws(edit, full, name)
    assert.equal(docs.save(), before, name)
  }
  // One place is free. An edit that needs two takes neither.
  const history = songHistory(t, docs)
  p.removeAudioTrack(strips[15])
  const before = docs.save()
  assert.throws(() => p.replaceSubmix({ [x]: y }), /15\/16 audio tracks are in use/)
  assert.equal(docs.save(), before)
  history.look()
  p.routeAudio(1, x)
  assert.equal(p.tracks.audio.length, 16)
  history.undo()
  assert.equal(docs.save(), before)
  history.undo()
  assert.equal(p.tracks.audio.length, 16)
})

test('notes and instruments open a silent MIDI track when every strip is in use', t => {
  const docs = desk(t)
  const { project: p } = docs
  for (let n = 16; n <= 31; n++) p.renameAudio(n, 'Strip ' + n)
  p.receive('Wf33', 5)
  p.sequence.setStep(6, 1, { note: 60, velocity: 90 })
  p.sequence.setStep(16, 1, { note: 60, velocity: 90 })
  assert.deepEqual(p.tracks.midi, [5, 6, 16])
  assert.equal(p.audioTo(5), 'off')
  assert.equal(p.audioTo(6), 'off')
  assert.equal(p.audioTo(16), mixerBuses[15].id)
  assert.equal(p.tracks.audio.length, audioTrackLimit)
  const text = docs.save()
  const other = desk(t)
  other.load(text)
  assert.equal(other.save(), text)
})

test('a full desk keeps its tracks through reload, undo and export', async t => {
  const docs = desk(t)
  const { project: p } = docs
  const ids = Array.from({ length: audioTrackLimit }, () => p.addAudioTrack())
  p.renameAudio(audioTrackLimit, 'Last')
  p.routeAudio(p.addMidiTrack(), ids.at(-1))
  p.routeStrip(ids.at(-1), ids[0])
  p.listenTo(ids[3], ids[2])
  const text = docs.save()
  const history = songHistory(t, docs)
  p.removeAudioTrack(ids[3])
  history.look()
  p.removeAudioTrack(ids.at(-1))
  assert.ok(history.undo())
  assert.ok(history.undo())
  assert.equal(docs.save(), text)
  const other = desk(t)
  other.load(text)
  assert.equal(other.save(), text)
  const real = globalThis.OfflineAudioContext
  globalThis.OfflineAudioContext = fakeContext()
  try {
    await assert.rejects(renderSong(other.project, 1), /The render starts here/)
  } finally {
    globalThis.OfflineAudioContext = real
  }
})

test('a current song cannot load a seventeenth audio track', t => {
  const docs = desk(t)
  docs.project.addMidiTrack()
  const before = docs.save()
  const song = JSON.parse(before)
  song.trackLayout.audio = mixerBuses.slice(0, audioTrackLimit + 1).map(b => b.id)
  assert.throws(() => docs.load(JSON.stringify(song)), /tracks/)
  assert.equal(docs.save(), before)
  const { project } = docs
  const scene = project.scene
  assert.throws(() => project.restoreTracks(song.trackLayout), /tracks/)
  assert.equal(project.scene, scene)
  assert.equal(docs.save(), before)
  song.trackLayout.audio.shift()
  docs.load(JSON.stringify(song))
  assert.deepEqual(docs.project.tracks.audio, song.trackLayout.audio)
})

test('undo brings a removed MIDI track back with its notes, devices and connections', t => {
  const docs = desk(t)
  const { project: p } = docs
  const s = p.sequence
  p.addAudioTrack()
  for (let i = 0; i < 3; i++) p.addMidiTrack()
  s.renameChannel(2, 'Bass')
  s.setStep(2, 1, { note: 41, velocity: 99 })
  s.setChannel(2, { volume: 73, pan: 20 })
  s.editChain(2, { add: 'timing' })
  s.setRouting(1, { to: 2 })
  s.setRouting(3, { feed: { source: 2, stage: 'post' } })
  p.receive('Wf33', 2)
  p.receiveConstellation(p.constellationReceivers()[0].id, 2)
  p.routeTrigger(p.constellationTriggers()[0].id, 2)
  p.routeAudio(2, p.tracks.audio[0], false)
  const before = docs.save()
  const history = songHistory(t, docs)
  p.removeMidiTrack(2)
  assert.notEqual(docs.save(), before)
  history.undo()
  assert.equal(docs.save(), before)
  assert.equal(history.undo(), false)
})

test('undo brings a removed audio track back with its mix, name and connections', t => {
  const docs = desk(t)
  const { project: p } = docs
  const [a, b, c] = [p.addAudioTrack(), p.addAudioTrack(), p.addAudioTrack()]
  p.addMidiTrack()
  p.renameAudio(2, 'Drum bus')
  p.tune({ [`audioMix${b}Dry`]: -12, [`audioMix${b}Pan`]: 30, [`audioMix${b}TapeA`]: -20 })
  p.routeStrip(a, b)
  p.listenTo(c, b)
  p.routeAudio(1, b)
  const before = docs.save()
  const history = songHistory(t, docs)
  p.removeAudioTrack(b)
  history.undo()
  assert.equal(docs.save(), before)
})

test('undo steps back through several removals and reusing a slot', t => {
  const docs = desk(t)
  const { project: p } = docs
  const s = p.sequence
  const bus = p.addAudioTrack()
  p.tune({ audioMixFallsPan: 10 })
  for (let i = 0; i < 3; i++) p.addMidiTrack()
  for (const n of [1, 2, 3]) {
    s.setStep(n, 1, { note: 40 + n, velocity: 90 })
    p.routeAudio(n, bus, false)
  }
  const before = docs.save()
  const history = songHistory(t, docs)
  p.removeMidiTrack(1)
  history.look()
  p.removeAudioTrack(bus)
  history.look()
  p.removeMidiTrack(3)
  for (let i = 0; i < 3; i++) history.undo()
  assert.equal(docs.save(), before)

  p.removeMidiTrack(1)
  history.look()
  p.removeMidiTrack(2)
  history.look()
  assert.equal(p.addMidiTrack(), 1)
  s.setStep(1, 1, { note: 77, velocity: 50 })
  history.undo()
  assert.deepEqual(p.tracks.midi, [3])
  history.undo()
  assert.equal(s.steps(2)[0].note, 42)
  history.undo()
  assert.equal(docs.save(), before)
})

test('undo restores the routing without creating a loop', t => {
  const { project: p } = desk(t)
  const s = p.sequence
  for (let i = 0; i < 3; i++) p.addMidiTrack()
  s.setStep(2, 1, { note: 50, velocity: 80 })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { to: 3 })
  const history = songHistory(t, p)
  p.removeMidiTrack(2)
  history.look()
  s.setRouting(3, { to: 1 })
  history.undo()
  history.undo()
  assert.deepEqual(p.tracks.midi, [1, 2, 3])
  assert.equal(s.steps(2)[0].note, 50)
  assert.deepEqual(s.routing(1), { to: 2 })
  assert.doesNotThrow(() => s.messages())
})

test('mapped keys and sticks work existing tracks and never add one', t => {
  const { project: p } = desk(t)
  const s = p.sequence
  const mix = { togglePlayback() {}, stop() {}, seek() {}, position: 0 }
  const controls = createMusicControllers(mix, () => {}, s, p)
  const empty = JSON.stringify(s.describe())
  const press = key => {
    controls.devices.press({ key })
    controls.devices.release({ key })
  }
  press('1')
  press('2')
  assert.deepEqual(p.tracks.midi, [])
  assert.equal(JSON.stringify(s.describe()), empty)
  // The adapter needs no project to know which tracks exist.
  const adapter = createMusicControllers(mix, () => {}, s)
  adapter.devices.press({ key: '1' })
  assert.deepEqual(p.tracks.midi, [])
  p.addMidiTrack()
  press('1')
  assert.equal(s.channel(1).mute, true)
  // A host that names a channel means it.
  controls.set('@midi3.volume', 12)
  assert.equal(s.channel(3).volume, 12)
  assert.deepEqual(p.tracks.midi, [1, 3])
})

test('PUREMOODS and BEAT DEVIL belong to WaterfallSim and stay off on this desk', t => {
  const { project: p } = desk(t)
  assert.equal(p.frame(0).audioMood, 0)
  assert.equal(p.frame(0).audioBeatDevil, 0)
  assert.throws(() => p.tune({ audioMood: 3 }), /audioMood is a WaterfallSim scene effect/)
  assert.throws(() => p.hold({ audioBeatDevil: 1 }), /audioBeatDevil is a WaterfallSim scene effect/)
  // An SDK host can hand back every sound setting that it read, both still Off.
  const sound = Object.fromEntries(Object.entries(p.settings).filter(([key]) => key.startsWith('audio')))
  assert.equal(sound.audioMood, 0)
  assert.doesNotThrow(() => p.tune(sound))
  const mix = { togglePlayback() {}, stop() {}, seek() {}, position: 0 }
  const controls = createMusicControllers(mix, () => {}, p.sequence, p)
  for (const key of ['audioMood', 'audioBeatDevil'])
    assert.throws(() => controls.set('@studio.' + key, 1))
})

test('invalid links and absent instrument tracks leave Swap back untouched', t => {
  const file = desk(t)
  file.project.addAudioTrack()
  file.project.addMidiTrack()
  file.project.receive('Wf33', 1)
  const arm = key => ({ key, low: 0, high: 1, at: 50, home: 0, curve: 1 })
  const macros = Array.from({ length: 8 }, (_, i) => ({ label: 'Macro ' + i, targets: i ? [] : [arm('audioMood'), arm('audioMixFallsPan')] }))
  const invalid = {
    'a route to a removed effect': { settings: { routes: { audioMood: 1, audioMixFallsPan: 1 } } },
    'a removed effect that is on': { settings: { audioMood: 1 } },
    'an Octopus arm on a removed effect': { settings: { octopus: { source: 'octopusInput', targets: [arm('audioMood')] } } },
    'a removed effect as the Octopus input': { settings: { octopus: { source: 'audioBeatDevil', targets: [arm('audioMixFallsPan')] } } },
    'a macro on a removed effect': { settings: { macroMap: macros } },
    'no layout': { trackLayout: undefined },
  }
  for (const [name, change] of Object.entries(invalid)) {
    const docs = desk(t)
    docs.project.addMidiTrack()
    docs.project.sequence.setStep(1, 1, { note: 61, velocity: 99 })
    const mine = docs.save()
    const song = JSON.parse(file.save())
    const text = JSON.stringify({ ...song, ...change, settings: { ...song.settings, ...change.settings } })
    const opened = file.save()
    docs.load(opened)
    assert.throws(() => docs.load(text), undefined, name)
    assert.equal(docs.save(), opened, name)
    docs.revert()
    assert.equal(docs.save(), mine, name)
    docs.revert()
    assert.equal(docs.save(), opened, name)
  }
})

function fakeContext() {
  return function (_channels, length, sampleRate) {
    // The master insert reads its rate from source.context. Give each node
    // its own desk's clock, with no worklets in this offline fixture.
    const node = () =>
      new Proxy(function () {}, {
        get(_, key) {
          if (key === 'context') return context
          if (key === Symbol.toPrimitive) return () => 0
          if (key !== 'then' && key !== Symbol.iterator) return node()
        },
        set: () => true,
        apply: () => node(),
        construct: () => node(),
      })
    const own = {
      length, sampleRate, audioWorklet: undefined, currentTime: 0,
      suspend: () => new Promise(() => {}),
      startRendering: () => Promise.reject(Error('The render starts here')),
    }
    // An export awaits its context. With a then() it would count as a promise that never settles.
    const context = new Proxy(own, {
      get: (_, key) => (key in own ? own[key] : key === 'then' ? undefined : node()),
      set: () => true,
    })
    return context
  }
}
