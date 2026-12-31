import assert from 'node:assert/strict'
import { test } from 'node:test'
import { audioTrackLimit, mixerBuses, MusicDocuments, MusicProject, MusicTransport, createMusicControllers, renderSong } from './midi/workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return new MusicDocuments(project, transport)
}

function legacy(docs, version) {
  const song = JSON.parse(docs.save())
  song.version = version
  song.inputs.Wf33 = 1
  song.inputs['rack:glasslake'] = 0
  delete song.constellation
  delete song.clipOutputs
  delete song.legacySources
  if (version === 1) {
    for (const field of ['routing', 'chains', 'audioTo', 'samplerChannel']) delete song[field]
    for (const track of song.tracks) delete track.effects
  } else {
    song.routing[2] = { to: 5 }
    song.samplerChannel = 7
  }
  return JSON.stringify(song)
}

for (const version of [1, 2]) {
  test(`reopening the same v${version} file preserves position, holds and the only Swap back copy`, t => {
    const docs = desk(t)
    const { project, transport } = docs
    const { sequence } = project
    const file = legacy(docs, version)
    sequence.setStep(1, 1, { note: 76, velocity: 91 })
    const first = docs.save()
    docs.load(file)
    const migrated = docs.save()
    assert.equal(project.sampler.routing.channel, version === 1 ? 10 : 7)
    assert.equal(JSON.parse(migrated).inputs['rack:glasslake'], 0)
    if (version === 2) assert.equal(sequence.routing(3).to, 5)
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
    assert.equal(docs.save(), migrated)
    sequence.setStep(1, 2, { velocity: 88 })
    const edited = docs.save()
    docs.load(file)
    assert.equal(docs.save(), migrated)
    docs.revert()
    assert.equal(docs.save(), edited)
  })
}

