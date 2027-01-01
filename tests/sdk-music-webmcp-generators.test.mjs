import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generators } from './midi/workstation.mjs'
import { desk } from './music-webmcp.mjs'

async function install(call, ...keys) {
  const { channel } = await call('add_track', { kind: 'midi' })
  for (const key of keys) assert.ok((await call('add_device', { channel, key })).uid, key)
  return channel
}

test('Generator discovery covers every registered model and returns JSON data only', async t => {
  const { call, api, project } = desk(t)
  const ids = Object.keys(generators)
  const track = project.addMidiTrack()
  project.sequence.setGenerator(track, {
    active: null, patches: {}, stages: ids.map(id => ({ id, after: 0, bypass: true })),
  })
  const tool = api.list().find(item => item.name === 'music_get_generator')
  assert.equal(tool.annotations.readOnlyHint, true)
  assert.deepEqual(tool.inputSchema.properties.id.enum, ids)
  const listed = []
  let offset = 0
  do {
    const page = await call('get_generators', { track, offset })
    listed.push(...page.items.map(row => row.id))
    offset = page.nextOffset
  } while (offset !== undefined)
  assert.deepEqual(listed, ids)
  for (const id of ids) {
    const result = await call('get_generator', { id, track })
    assert.ok(result.items?.length, id)
    assert.equal(result.bypassed, true)
    assert.deepEqual(JSON.parse(JSON.stringify(result)), result, id)
  }
})

test('Generator discovery reads actual layers, pattern controls and choices without starting playback', async t => {
  const { call, documents, api, transport, project } = desk(t)
  assert.equal((await call('get_generators')).count, 0)
  const track = await install(call, 'generator:rill')
  const id = 'rill'
  const before = documents.save()
  const [row] = (await call('get_generators', { search: 'TIDE' })).items
  assert.equal(row.id, id)
  assert.equal(row.track, track)
  assert.equal(row.channel, track)
  assert.equal(row.layer, false)
  const first = await call('get_generator', { track, id })
  const second = await call('get_generator', { track, id, offset: first.nextOffset })
  assert.equal(first.nextOffset, 24)
  assert.ok(second.items.length)
  assert.notEqual(second.items[0].key, first.items[0].key)
  const scale = first.items.find(d => d.key === 'scale')
  const expected = scale.choices[0]
  scale.choices[0] = 'changed outside the desk'
  assert.equal((await call('get_generator', { track, id, search: 'scale' })).items[0].choices[0], expected)
  assert.equal(api.run('get_generators().items[0].id'), 'rill')
  assert.equal(documents.save(), before)
  const edits = [{ key: 'clock15', value: 5 }, { key: 'scale', value: 2 }]
  assert.equal((await call('set_generator', { track, id, layer: true, edits })).layer, true)
  assert.equal(project.sequence.generator(track).patches.rill.clock15, 5)
  assert.equal(project.sequence.generator(track).patches.rill.scale, 2)
  assert.equal(transport.playing, false)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), before)
  assert.equal(await call('redo'), true)
  assert.equal((await call('get_generator', { track, id })).layer, true)
})

test('Generator edits preserve sibling stages, order and bypass, and reject an entire bad patch', async t => {
  const { call, project, documents } = desk(t)
  const track = await install(call, 'generator:rill', 'chain:pitch', 'generator:pitchpool')
  const uid = (await call('devices', { channel: track })).find(d => d.key === 'generator:pitchpool').uid
  await call('bypass_device', { channel: track, uid, bypassed: true })
  const id = 'pitchpool'
  const before = documents.save()
  const snapshot = project.sequence.generator(track)
  const one = { key: 'root', value: 4 }
  for (const args of [
    {}, { edits: [one, one] }, { edits: [one, { key: 'octaveUp', value: 1 }] },
    { edits: [one, { key: 'scale', value: -1 }] }, { edits: [{ ...one, value: 1.5 }] },
    { id: 'millrace', layer: true }, { id: 'constructor', layer: false },
    { track: 16, layer: true }, { edits: [one, { key: '__proto__', value: 1 }] },
  ]) {
    assert.ok((await call('set_generator', { id, track, ...args })).error, JSON.stringify(args))
    assert.equal(documents.save(), before)
  }
  const change = await call('set_generator', { track, id, layer: false, edits: [one] })
  assert.equal(change.bypassed, true)
  assert.equal(change.after, 1)
  assert.equal(change.layer, false)
  const next = project.sequence.generator(track)
  assert.equal(next.patches.pitchpool.root, 4)
  assert.deepEqual(next.patches.rill, snapshot.patches.rill)
  assert.deepEqual(next.stages.map(s => s.id), snapshot.stages.map(s => s.id))
  assert.equal((await call('get_generator', { id, track, search: 'octaveUp' })).count, 0)
})

