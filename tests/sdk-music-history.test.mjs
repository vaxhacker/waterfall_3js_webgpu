// Compare with the song writer at every stop, including turns off a branch.
// The audio test uses an in-memory clock and a wire in place of the mixer.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as playing } from './transport/sound-desk.mjs'
import {
  MusicDocuments, MusicHistory, MusicProject, MusicTransport, addDevice, trackDevices,
  takeOff, mixKey, savedPatch,
} from './midi/workstation.mjs'

function desk(t, limit) {
  const p = new MusicProject(), transport = new MusicTransport(p)
  const docs = new MusicDocuments(p, transport)
  const h = new MusicHistory(docs, undefined, limit)
  t.after(() => {
    h.close()
    transport.close()
    p.close()
  })
  const edit = change => {
    change()
    assert.ok(h.look(), 'Missing edit')
    return h.line.at
  }
  return { p, s: p.sequence, transport, docs, h, edit }
}

test('an authored fader edit reuses the written Piano Roll and excludes controller holds', t => {
  const { p, s, docs, transport } = desk(t)
  p.addMidiTrack()
  const notes = [{ at: 1, note: 65, velocity: 90, length: 2 }]
  s.setNotes(1, { length: 16, notes })
  const first = docs.historySong()
  s.hold([{ channel: 1, field: 'pan', value: 0 }])
  s.setChannel(1, { pan: 88, volume: 57 })
  const second = docs.historySong()
  assert.ok(second.routing[0] === first.routing[0], 'changing pan keeps the entire take')
  assert.ok(second.chains[0] === first.chains[0])
  assert.ok(second.tracks[0] === first.tracks[0])
  assert.equal(first.channels[0].pan, 64)
  assert.equal(second.channels[0].pan, 88)
  assert.equal(second.channels[0].volume, 57)
  assert.equal(s.channel(1).pan, 0)
  assert.ok(docs.save() === new MusicDocuments(p, transport).save())
  s.setNotes(1, { length: 16, notes: [{ ...notes[0], note: 70 }] })
  s.setChannel(1, { volume: 19 })
  const third = docs.historySong()
  assert.equal(first.routing[0].take.notes[0].note, 65)
  assert.equal(third.routing[0].take.notes[0].note, 70)
  s.setStep(1, 2, { note: 71, velocity: 90 }, 7)
  s.setChannel(1, { pan: 74 })
  assert.ok(docs.historySong().tracks[0] !== third.tracks[0])
  assert.ok(docs.save() === new MusicDocuments(p, transport).save())
})

test('the authored song finds quiet edits, simultaneous changes and opens on two versions', async t => {
  const { p, s, h, docs, transport } = desk(t)
  const files = [docs.save()]
  const change = async edit => {
    edit()
    await Promise.resolve()
    assert.equal(h.line.at, files.length)
    const saved = docs.save()
    assert.equal(saved === new MusicDocuments(p, transport).save(), true, 'score cache')
    assert.deepEqual(JSON.parse(saved).settings, JSON.parse(JSON.stringify(savedPatch(p.receiver.authored))))
    files.push(saved)
    return h.step(h.line.at)
  }
  await change(() => p.addMidiTrack())
  await change(() => s.renameChannel(1, 'Keys'))
  await change(() => s.setStep(1, 5, { note: 68, velocity: 99 }, 7))
  await change(() => s.launch(1, 7))
  await change(() => s.setStep(1, 11, { gate: 90 }))
  await change(() => s.clock(132, 12))
  await change(() => transport.setLoopRange({ start: 2, length: 6 }))
  await change(() => { transport.loop = false })
  await change(() => addDevice(p, 1, 'wf33'))
  const turn = await change(() => p.tune({ audioWf33X: 15 }))
  assert.match(turn.name, /WF-33/)
  assert.match(turn.track, /Keys/)
  const bus = p.tracks.audio[0]
  await change(() => p.tune({ [mixKey(bus, 'Pan')]: -23 }))
  await change(() => p.renameAudio(1, 'Output'))
  await change(() => p.setSend(bus, 'A', -27))
  await change(() => p.addReturn())
  await change(() => p.renameReturn('C', 'Echo'))
  await change(() => p.removeReturn('C'))
  const opened = await change(() => docs.load(files[1]))
  assert.equal(opened.name, 'Open song')
  assert.ok(h.undo())
  const tip = h.line.at
  assert.ok(docs.save() === files[tip])
  await change(() => s.clock(147))
  const branch = h.line.at
  assert.equal(h.children().get(tip).length, 2)
  for (const id of [opened.id, 0, branch, ...h.trail(branch).slice(1)]) {
    assert.ok(h.go(id), 'jump to ' + id)
    assert.ok(docs.save() === files[id], 'file at ' + id)
  }
})

test('every edit in the piano roll is a step with its name', t => {
  const { p, s, h, edit } = desk(t)
  edit(() => p.addMidiTrack())
  edit(() => addDevice(p, 1, 'roll'))
  const pitches = () => s.written(1).notes.map(hit => hit.note)
  const draw = note => edit(() => s.setNotes(1, { length: 16, notes: [...s.written(1).notes, { at: 0, length: 4, note, velocity: 100 }] }))
  draw(60)
  const chord = draw(64)
  assert.deepEqual([h.step(chord).name, h.step(chord).track], ['Piano Roll', 'MIDI 1'])
  assert.equal(h.step(edit(() => s.setKey({ root: 9, scale: 'Minor' }))).name, 'Piano Roll · Key')
  assert.ok(h.undo())
  assert.equal(s.key, undefined)
  assert.ok(h.undo())
  assert.deepEqual(pitches(), [60])
  assert.ok(h.redo())
  assert.deepEqual(pitches(), [60, 64])
  edit(() => s.setNotes(1, undefined))
  assert.deepEqual(pitches(), [])
  assert.ok(h.undo())
  assert.deepEqual(pitches(), [60, 64], 'The notes come back after ×')
})

test('private Piano Roll notes, position and bypass survive undo, reuse of a track and recovery', t => {
  const { p, s, docs, h, edit } = desk(t)
  p.addMidiTrack()
  p.addMidiTrack()
  s.setStep(1, 1, { note: 36, velocity: 99 })
  s.setRouting(2, { feed: { source: 1, stage: 'post' } })
  addDevice(p, 1, 'roll')
  addDevice(p, 2, 'roll')
  const empty = docs.save()
  h.look()
  const draw = (n, note) => edit(() => s.setNotes(n, {
    length: 16, notes: [{ at: n, length: 1, velocity: 90, note, curves: { pressure: [0, 56, 0] } }],
  }))
  draw(1, 48)
  draw(2, 72)
  const both = docs.save()
  const heard = () => s.score(2).notes.map(hit => hit.note)
  assert.deepEqual(heard(), [36, 48, 72])
  assert.deepEqual(docs.inspect(both).hits.slice(0, 2), [2, 1])
  assert.deepEqual(docs.describe().routes, { rolls: 2, feeds: 1 })
  const stage = s.rollStage(1)
  edit(() => s.setRollStage(1, { ...stage, rank: 12, bypass: true }))
  const bypassed = docs.save()
  assert.deepEqual(docs.inspect(bypassed).hits.slice(0, 2), [1, 1])
  assert.deepEqual(docs.describe().routes, { rolls: 1, feeds: 1 })
  assert.deepEqual(heard(), [36, 72])
  assert.ok(h.undo())
  assert.equal(docs.save(), both)
  assert.ok(h.redo())
  assert.equal(docs.save(), bypassed)
  edit(() => p.removeMidiTrack(1))
  assert.deepEqual(heard(), [72])
  edit(() => assert.equal(p.addMidiTrack(), 1))
  assert.equal(s.hasRoll(1), false)
  assert.ok(h.undo())
  assert.ok(h.undo())
  assert.equal(docs.save(), bypassed)
  const restored = desk(t)
  restored.docs.recover(bypassed, empty)
  assert.deepEqual(restored.s.rollStage(1), { ...stage, rank: 12, bypass: true })
  assert.deepEqual(restored.s.written(1).notes[0].curves.pressure, [0, 56, 0])
  assert.deepEqual(restored.s.written(2).notes.map(hit => hit.note), [72])
  restored.docs.revert()
  assert.equal(restored.docs.save(), empty)
  for (const n of [1, 2]) assert.deepEqual(restored.s.written(n).notes, [])
})

