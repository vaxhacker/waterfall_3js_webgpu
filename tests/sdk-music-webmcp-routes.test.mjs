import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desk } from './music-webmcp.mjs'

test('WebMCP names and selects existing mixer tracks without opening windows or allocating strips', async t => {
  const { api, call, documents, history, project } = desk(t)
  const info = api.list().find(tool => tool.name === 'music_get_routes')
  assert.deepEqual(info.annotations, { readOnlyHint: true, untrustedContentHint: true })
  assert.deepEqual(await call('get_routes'), { selectedChannel: null, midi: [], audio: [] })
  assert.equal((await call('get_status')).selectedChannel, null)
  for (const kind of ['midi', 'midi', 'audio']) await call('add_track', { kind })
  const [bus] = project.tracks.audio
  const before = documents.save()
  const at = history.line.at
  assert.equal((await call('select_track', { channel: 1 })).channel, 1)
  assert.equal((await call('get_routes')).selectedChannel, 1)
  assert.equal(documents.save(), before)
  assert.equal(history.line.at, at)
  assert.equal((await call('list_apps')).some(app => app.open), false)
  assert.deepEqual(await call('rename_track', { channel: 1, name: '  East  ' }), { channel: 1, name: 'East' })
  await call('rename_track', { bus, name: 'West' })
  const routes = await call('get_routes', { channel: 1 })
  assert.deepEqual(routes.midi.map(row => row.title), ['East'])
  assert.deepEqual(routes.audio, [{ bus, name: 'West', title: 'West' }])
  await call('rename_track', { channel: 1, name: '' })
  assert.equal((await call('get_routes')).midi[0].title, 'MIDI 1')
  assert.equal(api.run('get_routes().audio[0].name'), 'West')
})

test('A sparse MIDI mixer reports its first visible row without changing selection on read', async t => {
  const { call, project, documents } = desk(t)
  await call('set_channel', { channel: 13, pan: 42 })
  const before = documents.save()
  const selected = project.sequence.selectedChannel
  const routes = await call('get_routes')
  assert.equal(routes.selectedChannel, 13)
  assert.deepEqual(routes.midi.map(row => row.channel), [13])
  assert.equal(project.sequence.selectedChannel, selected)
  assert.equal(documents.save(), before)
})

test('MIDI From and To share the live route graph, preserve drawn notes and round-trip through songs', async t => {
  const { call, documents, project: { sequence: s }, transport } = desk(t)
  for (let i = 0; i < 3; i++) await call('add_track', { kind: 'midi' })
  s.setStep(1, 1, { velocity: 60 })
  const route = args => call('set_midi_route', { channel: 2, ...args })
  assert.equal((await route({ from: 1, to: 3 })).monitoring, true)
  assert.deepEqual(s.routing(2), { feed: { source: 1, stage: 'channel', onStrip: true }, to: 3 })
  assert.equal(s.score(3).notes.length, 1)
  for (const stage of ['pre', 'post', 'channel-pre', 'channel']) {
    assert.equal((await route({ stage })).stage, stage)
    assert.equal(s.routing(2).feed.stage, stage)
  }
  const take = { active: true, length: 16, notes: [] }
  s.setRouting(2, { ...s.routing(2), take })
  assert.equal((await route({ stage: 'pre' })).monitoring, false)
  assert.deepEqual(s.routing(2).take, take)
  const saved = documents.save()
  assert.equal((await route({ from: 0, to: 0 })).pianoRoll, true)
  assert.deepEqual(s.routing(2), { take })
  documents.load(saved)
  assert.deepEqual(s.routing(2), { feed: { source: 1, stage: 'pre', onStrip: true }, to: 3, take })
  assert.equal(transport.playing, false)
})

test('WebMCP keeps the MIDI destination parked behind Audio To and restores removed tracks on undo', async t => {
  const { call, project, documents } = desk(t)
  for (let i = 0; i < 2; i++) await call('add_track', { kind: 'midi' })
  const channel = 1
  assert.equal((await call('set_midi_route', { channel, to: 2 })).outputControl, 'midi')
  await call('set_input', { bus: 'Wf33', channel })
  const previous = project.audioTo(channel)
  const routed = await call('set_audio_output', { channel, bus: 'new' })
  const bus = routed.audioTo
  assert.equal(routed.outputControl, 'audio')
  assert.equal(routed.to, 2)
  assert.ok(project.tracks.audio.includes(bus))
  assert.notEqual(bus, previous)
  assert.equal(project.audioTo(channel), bus)
  await call('set_audio_output', { channel, bus: 'off' })
  assert.equal(project.audioTo(channel), 'off')
  await call('set_audio_output', { channel, bus })
  const saved = documents.save()
  await call('remove_track', { bus })
  assert.equal(project.audioTo(channel), 'off')
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), saved)
  assert.deepEqual((await call('remove_track', { channel: 2 })).midi, [1])
  assert.equal(project.sequence.routing(1).to, undefined)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), saved)
  await call('set_input', { bus: 'Wf33', channel: 0 })
  const [restored] = (await call('get_routes', { channel })).midi
  assert.equal(restored.outputControl, 'midi')
  assert.equal(restored.to, 2)
})

test('Layer changes and delay use the PX source, with no partial edits on invalid or cyclic routes', async t => {
  const { call, project, documents, history } = desk(t)
  for (let i = 0; i < 3; i++) await call('add_track', { kind: 'midi' })
  const { bus } = await call('add_track', { kind: 'audio' })
  const track = 1
  assert.deepEqual((await call('set_layers', { track, channels: [2] })).layers, [2])
  assert.equal((await call('set_track_delay', { track, delayMs: 127 })).delayMs, 127)
  assert.deepEqual(project.sequence.layerChannels(track), [2])
  assert.equal(project.sequence.trackDelay(track), 127)
  const before = documents.save()
  const at = history.line.at
  for (const [name, args] of [
    ['set_midi_route', { channel: 1, from: 2, to: 3 }],
    ['set_midi_route', { channel: 1, from: 3, to: 3 }],
    ['set_midi_route', { channel: 1, from: 3, to: 16 }],
    ['set_midi_route', { channel: 1, from: 0, stage: 'pre' }],
    ['set_midi_route', { channel: 1, stage: 'post' }],
    ['set_midi_route', { channel: 1 }],
    ['set_layers', { track, channels: [2, 2] }],
    ['set_layers', { track, channels: [3, 16] }],
    ['set_layers', { track, channels: [1] }],
    ['set_track_delay', { track, delayMs: 128 }],
    ['set_audio_output', { channel: 16, bus: 'new' }],
    ['set_audio_output', { channel: 1, bus: 'unknown' }],
    ['select_track', { channel: 16 }],
    ['remove_track', { channel: 2, bus }],
    ['remove_track', {}],
    ['rename_track', { bus, name: 'bad\nname' }],
    ['rename_track', { channel: 2, name: 'x'.repeat(33) }],
  ]) assert.ok((await call(name, args)).error, name + ' ' + JSON.stringify(args))
  assert.equal(history.line.at, at)
  assert.equal(documents.save(), before)
  assert.deepEqual((await call('set_layers', { track, channels: [] })).layers, [])
})
