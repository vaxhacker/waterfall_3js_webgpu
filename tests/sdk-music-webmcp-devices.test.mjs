import assert from 'node:assert/strict'
import { test } from 'node:test'
import { desk } from './music-webmcp.mjs'

async function install(call, key, channel = 1) {
  const result = await call('add_device', { channel, key })
  assert.ok(result.uid, result.error)
  return { channel, uid: result.uid }
}

test('WebMCP pages device controls and validates edits against the selected instance', async t => {
  const { api, call, documents, project, transport } = desk(t)
  for (let i = 0; i < 2; i++) await call('add_track', { kind: 'midi' })
  const one = await install(call, 'chain:glassfin')
  const two = await install(call, 'chain:glassfin', 2)
  const before = documents.save()
  const page = (await call('get_device', one)).parameters
  assert.equal(page.nextOffset, 24)
  const tail = (await call('get_device', { ...one, offset: page.nextOffset })).parameters
  assert.equal(tail.items.length + page.items.length, page.count)
  assert.equal(documents.save(), before)
  const body = page.items.find(d => d.key === 'material')
  assert.deepEqual(body.choices, ['Pearl', 'Reed', 'Alloy'])
  body.choices[0] = 'Changed'
  const read = async id => (await call('get_device', { ...id, search: 'Body' })).parameters.items[0]
  assert.equal((await read(one)).choices[0], 'Pearl')
  const edit = { ...one, key: 'material', value: 2 }
  for (const patch of [{ strip: 'Master' }, { channel: 2 }, { key: 'audioTempo' }, { value: 0.5 }, { value: 3 }])
    assert.ok((await call('set_device_parameter', { ...edit, ...patch })).error)
  assert.ok((await call('set_device_parameter', edit, AbortSignal.abort())).error)
  assert.equal(documents.save(), before)
  assert.equal((await call('set_device_parameter', edit)).value, 2)
  assert.equal((await read(one)).value, 2)
  assert.equal((await read(two)).value, 0)
  assert.equal(await call('undo'), true)
  assert.equal(documents.save(), before)
  assert.equal(project.sequence.tempo, 120)
  assert.equal(transport.playing, false)
  assert.equal(api.run('get_device({channel:1,uid:"' + one.uid + '",search:"Body"}).parameters.items[0].value'), '0')
})

test('WebMCP selects Field Recorder and enables Studio on the addressed Cabinet only', async t => {
  const { call, documents } = desk(t)
  for (let i = 0; i < 2; i++) await call('add_track', { kind: 'midi' })
  const first = await install(call, 'chain:cabinet')
  const second = await install(call, 'chain:cabinet', 2)
  const list = await call('devices', { channel: first.channel })
  assert.ok(list.some(d => d.key === 'chain:cabinet' && d.uid === first.uid))
  async function read(id, key) {
    const device = await call('get_device', { ...id, search: key })
    const parameter = device.parameters.items.find(d => d.key === key)
    assert.ok(parameter, key)
    return parameter
  }
  const capture = 'audioCabCapture'
  const response = 'audioCabResponse'
  const setup = await read(first, capture)
  const studio = await read(first, response)
  const field = setup.choices.indexOf('Field Recorder')
  assert.ok(field >= 0)
  assert.notEqual(setup.value, field)
  assert.equal(studio.value, 0)
  const before = documents.save()
  const edit = { ...first, key: response, value: 1 }
  for (const bad of [{ channel: second.channel }, { key: 'audioFieldRigResponse' }, { value: 0.5 }])
    assert.ok((await call('set_device_parameter', { ...edit, ...bad })).error)
  assert.equal(documents.save(), before)
  async function set(key, value) {
    assert.equal((await call('set_device_parameter', { ...first, key, value })).value, value)
    assert.equal((await read(first, key)).value, value)
  }
  await set(capture, field)
  await set(response, 1)
  assert.equal((await read(first, capture)).value, field)
  assert.equal((await read(second, capture)).value, setup.value)
  assert.equal((await read(second, response)).value, studio.value)
  await set(response, studio.value)
  await set(capture, setup.value)
})

test('WebMCP loads presets and moves or removes a MIDI processor through the live chain', async t => {
  const { api, call, documents, project } = desk(t)
  await call('add_track', { kind: 'midi' })
  const pitch = await install(call, 'chain:pitch')
  await install(call, 'chain:range')
  assert.deepEqual(api.list().find(t => t.name === 'music_device_presets').annotations,
    { readOnlyHint: true, untrustedContentHint: true })
  const { items } = await call('device_presets', { ...pitch, search: 'fifth' })
  assert.equal(items.length, 1)
  assert.equal((await call('load_device_preset', { ...pitch, preset: items[0].id })).edited, false)
  assert.equal(project.sequence.chain(1).values.semitones, 7)
  assert.deepEqual((await call('get_device', pitch)).moves, [1])
  const before = documents.save()
  assert.ok((await call('move_device', { ...pitch, index: 3 })).error)
  assert.ok((await call('load_device_preset', { ...pitch, preset: 'missing' })).error)
  assert.equal(documents.save(), before)
  assert.equal((await call('move_device', { ...pitch, index: 1 })).index, 1)
  assert.deepEqual(project.sequence.chain(1).order, ['range', 'pitch'])
  assert.equal((await call('remove_device', pitch)).removed, pitch.uid)
  assert.ok((await call('get_device', pitch)).error)
  assert.ok((await call('remove_device', pitch)).error)
  assert.equal(await call('undo'), true)
  assert.equal((await call('device_presets', pitch)).current.id, items[0].id)
})