test('old Piano Roll recordings keep replacement playback and only an empty monitor upgrades on edit', t => {
  const { s, docs } = desk(t)
  const hit = { at: 1, length: 1, note: 67, velocity: 100 }
  for (const n of [1, 2]) s.setStep(n, 1, { note: 36, velocity: 99 })
  s.setRouting(1, { take: { active: true, length: 16, notes: [{ ...hit, source: '@input' }] } })
  s.setRouting(2, { take: { active: false, length: 16, notes: [] } })
  const old = docs.save()
  docs.clear()
  docs.load(old)
  assert.equal(docs.save(), old)
  assert.deepEqual(s.score(1).notes.map(n => n.note), [67])
  assert.deepEqual(s.written(2).notes, [])
  s.setNotes(2, { length: 16, notes: [hit] })
  assert.deepEqual(s.score(2).notes.map(n => n.note), [36, 67])
  const saved = docs.save()
  const { routing } = JSON.parse(saved)
  assert.equal(routing[0].take.position, undefined)
  assert.ok(routing[1].take.position)
  assert.deepEqual(docs.inspect(saved).hits.slice(0, 2), [1, 2])
})

test('a song preview counts a Piano Roll and the generator beside it only once each', t => {
  const { p, s, docs } = desk(t)
  p.addMidiTrack()
  addDevice(p, 1, 'generator:millrace')
  const phrase = docs.describe().hits[0]
  assert.ok(phrase > 0)
  addDevice(p, 1, 'roll')
  assert.equal(docs.inspect(docs.save()).hits[0], phrase)
  s.setNotes(1, { length: 16, notes: [{ at: 0, length: 1, note: 90, velocity: 83 }] })
  assert.equal(docs.inspect(docs.save()).hits[0], phrase + 1)
})

test('song routing rejects malformed Piano Roll positions and references to upstream notes', t => {
  const { s, docs } = desk(t)
  const take = {
    active: true, length: 16, position: { after: 0, rank: 0 },
    notes: [{ at: 1, length: 1, note: 67, velocity: 100 }],
  }
  s.setRouting(1, { take })
  take.position.rank = 12
  assert.equal(s.routing(1).take.position.rank, 0)
  const before = docs.save()
  for (const patch of [
    ...[null, {}, { after: -1 }, { after: 1025 }, { after: 0, rank: .5 }, { after: 0, rank: 1025 },
      { after: 0, bypass: 1 }, { after: 0, id: 'px' }].map(position => ({ position })),
    { captured: ['millrace'] }, { notes: [{ ...take.notes[0], source: '@input' }] },
  ]) {
    const song = JSON.parse(before)
    Object.assign(song.routing[0].take, patch)
    assert.throws(() => docs.load(JSON.stringify(song)), /Invalid (piano roll position|roll note source)/)
  }
  assert.equal(docs.save(), before)
})

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport } from '@waterfallmusic/sdk/transport'
  export { MusicDocuments } from '@waterfallmusic/sdk/documents'
  export { MusicHistory } from '@waterfallmusic/sdk/history'
  export { trackDevices, addDevice } from '@waterfallmusic/sdk/track-devices'
  export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
  export { chooseSnapshot } from '@waterfallmusic/sdk/generators/onedrop'
