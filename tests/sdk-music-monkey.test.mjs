import assert from 'node:assert/strict'
import { test } from 'node:test'
import { play } from './midi/monkey.mjs'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, addStripDevice, removedDevice, stripDevices, takeOff, trackDevices, vintageUnits,
} from './midi/workstation.mjs'

function desk(t) {
  const p = new MusicProject()
  const transport = new MusicTransport(p)
  t.after(() => {
    transport.close()
    p.close()
  })
  return new MusicDocuments(p, transport)
}

function sameSong(docs, edit) {
  const before = docs.save()
  edit()
  const after = docs.save()
  assert.deepEqual(JSON.parse(after), JSON.parse(before))
  assert.ok(after === before, 'Undo changed the order of the saved fields')
}

function olderSong(t) {
  const docs = desk(t)
  docs.project.addMidiTrack()
  const song = JSON.parse(docs.save())
  song.legacySources = true
  song.clipOutputs = ['Field', 'Grains']
  docs.load(JSON.stringify(song))
  return docs
}

test('undo restores Falls when a modulation route alone supplies its level', t => {
  const docs = olderSong(t), p = docs.project
  p.connect('audioRoar', 1, true)
  const uid = addDevice(p, 1, 'studio:falls')
  sameSong(docs, () => {
    const back = trackDevices(p, 1).find(d => d.uid === uid).remove()
    assert.equal(p.settings.fallsOff, true)
    back()
    assert.equal(p.settings.fallsOff, null)
  })
})

test('undoing a legacy Studio instrument removal preserves the modulation clock', t => {
  const docs = olderSong(t), p = docs.project
  const uid = addDevice(p, 1, 'studio:bells')
  p.update(0.25, 0.01)
  sameSong(docs, () => trackDevices(p, 1).find(d => d.uid === uid).remove()())
})

test('undo brings back an effect on a strip that an older song keeps off the desk', t => {
  const docs = olderSong(t), p = docs.project
  addDevice(p, 1, 'chain:onewave')
  const song = JSON.parse(docs.save())
  // The track still has its Legacy output, which leads to Synth.
  song.audioTo[0] = 'source'
  song.trackLayout.audio = []
  docs.load(JSON.stringify(song))
  for (const key of ['strip:EQ', 'strip:Avenue']) {
    const uid = addDevice(p, 1, key)
    assert.equal(p.hasStrip('Synth'), false)
    sameSong(docs, () => {
      const back = trackDevices(p, 1).find(d => d.uid === uid).remove()
      assert.equal(trackDevices(p, 1).some(d => d.uid === uid), false)
      back()
    })
  }
})

test('Undo remove stays available on a hidden strip when another MIDI track joins', t => {
  const docs = olderSong(t), p = docs.project
  addDevice(p, 1, 'chain:onewave')
  const song = JSON.parse(docs.save())
  song.audioTo[0] = 'source'
  song.trackLayout.audio = []
  docs.load(JSON.stringify(song))
  const uid = addDevice(p, 1, 'strip:EQ')
  const eq = () => trackDevices(p, 1).find(d => d.uid === uid)
  takeOff(p, eq())
  assert.ok(removedDevice(p))
  p.addMidiTrack()
  assert.ok(removedDevice(p))
  removedDevice(p).undo()
  assert.ok(eq())
  takeOff(p, eq())
  addDevice(p, 1, 'strip:EQ')
  assert.equal(removedDevice(p), undefined)
})

test('choosing an EQ+ circuit cannot silently attach an existing different circuit', t => {
  // The track is there before the strips, so it has no output yet.
  const start = strips => {
    const docs = desk(t), p = docs.project
    const n = p.addMidiTrack()
    const uids = Array.from({ length: strips }, () => addStripDevice(p, p.addAudioTrack(), 'strip:EQ+:classic'))
    return { docs, p, n, uids, bus: p.tracks.audio[0] }
  }
  const model = devices => devices.find(d => d.entry.key.startsWith('strip:EQ+')).settings.read().model
  const same = start(1)
  assert.equal(addDevice(same.p, same.n, 'strip:EQ+:classic'), same.uids[0])
  assert.equal(same.p.audioTo(same.n), same.bus)
  // The waiting strip keeps its circuit, and the track gets a strip of its own.
  const { p, n, bus } = start(1)
  addDevice(p, n, 'strip:EQ+:bells')
  assert.notEqual(p.audioTo(n), bus)
  assert.deepEqual([model(trackDevices(p, n)), model(stripDevices(p, bus))], ['bells', 'classic'])
  // With every strip in use there is no other one to take, so it says why.
  const full = start(16)
  sameSong(full.docs, () => assert.throws(() => addDevice(full.p, full.n, 'strip:EQ+:bells'), /EQ\+ is already/))
})

