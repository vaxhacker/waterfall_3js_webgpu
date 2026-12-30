import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MusicDocuments, MusicProject, MusicTransport } from './midi/workstation.mjs'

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
