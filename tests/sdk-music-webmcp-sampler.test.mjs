import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desk } from './music-webmcp.mjs'

test('Sample WF-33 keeps audio private, rejects silent and overlong takes and shares Undo with the desk', async t => {
  const { call, project, transport, api } = desk(t)
  const pad = 16
  const capture = () => call('capture_pad', { pad })
  const input = new Float32Array(16)
  const render = t.mock.method(project.receiver, 'render', () => ({
    sampleRate: 48000, numberOfChannels: 2, length: input.length,
    name: 'private.wav', getChannelData: () => input,
  }))
  assert.match((await capture()).error, /WF-33/)
  await call('add_track', { kind: 'midi' })
  await call('set_input', { bus: 'Wf33', channel: 1 })
  assert.match((await capture()).error, /No notes/)
  await call('set_step', { track: 1, step: 1, velocity: 90 })
  assert.match((await capture()).error, /silent/)
  assert.equal(project.sampler.pad(pad), null)
  input[2] = 0.5
  const take = await capture()
  assert.deepEqual(take, { pad, settings: {
    start: 0, end: 16, frames: 16, channels: 2, sampleRate: 48000, root: 60, cents: 0,
    level: 100, gate: false, reverse: false,
  } })
  input.fill(0)
  assert.match((await capture()).error, /silent/)
  assert.equal(project.sampler.waveform(pad)[2], 0.5)
  assert.equal(transport.playing, false)
  assert.equal(transport.position, 0)
  assert.throws(() => api.run('capture_pad({pad:1})'))
  assert.equal(render.mock.callCount(), 3)
  await call('edit_pad', { pad, reverse: true, start: 2 })
  assert.deepEqual(await call('clear_pad', { pad }), { pad, settings: null })
  assert.equal(project.sampler.pad(pad), null)
  assert.equal(await call('undo'), true)
  assert.deepEqual(project.sampler.pad(pad), { ...take.settings, reverse: true, start: 2 })
  project.sequence.setBars(16)
  assert.match((await capture()).error, /30-second/)
  assert.equal(render.mock.callCount(), 3)
})

test('Sampler pad links follow one installed device on one channel and never expose the source', async t => {
  const { call, project, documents, api } = desk(t)
  const channel = 1, key = 'chain:chalkline'
  const links = note => call('sampler_links', { channel, note })
  const link = linked => call('link_sampler', { channel, key, linked })
  assert.ok((await link(true)).error)
  assert.deepEqual(project.tracks.midi, [])
  for (let i = 0; i < 2; i++) {
    await call('add_track', { kind: 'midi' })
    await call('add_device', { channel: i + 1, key })
  }
  await call('route_sampler', { channel: 2, baseNote: 40 })
  project.sampler.loadBuffer(5, {
    sampleRate: 48000, length: 8, numberOfChannels: 1, getChannelData: () => new Float32Array(8),
  })
  const before = documents.save()
  const summary = await links(44)
  assert.equal(summary.pad, 5)
  assert.deepEqual(summary.loadedPads, [5])
  assert.equal((await links(39)).pad, null)
  assert.equal(summary.readers.find(d => d.key === key).installed, true)
  assert.equal(api.list().find(tool => tool.name === 'music_sampler_links').annotations.readOnlyHint, true)
  assert.ok((await call('link_sampler', { channel, key: 'chain:glassfin', linked: true })).error)
  assert.ok((await call('link_sampler', { channel, key, linked: true }, AbortSignal.abort())).error)
  assert.equal(documents.save(), before)
  assert.deepEqual(await link(true), { channel, key, linked: true })
  assert.equal((await links(44)).readers.find(d => d.key === key).linked, true)
  assert.deepEqual(project.sequence.chain(channel).samplerPads, ['chalkline'])
  assert.equal(project.sequence.chain(2).samplerPads, undefined)
  const linked = documents.save()
  await link(false)
  assert.equal(documents.save(), before)
  documents.load(linked)
  assert.deepEqual(project.sequence.chain(channel).samplerPads, ['chalkline'])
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

test('Repeated sampler readers and drum kits require a matching instance before editing', async t => {
  const { call, documents } = desk(t)
  const { channel } = await call('add_track', { kind: 'midi' })
  const add = async key => (await call('add_device', { channel, key })).uid
  const key = 'chain:chalkline'
  const readers = [await add(key), await add(key)]
  const kits = [await add('chain:legowelt'), await add('chain:legowelt')]
  assert.equal(new Set([...readers, ...kits]).size, 4)
  const before = documents.save()
  const link = { channel, key, linked: true }
  const hit = { channel, pad: 1, field: 'note', value: 92 }
  for (const uid of [undefined, readers[0]]) {
    assert.ok((await call('edit_drum_pad', { ...hit, ...(uid && { uid }) })).error)
  }
  assert.ok((await call('link_sampler', link)).error)
  assert.ok((await call('link_sampler', { ...link, uid: kits[0] })).error)
  assert.equal(documents.save(), before)
  assert.equal((await call('link_sampler', { ...link, uid: readers[1] })).linked, true)
  const list = (await call('sampler_links', { channel })).readers
  assert.deepEqual(list.filter(row => row.linked).map(row => row.uid), [readers[1]])
  const note = async uid => (await call('drum_kit', { channel, uid })).pads[0].note
  const first = await note(kits[0])
  assert.equal((await call('edit_drum_pad', { ...hit, uid: kits[1] })).value, 92)
  assert.equal(await note(kits[0]), first)
  assert.equal(await note(kits[1]), 92)
  await call('remove_device', { channel, uid: kits[0] })
  assert.equal((await call('drum_kit', { channel })).pads[0].note, 92)
  assert.ok((await call('drum_pad', { channel, uid: kits[0], pad: 1 })).error)
})
