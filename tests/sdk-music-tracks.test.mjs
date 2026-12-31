import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MusicProject, addDevice, catalog, trackDevices } from './midi/workstation.mjs'

test('every device in the picker has one key, one kind and one folder', () => {
  const rows = catalog()
  assert.ok(rows.length >= 71)
  assert.equal(new Set(rows.map(r => r.key)).size, rows.length)
  for (const row of rows) {
    assert.ok(['midi', 'instrument', 'effect', 'modulator'].includes(row.kind), row.key)
    assert.ok(row.title && row.folder, row.key)
  }
})

test('devices on a track can be added, bypassed, moved and removed through one interface', t => {
  const project = new MusicProject()
  t.after(() => project.close())
  assert.throws(() => addDevice(project, 1, 'chain:pitch'), /No such MIDI track/)
  assert.deepEqual(project.tracks.midi, [], 'A failed add must not create a track')
  const n = project.addMidiTrack()
  const first = addDevice(project, n, 'chain:pitch')
  addDevice(project, n, 'chain:timing')
  assert.throws(() => addDevice(project, n, 'chain:nothing'), /Unknown device/)
  const titles = () => trackDevices(project, n).map(d => d.entry.title)
  assert.deepEqual(titles(), ['Transpose', 'Timing'])
  const [pitch] = trackDevices(project, n)
  assert.equal(pitch.uid, first)
  assert.deepEqual(pitch.settings.read(), { semitones: 0 })
  pitch.settings.write({ semitones: 7 })
  assert.deepEqual(trackDevices(project, n)[0].settings.read(), { semitones: 7 })
  pitch.setBypassed(true)
  assert.equal(trackDevices(project, n)[0].bypassed, true)
  pitch.moveTo(1)
  assert.deepEqual(titles(), ['Timing', 'Transpose'])
  pitch.remove()
  assert.deepEqual(titles(), ['Timing'])
  addDevice(project, n, 'chain:orbitloom')
  const { settings } = trackDevices(project, n)[1]
  assert.ok(settings.factory.length)
  const { patch } = settings.factory.at(-1)
  settings.write(patch)
  assert.deepEqual({ ...settings.read(), ...patch }, settings.read())
})