test('Constellation applies slot controls and moves one output without duplicating routes', async t => {
  const { call, project, documents, transport } = desk(t)
  const channel = await install(call, 'constellation:sounding', 'constellation:foreverfalls')
  const id = 'sounding'
  const target = 'foreverfalls/gain'
  const before = documents.save()
  const row = await call('get_constellation', { id, search: 'trim' })
  assert.equal(row.channel, channel)
  assert.equal(row.parameters.items[0].key, 'trim')
  assert.deepEqual(row.outputs, ['', '', '', ''])
  const options = await call('find_constellation_targets', { id, search: 'foreverfalls' })
  assert.ok(options.items.some(d => d.key === target && d.on))
  assert.ok(!options.items.some(d => d.key === 'foreverfalls/interval'))
  assert.equal(documents.save(), before)
  const edit = await call('set_constellation', { id, level: 52, edits: [{ key: 'trim', value: 6 }] })
  assert.equal(edit.level, 52)
  assert.equal(project.constellation[id].patch.trim, 6)
  const wire = args => call('route_constellation', { id, ...args })
  const first = await wire({ source: 'Drums', target, output: 1 })
  assert.equal(first.source, 'Drums')
  assert.deepEqual(first.outputs, [target, '', '', ''])
  assert.deepEqual((await wire({ target, output: 3 })).outputs, ['', '', target, ''])
  const saved = documents.save()
  assert.deepEqual((await wire({ target: '', output: 3 })).outputs, ['', '', '', ''])
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), saved)
  assert.equal(await call('redo'), true)
  documents.load(saved)
  assert.equal(project.constellation[id].destinations[2], target)
  assert.equal(project.constellation[id].source, 'Drums')
  assert.equal(transport.playing, false)
})

test('Constellation refuses inactive, occupied or circular wiring without changing slots or MIDI triggers', async t => {
  const { call, documents } = desk(t)
  await install(call, 'constellation:sounding', 'constellation:cascade8')
  const id = 'sounding'
  const other = 'cascade8'
  const target = 'cascade8/velocityDepth'
  const wire = args => call('route_constellation', { id, output: 1, ...args })
  assert.equal((await wire({ target })).outputs[0], target)
  const available = await call('find_constellation_targets', { id: other, search: 'sounding/trim' })
  assert.equal(available.count, 0)
  const before = documents.save()
  for (const args of [
    { target: 'sounding/trim' }, { id: other, target: 'sounding/trim' },
    { target: 'foreverfalls/interval', source: 'Synth' }, { id: 'constructor', target: '' },
    { output: 5, target: '' }, { source: 'Drone' }, { id: other, target: '', source: 'Synth' },
  ]) assert.ok((await wire(args)).error, JSON.stringify(args))
  for (const key of ['noteSource', 'manual', 'unknown'])
    assert.ok((await call('set_constellation', { id: other, level: 11, edits: [{ key, value: 0 }] })).error)
  assert.equal(documents.save(), before)
  const gain = 'foreverfalls/gain'
  assert.equal((await wire({ output: 2, target: gain })).outputs[1], gain)
  assert.ok((await wire({ id: other, target: gain })).error)
  assert.equal((await call('get_constellation', { id })).outputs[1], gain)
})