`)

async function oneDrop(t, tracks = 1) {
  const { song, s, transport, run, midi, clicks } = playing(t, api)
  s.clock(120, 16)
  const docs = new api.MusicDocuments(song, transport)
  const h = new api.MusicHistory(docs)
  t.after(() => h.close())
  const patch = api.generatorDefaults(api.generators.onedrop)
  const set = (n, extra) => s.setGenerator(n, {
    active: 'onedrop', patches: { onedrop: { ...patch, ...extra } },
  })
  for (let n = 1; n <= tracks; n++) set(n)
  h.look()
  await transport.play()
  const { start } = transport
  const until = at => run(start + at)
  until(1)
  const choose = (n = 1, slot = 2) => set(n, api.chooseSnapshot(patch, slot, 8, s.length))
  const page = (n = 1) => {
    const { loaded, cue } = s.generator(n).patches.onedrop
    return [loaded, cue]
  }
  const notes = bar => midi().filter(({ at, bytes }) =>
    bytes[0] === 0x90 && Math.floor((at - start + 1e-6) / 2) === bar).map(({ bytes }) => bytes[1])
  return { docs, h, s, transport, until, choose, page, notes, clicks }
}

test('Undo of a queued One Drop recall stays undone while the song plays on', async t => {
  const { h, s, until, choose, page, notes } = await oneDrop(t)
  const written = () => s.messages().filter(({ bytes }) => bytes[0] === 0x90).map(({ bytes }) => bytes[1])
  const original = written()
  choose()
  h.look()
  const line = { ...h.line }, armed = h.memory
  assert.deepEqual(page(), [1, 2])
  assert.ok(h.undo())
  assert.deepEqual(page(), [1, 0])
  assert.ok(h.redo())
  until(1.95)
  assert.deepEqual(page(), [1, 2])
  until(2.03)
  assert.deepEqual(page(), [2, 0])
  const recalled = written()
  assert.notDeepEqual(recalled, original)
  assert.equal(h.look(), false)
  assert.deepEqual(h.line, line)
  assert.ok(h.memory > armed, 'the completed recall costs more than its cue')
  assert.ok(h.undo())
  until(2.12)
  assert.deepEqual(page(), [1, 0])
  until(6.03)
  assert.deepEqual(notes(2), original)
  assert.ok(h.redo())
  assert.deepEqual(page(), [2, 0])
  until(10.03)
  assert.deepEqual(notes(4), recalled)
  assert.equal(h.size, 2)
})

test('Redo of a cancelled One Drop recall restores the cancellation after the page turns', async t => {
  const { docs, h, until, choose, page } = await oneDrop(t)
  const original = docs.save()
  choose()
  h.look()
  until(1.25)
  choose(1, 0)
  h.look()
  const cancelled = docs.save()
  assert.ok(h.undo())
  assert.deepEqual(page(), [1, 2])
  until(2.16)
  assert.deepEqual(page(), [2, 0])
  const played = docs.save()
  assert.ok(h.redo())
  assert.ok(docs.save() === cancelled, 'Redo restores the whole original patch')
  assert.ok(h.undo())
  assert.ok(docs.save() === played)
  assert.ok(h.undo())
  until(2.55)
  assert.ok(docs.save() === original, 'the undone cue stays off')
})

test('Redo of Open brings back the other song as it was saved, whatever the first one played since', async t => {
  const { docs, h, s, choose, page } = await oneDrop(t)
  choose()
  h.look()
  // The same queued page in both songs, so that only the tempo tells them apart.
  docs.load(JSON.stringify({ ...JSON.parse(docs.save()), tempo: 107 }))
  const other = docs.save()
  assert.ok(h.undo())
  s.advanceGenerators(2, true)
  assert.deepEqual(page(), [2, 0])
  const played = docs.save()
  assert.ok(h.redo())
  assert.deepEqual(page(), [1, 2])
  assert.ok(docs.save() === other)
  assert.ok(h.undo())
  assert.ok(docs.save() === played)
})

test('Undo of a pan drag across a One Drop recall keeps the page that played', async t => {
  const { h, s, until, choose, page } = await oneDrop(t)
  choose()
  h.look()
  const choice = h.line.at
  const pan = s.channel(1).pan
  until(1.94)
  h.begin()
  s.setChannel(1, { pan: 33 })
  until(2.08)
  s.setChannel(1, { pan: 27 })
  h.end()
  assert.deepEqual(page(), [2, 0])
  until(3.25)
  assert.ok(h.undo())
  assert.equal(h.line.at, choice)
  assert.equal(s.channel(1).pan, pan)
  assert.deepEqual(page(), [2, 0])
  assert.ok(h.undo())
  assert.deepEqual(page(), [1, 0])
})

test('Undo just before a One Drop recall keeps both MIDI attacks on the downbeat', async t => {
  const { h, s, until, choose, page, clicks } = await oneDrop(t)
  // One eighth of a sixteenth at 120 BPM ends before the new players take over.
  s.setNotes(2, { length: 16, notes: [{ at: 0, note: 96, velocity: 111, length: 0.125 }] })
  s.setTrack(2, { channel: 1 })
  h.look()
  choose()
  h.look()
  until(1.99)
  assert.ok(h.undo())
  assert.deepEqual(page(), [1, 0])
  const downbeat = () => s.messages().filter(({ bytes, seconds }) =>
    bytes[0] === 0x90 && seconds === 0).map(({ bytes }) => bytes[1]).sort()
  assert.deepEqual(downbeat(), [50, 96])
  until(2.24)
  assert.deepEqual(downbeat(), [50, 96])
  // The test instrument mixes simultaneous attacks into a single click.
  const played = clicks(2.1).filter(([at]) => Math.abs(at - 2) < 0.1)
  assert.deepEqual(played.map(([at]) => at), [2])
})

for (const when of ['before', 'after']) test('Undo of an edit ' + when + ' the boundary keeps the recalled page', async t => {
  const { h, s, until, choose, page } = await oneDrop(t)
  choose()
  h.look()
  const choice = h.line.at
  until(when === 'before' ? 1.95 : 2.03)
  s.renameChannel(1, 'Keys')
  until(2.04)
  h.look()
  const rename = h.line.at
  assert.equal(rename, choice + 1)
  // Past tick 8 in the following bar, a rearmed cue would wait another bar.
  until(3.25)
  assert.ok(h.undo())
  until(3.37)
  assert.equal(s.channelName(1), '')
  assert.deepEqual(page(), [2, 0])
  assert.equal(h.look(), false)
  assert.equal(h.line.at, choice)
  assert.equal(h.ahead(), rename)
  assert.ok(h.undo())
  until(3.5)
  assert.deepEqual(page(), [1, 0])
  assert.ok(h.go(rename))
  assert.deepEqual(page(), [2, 0])
  assert.equal(s.channelName(1), 'Keys')
})

for (const when of ['during', 'after']) test('a recall ' + when + ' Redo completes its step and keeps the next one', async t => {
  const { h, s, transport, until, choose, page } = await oneDrop(t)
  choose()
  h.look()
  const choice = h.line.at
  s.renameChannel(1, 'Keys')
  h.look()
  const rename = h.line.at
  assert.ok(h.undo())
  assert.ok(h.undo())
  until(2.03)
  assert.deepEqual(page(), [1, 0])
  if (when === 'during')
    transport.addEventListener('change', () => s.advanceGenerators(transport.elapsed, true), { once: true })
  assert.ok(h.redo())
  until(2.16)
  assert.deepEqual(page(), [2, 0])
  assert.equal(h.look(), false)
  assert.equal(h.line.at, choice)
  assert.equal(h.ahead(), rename)
  assert.ok(h.redo())
  assert.equal(s.channelName(1), 'Keys')
  assert.deepEqual(page(), [2, 0])
  assert.ok(h.undo())
  assert.ok(h.undo())
  assert.deepEqual(page(), [1, 0])
})

test('two choices on different tracks stay separate when their pages turn together', async t => {
  const { h, choose, page, until } = await oneDrop(t, 2)
  choose(1)
  h.look()
  choose(2)
  h.look()
  until(2.1)
  assert.deepEqual([page(1), page(2)], [[2, 0], [2, 0]])
  assert.ok(h.undo())
  assert.deepEqual([page(1), page(2)], [[2, 0], [1, 0]])
  assert.ok(h.undo())
  assert.deepEqual([page(1), page(2)], [[1, 0], [1, 0]])
  assert.ok(h.redo())
  assert.deepEqual([page(1), page(2)], [[2, 0], [1, 0]])
  assert.ok(h.redo())
  assert.deepEqual([page(1), page(2)], [[2, 0], [2, 0]])
})

test('two generators advance once in a held gesture and Undo takes the whole gesture', async t => {
  const { h, s, choose, page } = await oneDrop(t)
  const heard = []
  s.addEventListener('generator-advance', () => heard.push([page(), page(2)]))
  h.begin()
  choose()
  choose(2)
  s.advanceGenerators(1.9, true)
  s.advanceGenerators(2, true)
  s.advanceGenerators(2.1, true)
  assert.deepEqual(heard, [[[1, 2], [1, 2]]])
  h.end()
  assert.equal(h.size, 2)
  assert.ok(h.undo())
  assert.deepEqual(page(), [1, 0])
  assert.equal(s.generator(2).active, null)
  assert.ok(h.redo())
  assert.deepEqual([page(), page(2)], [[2, 0], [2, 0]])
})

test('the first recall on a desk with no edits updates the starting song', async t => {
  const { docs, h, s, until, choose, page } = await oneDrop(t)
  choose()
  h.close()
  const fresh = new api.MusicHistory(docs)
  t.after(() => fresh.close())
  until(2.03)
  assert.equal(fresh.look(), false)
  assert.equal(fresh.size, 0)
  s.renameChannel(1, 'Keys')
  assert.ok(fresh.undo())
  assert.deepEqual(page(), [2, 0])
})

test('undoing the key lets a held MIDI note sound on', async t => {
  const { song, s, transport, run, midi } = playing(t, api)
  s.setNotes(1, { length: 64, notes: [{ at: 0, length: 60, note: 63, velocity: 100 }] })
  const h = new api.MusicHistory(new api.MusicDocuments(song, transport))
  t.after(() => h.close())
  await transport.play()
  run(transport.start + 0.4)
  s.setKey({ root: 0, scale: 'Minor' })
  h.look()
  const before = midi().length
  assert.ok(before > 0)
  assert.ok(h.undo())
  run(transport.start + 0.6)
  assert.ok(h.redo())
  run(transport.start + 0.8)
  assert.deepEqual(midi().slice(before), [], 'No release and no new attack')
  // An undo that does change notes still changes the playing score.
  s.setNotes(1, { length: 64, notes: [{ at: 0, length: 60, note: 70, velocity: 100 }] })
  h.look()
  assert.ok(h.undo())
  run(transport.start + 1)
  assert.deepEqual(midi().at(-1).bytes.slice(0, 2), [144, 63])
})

test('undoing the swing while a song plays keeps every MIDI note', async t => {
  const { song, s, transport, run, midi } = playing(t, api)
  transport.loop = false
  s.clock(120, 16)
  s.setStep(1, 10, { velocity: 100, note: 65 })
  // Late enough that the swing pushes it over the end.
  s.setStep(1, 16, { velocity: 100, note: 60, delayMs: 100 })
  const h = new api.MusicHistory(new api.MusicDocuments(song, transport))
  t.after(() => h.close())
  song.tune({ audioSwing: 50 })
  h.look()
  await transport.play()
  run(transport.start + 0.4)
  assert.ok(h.undo())
  assert.equal(song.settings.audioSwing, 0)
  for (let at = 0.5; at < 2; at += 0.05) run(transport.start + at)
  const attacks = midi().filter(({ bytes }) => bytes[0] >> 4 === 9).map(({ bytes }) => bytes[1])
  assert.deepEqual(attacks, [65, 60])
})

test('Swap back exchanges the two songs even after undoing Open', t => {
  const { p, h, docs, edit } = desk(t)
  const first = docs.save()
  edit(() => p.addMidiTrack())
  const second = docs.save()
  docs.load(first)
  const opened = h.line.at
  assert.ok(h.undo())
  assert.ok(second === docs.save())
  docs.revert()
  assert.ok(first === docs.save())
  assert.notEqual(h.line.at, opened)
  assert.ok(h.undo())
  assert.ok(second === docs.save())
})

test('Undo past Open and Swap back give a song its own recordings back', t => {
  const { p, h, docs, edit } = desk(t)
  // Recordings are kept under this object. See copyReels and copyGrab.
  const first = p.scene
  edit(() => p.addMidiTrack())
  assert.equal(p.scene, first, 'an edit is no other song')
  docs.load(JSON.stringify({ ...JSON.parse(docs.save()), tempo: 107 }))
  const second = p.scene
  assert.notEqual(second, first)
  h.look()
  assert.ok(h.undo())
  assert.equal(p.scene, first)
  assert.ok(h.redo())
  assert.equal(p.scene, second)
  docs.revert()
  assert.deepEqual([p.scene === first, p.sequence.tempo], [true, 120])
  docs.revert()
  assert.deepEqual([p.scene === second, p.sequence.tempo], [true, 107])
})

test('Swap back and Undo still select the right recordings when the two files become equal', t => {
  const { p, s, h, docs, edit } = desk(t)
  const first = p.scene
  const original = docs.save()
  docs.load(JSON.stringify({ ...JSON.parse(original), tempo: 107 }))
  const second = p.scene
  assert.notEqual(first, second)
  edit(() => s.clock(120))
  assert.equal(docs.save(), original)
  docs.load(original)
  assert.equal(p.scene, second, 'choosing the same file leaves the current song alone')
  docs.revert()
  assert.equal(p.scene, first)
  assert.equal(h.look(true), false, 'a second Open notification cannot add an empty Undo step')
  assert.ok(h.undo())
  assert.equal(p.scene, second)
  assert.ok(h.redo())
  assert.equal(p.scene, first)
  docs.revert()
  assert.equal(p.scene, second)
})

test('transport position, user level and temporary controls stay outside the tree', async t => {
  const { h, s, p, transport, edit } = desk(t)
  edit(() => p.addMidiTrack())
  edit(() => p.tune({ audioWf33Y: 23 }))
  p.tune({ audioLevel: 37 })
  transport.seek(.5)
  s.hold([{ channel: 1, field: 'pan', value: 0 }])
  s.selectChannel(1)
  await Promise.resolve()
  assert.equal(h.size, 2)
  assert.ok(h.undo())
  assert.equal(p.settings.audioLevel, 37)
  assert.equal(transport.position, .5)
  assert.equal(s.channel(1).pan, 64)
  assert.ok(h.redo())
  assert.equal(p.settings.audioLevel, 37)
})

test('Undo lets go of a held Pitch Pool button, in the same song and past Open', t => {
  const { h, s, p, docs, edit } = desk(t)
  edit(() => p.addMidiTrack())
  // The pan below turns this track. A strip without one ignores it.
  edit(() => p.addAudioTrack())
  edit(() => s.setGenerator(1, { active: 'pitchpool', patches: {} }))
  const notes = () => s.score(1).notes.length
  const all = notes()
  assert.ok(all)
  const pan = value => p.tune({ audioMixFallsPan: value })
  // Neither step changes the score, so its notes are not written anew.
  const steps = {
    'the same song': () => edit(() => pan(45)),
    'another song': () => {
      const file = JSON.parse(docs.save())
      docs.load(JSON.stringify({ ...file, settings: { ...file.settings, audioMixFallsPan: -45 } }))
    },
  }
  for (const [song, step] of Object.entries(steps)) {
    step()
    const release = s.holdGenerator(1, 'pitchpool', { hush: 1 })
    assert.equal(notes(), 0)
    const edits = s.performanceVersion
    assert.ok(h.undo())
    assert.equal(notes(), all, song)
    assert.equal(s.performanceVersion, edits + 1, 'the notes are planned once')
    // The finger leaves the button later, and nothing is left to do.
    release()
    assert.deepEqual([notes(), s.performanceVersion], [all, edits + 1])
  }
})

test('one history step covers a route, layer, channel or removal and redo returns its branch', t => {
  const { p, s, h, docs, edit } = desk(t)
  for (let i = 0; i < 3; i++) p.addMidiTrack()
  const a = p.addAudioTrack(), b = p.addAudioTrack()
  addDevice(p, 1, 'chain:pitch')
  s.setStep(2, 4, { velocity: 88 })
  h.look()
  const check = change => {
    const before = docs.save()
    const id = edit(change)
    const after = docs.save()
    assert.ok(h.undo())
    assert.ok(docs.save() === before)
    assert.ok(h.redo())
    assert.ok(docs.save() === after)
    assert.ok(h.undo())
    edit(() => s.setChannel(1, { pan: 31 }))
    assert.ok(h.go(id))
    assert.ok(docs.save() === after)
    assert.ok(h.undo())
  }
  check(() => s.setRouting(1, { to: 2 }))
  check(() => s.setLayers(1, [2, 3]))
  s.setLayers(1, [2, 3])
  h.look()
  check(() => s.setTrack(1, { channel: 3 }))
  check(() => p.routeAudio(1, b))
  check(() => p.routeStrip(a, b))
  check(() => p.listenTo(b, a))
  check(() => takeOff(trackDevices(p, 1).find(d => d.entry.key === 'chain:pitch')))
  check(() => p.removeMidiTrack(2))
  check(() => p.removeAudioTrack(b))
  check(() => p.removeReturn('A'))
})

test('a corrupt destination and an unknown id leave the song and cursor alone', t => {
  const { h, docs, s, edit } = desk(t)
  const bad = edit(() => s.clock(130))
  assert.ok(h.undo())
  const before = docs.save(), line = { ...h.line }
  h.step(bad).change.fields.tempo.after = 5000
  assert.equal(h.redo(), false)
  assert.equal(h.go(12345), false)
  assert.deepEqual(h.line, line)
  assert.ok(docs.save() === before)
})

test('a route refused by the live graph leaves playback, takes and undo records alone', t => {
  const { h, docs, p, edit } = desk(t)
  const a = p.addAudioTrack(), b = p.addAudioTrack()
  h.look()
  edit(() => p.routeStrip(a, b))
  const before = docs.save(), line = { ...h.line }
  let released = false
  p.clips.events.addEventListener('stop-preview', () => { released = true })
  const graph = t.mock.method(p.audio, 'submix', () => { throw Error('Busy') })
  assert.equal(h.undo(), false)
  assert.deepEqual(h.line, line)
  assert.ok(docs.save() === before)
  assert.equal(released, false)
  graph.mock.restore()
  assert.ok(h.undo())
  assert.deepEqual(p.submix, {})
})

test('a bounded tree coalesces old edits, keeping the start, forks and current edit', t => {
  const { p, s, h, docs, edit } = desk(t, 18000)
  const start = docs.save()
  const root = edit(() => p.addMidiTrack())
  const pan = n => edit(() => s.setChannel(1, { pan: n }))
  const older = pan(32)
  const saved = docs.save()
  h.undo()
  for (let i = 0; i < 80; i++) pan(i)
  assert.ok(h.memory <= 18000)
  assert.ok(h.size < 82 && h.size > 4)
  const tip = h.line.at
  assert.ok(h.undo())
  assert.equal(s.channel(1).pan, 78)
  assert.ok(h.go(older))
  assert.ok(docs.save() === saved)
  assert.equal(h.children().get(root).length, 2)
  assert.ok(h.go(0))
  assert.ok(start === docs.save())
  assert.ok(h.go(tip))
  assert.equal(s.channel(1).pan, 79)
})

test('recording cost during playback on 16 MIDI tracks and 60 devices', async t => {
  const { song, s, transport, run, ctx, struck } = playing(t, api)
  while (song.tracks.midi.length < 16) song.addMidiTrack()
  // 16 sequencers, WF-33, 32 pitch and timing devices and 11 velocity devices.
  for (const n of song.tracks.midi) {
    s.setStep(n, 1, { velocity: 90 })
    for (const key of ['pitch', 'timing', ...(n < 12 ? ['velocity'] : [])])
      api.addDevice(song, n, 'chain:' + key)
  }
  assert.equal(song.tracks.midi.flatMap(n => api.trackDevices(song, n)).length, 60)
  const docs = new api.MusicDocuments(song, transport)
  const h = new api.MusicHistory(docs)
  t.after(() => h.close())
  const start = docs.save()
  s.clock(150)
  h.look()
  const fast = h.line.at
  assert.ok(h.undo())
  let releases = 0
  song.clips.events.addEventListener('stop-preview', () => releases++)
  await transport.play()
  run(transport.start + .14)
  const clock = transport.clock
  // performance.now follows the test audio clock, so time the incremental
  // history work with the host's monotonic clock in milliseconds.
  const time = () => Number(process.hrtime.bigint()) / 1e6
  for (const [name, edit] of Object.entries({
    channel: i => s.setChannel(7, { pan: i }),
    note: i => s.setStep(13, 12, { velocity: i }),
    device: i => s.editChain(3, { set: { semitones: i % 32 } }),
    studio: i => song.tune({ audioWf33X: i }),
  })) {
    const samples = [], total = []
    for (let i = 1; i <= 86; i++) {
      const began = time()
      edit(i)
      const at = time()
      h.look()
      const end = time()
      if (i > 6) {
        samples.push(end - at)
        total.push(end - began)
      }
    }
    samples.sort((a, b) => a - b)
    total.sort((a, b) => a - b)
    t.diagnostic(name + ' history ms, median ' + samples[39].toFixed(3) + ', p95 ' + samples[75].toFixed(3))
    t.diagnostic(name + ' edit including history ms, median ' + total[39].toFixed(3) + ', p95 ' + total[75].toFixed(3))
    run(ctx.currentTime + .15)
  }
  const tip = h.line.at
  const end = docs.save()
  assert.ok(h.go(0))
  assert.ok(start === docs.save())
  assert.ok(h.go(tip))
  assert.ok(end === docs.save())
  assert.equal(transport.clock, clock)
  assert.equal(transport.playing, true)
  assert.equal(song.audio.context, ctx)
  run(ctx.currentTime + 2)
  assert.ok(struck().length >= 2)
  transport.setLoopRange({ start: 2, length: 8 })
  h.look()
  const position = transport.position
  assert.ok(h.undo())
  assert.equal(transport.playing, true)
  assert.equal(transport.position, position)
  assert.ok(h.redo())
  assert.deepEqual(transport.loopRange, { start: 2, length: 8 })
  const beat = transport.position * s.tempo / 60
  const timer = transport.timer
  const held = releases
  assert.ok(h.go(fast))
  assert.equal(releases, held + 1)
  assert.equal(s.tempo, 150)
  assert.equal(transport.playing, true)
  assert.equal(transport.timer, timer)
  assert.equal(song.audio.context, ctx)
  assert.ok(Math.abs(transport.position * s.tempo / 60 - beat) < .0001)
  run(ctx.currentTime + .2)
  assert.ok(h.go(tip))
  assert.equal(transport.playing, true)
  assert.equal(transport.timer, timer)
  run(ctx.currentTime + .2)
})

const recorders = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport } from '@waterfallmusic/sdk/transport'
  export { MusicDocuments } from '@waterfallmusic/sdk/documents'
  export { MusicHistory } from '@waterfallmusic/sdk/history'
  export { addDevice, addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
  export { devices } from '@waterfallmusic/sdk/constellation/bank'
  export { watchHeldSounds } from '@waterfallsim/studio/scene/held-sound'
  export { readHopper, copyGrab, rememberGrab } from '@waterfallmusic/sdk/constellation/glaciermill'
  export { copyReels, rememberReels, tapePanel } from '@waterfallmusic/sdk/constellation/threeweirs'
`)
/** A song with one recording device, its History, and players of it without a sound card. */
function recorder(t, id, patch, limit) {
  const song = new recorders.MusicProject(), transport = new recorders.MusicTransport(song)
  // A playing transport passes an edit on at once, before History hears of it.
  const players = new Set()
  song.addEventListener('change', () => { if (!transport.revising) for (const p of players) p.update() })
  // Glacier Mill is played from a track, Three Weirs is an effect on a strip.
  if (id === 'glaciermill') recorders.addDevice(song, song.addMidiTrack(), 'constellation:' + id)
  else recorders.addStripDevice(song, 'Master', 'constellation:' + id)
  const now = () => song.constellation[id].patch
  const change = values => song.setConstellation({ ...song.constellation, [id]: { ...song.constellation[id], patch: { ...now(), ...values } } })
  change(patch)
  const h = new recorders.MusicHistory(new recorders.MusicDocuments(song, transport), undefined, limit)
  t.after(() => { h.close(); transport.close(); song.close() })
  /** What comes in, and one block of 512 samples of what goes out. */
  const input = { value: 0 }
  function player(scene = song.scene, address) {
    let script
    const node = () => ({
      connect: n => n, disconnect() {}, getFloatTimeDomainData: a => a.fill(input.value),
    })
    const ctx = {
      currentTime: 0, sampleRate: 48000, createAnalyser: node, createChannelSplitter: node, createWaveShaper: node,
      createGain: node, createScriptProcessor: () => script = node(),
    }
    const unit = recorders.devices[id].create(ctx, node(), 'Master', address)
    const update = (frames = 1) => {
      while (frames--) {
        ctx.currentTime += .016
        unit.stream(scene, now())
        unit.update(now(), 60, 120)
      }
    }
    const block = () => {
      const out = new Float32Array(512)
      script.onaudioprocess({
        inputBuffer: { length: 512, getChannelData: () => new Float32Array(512).fill(input.value) },
        outputBuffer: { getChannelData: side => side ? new Float32Array(512) : out },
      })
      return out.at(-1)
    }
    const player = { unit, update, block, close() { players.delete(player); unit.close() } }
    // An export has a song of its own.
    if (scene === song.scene) players.add(player)
    update()
    return player
  }
  /** One edit, and the device a frame later. */
  const step = (p, values) => { change(values); h.look(); p?.update() }
  return { song, h, now, change, step, player, input }
}

