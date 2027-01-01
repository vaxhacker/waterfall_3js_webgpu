import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desk } from './music-webmcp.mjs'

test('WebMCP mixes each audio and return fader independently and exposes detached settings', async t => {
  const { api, call, project, transport } = desk(t)
  const { bus } = await call('add_track', { kind: 'audio' })
  const { id } = await call('add_return')
  assert.equal(id, 'C')
  const before = await call('get_mixer')
  assert.deepEqual(before.returns.map(row => row.id), ['A', 'B', 'C'])
  assert.equal(before.masterVolume, project.settings.audioLevel)
  assert.deepEqual(before.audio.map(row => row.id), [bus])
  const lookup = name => api.list().find(tool => tool.name === 'music_' + name)
  assert.deepEqual(lookup('get_mixer').annotations, { readOnlyHint: true, untrustedContentHint: true })
  assert.deepEqual(lookup('set_return').annotations, { readOnlyHint: false, untrustedContentHint: true })
  const edit = { db: -12.3, pan: -75, mute: true, solo: true }
  for (const strip of [bus, 'B', id])
    assert.deepEqual(await call('set_strip', { strip, ...edit }), { id: strip, ...edit })
  assert.equal(project.settings['audioMix' + bus + 'Dry'], edit.db)
  assert.equal(project.settings.audioTapeBLevel, edit.db)
  assert.equal(project.settings['audioMix' + project.returnChannel(id) + 'Dry'], edit.db)
  const mixed = await call('get_mixer')
  assert.deepEqual(mixed.returns[0], before.returns[0])
  assert.deepEqual(mixed.audio[0].sends, before.audio[0].sends)
  mixed.audio[0].sends.A = 5
  assert.equal(project.sendLevel(bus, 'A'), before.audio[0].sends.A)
  await call('clear_mix_switches', { field: 'solo' })
  const cleared = await call('get_mixer')
  for (const row of [cleared.audio[0], ...cleared.returns.slice(1)]) {
    assert.equal(row.mute, true)
    assert.equal(row.solo, false)
    assert.equal(row.db, edit.db)
  }
  assert.equal(cleared.masterVolume, before.masterVolume)
  assert.equal(transport.playing, false)
})

test('WebMCP audio taps and outputs share cycle checks and reject absent tracks without allocating', async t => {
  const { call, project, documents } = desk(t)
  const a = project.addAudioTrack(), b = project.addAudioTrack(), c = project.addAudioTrack()
  assert.deepEqual(await call('route_strip', { from: a, to: b }), { from: a, to: b })
  assert.deepEqual(await call('set_tap', { from: b, to: c, stage: 'mixer' }), { to: c, tap: { bus: b, stage: 'mixer' } })
  await call('route_strip', { from: 'A', to: a })
  const { audio, returns } = await call('get_mixer')
  assert.deepEqual(audio.map(row => row.to), [b, 'main', 'main'])
  assert.deepEqual(audio[2].tap, { bus: b, stage: 'mixer' })
  assert.equal(returns[0].to, a)
  assert.ok(audio[2].blockedSends.includes('A'))
  const before = documents.save()
  for (const [name, args] of [
    ['route_strip', { from: c, to: a }],
    ['set_tap', { from: a, to: b }],
    ['set_tap', { from: c, to: a }],
    ['set_send', { from: c, to: 'A', db: -6 }],
    ['set_tap', { from: 'off', to: c, stage: 'pre' }],
    ['set_tap', { from: 'Drone', to: c }],
    ['route_strip', { from: a, to: 'Drone' }],
    ['set_strip', { strip: 'Drone', db: -20 }],
    ['set_strip', { strip: a, db: -12.31, solo: true }],
    ['set_strip', { strip: a, pan: 101, mute: true }],
    ['set_strip', { strip: a }],
    ['set_return', { id: 'A', name: 'bad\nname', mode: 'pre' }],
  ]) assert.ok((await call(name, args)).error, name + JSON.stringify(args))
  assert.equal(documents.save(), before)
  assert.deepEqual(await call('set_tap', { from: 'off', to: c }), { to: c, tap: null })
  await call('route_strip', { from: a, to: 'sends' })
  assert.equal(project.submix[a], 'sends')
  await call('route_strip', { from: a, to: 'main' })
  assert.equal(project.submix[a], undefined)
})

