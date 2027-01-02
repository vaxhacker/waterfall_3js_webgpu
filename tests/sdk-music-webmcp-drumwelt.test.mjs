import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desk } from './music-webmcp.mjs'

test('No recording or sampler commands remain in Music or WaterfallScript', async t => {
  const { api, call } = desk(t)
  const tools = api.list().map(tool => tool.name)
  const commands = JSON.parse((await call('run_script', { source: 'help()' })).result)
  const retired = ['sampler_bank', 'route_sampler', 'pad_source', 'edit_pad', 'capture_pad', 'clear_pad', 'sampler_links', 'link_sampler']
  for (const name of retired) {
    assert.ok(!tools.includes('music_' + name), name)
    assert.ok(!commands.includes(name), name)
  }
})

test('DRUMWELT exposes sounding pad assignments, constrained trim and slice markers with one edit per undo', async t => {
  const { call, api, documents } = desk(t)
  const channel = 1, pad = 2
  const edit = (field, value) => call('edit_drum_pad', { channel, pad, field, value })
  const controls = (search = '', offset = 0) => call('drum_pad', { channel, pad, search, offset })
  const field = async key => (await controls(key)).items.find(d => d.field === key)
  assert.ok((await edit('note', 36)).error)
  await call('add_track', { kind: 'midi' })
  await call('add_device', { channel, key: 'chain:legowelt' })
  const initial = documents.save()
  const kit = await call('drum_kit', { channel, note: 36 })
  assert.equal(kit.pads.length, 16)
  assert.deepEqual(kit.triggers, [1])
  assert.equal((await controls()).nextOffset, 24)
  assert.equal((await controls('', 24)).items.length, 24)
  assert.equal((await field('cut1')), undefined)
  assert.equal(documents.save(), initial)
  assert.equal((await edit('note', 36)).value, 36)
  assert.deepEqual((await call('drum_kit', { channel, note: 52 })).triggers, [1, 2])
  assert.equal(api.run('drum_kit({channel:1}).pads[1].note'), '36')
  await edit('start', 12.5)
  assert.equal((await field('end')).min, 13.5)
  await edit('chop', 4)
  assert.equal((await field('cut1')).value, 25)
  await edit('cut2', 62.25)
  assert.equal((await field('cut1')).max, 61.25)
  const previous = documents.save()
  for (const [key, value] of [['end', 12], ['note', 128], ['cut1', 62], ['cut4', 99], ['chop', 3.5], ['__proto__', 1]])
    assert.ok((await edit(key, value)).error, key)
  assert.equal(documents.save(), previous)
  await edit('chop', 2)
  assert.equal((await field('cut1')).value, 50)
  assert.equal(await field('cut2'), undefined)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), previous)
})

test('Repeated drum kits require a matching instance before editing', async t => {
  const { call, documents } = desk(t)
  const { channel } = await call('add_track', { kind: 'midi' })
  const add = async key => (await call('add_device', { channel, key })).uid
  const key = 'chain:chalkline'
  const readers = [await add(key), await add(key)]
  const kits = [await add('chain:legowelt'), await add('chain:legowelt')]
  assert.equal(new Set([...readers, ...kits]).size, 4)
  const before = documents.save()
  const hit = { channel, pad: 1, field: 'note', value: 92 }
  for (const uid of [undefined, readers[0]]) {
    assert.ok((await call('edit_drum_pad', { ...hit, ...(uid && { uid }) })).error)
  }
  assert.equal(documents.save(), before)
  const note = async uid => (await call('drum_kit', { channel, uid })).pads[0].note
  const first = await note(kits[0])
  assert.equal((await call('edit_drum_pad', { ...hit, uid: kits[1] })).value, 92)
  assert.equal(await note(kits[0]), first)
  assert.equal(await note(kits[1]), 92)
  await call('remove_device', { channel, uid: kits[0] })
  assert.equal((await call('drum_kit', { channel })).pads[0].note, 92)
  assert.ok((await call('drum_pad', { channel, uid: kits[0], pad: 1 })).error)
})
