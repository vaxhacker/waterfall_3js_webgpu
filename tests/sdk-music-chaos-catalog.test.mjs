import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicProject, addDevice, avenueDials, catalog, constellation, controls, deviceBank, deviceKeys,
  generators, midiControls, trackDevices, vintageUnits,
} from './midi/workstation.mjs'
import { period, random, rounds, seed } from './music-chaos.mjs'

// The pattern cells and sampler use the MIDI value ranges. The sampler
// needs room above its first key for fifteen more pads.
const cells = {
  baseNote: [0, 127], durationMs: [0, 9999], note: [0, 127], velocity: [0, 127], gate: [1, 100],
  releaseVelocity: [-1, 127], bar: [1, 16], shift: [0, 16], time: [1, 31], delayMs: [0, 499], keyPad: [0, 16],
}

// Use the ranges of the installed circuit and strip. Some strip controls
// travel less far than their counterparts on Main. Include custom editors'
// hidden pattern data, but leave actions and non-numeric settings alone.
function parameters(device, patch) {
  const [bank, id] = device.entry.key.split(':')
  const model = bank === 'chain' ? deviceBank.get(id)
    : bank === 'constellation' ? constellation[id] : bank === 'generator' ? generators[id] : undefined
  if (model) return model.dials.filter(d => !d.actionOnly && Object.hasOwn(patch, d.key))
  if (bank === 'strip' && id === 'EQ+') return vintageUnits.find(v => v.id === patch.model).dials
  const names = bank === 'strip' && id !== 'Avenue' ? deviceKeys(device.bus) : undefined
  return Object.keys(patch).filter(key => typeof patch[key] === 'number').map(key => {
    if (bank === 'chain') return { key, step: 1, ...midiControls[key] }
    if (bank === 'px' || bank === 'sampler') {
      const [min, max] = cells[key.replace(/\d+$/, '')]
      return { key, min, max: bank === 'sampler' && key === 'baseNote' ? 112 : max, step: 1 }
    }
    if (bank === 'strip' && id === 'Avenue') return { key, ...avenueDials[key] }
    const [, min, max, step] = controls[names ? names[key] : key]
    return { key, min, max, step }
  })
}

function valueFor({ min, max, step, stops, reserved }, fraction) {
  if (stops) return stops[Math.round(fraction * (stops.length - 1))]
  const tick = Math.round(fraction * Math.round((max - min) / step))
  const value = fraction === 1 ? max : Math.min(max, Number((min + tick * step).toFixed(9)))
  return reserved?.includes(value) ? min : value
}

function exercise(project, key) {
  const rng = random(key)
  const n = project.addMidiTrack()
  const devices = () => trackDevices(project, n)
  const uid = devices().find(d => d.entry.key === key)?.uid ?? addDevice(project, n, key)
  const find = () => devices().find(d => d.uid === uid)
  const device = find()
  if (key === 'chain:piano') {
    assert.equal(device.settings, undefined)
    for (const note of [0, 127]) {
      const voice = project.sequence.pianoVoice(n, note, 127)
      assert.deepEqual(voice.score(n).notes.map(h => h.note), [note])
    }
    device.remove()
    return 0
  }
  if (key === 'roll') {
    assert.equal(device.settings, undefined)
    const s = project.sequence
    const notes = [0, 127].map((note, at) => ({ note, at, length: 1, velocity: at ? 127 : 1 }))
    s.setNotes(n, { length: s.length, notes })
    assert.deepEqual(s.written(n).notes, notes)
    device.remove()
    assert.equal(s.routing(n).take, undefined)
    return 0
  }
  const initial = structuredClone(device.settings.read())
  const circuit = key.startsWith('strip:EQ+:')
  assert.equal(device.entry.key, circuit ? 'strip:EQ+' : key)
  if (circuit) assert.equal(initial.model, key.slice('strip:EQ+:'.length), key)
  const dials = parameters(device, initial)
  assert.ok(dials.length, `${key} has no editable fields`)
  assert.equal(new Set(dials.map(d => d.key)).size, dials.length, `${key} has duplicate fields`)
  for (const d of dials) {
    assert.ok([d.min, d.max, d.step].every(Number.isFinite) && d.step > 0 && d.min <= d.max, `${key}/${d.key}`)
  }
  const context = () => {
    const { audioLevel, audioTempo, audioSwing, audioRoot } = project.settings
    return [project.sequence.tempo, audioLevel, audioTempo, audioSwing, audioRoot, project.audioTo(n)]
  }
  const before = context()
  function burst(name, edit) {
    device.settings.write(edit)
    const read = find().settings.read()
    for (const [field, expected] of Object.entries(edit))
      assert.equal(read[field], expected, `${key}/${field} ${name}, wrote ${expected}, got ${read[field]}`)
    assert.deepEqual(context(), before, `${key} changed the clock, main volume or output`)
  }
  for (let i = 0; i < 2 + rounds; i++) {
    const edit = Object.fromEntries(dials.map(d => [d.key, valueFor(d, i < 2 ? i : rng())]))
    if (key === 'px' && i >= 2)
      for (const field of Object.keys(edit)) if (/^bar\d+$/.test(field)) edit[field] = period(rng)
    if (key === 'chain:range' && edit.lowNote > edit.highNote)
      [edit.lowNote, edit.highNote] = [edit.highNote, edit.lowNote]
    burst(`pass ${i}`, edit)
  }
  if (key === 'px') {
    const previous = device.settings.read()
    assert.throws(() => device.settings.write({ velocity1: 90, velocity2: 90, bar1: 5, bar2: 7 }), /combined cycle/)
    assert.deepEqual(find().settings.read(), previous, 'a refused 35-bar cycle changed the pattern')
  }
  burst('restore', Object.fromEntries(dials.map(d => [d.key, initial[d.key]])))
  assert.deepEqual(find().settings.read(), initial, `${key} left a change after restore`)
  return dials.length
}

test('every picker device takes simultaneous minimum, maximum and seeded edits, then restores its own patch', t => {
  const rows = catalog()
  assert.ok(rows.length >= 249)
  assert.equal(new Set(rows.map(d => d.key)).size, rows.length)
  const failures = []
  let count = 0
  for (const { key } of rows) {
    const project = new MusicProject()
    try {
      count += exercise(project, key)
    } catch (error) {
      failures.push(`${key} · ${error.message}`)
    } finally {
      project.close()
    }
  }
  t.diagnostic(`seed ${seed}, ${rows.length} devices, ${count} fields, ${count * (3 + rounds)} writes`)
  assert.deepEqual(failures, [], `seed ${seed}, rounds ${rounds}\n${failures.join('\n')}`)
  assert.ok(count >= 25500, 'missing editable device fields')
})
