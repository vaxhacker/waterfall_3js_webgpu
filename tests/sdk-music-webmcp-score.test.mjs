import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desk } from './music-webmcp.mjs'

const note = { note: 72, at: 0.5, length: 1.25, velocity: 88, releaseVelocity: 0,
  bend: -0.5, pressure: 100, timbre: 32, curves: { bend: [-1, 1], pressure: [0, 127], timbre: [64] } }

test('WebMCP reads and edits the Piano Roll without losing expression, undo or the underlying source', async t => {
  const { project, transport, call, documents } = desk(t)
  const { sequence } = project
  await call('set_step', { track: 1, step: 1, velocity: 99 })
  await call('cue', { seconds: 0.25 })
  const saved = documents.save()
  const upstream = sequence.written(1).notes
  assert.equal(upstream.length, 1)
  const source = await call('get_roll', { track: 1 })
  assert.equal(source.installed, false)
  assert.equal(source.active, false)
  assert.equal(source.count, 0)
  assert.deepEqual(source.items, [])
  assert.deepEqual(documents.save(), saved)
  const firstNote = { note: 63, at: 3, velocity: 77, length: 1 }
  const change = { track: 1, offset: 0, version: source.version, deleteCount: 0, notes: [firstNote, note] }
  assert.ok((await call('splice_roll', { ...change, offset: 1 })).error)
  assert.ok((await call('set_roll', { track: 1, length: 16, notes: [{ ...note, source: '@input' }] })).error)
  assert.equal(sequence.hasRoll(1), false)
  assert.deepEqual(documents.save(), saved)
  const own = await call('splice_roll', change)
  assert.equal(own.count, 2)
  assert.equal(sequence.overlays(1), true)
  assert.equal(sequence.score(1).notes.length, 3)
  assert.equal(own.active, true)
  assert.match((await call('splice_roll', change)).error, /changed/)
  const first = await call('get_roll', { track: 1, limit: 1 })
  assert.equal(first.nextOffset, 1)
  assert.deepEqual(first.items, [firstNote])
  const last = await call('get_roll', { track: 1, offset: first.nextOffset })
  assert.deepEqual(last.items, [note])
  assert.equal(last.nextOffset, undefined)
  last.items[0].curves.bend[0] = 23
  assert.deepEqual(sequence.written(1).notes, change.notes)
  assert.equal(await call('undo'), true)
  assert.equal(sequence.hasRoll(1), false)
  assert.equal(await call('redo'), true)
  assert.deepEqual(sequence.written(1).notes, change.notes)
  const replaced = await call('set_roll', { track: 1, length: 16, notes: [] })
  assert.equal(replaced.active, false)
  assert.equal(sequence.hasRoll(1), true)
  assert.equal(sequence.score(1).notes.length, 1)
  assert.equal(sequence.written(1).notes.length, 0)
  assert.equal((await call('remove_roll', { track: 1, version: replaced.version })).installed, false)
  assert.deepEqual(sequence.written(1).notes, upstream)
  assert.equal(transport.playing, false)
  assert.equal(transport.position, 0.25)
})

test('WebMCP identifies each roll on a shared channel by the lane that owns its notes', async t => {
  const { call, project: { sequence } } = desk(t)
  for (const track of [1, 2])
    await call('set_roll', { track, length: 16, notes: [{ ...note, note: 60 + track }] })
  await call('set_track', { track: 2, channel: 1 })
  const rolls = (await call('devices', { channel: 1 })).filter(item => item.key === 'roll')
  assert.deepEqual(rolls.map(item => item.track).sort(), [1, 2])
  const { uid } = rolls.find(item => item.track === 2)
  const info = await call('get_device', { channel: 1, uid })
  assert.equal(info.track, 2)
  await call('bypass_device', { channel: 1, uid, bypassed: true })
  const own = await call('get_roll', { track: info.track })
  assert.equal(own.active, false)
  assert.equal(own.items[0].note, 62)
  await call('splice_roll', { track: info.track, offset: 0, version: own.version, deleteCount: 1, notes: [note] })
  assert.deepEqual(sequence.written(2).notes, [note])
  assert.deepEqual(sequence.score(1).notes.map(hit => hit.note), [61])
  await call('bypass_device', { channel: 1, uid, bypassed: false })
  assert.deepEqual(sequence.score(1).notes.map(hit => hit.note).sort(), [61, 72])
})