test('legacy clip outputs cannot be edited into an unreadable save or swap', t => {
  const docs = desk(t)
  const { project } = docs
  project.routeClip(0, 'off')
  project.routeClip(1, 'Synth')
  const modern = docs.save()
  docs.load(legacy(docs, 1))
  const old = docs.save()
  assert.deepEqual(JSON.parse(old).clipOutputs, ['Field', 'Grains'])
  assert.throws(() => project.routeClip(0, 'off'), RangeError)
  assert.throws(() => project.routeClip(1, 'Field'), RangeError)
  assert.equal(project.canUndoInput, false)
  assert.equal(docs.save(), old)
  docs.inspect(old)
  docs.revert()
  assert.equal(docs.save(), modern)
  docs.revert()
  assert.equal(docs.save(), old)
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
  assert.deepEqual(copy.generator(1), { active: null, patches: {}, layer: true })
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

test('the Music rack is detached from callers and Studio, clears on older songs and swaps back', t => {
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
  for (const file of [blank, legacy(docs, 1), legacy(docs, 2)]) {
    other.load(file)
    assert.deepEqual(other.project.constellation, {})
    other.revert()
    assert.equal(other.save(), song)
  }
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
  reject({ ...JSON.parse(legacy(docs, 1)), constellation: rack() })
  reject({ ...JSON.parse(blank), settings: { constellation: rack() } })
  assert.equal(changes, 0)
  assert.deepEqual(docs.transport.describe(), state)
  assert.equal(docs.save(), blank)
  docs.revert()
  assert.equal(docs.save(), song)
})

test('One Wave songs written before free stretch reopen with neutral defaults on the same strip', t => {
  const source = desk(t)
  const target = desk(t)
  const { sequence } = source.project
  sequence.editChain(4, { add: 'onewave' })
  sequence.editChain(4, {
    configure: 'onewave',
    patch: { tone: 3, mode: 1, warp: 2, warpBeats: 1.5, warpStyle: 2, warpAnchor: 21.3, grainMs: 25 },
  })
  const current = JSON.parse(source.save())
  const previous = structuredClone(current)
  const old = previous.chains[3].patches.onewave
  for (const k of ['warpRatio', 'warpQuality', 'warpProtect', 'warpRepeats', 'warpGate',
    'warpDensity', 'warpSpray', 'warpDrift', 'warpReverse']) delete old[k]
  assert.equal(Object.keys(old).length, 115)
  target.inspect(JSON.stringify(previous))
  target.load(JSON.stringify(previous))
  assert.deepEqual(JSON.parse(target.save()), current)
  const before = target.save()
  for (const bad of [{ warpRatio: 75 }, { warp: 4 }, { warpStyle: 3 }, { missing: 1 }]) {
    const broken = structuredClone(previous)
    Object.assign(broken.chains[3].patches.onewave, bad)
    assert.throws(() => target.load(JSON.stringify(broken)))
    assert.equal(target.save(), before)
  }
  for (let warpStyle = 0; warpStyle < 6; warpStyle++) {
    sequence.editChain(4, {
      configure: 'onewave', patch: { warp: 4, warpStyle, warpRatio: 325, warpDrift: 67, warpDensity: 6 },
    })
    target.load(source.save())
    assert.deepEqual(JSON.parse(target.save()), JSON.parse(source.save()))
  }
})

test('optional mixer tracks start empty, keep addresses and release attached routes', async t => {
  const docs = desk(t)
  const { project: p, transport } = docs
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
  p.sampler.route({channel:2})
  const port = {id:'offline', state:'connected', async open() {}, async close() {}, send() {}}
  const access = Object.assign(new EventTarget(), {outputs:new Map([[port.id,port]])})
  await transport.midi.connect(async () => access)
  await transport.midi.select(port.id)
  transport.midi.arm(2, true)
  transport.midi.arm(3, true)
  assert.deepEqual(transport.midi.describe().armed,[2,3])
  p.removeMidiTrack(2)
  assert.deepEqual(transport.midi.describe().armed, [3])
  assert.equal(p.receiver.channel, 0)
  assert.equal(p.sampler.routing.channel, 0)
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
  assert.equal(p.canUndoSubmix, false)
  assert.deepEqual(p.tracks, {midi:[1,3], audio:[a,c]})
  const sparse = docs.save()
  docs.load(empty)
  assert.deepEqual(transport.midi.describe().armed,[3])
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
  const legacy = JSON.parse(original)
  delete legacy.trackLayout
  docs.load(JSON.stringify(legacy))
  assert.equal(p.tracks.midi.length,16)
  assert.equal(p.tracks.audio.length,31)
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
  p.removeAudioTrack(strips[15])
  const before = docs.save()
  assert.throws(() => p.replaceSubmix({ [x]: y }), /15\/16 audio tracks are in use/)
  assert.equal(docs.save(), before)
  assert.equal(p.removedTrack !== undefined, true, 'The removed strip can still return')
  p.routeAudio(1, x)
  assert.equal(p.tracks.audio.length, 16)
  const taken = docs.save()
  assert.equal(p.undoRemoveTrack(), false)
  assert.match(p.undoProblem, full)
  assert.equal(docs.save(), taken)
  p.removeAudioTrack(x)
  p.undoRemoveTrack()
  p.removeAudioTrack(strips[0])
  assert.equal(p.undoRemoveTrack(), true)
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

test('an older song keeps more strips than the limit when it is opened, edited, undone and exported', async t => {
  const docs = desk(t)
  const { project: p } = docs
  const ids = mixerBuses.map(b => b.id)
  for (const count of [20, 31]) {
    const file = desk(t)
    file.project.renameAudio(1, 'First')
    const song = JSON.parse(file.save())
    song.trackLayout = { midi: [1, 2], audio: ids.slice(0, count) }
    song.mixer.names[count - 1] = 'Last'
    song.submix = { [ids[count - 1]]: ids[0], [ids[count - 2]]: 'sends' }
    song.stripFeeds = { [ids[17]]: { bus: ids[16], stage: 'post', monitor: 'in' } }
    song.audioTo[1] = ids[count - 1]
    const text = JSON.stringify(song)
    docs.load(text)
    assert.deepEqual(JSON.parse(docs.save()), song)
    assert.equal(p.tracks.audio.length, count)
    // Every strip that is there can still be used.
    p.renameAudio(count, 'Tail')
    p.routeAudio(1, ids[count - 1])
    p.routeStrip(ids[18], ids[17])
    const before = docs.save()
    p.removeAudioTrack(ids[18])
    p.removeAudioTrack(ids[count - 1])
    assert.throws(() => p.addAudioTrack(), RangeError)
    assert.equal(p.undoRemoveTrack(), true)
    assert.equal(p.undoRemoveTrack(), true)
    assert.deepEqual(new Set(p.tracks.audio), new Set(ids.slice(0, count)))
    docs.load(before)
    assert.equal(docs.save(), before)
    const real = globalThis.OfflineAudioContext
    globalThis.OfflineAudioContext = fakeContext()
    try {
      await assert.rejects(renderSong(p, 1), /The render starts here/)
    } finally {
      globalThis.OfflineAudioContext = real
    }
  }
})

/** Enough of an audio context to build the mixer. The export copies the song before it renders. */
function fakeContext() {
  const node = () =>
    new Proxy(function () {}, {
      get: (_, key) =>
        key === Symbol.toPrimitive ? () => 0 : key === 'then' ? undefined : key === Symbol.iterator ? undefined : node(),
      set: () => true,
      apply: () => node(),
      construct: () => node(),
    })
  return class {
    constructor(channels, length, sampleRate) {
      const own = { length, sampleRate, currentTime: 0, startRendering: () => Promise.reject(Error('The render starts here')) }
      return new Proxy(own, { get: (_, key) => (key in own ? own[key] : node()), set: () => true })
    }
  }
}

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
  s.setRouting(3, { feed: { source: 2, stage: 'post', monitor: 'in', armed: false } })
  p.receive('Wf33', 2)
  p.sampler.route({ channel: 2 })
  p.receiveConstellation(p.constellationReceivers()[0].id, 2)
  p.routeTrigger(p.constellationTriggers()[0].id, 2)
  p.routeAudio(2, p.tracks.audio[0], false)
  const before = docs.save()
  assert.equal(p.removedTrack, undefined)
  p.removeMidiTrack(2)
  assert.equal(p.removedTrack, 'MIDI 02 · Bass')
  assert.notEqual(docs.save(), before)
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
  assert.equal(s.selectedChannel, 2)
  assert.equal(p.removedTrack, undefined)
  // Nothing is left to bring back, so a second press is harmless.
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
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
  p.removeAudioTrack(b)
  assert.equal(p.removedTrack, 'Audio 02 · Drum bus')
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
})

test('undo steps back through several removals and never touches a reused slot', t => {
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
  p.removeMidiTrack(1)
  p.removeAudioTrack(bus)
  p.removeMidiTrack(3)
  for (let i = 0; i < 3; i++) p.undoRemoveTrack()
  assert.equal(docs.save(), before)

  p.removeMidiTrack(1)
  p.removeMidiTrack(2)
  assert.equal(p.addMidiTrack(), 1)
  s.setStep(1, 1, { note: 77, velocity: 50 })
  p.undoRemoveTrack()
  assert.equal(s.steps(2)[0].note, 42)
  assert.equal(p.removedTrack, undefined, 'The first removal lost its slot to a new track')
  assert.equal(s.steps(1)[0].note, 77)
  p.removeMidiTrack(3)
  docs.load(before)
  assert.equal(p.removedTrack, undefined, 'Another song never offers tracks from the last one')
})

test('undo keeps an edit that would otherwise turn a restored connection into a loop', t => {
  const { project: p } = desk(t)
  const s = p.sequence
  for (let i = 0; i < 3; i++) p.addMidiTrack()
  s.setStep(2, 1, { note: 50, velocity: 80 })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { to: 3 })
  p.removeMidiTrack(2)
  s.setRouting(3, { to: 1 })
  p.undoRemoveTrack()
  assert.deepEqual(p.tracks.midi, [1, 2, 3])
  assert.equal(s.steps(2)[0].note, 50)
  assert.deepEqual(s.routing(3), { to: 1 })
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
  // A host that names a channel means it, as in 1.28.
  controls.set('@midi3.volume', 12)
  assert.equal(s.channel(3).volume, 12)
  assert.deepEqual(p.tracks.midi, [1, 3])
})

test('PUREMOODS and BEAT DEVIL are gone from the desk, and an old song that used them opens without them', t => {
  const docs = desk(t)
  const { project: p } = docs
  const clean = docs.save()
  const song = JSON.parse(clean)
  song.settings = { ...song.settings, audioMood: 5, audioBeatDevil: 2 }
  docs.load(JSON.stringify(song))
  assert.equal(p.settings.audioMood, 0)
  assert.equal(p.settings.audioBeatDevil, 0)
  assert.equal(p.frame(0).audioMood, 0)
  assert.equal(docs.save(), clean)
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

test('opening the same older song twice keeps the previous one for Swap back', t => {
  const file = desk(t)
  file.project.addAudioTrack()
  file.project.addMidiTrack()
  file.project.receive('Wf33', 1)
  const arm = key => ({ key, low: 0, high: 1, at: 50, home: 0, curve: 1 })
  const macros = Array.from({ length: 8 }, (_, i) => ({ label: 'Macro ' + i, targets: i ? [] : [arm('audioMood'), arm('audioMixFallsPan')] }))
  // Each of these holds something this desk leaves out or fills in.
  const older = {
    'a route to a removed effect': { settings: { routes: { audioMood: 1, audioMixFallsPan: 1 } } },
    'a removed effect that is on': { settings: { audioMood: 1 } },
    'an Octopus arm on a removed effect': { settings: { octopus: { source: 'octopusInput', targets: [arm('audioMood')] } } },
    'a removed effect as the Octopus input': { settings: { octopus: { source: 'audioBeatDevil', targets: [arm('audioMixFallsPan')] } } },
    'a macro on a removed effect': { settings: { macroMap: macros } },
    'a track missing from the layout': { trackLayout: { midi: [], audio: [] } },
    'no layout': { trackLayout: undefined },
  }
  for (const [name, change] of Object.entries(older)) {
    const docs = desk(t)
    docs.project.addMidiTrack()
    docs.project.sequence.setStep(1, 1, { note: 61, velocity: 99 })
    const mine = docs.save()
    const song = JSON.parse(file.save())
    const text = JSON.stringify({ ...song, ...change, settings: { ...song.settings, ...change.settings } })
    docs.load(text)
    const opened = docs.save()
    assert.notEqual(opened, text, name)
    docs.load(text)
    docs.load(opened)
    assert.equal(docs.save(), opened, name)
    docs.revert()
    assert.equal(docs.save(), mine, name)
    docs.revert()
    assert.equal(docs.save(), opened, name)
  }
})