test('a finished grab or tape notifies recovery even if the edit was already saved', t => {
  for (const id of ['glaciermill', 'threeweirs']) {
    const glacier = id === 'glaciermill'
    const { song, player, step, input } = recorder(t, id, glacier ? { seconds: 2 } : { slot: 0, delay1: 0 })
    input.value = .25
    const p = player()
    step(p, glacier ? { take: 1, kept: 0 } : { record1: 2 })
    let saved = false
    recorders.watchHeldSounds(song.scene, () => {
      saved ||= glacier ? !!recorders.rememberGrab(song.scene)?.ice : !!recorders.rememberReels(song.scene)?.reels[0]
    })
    if (glacier) p.update(145)
    else {
      for (let i = 0; i < 22; i++) p.block()
      step(p, { record1: 0 })
      p.block()
    }
    p.close()
    assert.ok(saved, id)
  }
})

test('Undo and Redo bring back the grab that Glacier Mill had at that step', t => {
  const { song, h, now, step, player, input } = recorder(t, 'glaciermill', { seconds: 2 })
  const p = player()
  const trace = () => recorders.readHopper(now())?.trace
  // The first grab goes from sound to silence, so nothing recorded later looks like it.
  input.value = .25
  step(p, { take: 1, kept: 0 })
  p.update(64)
  input.value = 0
  p.update(64)
  const first = trace()
  assert.ok(first[0] && !first.at(-1))
  const { ice } = recorders.rememberGrab(song.scene)
  step(p, { take: 0 })
  // Another grab after Snow has the same number.
  input.value = .1
  step(p, { take: 1 })
  p.update(140)
  const second = trace()
  assert.notDeepEqual(second, first)
  assert.ok(h.undo() && h.undo())
  p.update()
  assert.deepEqual(trace(), first)
  p.update(200)
  assert.deepEqual(trace(), first, 'it does not record again')
  assert.equal(recorders.rememberGrab(song.scene).ice, ice)
  // Straight from one grab to the other, though the number stays.
  const tip = h.line.tip
  assert.ok(h.go(tip))
  p.update()
  assert.deepEqual(trace(), second)
  assert.ok(h.go(1))
  p.update()
  assert.deepEqual(trace(), first)
  p.close()
})