test('WebMCP uses the mixer rack on Main, tracks and returns, including fixed and linked inserts', async t => {
  const { call, documents, project } = desk(t)
  const { bus } = await call('add_track', { kind: 'audio' })
  const ids = (await call('strip_devices')).strips.map(s => s.id)
  assert.ok(ids.includes('Master') && ids.includes(bus) && ids.includes(project.returnChannel('A')))
  const strip = 'Master'
  const options = await call('strip_devices', { strip, search: 'Avenue' })
  assert.ok(options.available.items.some(s => s.key === 'strip:Avenue'))
  const args = { strip, key: 'strip:Avenue' }
  const avenue = await call('add_strip_device', args)
  assert.ok(avenue.uid, avenue.error)
  assert.equal((await call('set_device_parameter', { ...avenue, key: 'Ltrim', value: -6 })).value, -6)
  assert.equal(project.settings.avenue.Master.patch.Rtrim, -6)
  const copy = await call('add_strip_device', args)
  assert.ok(copy.uid && copy.uid !== avenue.uid)
  assert.equal((await call('set_device_parameter', { ...copy, key: 'Ltrim', value: 4 })).value, 4)
  assert.equal(project.settings.avenue.Master.patch.Ltrim, -6)
  assert.equal((await call('remove_device', copy)).removed, copy.uid)
  const before = documents.save()
  assert.ok((await call('add_strip_device', { strip, key: 'chain:pitch' })).error)
  assert.ok((await call('move_device', { ...avenue, index: 0 })).error)
  assert.ok((await call('remove_device', { ...avenue, strip: bus })).error)
  assert.equal(documents.save(), before)
  assert.equal((await call('bypass_strip_device', { ...avenue, bypassed: true })).bypassed, true)
  for (const on of ['A', bus]) {
    const insert = await call('add_strip_device', { strip: on, key: 'strip:Gate' })
    assert.ok(insert.uid, insert.error)
    const first = (await call('get_device', insert)).parameters.items[0]
    const value = first.value === first.min ? first.max : first.min
    const changed = await call('set_device_parameter', { ...insert, key: first.key, value })
    assert.equal(changed.value, value, changed.error)
    assert.equal(project.settings[first.studioKey], value)
    const drive = await call('add_strip_device', { strip: on, key: 'strip:Drive' })
    assert.equal((await call('move_device', { ...drive, index: 0 })).index, 0)
    assert.equal((await call('strip_devices', { strip: on })).devices[0].uid, drive.uid)
    assert.equal((await call('remove_device', drive)).removed, drive.uid)
  }
})

test('WebMCP checks One Wave trim against the other edge and keeps clock controls out of presets', async t => {
  const { call, project } = desk(t)
  await call('add_track', { kind: 'midi' })
  const wave = await install(call, 'chain:onewave')
  const set = (key, value) => call('set_device_parameter', { ...wave, key, value })
  assert.equal((await set('end', 40)).value, 40)
  assert.ok((await set('start', 40)).error)
  assert.equal((await set('start', 39)).value, 39)
  const wf = await install(call, 'wf33')
  const dials = await call('get_device', { ...wf, search: 'audioWf33X' })
  assert.equal(dials.parameters.items[0].studioKey, 'audioWf33X')
  assert.ok((await call('set_device_parameter', { ...wf, key: 'audioTempo', value: 145 })).error)
  assert.equal(project.sequence.tempo, 120)
})

test('WebMCP follows actual EQ+ stops and shares one insert between the mixer and its MIDI tracks', async t => {
  const { call, documents, project } = desk(t)
  await call('add_track', { kind: 'midi' })
  await call('add_track', { kind: 'midi' })
  const eq = await install(call, 'strip:EQ+:classic')
  const strip = project.audioTo(1)
  project.routeAudio(2, strip)
  const info = await call('get_device', { ...eq, search: 'aHz' })
  assert.deepEqual(info.shared, [2])
  assert.deepEqual(info.parameters.items[0].stops, [35, 60, 110, 220])
  const before = documents.save()
  assert.ok((await call('set_device_parameter', { ...eq, key: 'aHz', value: 75 })).error)
  assert.equal(documents.save(), before)
  const edit = { strip, uid: eq.uid, key: 'aHz', value: 220 }
  assert.equal((await call('set_device_parameter', edit)).value, 220)
  const other = await call('get_device', { channel: 2, uid: eq.uid, search: 'aHz' })
  assert.equal(other.parameters.items[0].value, 220)
})

test('WebMCP edits an installed Constellation instrument without rewiring its slot', async t => {
  const { call, project } = desk(t)
  await call('add_track', { kind: 'midi' })
  const item = await install(call, 'constellation:tinharp')
  const { parameters } = await call('get_device', item)
  const dial = parameters.items.find(({ min, max }) => min < max)
  assert.ok(dial)
  const initial = project.constellation.tinharp
  const value = dial.value === dial.min ? dial.max : dial.min
  const edit = await call('set_device_parameter', { ...item, key: dial.key, value })
  assert.equal(edit.value, value, edit.error)
  assert.deepEqual(project.constellation.tinharp, {
    ...initial, patch: { ...initial.patch, [dial.key]: value },
  })
})

test('Repeated phrase generators layer only the selected instance', async t => {
  const { call } = desk(t)
  await call('add_track', { kind: 'midi' })
  const left = await install(call, 'chain:orbitloom')
  const right = await install(call, 'chain:orbitloom')
  const layer = async address => (await call('get_device', { ...address, search: 'layered' })).parameters.items[0].value
  assert.notEqual(left.uid, right.uid)
  const before = await layer(left)
  const value = 1 - await layer(right)
  assert.equal((await call('set_device_parameter', { ...right, key: 'layered', value })).value, value)
  assert.equal(await layer(left), before)
  assert.equal(await layer(right), value)
})