test('undoing a fresh audio track removal leaves the modulation clock alone', t => {
  const docs = desk(t), p = docs.project
  const a = p.addAudioTrack()
  sameSong(docs, () => {
    p.removeAudioTrack(a)
    assert.ok(p.undoRemoveTrack())
  })
})

test('WF-33 removal undo leaves the modulation clock, local sound and MIDI program alone', t => {
  const docs = desk(t), p = docs.project
  const n = p.addMidiTrack()
  const uid = addDevice(p, n, 'wf33')
  p.update(0.25, 0.01)
  for (const program of [0, 2, 77]) {
    p.sequence.setChannel(n, { program })
    sameSong(docs, () => trackDevices(p, n).find(d => d.uid === uid).remove()())
  }
})

test('removing WF-33 after a scripted move preserves the receiving track’s program', t => {
  const docs = desk(t), p = docs.project
  const one = p.addMidiTrack(), two = p.addMidiTrack()
  p.tune({ audioWf33Sound: 2 })
  p.sequence.setChannel(two, { program: 2 })
  addDevice(p, one, 'wf33')
  p.receive('Wf33', two)
  trackDevices(p, two).find(d => d.entry.key === 'wf33').remove()
  assert.equal(p.sequence.channel(two).program, 2)
})

test('undo restores the saved order of audio sends and monitored inputs', t => {
  const docs = desk(t), p = docs.project
  const [a, b, c] = Array.from({ length: 3 }, () => p.addAudioTrack())
  p.routeStrip(a, b)
  p.routeStrip(b, c)
  sameSong(docs, () => {
    p.removeAudioTrack(a)
    assert.ok(p.undoRemoveTrack())
  })
  p.routeStrip(a, 'main')
  p.routeStrip(b, 'main')
  p.listenTo(c, a)
  p.listenTo(b, a)
  sameSong(docs, () => {
    p.removeAudioTrack(c)
    assert.ok(p.undoRemoveTrack())
  })
})

test('undoing an insert removal preserves the position of its strip in the file', t => {
  const docs = desk(t), p = docs.project
  const a = p.addAudioTrack(), b = p.addAudioTrack()
  for (const bus of [a, b]) addStripDevice(p, bus, 'strip:EQ+')
  sameSong(docs, () => stripDevices(p, a)[0].remove()())
})

test('undo puts a pre-insert EQ+ back in its original bank position', t => {
  const docs = desk(t), p = docs.project
  const a = p.addAudioTrack(), b = p.addAudioTrack()
  const { id, dials } = vintageUnits[0]
  const board = { id, on: true, values: Object.fromEntries(dials.map(d => [d.key, d.start])) }
  p.tune({ vintageEQ: { [a]: board, [b]: board } })
  sameSong(docs, () => stripDevices(p, a)[0].remove()())
})

test('removing and undoing an insert between beats leaves the song clock alone', t => {
  const docs = desk(t), p = docs.project
  const a = p.addAudioTrack()
  addStripDevice(p, a, 'strip:EQ')
  p.update(0.25, 0.01)
  sameSong(docs, () => stripDevices(p, a)[0].remove()())
})

// MUSIC_MONKEY_SEEDS=100 node tests/sdk-music-monkey.test.mjs
test('an impatient musician can keep editing, saving, reopening and undoing', t => {
  const start = Number(process.env.MUSIC_MONKEY_SEED ?? 1231)
  const seeds = Number(process.env.MUSIC_MONKEY_SEEDS ?? (process.env.MUSIC_MONKEY_SEED ? 1 : 3))
  const steps = Number(process.env.MUSIC_MONKEY_STEPS ?? 22)
  assert.ok(Number.isSafeInteger(start) && start >= 0)
  assert.ok(Number.isSafeInteger(seeds) && seeds > 0 && Number.isSafeInteger(steps) && steps > 0)
  const coverage = new Set()
  let actions = 0
  for (let i = 0; i < seeds; i++) {
    const result = play(start + i, steps)
    assert.equal(result.branches, 3)
    for (const [op] of result.actions) coverage.add(op)
    actions += result.actions.length
    if (seeds > 3 && (i + 1) % 5 === 0) console.log('Through seed', start + i, '·', actions, 'actions')
  }
  t.diagnostic(seeds + ' seeds, ' + actions + ' actions · ' + [...coverage].join(', '))
})