test('Undo of a grab that was still to come finds it once it is there', t => {
  const { h, now, step, player, input } = recorder(t, 'glaciermill', { seconds: 2 })
  const p = player()
  input.value = .25
  step(p, { take: 1, kept: 0 })
  p.update(20)
  step(p, { spray: 5 })
  p.update(140)
  const trace = recorders.readHopper(now()).trace
  step(p, { take: 0 })
  assert.ok(h.go(1))
  input.value = 0
  p.update()
  assert.deepEqual(recorders.readHopper(now()).trace, trace)
  p.close()
})

test('two Three Weirs inserts keep separate recordings through the export snapshot', t => {
  const { song, player, input } = recorder(t, 'threeweirs', { delay1: 0, level1: 100, level2: 0, level3: 0 })
  const uid = recorders.addStripDevice(song, 'Master', 'constellation:threeweirs')
  for (const [address, value] of [[undefined, .25], [uid, -.5]]) {
    input.value = value
    const p = player(song.scene, address)
    for (let i = 0; i < 20; i++) p.block()
    p.close()
  }
  const exported = {}
  recorders.copyReels(song.scene, exported)
  for (const scene of [song.scene, exported]) {
    const shelf = recorders.rememberReels(scene)
    assert.equal(shelf.reels[0].take.left[0], .25)
    assert.equal(shelf.copies.get(uid).reels[0].take.left[0], -.5)
  }
})

