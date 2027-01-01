import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { desk } from './music-webmcp.mjs'

test('Music tools advertise their real schemas and reject unsupported or cancelled calls before editing', async t => {
  const { api, call, documents } = desk(t)
  const tools = api.list()
  const guide = readFileSync(new URL('../examples/mixer/waterfallmusic/README.md', import.meta.url), 'utf8')
  const rows = guide.split(/\|\s*Area\s*\|\s*Tools following `music_`\s*\|/)[1].split('\n\n')[0]
  const documented = Array.from(rows.matchAll(/`([a-z0-9_]+)`/g), m => 'music_' + m[1])
  assert.deepEqual(documented.sort(), tools.map(t => t.name).sort())
  const before = documents.save()
  const commands = JSON.parse((await call('run_script', { source: 'help()' })).result)
  const pageOnly = new Set(['transport', 'read_song', 'open_song', 'swap_song',
    'list_apps', 'find_apps', 'set_app', 'run_script'])
  assert.equal(new Set(tools.map(t => t.name)).size, tools.length)
  assert.equal(new Set(commands).size, commands.length)
  for (const { name, annotations, inputSchema } of tools) {
    const id = name.slice('music_'.length)
    assert.match(name, /^music_[a-z0-9_]+$/)
    assert.equal(typeof annotations.readOnlyHint, 'boolean')
    assert.equal(inputSchema.additionalProperties, false)
    for (const key of inputSchema.required) assert.ok(Object.hasOwn(inputSchema.properties, key), name)
    assert.equal(commands.includes(id), !pageOnly.has(id), id)
    assert.ok((await call(id, { unexpected: true })).error, name)
    assert.match((await call(id, {}, AbortSignal.abort())).error, /cancelled/, name)
  }
  assert.equal(documents.save(), before)
  assert.equal((await call('find_apps', { search: 'mixer', open: false })).items[0].id, 'midi')
  await call('set_app', { id: 'midi', open: true })
  assert.equal((await call('find_apps', { open: true })).items[0].active, true)
  assert.equal((await call('read_history')).at, 0)
  api.close()
  assert.ok((await call('set_clock', { tempo: 241 })).error)
  assert.equal(documents.save(), before)
})

test('Song clock, meter, key and loop range share the actual transport', async t => {
  const { call, transport, documents } = desk(t)
  const clock = await call('set_clock', { tempo: 142, length: 12, unit: 8, swing: 15, bars: 3 })
  assert.deepEqual(clock.signature, { beats: 6, unit: 8 })
  assert.equal(clock.songSteps, 36)
  const key = { root: 5, scale: 'Major' }
  assert.deepEqual(await call('set_key', key), { key })
  const range = { start: 12, length: 24 }
  assert.deepEqual(await call('set_loop_range', range), range)
  await call('repeat', { loop: true, pingPong: true })
  const state = await call('get_status')
  assert.equal(state.pingPong, true)
  assert.deepEqual(state.key, key)
  assert.deepEqual(transport.loopRange, state.loopRange)
  const before = documents.save()
  for (const [tool, args] of [
    ['set_clock', { tempo: 60, length: 7, unit: 8, bars: 6 }],
    ['set_loop_range', { start: 13, length: 24 }], ['set_loop_range', { length: 1 }],
    ['set_key', { scale: 'Minor' }], ['set_key', { scale: 'Chromatic', root: 1 }],
  ]) {
    assert.ok((await call(tool, args)).error, tool)
    assert.equal(documents.save(), before, tool)
  }
  assert.deepEqual(await call('set_loop_range'), { start: 0, length: 36 })
  assert.deepEqual(await call('set_key', { scale: 'Chromatic' }), { key: null })
  assert.equal((await call('set_clock', { tempo: 132, bars: 0 })).chosenBars, null)
  assert.equal(transport.playing, false)
})

test('WebMCP uses the Song Files reader, validates before replacing and can swap back', async t => {
  const { call, documents, api } = desk(t)
  const original = await call('read_song')
  assert.equal(original.json, documents.save())
  assert.ok(api.list().find(t => t.name === 'music_read_song').annotations.untrustedContentHint)
  assert.ok((await call('swap_song')).error)
  await call('add_track', { kind: 'midi' })
  await call('rename_track', { channel: 1, name: 'West' })
  const { json } = await call('read_song')
  assert.equal(JSON.parse(json).mixer.midiNames[0], 'West')
  for (const text of ['{}', '{"__proto__":1}', json.slice(1), json.replace('"tempo":120', '"tempo":301')]) {
    assert.ok((await call('open_song', { json: text })).error)
    assert.equal(documents.save(), json)
    assert.equal(documents.canRevert, false)
  }
  // Portable songs can exceed the SDK's ordinary argument budget.
  assert.equal((await call('open_song', { json: ' '.repeat(40000) + original.json })).error, undefined)
  assert.equal(documents.save(), original.json)
  assert.equal((await call('swap_song')).error, undefined)
  assert.equal(documents.save(), json)
  assert.equal((await call('run_script', { source: 'read_song()' })).result, undefined)
  assert.equal((await call('read_history')).items[0].name, 'Open song')
})

