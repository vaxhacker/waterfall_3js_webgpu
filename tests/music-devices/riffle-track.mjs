import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modules } from '../music-dsp.mjs'
import {
  MusicDocuments, MusicProject, MusicTransport, MusicHistory, programSource, stripDevices, addStripDevice, addDevice, catalog, deviceBank, findDevices,
  indexDevices, renderDevices, trackDevices,
} from '../midi/workstation.mjs'

const { state: { editLane, readLane, switchSlot } } = await modules({ state: 'devices/riffle-state' })
const key = 'chain:riffle'
const effect = (project, n = 1) => trackDevices(project, n).find(d => d.entry.key === key)
function desk(t) {
  const project = new MusicProject()
  const player = new MusicTransport(project)
  t.after(() => {
    player.close()
    project.close()
  })
  return { project, docs: new MusicDocuments(project, player) }
}

test('Riffle keeps the working edit and the other nine patterns with their track', t => {
  const { rows } = findDevices(indexDevices(catalog()),
    { query: 'slice print', tags: new Set(), place: 'all' }, { favorites: new Set(), recent: [] })
  assert.ok(rows.some(row => row.key === key && row.kind === 'effect' && row.scope === 'track'))
  const { project, docs } = desk(t)
  for (let i = 0; i < 2; i++) addDevice(project, project.addMidiTrack(), key)
  project.sequence.clock(137, 13)
  const other = effect(project, 2).settings.read()
  assert.deepEqual(readLane(other, 'left'), [1, 2, 3, 2, 5, 6, 8, 7])
  assert.deepEqual(readLane(other, 'right'), readLane(other, 'left'))
  const { read, write, factory } = effect(project).settings
  for (const { patch } of factory) {
    write(patch)
    assert.deepEqual(read(), patch)
  }
  write(factory[0].patch)
  write({ steps: 32, link: 0 })
  write(editLane(read(), 'left', Array(32).fill(31)))
  write(switchSlot(read(), 10))
  write(editLane(read(), 'rightDir', [1, 2]))
  write(switchSlot(read(), 1))
  write(editLane(read(), 'left', [32]))
  const saved = docs.save()
  const copy = desk(t)
  copy.docs.load(saved)
  assert.equal(copy.docs.save(), saved)
  const loaded = effect(copy.project).settings
  assert.deepEqual(loaded.read(), read())
  assert.equal(readLane(loaded.read(), 'left')[0], 32)
  loaded.write(switchSlot(loaded.read(), 10))
  assert.deepEqual(readLane(loaded.read(), 'rightDir').slice(0, 2), [1, 2])
  assert.equal(copy.project.sequence.tempo, 137)
  assert.equal(copy.project.sequence.length, 13)
  assert.deepEqual(effect(copy.project, 2).settings.read(), other)
})

test('Riffle in the signal path reorders each side and bypass restores the original part', t => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'AudioBuffer', saved)
    else delete globalThis.AudioBuffer
  })
  globalThis.AudioBuffer = class {
    constructor({ length }) { this.sides = [new Float32Array(length), new Float32Array(length)] }
    getChannelData(side) { return this.sides[side] }
  }
  const { project } = desk(t)
  addDevice(project, project.addMidiTrack(), key)
  const { sequence } = project
  sequence.clock(120, 2)
  const { settings } = effect(project)
  const straight = Object.fromEntries(deviceBank.get('riffle').dials.map(f => [f.key, f.value]))
  settings.write({ ...straight, link: 0, steps: 2, smooth: 0 })
  settings.write(editLane(settings.read(), 'left', [2, 1]))
  const frames = Math.round(48000 * sequence.seconds)
  const buffer = new AudioBuffer({ length: frames })
  buffer.getChannelData(0)[12] = 0.25
  buffer.getChannelData(1)[31] = -0.5
  const source = { buffer, channel: 1, source: 'Wf33' }
  const play = () => renderDevices(project, project, [source]).find(p => p.source === source.source)
  const wet = play().buffer
  assert.equal(wet.getChannelData(0)[frames / 2 + 12], 0.25)
  assert.equal(wet.getChannelData(0)[12], 0)
  assert.deepEqual(wet.getChannelData(1), buffer.getChannelData(1))
  effect(project).setBypassed(true)
  assert.equal(play(), source)
  assert.equal(buffer.getChannelData(0)[12], 0.25)
})

test('Riffle view switches leave factory status and the current Undo branch alone', t => {
  const { project, docs } = desk(t)
  const history = new MusicHistory(docs)
  t.after(() => history.close())
  const bus = project.addAudioTrack()
  const track = project.addMidiTrack()
  addStripDevice(project, bus, 'constellation:rifflelive')
  addDevice(project, track, key)
  const live = () => stripDevices(project, bus).find(d => d.entry.key === 'constellation:rifflelive')
  const presets = programSource(live())
  const chosen = presets.list().find(p => p.name === 'Passing trains')
  presets.load(chosen.id)
  history.look()
  const count = history.size
  for (const edit of [{ lane: 5 }, { rules: 1 }, { scope: 0 }, { palette: 2 }, { copyFrom: 1 }]) {
    live().settings.write(edit)
    history.look()
    assert.deepEqual(programSource(live()).current(), { id: chosen.id, edited: false })
    assert.equal(history.size, count, JSON.stringify(edit))
  }
  effect(project, track).settings.write({ lane: 5 })
  history.look()
  assert.equal(history.size, count)
  live().settings.write({ lane: 7, gain: -5 })
  history.look()
  assert.equal(history.size, count + 1)
  assert.ok(programSource(live()).current().edited)
  history.undo()
  assert.equal(live().settings.read().lane, 5)
  assert.equal(live().settings.read().rules, 1)
  live().settings.write({ lane: 2 })
  history.look()
  assert.ok(history.canRedo)
  history.redo()
  assert.equal(live().settings.read().gain, -5)
})