test('Undo of the first tape set empties the reels, and an armed one records again', async t => {
  tapes(t)
  const { song, h, step, now, player, input } = recorder(t, 'threeweirs', { delay1: 0, level1: 100, level2: 0, level3: 0 })
  // An earlier Play left something in the reels, though they are armed.
  input.value = -.3
  const earlier = player()
  for (let i = 0; i < 20; i++) earlier.block()
  earlier.close()
  assert.ok(recorders.rememberReels(song.scene).reels[0])
  const p = player()
  p.block()
  step(p, { slot: 1 })
  recorders.tapePanel(now()).load()
  await new Promise(done => setImmediate(done))
  assert.ok(p.block() > 0)
  assert.ok(h.undo())
  p.update()
  input.value = 0
  p.block()
  assert.equal(recorders.tapePanel(now()).readings[0].recording, true)
  const next = player()
  assert.ok(Math.abs(next.block()) < .01, 'the next Play has no set either')
  assert.ok(h.redo())
  p.update()
  p.block()
  assert.equal(recorders.rememberReels(song.scene).reels[0].take.left[0], Math.fround(.11))
  assert.equal(recorders.tapePanel(now()).readings[0].recording, false)
  p.close()
  next.close()
})

/** Tape sets in memory. Set 1 is positive, all others are negative. */
function tapes(t) {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open() {
    const tx = { objectStore: () => ({ get(slot) {
      const side = new Float32Array(4800).fill(slot === 1 ? .11 : -.22)
      return { result: Array(3).fill({ rate: 48000, left: side, right: side }) }
    } }) }
    const request = { result: { transaction: () => tx, close() {} } }
    setImmediate(() => { request.onsuccess(); tx.oncomplete() })
    return request
  } } })
  t.after(() => { if (old) Object.defineProperty(globalThis, 'indexedDB', old); else delete globalThis.indexedDB })
}

test('Undo brings back the tape set that played, also for an export and the next Play', async t => {
  tapes(t)
  const { song, h, now, step, player } = recorder(t, 'threeweirs', { slot: 1, delay1: 0, level1: 100, level2: 0, level3: 0 })
  const p = player()
  await p.unit.ready
  assert.ok(p.block() > 0)
  step(p, { slot: 2 })
  recorders.tapePanel(now()).load()
  await new Promise(done => setImmediate(done))
  assert.ok(p.block() < 0)
  assert.ok(h.undo())
  p.update()
  assert.ok(p.block() > 0, 'the reels that turn')
  const copy = {}
  recorders.copyReels(song.scene, copy)
  assert.ok(player(copy).block() > 0, 'an export')
  p.close()
  const next = player()
  await next.unit.ready
  assert.ok(next.block() > 0, 'the next Play')
  // The reels came back from Stop with the same sound, so an Undo of something else leaves them alone.
  step(next, { level1: 90 })
  assert.ok(h.undo())
  assert.ok(recorders.rememberReels(song.scene).reels.every(held => !held.returned))
  next.update()
  assert.ok(h.redo() && h.redo() === false)
  next.close()
})