test('WebMCP can follow either history branch without exposing private step state', async t => {
  const { call, documents } = desk(t)
  await call('set_clock', { tempo: 129 })
  const first = (await call('read_history')).at
  await call('set_clock', { tempo: 187 })
  const second = (await call('read_history')).at
  assert.ok(second > first)
  assert.equal(await call('undo'), true)
  await call('set_clock', { tempo: 190 })
  const branch = await call('read_history')
  assert.deepEqual(branch.items.slice(0, 2).map(row => row.parent), [first, first])
  assert.ok(!JSON.stringify(branch).includes('"local"'))
  const detail = await call('read_history', { step: second })
  assert.ok(detail.items.some(x => x.path[0] === 'tempo' && x.before === 129 && x.after === 187))
  assert.equal((await call('go_to_step', { step: second })).at, second)
  assert.equal((await call('get_status')).tempo, 187)
  const saved = documents.save()
  assert.ok((await call('go_to_step', { step: 1000000 })).error)
  assert.equal(documents.save(), saved)
  assert.equal((await call('go_to_step', { step: 0 })).at, 0)
  assert.equal((await call('get_status')).tempo, 120)
})

test('A private binding preview and exact dial reads leave the live desk unchanged', async t => {
  const { call, documents, controls } = desk(t)
  const source = 'key:j', id = '@midi1.volume'
  const { revision } = await call('bindings')
  const edits = [{ action: 'set', source, target: '+' + id, amount: 100, mode: 'Absolute' }]
  assert.equal((await call('edit_bindings', { revision, edits })).error, undefined)
  const before = documents.save()
  const result = await call('get_binding_preview', { source, level: 100, releaseMs: 4000 })
  assert.deepEqual(result.outputs.find(link => link.target === '+' + id), { target: '+' + id, held: 100, released: 0 })
  assert.equal(controls.devices.testing, false)
  assert.equal(documents.save(), before)
  const ids = ['@studio.audioLevel', id]
  const rows = await call('get_dials', { ids })
  assert.deepEqual(rows.map(row => row.id), ids)
  assert.deepEqual(rows.map(row => row.value), ids.map(controls.read))
  assert.ok((await call('get_dials', { ids: ['constructor'] })).error)
  assert.equal((await call('find_dials')).nextOffset, 24)
})

test('Dial batches check every address and step before a single undoable edit', async t => {
  const { call, documents } = desk(t)
  await call('add_track', {kind: 'midi'})
  const edits = [{ id: '@studio.audioSwing', value: 23 }, { id: '@midi1.pan', value: 29 }]
  const before = documents.save()
  for (const invalid of [edits[0], {id: '@midi2.pan', value: 25}, {id: '@midi1.volume', value: 12.5}]) {
    assert.ok((await call('set_dials', {edits: [...edits, invalid]})).error)
    assert.equal(documents.save(), before)
  }
  const result = await call('set_dials', {edits})
  assert.deepEqual(result.map(({ id, value }) => ({ id, value })), edits)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), before)
})

test('Modulation edits check destination units and keep disconnected values for later', async t => {
  const { call, documents } = desk(t)
  const key = 'audioWf33X'
  const read = async () => (await call('get_modulation', { key })).items[0]
  const { min, max } = await read()
  const range = { min, max, scale: 75, curve: 1.5 }
  const edit = { key, source: 'A', enabled: true, range, amount: -0.5 }
  assert.equal((await call('modulate', edit)).mask & 1, 1)
  const before = documents.save()
  assert.ok((await call('modulate', { ...edit, range: { ...range, max: max + 1 } })).error)
  assert.equal(documents.save(), before)
  await call('modulate', {key, source:'A', enabled:false})
  assert.deepEqual((await read()).sources[0], { source: 'A', enabled:false, range, amount: -0.5 })
  await call('modulate', {key, source:'A', enabled:true, clearRange:true})
  assert.equal((await read()).sources[0].range, null)
})

test('Cancelled audio startup cannot resume or interrupt a newer transport request', async t => {
  const { project, transport, call } = desk(t)
  const requests = []
  t.mock.method(project.audio, 'resume', () => new Promise(resolve => requests.push(resolve)))
  const controller = new AbortController()
  const pending = call('transport', { action: 'play' }, controller.signal)
  assert.equal(transport.starting, true)
  controller.abort()
  assert.equal(transport.starting, false)
  const local = transport.play()
  requests[0]()
  assert.match((await pending).error, /cancelled/)
  assert.equal(transport.starting, true)
  transport.stop()
  requests[1]()
  await local
  assert.equal(transport.playing, false)
})

for (const edit of ['tempo', 'loop', 'output']) {
  test('a cancelled Play cannot restart after a ' + edit + ' change during startup', async t => {
    const { project, transport, call } = desk(t)
    const requests = []
    t.mock.method(project.audio, 'resume', () => new Promise(resolve => requests.push(resolve)))
    const controller = new AbortController()
    const pending = call('transport', { action: 'play' }, controller.signal)
    if (edit === 'tempo') project.sequence.clock(project.sequence.tempo === 120 ? 130 : 120)
    else if (edit === 'loop') transport.loop = !transport.loop
    else transport.reopen()
    assert.equal(requests.length, 2)
    controller.abort()
    assert.equal(transport.starting, false)
    const local = transport.play()
    requests[1]()
    requests[0]()
    assert.match((await pending).error, /cancelled/)
    assert.equal(transport.starting, true)
    transport.stop()
    requests[2]()
    await local
    assert.equal(transport.playing, false)
  })
}