test('Roll validation rejects a bad note, curve, range or stale write without publishing any edits', async t => {
  const { project, call, documents } = desk(t)
  const args = { track: 2, length: 16, notes: [note] }
  const { version } = await call('set_roll', args)
  const before = documents.save()
  const bad = [
    { at: 15 }, { length: 0 }, { source: 'unknown' }, { velocity: 0 }, { releaseVelocity: -1 },
    { pressure: 128 }, { curves: { pressure: [] } }, { curves: { bend: [-129] } },
    { curves: { slide: [22] } }, { curves: { timbre: Array(1026).fill(4) } },
  ]
  for (const patch of bad)
    assert.ok((await call('set_roll', { ...args, notes: [note, { ...note, ...patch }] })).error)
  assert.ok((await call('set_roll', { ...args, length: 257 })).error)
  assert.ok((await call('splice_roll', { ...args, version, offset: 1, deleteCount: 1 })).error)
  assert.ok((await call('remove_roll', { track: 2, version: version - 1 })).error)
  assert.equal(project.sequence.version, version)
  assert.deepEqual(documents.save(), before)
})

test('The processed channel score is paged independently of the authored roll', async t => {
  const { call, project } = desk(t)
  const notes = Array.from({ length: 25 }, (_, i) => ({ ...note, at: i / 2, length: 0.25 }))
  assert.equal((await call('set_roll', { track: 1, length: 16, notes })).count, 25)
  await call('set_track', { track: 1, transpose: 4 })
  const before = project.sequence.version
  const voice = await call('get_score', { channel: 1 })
  assert.equal(voice.items.length, 24)
  assert.equal(voice.items[0].note, note.note + 4)
  const end = await call('get_score', { channel: 1, offset: voice.nextOffset })
  assert.equal(end.items.length, 1)
  const controls = await call('get_score', { channel: 1, part: 'controls' })
  assert.deepEqual(controls.items, project.sequence.score(1).controls.slice(0, 24))
  assert.deepEqual((await call('get_roll', { track: 1, offset: 24 })).items, notes.slice(24))
  assert.equal(project.sequence.version, before)
})

test('Inactive pattern edits and rotations keep the running slot, schedule and hidden steps intact', async t => {
  const { call, project, api } = desk(t)
  const { sequence } = project
  await call('set_step', { track: 1, step: 1, velocity: 64 })
  const before = sequence.performanceVersion
  const prepared = await call('set_note_pattern', { track: 1, slot: 0, baseNote: 61, durationMs: 42,
    steps: [{ step: 1, gate: 50, velocity: 77, releaseVelocity: 0 }, { step: 24, gate: 15 }] })
  assert.equal(prepared.playing, 1)
  assert.deepEqual(prepared.occupied, [0, 1])
  assert.equal(prepared.steps[0].releaseVelocity, 0)
  const copy = await call('copy_pattern', { track: 1, from: 0, to: 16 })
  assert.equal(copy.baseNote, 61)
  assert.equal(copy.durationMs, 42)
  assert.deepEqual(copy.steps, prepared.steps)
  const rotated = await call('rotate_pattern', { track: 1, slot: 16, by: -1 })
  assert.equal(rotated.steps[15].velocity, 77)
  assert.equal(rotated.steps[23].gate, 15)
  assert.equal(sequence.performanceVersion, before)
  assert.equal(sequence.playingSlot(1), 1)
  assert.equal(sequence.steps(1)[0].velocity, 64)
  assert.match((await call('copy_pattern', { track: 1, from: 0, to: 16 })).error, /occupied/)
  assert.equal((await call('get_note_pattern', { track: 1, slot: 16 })).steps[15].velocity, 77)
  const overwrite = await call('copy_pattern', { track: 1, from: 0, to: 16, overwrite: true })
  assert.deepEqual(overwrite.steps, prepared.steps)
  assert.equal(api.run('get_note_pattern({track:1,slot:16}).baseNote'), '61')
  assert.equal((await call('launch_pattern', { track: 1, slot: 16 })).playing, 16)
  assert.equal((await call('get_note_pattern', { track: 1 })).steps[0].gate, 50)
})

test('PX batch validation and shared cycle limits prevent partial edits', async t => {
  const { call, project } = desk(t)
  const version = project.sequence.version
  const first = { step: 1, velocity: 33, bar: 5 }
  for (const steps of [[], [first, first], [first, { step: 2 }], [first, { step: 2, gate: 0 }],
    [first, { step: 2, velocity: 33, bar: 7 }]]) {
    const reply = await call('set_note_pattern', { track: 2, baseNote: 32, steps })
    assert.ok(reply.error)
  }
  assert.equal(project.sequence.version, version)
  assert.deepEqual(project.tracks.midi, [])
})