test('Undo of Record on a reel with a loaded set gives the set back', async t => {
  tapes(t)
  const { song, h, step, player, input } = recorder(t, 'threeweirs', { slot: 1, delay1: 0, level1: 100, level2: 0, level3: 0 })
  const p = player()
  await p.unit.ready
  // It came in at 1, where an empty reel would record.
  input.value = -.5
  step(p, { record1: 2 })
  for (let i = 0; i < 20; i++) p.block()
  assert.ok(h.undo())
  p.update()
  for (let i = 0; i < 20; i++) p.block()
  assert.ok(p.block() > 0)
  assert.equal(recorders.rememberReels(song.scene).reels[0].record, 1)
  p.close()
})

test('Undo past a new recording brings back the old tape, and Redo the new one', async t => {
  tapes(t)
  const { song, h, step, player, input } = recorder(t, 'threeweirs', { slot: 1, delay1: 0, level1: 100, level2: 0, level3: 0 })
  const p = player()
  await p.unit.ready
  const tape = () => recorders.rememberReels(song.scene).reels[0].take.left[0]
  assert.equal(tape(), Math.fround(.11))
  input.value = -.5
  // The loaded set came in at 1, so only another number records.
  step(p, { record1: 2 })
  for (let i = 0; i < 20; i++) p.block()
  step(p, { record1: 0 })
  assert.equal(tape(), -.5)
  step(p, { level2: 5 })
  for (let i = 0; i < 3; i++) { assert.ok(h.undo()); p.update() }
  assert.equal(tape(), Math.fround(.11))
  input.value = 0
  assert.ok(p.block() > 0)
  for (let i = 0; i < 3; i++) { assert.ok(h.redo()); p.update() }
  assert.equal(tape(), -.5)
  assert.ok(p.block() < 0)
  p.close()
})

/** What the first Three Weirs of a song has on its reels, or the copy of this name. */
const reelsOf = (song, name) => {
  const all = recorders.rememberReels(song)
  return (name === 'threeweirs' ? all : all?.copies?.get(name))?.reels ?? []
}
/** Two strips for any number of Three Weirs, with their History. */
function weirs(t, limit) {
  const song = new recorders.MusicProject(), transport = new recorders.MusicTransport(song)
  const h = new recorders.MusicHistory(new recorders.MusicDocuments(song, transport), undefined, limit)
  t.after(() => { h.close(); transport.close(); song.close() })
  const strips = [song.addAudioTrack(), song.addAudioTrack()]
  const add = strip => { const uid = recorders.addStripDevice(song, strip, 'constellation:threeweirs'); h.look(); return uid }
  const remove = (strip, gone) => { recorders.stripDevices(song, strip).find(({ uid }) => uid === gone).remove(); h.look() }
  /** Play one of them with this level coming in, and return what stops it. */
  const play = (name, level, set) => {
    let script
    const node = () => ({ connect: n => n, disconnect() {} })
    const unit = recorders.devices.threeweirs.create({
      currentTime: 0, sampleRate: 48000, createGain: node, createScriptProcessor: () => script = node(),
    }, node(), strips[0], name)
    const { patch } = song.copies[name] ?? song.constellation.threeweirs
    unit.stream(song.scene, patch)
    unit.update({ ...patch, ...set }, 60, 120)
    for (let i = 0; i < 20; i++) script.onaudioprocess({
      inputBuffer: { length: 512, getChannelData: () => new Float32Array(512).fill(level) },
      outputBuffer: { getChannelData: () => new Float32Array(512) },
    })
    return () => unit.close()
  }
  /** What the song has for it now. An export takes the same, and the next Play. */
  const tape = name => {
    const copy = {}
    recorders.copyReels(song.scene, copy)
    return reelsOf(copy, name)[0]?.take.left[0] ?? 0
  }
  return { song, h, strips, add, remove, play, tape }
}

test('every Three Weirs has reels of its own, and History gives each of them back', t => {
  const { song, h, strips, add, remove, play, tape } = weirs(t)
  const first = 'threeweirs'
  const heard = (...names) => names.map(tape)
  assert.equal(add(strips[0]), 'constellation:threeweirs')
  const [near, far] = [add(strips[0]), add(strips[1])]
  for (const [name, level] of [[first, .125], [near, .25], [far, .5]]) play(name, level)()
  assert.deepEqual(heard(first, near, far), [.125, .25, .5], 'after Stop')
  const copy = {}
  recorders.copyReels(song.scene, copy)
  assert.deepEqual([first, near, far].map(name => reelsOf(copy, name)[0].take.left[0]), [.125, .25, .5], 'an export')

  // One of the copies goes and another one comes. Nobody else notices.
  remove(strips[0], near)
  const next = add(strips[0])
  assert.notEqual(next, near)
  assert.deepEqual(heard(first, next, far), [.125, 0, .5], 'a new one begins with empty reels')
  play(next, .75)()
  assert.deepEqual(heard(first, next, far), [.125, .75, .5])
  assert.ok(h.undo() && h.undo())
  assert.deepEqual(heard(first, near, far), [.125, .25, .5], 'Undo')
  assert.ok(h.redo() && h.redo())
  assert.deepEqual(heard(first, next, far), [.125, .75, .5], 'Redo')
  // This one leaves its first reel empty, and it stays so.
  const last = add(strips[0])
  play(last, .125, { record1: 0 })()
  remove(strips[0], last)
  play(next, -.5)()
  assert.ok(h.undo())
  assert.deepEqual(heard(first, last, far), [.125, 0, .5])
})

test('the first recording of a Three Weirs outlives the Undo of an edit before it', t => {
  const { song, h, change, player, input } = recorder(t, 'threeweirs', { delay1: 0, level1: 100, level2: 0, level3: 0 })
  song.sequence.clock(130)
  h.look()
  input.value = .25
  const p = player()
  for (let i = 0; i < 20; i++) p.block()
  p.close()
  assert.ok(h.undo())
  assert.equal(song.sequence.tempo, 120)
  change({ record1: 0 })
  input.value = 0
  const next = player()
  next.block()
  assert.ok(next.block() > .1, 'the reel turns')
  next.close()
})

// The last takes come about 0.1 s after a device goes, and Undo can be faster.
const arrivals = {
  'before the removal': ({ stop, remove }) => { stop(); remove() },
  'after the removal': ({ stop, remove }) => { remove(); stop() },
  'after Undo': ({ h, stop, remove }) => { remove(); h.undo(); stop() },
  'after Undo and Redo': ({ h, stop, remove }) => { remove(); h.undo(); h.redo(); stop() },
  'after another one took the name': ({ stop, remove, follow }) => { remove(); follow(stop) },
}
/** All ways back to the step before the removal and to the one that added the device. */
const ways = {
  'single Undos': ({ h, added, last, tape }) => {
    while (h.line.at !== last) assert.ok(h.undo())
    const before = tape()
    assert.ok(h.undo())
    return [before, tape()]
  },
  'straight to the addition': ({ h, added, last, tape }) => {
    h.go(added)
    const first = tape()
    h.go(last)
    return [tape(), first]
  },
  'straight to the step before the removal, and forward again': ({ h, added, last, tape }) => {
    h.go(last)
    const before = tape()
    h.go(added)
    const first = tape()
    assert.ok(h.redo())
    assert.equal(tape(), before)
    return [before, first]
  },
}