test('WebMCP edits send levels and return switches, with limits, saved routes and undo', async t => {
  const { call, project, documents } = desk(t)
  const a = project.addAudioTrack()
  const { id } = await call('add_return')
  const lane = await call('set_return', { id, mode: 'pre', name: ' Room ' })
  assert.equal(lane.name, 'Room')
  assert.equal(lane.mode, 'pre')
  assert.ok((await call('set_strip', { strip: lane.insertStrip, db: 0 })).error)
  assert.deepEqual(project.tracks.audio, [a])
  const send = (from, patch) => call('set_send', { from, to: id, ...patch })
  assert.equal((await send(a, { db: 6 })).db, 6)
  assert.equal((await send('B', { db: -9 })).enabled, true)
  assert.equal((await send('B', { enabled: false })).enabled, false)
  assert.equal((await call('get_mixer')).returns[1].sends[id], null)
  assert.equal((await send('B', { enabled: true })).db, -60)
  assert.equal((await send('B', { db: 0 })).db, 0)
  const before = documents.save()
  assert.ok((await send('B', { db: 0.1 })).error)
  assert.ok((await send('B', { enabled: false, db: -10 })).error)
  assert.ok((await send(a, { enabled: true })).error)
  assert.ok((await call('route_strip', { from: id, to: a })).error)
  assert.equal(documents.save(), before)
  await call('clear_sends', { to: id })
  assert.equal(project.sendLevel(a, id), -60)
  assert.equal(project.sendLevel('B', id), -60)
  assert.equal(project.sendEnabled('B', id), true)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), before)
  assert.deepEqual(await call('remove_return', { id }), { returns: ['A', 'B'] })
  assert.ok((await send(a, { db: 0 })).error)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), before)
  const other = desk(t)
  other.documents.load(before)
  assert.deepEqual(await other.call('get_mixer'), await call('get_mixer'))
})

test('WaterfallScript shares the strip edits and reset keeps other paths and incoming sends', async t => {
  const { call, project, api, documents } = desk(t)
  const a = project.addAudioTrack()
  project.addReturn()
  project.setSend(a, 'A', -9)
  project.setSend('A', 'C', -12)
  project.routeReturn('A', 'sends')
  assert.deepEqual(await call('run_script', { source: 'set_strip({strip:"A",pan:29,mute:true})' }), { result: 'true' })
  assert.equal(api.run('get_mixer().returns[0].pan'), '29')
  const before = documents.save()
  assert.throws(() => api.run('set_strip({strip:"A",pan:43}); clock(150)'))
  assert.equal(documents.save(), before)
  const reset = await call('reset_strip', { strip: 'A' })
  assert.equal(reset.pan, 0)
  assert.equal(reset.mute, false)
  assert.equal(project.sendLevel(a, 'A'), -9)
  assert.equal(project.sendLevel('A', 'C'), -60)
  assert.equal(project.returnOutput('A'), 'sends')
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), before)
})

test('Return insert IDs connect the mixer and device tools, while sends keep the letter', async t => {
  const { call, project, documents } = desk(t)
  const bus = project.addAudioTrack()
  const { id } = await call('add_return')
  const { insertStrip } = (await call('get_mixer')).returns.find(row => row.id === id)
  const devices = async () => (await call('strip_devices', { strip: insertStrip })).devices
  const { uid } = await call('add_strip_device', { strip: insertStrip, key: 'strip:Gate' })
  assert.ok(uid && (await devices()).some(item => item.uid === uid))
  await call('set_send', { from: bus, to: id, db: -6 })
  const before = documents.save()
  assert.equal((await call('reset_strip', { strip: id })).id, id)
  assert.ok(!(await devices()).some(item => item.uid === uid))
  assert.equal(project.sendLevel(bus, id), -6)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), before)
})