for (const copy of [false, true])
  test(`the last take of a removed ${copy ? 'copy of ' : ''}Three Weirs is there on every way back`, t => {
    // The first one shares its reels with the next one of its name, as in 1.30. So its takes are
    // sure to come back only if they are there when it goes.
    for (const older of ['none', 'of the same step', 'of the step that added it'])
      for (const [when, arrive] of Object.entries(arrivals).slice(0, copy ? undefined : 1))
        for (const [way, back] of Object.entries(ways)) {
          const { song, h, strips, add, remove, play, tape } = weirs(t)
          const nameOf = uid => uid.replace('constellation:', '')
          // The first one stays and has a take of its own. What is added next is a copy.
          if (copy) play(nameOf(add(strips[0])), -1)()
          const uid = add(strips[0]), name = nameOf(uid), added = h.line.at
          if (older === 'of the step that added it') play(name, .125)()
          song.sequence.clock(136)
          h.look()
          const last = h.line.at
          if (older === 'of the same step') play(name, .125)()
          const stop = play(name, .5)
          arrive({
            h, stop, added,
            remove: () => remove(strips[0], uid),
            follow: stop => { const next = nameOf(add(strips[1])); stop(); play(next, -.25)() },
          })
          const first = older === 'of the step that added it' ? .125 : .5
          assert.deepEqual(back({ h, added, last, tape: () => tape(name) }), [.5, first], [older, when, way].join(', '))
          if (copy) assert.equal(tape('threeweirs'), -1)
          h.close()
        }
  })

for (const copy of [false, true])
  test(`a ${copy ? 'copy of ' : ''}Three Weirs that came back after its removal keeps what it records then`, t => {
    const { song, h, strips, add, remove, play, tape } = weirs(t)
    if (copy) add(strips[0])
    const uid = add(strips[0]), name = uid.replace('constellation:', ''), added = h.line.at
    // A processor can be gone without a last word, for example with its audio context.
    play(name, .25)
    play(name, .125)()
    song.sequence.clock(136)
    h.look()
    const last = h.line.at
    // All other takes are there when it goes.
    remove(strips[0], uid)
    assert.ok(h.go(added))
    const stop = play(name, .5)
    // History goes on while it records, and the take comes at Stop.
    assert.ok(h.redo())
    assert.equal(h.line.at, last)
    stop()
    assert.equal(tape(name), .5)
    assert.ok(h.redo())
    assert.ok(h.undo())
    assert.equal(tape(name), .5)
  })

test('History brings no reels of one song into another', t => {
  const { song, h, strips, add, play, tape } = weirs(t)
  const name = 'threeweirs'
  add(strips[0])
  const files = [125, 130].map(tempo => { song.sequence.clock(tempo); return h.documents.save() })
  // The song itself is all that tells the devices of two opened files apart.
  h.documents.load(files[0])
  const first = h.line.at
  play(name, .25)()
  h.documents.load(files[1])
  song.sequence.clock(136)
  h.look()
  assert.ok(h.undo())
  assert.equal(tape(name), 0)
  assert.ok(h.go(first))
  assert.equal(tape(name), .25)
})

test('only History keeps the reels of a removed Three Weirs, as long as it has room', t => {
  // Ten blocks of 512 samples on two sides of three reels are 245760 bytes, as 32-bit
  // floats in rings of 2048. Room for the takes of about two devices.
  const { song, h, strips, add, remove, play, tape } = weirs(t, 500_000)
  const held = () => [...recorders.rememberReels(song.scene)?.copies?.keys() ?? []]
  // The first one of a kind has the address of its module. All others have a name each.
  add(strips[1])
  const uid = add(strips[0])
  play(uid, .25)()
  const first = h.line.at
  for (const level of [.375, .5, .625, .75]) {
    const copy = add(strips[1])
    play(copy, level)()
    remove(strips[1], copy)
    assert.deepEqual(held(), [uid])
  }
  remove(strips[0], uid)
  assert.deepEqual(held(), [])
  const next = add(strips[0])
  // Long enough to push all else out.
  for (const level of [-.25, -.5, -.75]) {
    play(next, level)()
    song.sequence.clock(120 - 20 * level)
    h.look()
  }
  assert.ok(![...h.recordings.keys()].includes(first), 'its own takes have gone')
  // It comes back without those of any other one.
  assert.ok(h.go(first))
  assert.equal(tape(uid), 0)
  assert.ok(h.go(h.line.tip))
  assert.equal(tape(next), -.75)
})

test('turning a page in any Riffle is saved and takes no step', t => {
  const song = new recorders.MusicProject(), transport = new recorders.MusicTransport(song)
  const docs = new recorders.MusicDocuments(song, transport), h = new recorders.MusicHistory(docs)
  t.after(() => { h.close(); transport.close(); song.close() })
  const uids = [0, 1].map(() => recorders.addStripDevice(song, 'Master', 'constellation:rifflelive'))
  h.look()
  const edit = {
    'constellation:rifflelive': set => song.setConstellation({
      rifflelive: { ...song.constellation.rifflelive, patch: { ...song.constellation.rifflelive.patch, ...set } },
    }),
    'copy:1': set => song.editCopy('copy:1', copy => ({ ...copy, patch: { ...copy.patch, ...set } })),
  }
  for (const uid of uids) {
    const { size } = h
    edit[uid]({ lane: 3, rules: 1 })
    h.look()
    assert.equal(h.size, size, uid + ', another page')
    edit[uid]({ lane: 4, lock: 1 })
    h.look()
    assert.equal(h.size, size + 1, uid + ', an edit of the sound')
    assert.ok(h.undo())
    assert.ok(h.redo())
  }
  const saved = JSON.parse(docs.save())
  assert.deepEqual([saved.constellation.rifflelive.patch.lane, saved.copies['copy:1'].patch.lane], [4, 4])
})

test('long recordings give way before any step does', t => {
  const { h, step, player, input } = recorder(t, 'glaciermill', { seconds: 2 }, 900_000)
  const p = player()
  for (let take = 1; take <= 4; take++) {
    input.value = take / 10
    step(p, { take, kept: 0 })
    p.update(140)
  }
  step(p, { spray: 5 })
  assert.equal(h.size, 5)
  for (let i = 0; i < 5; i++) assert.ok(h.undo())
  p.close()
})

test('Redo after an LFO modulates its own rate returns to the same edit', t => {
  const p = new MusicProject(), transport = new MusicTransport(p)
  const docs = new MusicDocuments(p, transport)
  p.audio.enabled = true
  p.audio.updateScene = () => {}
  p.addMidiTrack()
  p.connect('audioMixFallsPan', 1, true)
  p.connect('rateA', 1, true)
  p.update(.125, .125)
  p.tune({ audioWf33X: -30 })
  p.update(.25, .125)
  const h = new MusicHistory(docs)
  t.after(() => { h.close(); transport.close(); p.close() })
  p.tune({ audioWf33X: 30 })
  assert.ok(h.look())
  const size = h.size
  assert.ok(h.undo())
  assert.equal(p.settings.audioWf33X, -30)
  assert.ok(h.canRedo)
  assert.ok(h.redo())
  assert.equal(p.settings.audioWf33X, 30)
  assert.equal(h.size, size, 'Restoring the clock did not add a new branch')
})
