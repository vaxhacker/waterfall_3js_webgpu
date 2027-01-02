import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { MusicDocuments, MusicProject, MusicTransport, songHistory, trackDevices } from './midi/workstation.mjs'
import { modules } from './music-dsp.mjs'

const { maq, bank } = await modules({ maq: 'maq16', bank: 'constellation/bank' })

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return new MusicDocuments(project, transport)
}
function pattern(sequence) {
  const p = sequence ? sequence.maq16 : maq.defaultMaq()
  p.enabled = true
  p.rows[0] = {
    ...maq.assignMaq(p.rows[0], 'audioWf33Bright'),
    values: [0, 127, 64, 32, 16, 8, 4, 2, 1, 7, 11, 15, 31, 63, 95, 126],
    first: 1, last: 3, divider: 12,
  }
  return p
}

test('The standalone MIDI sequencer bundles without Studio or the MAQ16 rack registry', async () => {
  const result = await build({
    stdin: {
      contents: "export { StepSequence } from '@waterfallmusic/sdk/sequence'",
      resolveDir: resolve('examples/mixer'),
    },
    bundle: true, write: false, metafile: true, platform: 'node', format: 'esm',
  })
  const files = Object.keys(result.metafile.inputs).map(file => file.replaceAll('\\', '/'))
  assert.deepEqual(files.filter(file => /\/(?:maq16|constellation\/bank)\.ts$/.test(file)), [])
})

test('MAQ16 follows the song clock without modifying the stored parameter', t => {
  const { project } = desk(t)
  const { sequence } = project
  sequence.clock(120, 16)
  project.tune({ audioWf33Bright: 37, audioWf33Attack: -12 })
  const sample = seconds => project.frame(seconds).audioWf33Bright
  assert.equal(sample(0), 37)
  const p = pattern(sequence)
  sequence.setMaq16(p)
  assert.deepEqual([0, 0.125, 0.25, 0.75].map(sample), [-100, -100, 100, -100])
  assert.equal(project.frame(0.25, true, true).audioWf33Bright, 100)
  assert.equal(project.frame(0.25).audioWf33Attack, -12)
  assert.equal(project.settings.audioWf33Bright, 37)
  sequence.clock(60)
  assert.equal(sample(0.25), -100)
  assert.equal(sample(0.5), 100)
  sequence.setMaq16({ ...p, enabled: false })
  assert.equal(sample(0), 37)
})

test('Two independent rows map to an audio parameter and a MIDI device without sending notes or CCs', t => {
  const { project } = desk(t)
  const s = project.sequence
  s.clock(120, 16)
  s.editChain(1, { add: 'pitch' })
  const before = s.messages()
  const p = pattern(s)
  p.rows[1] = {
    ...maq.assignMaq(p.rows[1], 'midi/1/pitch/semitones'),
    first: 2, last: 3, divider: 6, low: -12, high: 12,
  }
  p.rows[1].values[1] = 0
  p.rows[1].values[2] = 127
  s.setMaq16(p)
  assert.deepEqual(s.messages(), before)
  assert.deepEqual(s.score(1).controls, [])
  assert.deepEqual(s.score(1).notes, [])
  for (const step of [1, 2, 3]) s.setStep(1, step, { note: 60, velocity: 90, gate: 80 })
  assert.deepEqual(s.score(1).notes.map(n => n.note), [48, 72, 48])
  assert.equal(s.chain(1).values.semitones, 0)
  assert.equal(project.frame(0.25).audioWf33Bright, 100)
  assert.equal(s.messages().some(e => e.automation), false)
  s.setMaq16({ ...p, enabled: false })
  assert.deepEqual(maq.maqMidi(s.maq16, 1, 'pitch', 0), {})
  assert.deepEqual(s.score(1).notes.map(n => n.note), [60, 60, 60])
})

test('Note attacks land on the current step even with glide stored in a recalled pattern', t => {
  const { project } = desk(t)
  const s = project.sequence
  s.clock(120, 16)
  s.editChain(1, { add: 'pitch' })
  for (const step of [1, 2, 3]) s.setStep(1, step, { note: 60, velocity: 90, gate: 80 })
  const [key, { id, dial }] = [...bank.destinations].find(([, d]) =>
    bank.devices[d.id].kind === 'instrument' && bank.devices[d.id].midi)
  const rack = { [id]: { ...bank.fresh(id), on: true, channel: 1 } }
  const p = pattern(s)
  p.rows[0] = { ...p.rows[0], last: 2, divider: 6, glide: 100 }
  p.rows[1] = { ...maq.assignMaq(p.rows[0], 'midi/1/pitch/semitones'), low: -12, high: 12 }
  p.rows.push(maq.assignMaq(p.rows[0], 'rack/' + key))
  for (const glide of [1, 100]) {
    p.rows[1].glide = glide
    s.setMaq16(p)
    assert.deepEqual(s.score(1).notes.map(n => n.note), [48, 72, 48])
    assert.equal(maq.mappedValue(p.rows[1], 1), 12)
    assert.equal(s.rackModulation(rack, 1)[id][dial.key], maq.mappedValue({ ...p.rows[2], glide: 0 }, 1))
    assert.equal(project.frame(s.stepTime(1.5)).audioWf33Bright, 0)
  }
})

test('First and last, both pendulums, reverse, one shot, random, and single-step ranges', () => {
  const row = { ...maq.defaultMaq().rows[0], first: 3, last: 5 }
  const read = mode => Array.from({ length: 7 }, (_, i) => maq.maqStep({ ...row, mode }, i) + 1)
  assert.deepEqual(read(0), [3, 4, 5, 3, 4, 5, 3])
  assert.deepEqual(read(1), [5, 4, 3, 5, 4, 3, 5])
  assert.deepEqual(read(2), [3, 4, 5, 4, 3, 4, 5])
  assert.deepEqual(read(3), [3, 4, 5, 5, 4, 3, 3])
  assert.deepEqual(read(5), [3, 4, 5, 5, 5, 5, 5])
  assert.deepEqual(read(4), read(4))
  assert.ok(read(4).every(n => n >= 3 && n <= 5))
  row.last = 3
  for (const mode of [0, 1, 2, 3, 4, 5]) assert.deepEqual(read(mode), Array(7).fill(3))
})

test('Step mutes hold the previous value, glide interpolates, and ranges can invert', () => {
  const row = pattern().rows[0]
  row.mutes = 2
  assert.equal(maq.maqValue(row, 2), 0)
  row.mutes = 65535
  assert.equal(maq.maqValue(row, 99), undefined)
  row.mutes = 0
  row.glide = 100
  assert.equal(maq.maqValue(row, 3), 63.5)
  row.low = 100
  row.high = -100
  assert.equal(maq.mappedValue(row, 0), 100)
  assert.equal(maq.mappedValue(row, 4), -100)
})

test('One shot holds the last audible step across long muted tails', () => {
  const row = pattern().rows[0]
  row.mode = 5
  row.mutes = 4
  row.glide = 100
  assert.equal(maq.maqValue(row, 200), 127)
  row.mutes = 7
  assert.equal(maq.maqValue(row, 200), undefined)
})

test('Rack controls agree with the song clock through swing and loop restart', t => {
  const { project } = desk(t)
  const s = project.sequence
  s.clock(120, 16)
  s.setBars(1)
  project.tune({ audioSwing: 50 })
  const [key, { id, dial }] = [...bank.destinations].find(([, entry]) => entry.dial.step > 0 && entry.dial.max > entry.dial.min)
  const rack = { [id]: { ...bank.fresh(id), on: true } }
  const p = pattern(s)
  p.rows[0].divider = 6
  p.rows[0].mode = 5
  p.rows[0].values[2] = 127
  p.rows[1] = maq.assignMaq(p.rows[0], 'rack/' + key)
  s.setMaq16(p)
  const sample = tick => s.rackModulation(rack, tick)[id][dial.key]
  assert.equal(sample(0.75), dial.min)
  assert.equal(sample(1), maq.mappedValue(p.rows[1], 1))
  assert.equal(sample(16), dial.min)
})

test('Exporting bars 3–4 uses the same Studio, MIDI and rack values as those bars in the full song', t => {
  const { project } = desk(t)
  const s = project.sequence
  s.clock(120, 16)
  s.setBars(4)
  s.editChain(1, { add: 'pitch' })
  const beats = [0, 16, 32, 36, 48, 56]
  s.setNotes(1, { length: 64, notes: beats.map(at => ({ at, note: 60, length: 1, velocity: 90 })) })
  const [key, { id, dial }] = [...bank.destinations].find(([, d]) => bank.devices[d.id].kind === 'effect')
  const rack = { [id]: { ...bank.fresh(id), on: true } }
  const p = pattern(s)
  p.rows[0].divider = 24
  p.rows[0].last = 16
  p.rows[1] = { ...maq.assignMaq(p.rows[0], 'midi/1/pitch/semitones'), low: -12, high: 12 }
  p.rows.push(maq.assignMaq(p.rows[0], 'rack/' + key))
  s.setMaq16(p)
  const values = (tick, start = 0) => [
    project.playbackFrame(s.exportTime(start, s.stepTime(tick)), true).audioWf33Bright,
    s.rackModulation(rack, tick)[id][dial.key],
  ]
  const expected = beats.slice(2).map(tick => values(tick))
  assert.notDeepEqual(expected[0], values(0))
  const pitches = () => s.score(1).notes.map(note => note.note)
  const notes = pitches().slice(2)
  assert.equal(notes.length, 4)
  const start = s.stepTime(32)
  assert.equal(s.loopBars(start, start), 0)
  assert.deepEqual(pitches(), notes)
  assert.deepEqual(beats.slice(2).map(tick => values(tick - 32, start)), expected)
  // A wrapped render settles the rack through one pass before writing the next.
  assert.deepEqual(beats.slice(2).map(tick => values(tick, start)), expected)
})

test('A repeated selection starts at its chosen bar even at an inexact tempo', t => {
  const { sequence: s } = desk(t).project
  s.clock(130, 16)
  s.setBars(4)
  const start = s.stepTime(32)
  assert.equal(s.loopBars(start, s.stepTime(16)), 0)
  assert.equal(s.exportTime(start, s.stepTime(48)), start)
  const sample = 1 / 48000
  assert.ok(Math.abs(s.exportTime(start, s.stepTime(48) - sample) - (s.stepTime(48) - sample)) < 1e-9)
})

test('A rack parameter changes its working patch and leaves the installed patch intact', () => {
  const p = maq.defaultMaq()
  p.enabled = true
  const [key, { id, dial }] = [...bank.destinations].find(([, entry]) => entry.dial.step > 0)
  const slot = { ...bank.fresh(id), on: true }
  const saved = structuredClone(slot.patch)
  p.rows[0] = maq.assignMaq(p.rows[0], 'rack/' + key)
  p.rows[0].values[0] = 0
  assert.equal(maq.maqRack({ [id]: slot }, p, 0)[id][dial.key], dial.min)
  assert.deepEqual(slot.patch, saved)
  assert.deepEqual(maq.maqRack({}, p, 0), {})
})

test('MAQ16 memories and both rows survive reload, older songs reset the device', t => {
  const docs = desk(t)
  const { sequence } = docs.project
  const older = docs.save()
  const p = pattern(sequence)
  p.presets[30] = structuredClone(p.rows)
  p.rows[1].mode = 2
  sequence.setMaq16(p)
  const saved = docs.save()
  docs.load(older)
  assert.deepEqual(sequence.maq16, maq.defaultMaq())
  docs.load(saved)
  assert.deepEqual(sequence.maq16, p)
  assert.equal(docs.project.frame(0).audioWf33Bright, -100)
})

test('Eight channels, independent memories and undo preserve the last channel and its target', t => {
  const docs = desk(t)
  const { project } = docs
  const s = project.sequence
  const p = pattern(s)
  p.presets[1] = structuredClone(p.rows)
  while (p.rows.length < 8) p.rows.push(maq.emptyRow())
  p.rows[7] = maq.assignMaq(p.rows[7], 'midi/1/pitch/semitones')
  p.rows[7].values[0] = 127
  p.rows[7].high = 7
  p.presets[2] = structuredClone(p.rows)
  s.editChain(1, { add: 'pitch' })
  s.setStep(1, 1, { note: 60, velocity: 90, gate: 80 })
  s.setMaq16(p)
  const saved = docs.save()
  docs.load(saved)
  assert.deepEqual(s.maq16, p)
  assert.equal(project.frame(0).audioWf33Bright, -100)
  assert.equal(s.score(1).notes[0].note, 67)
  assert.equal(maq.assignedElsewhere(p.rows, 0, p.rows[7].target), true)
  assert.equal(maq.assignedElsewhere(p.rows, 7, p.rows[7].target), false)
  const history = songHistory(t, docs)
  s.setMaq16({ ...p, rows: p.rows.slice(0, 7) })
  assert.equal(s.score(1).notes[0].note, 60)
  assert.ok(history.undo())
  assert.deepEqual(s.maq16, p)
  assert.equal(s.score(1).notes[0].note, 67)
  s.setMaq16({ ...p, rows: p.rows.slice(0, 1) })
  assert.equal(s.maq16.rows.length, 1)
  for (const rows of [[], [...p.rows, maq.emptyRow()], [...p.rows.slice(0, 7), p.rows[0]]]) {
    assert.throws(() => s.setMaq16({ ...p, rows }))
    assert.throws(() => s.setMaq16({ ...p, presets: { 1: rows } }))
  }
})

test('Eight independently mapped processors run together, even with a different pair on screen', t => {
  const docs = desk(t)
  const s = docs.project.sequence
  const p = maq.defaultMaq()
  p.enabled = true
  p.rows = Array.from({ length: 8 }, (_, i) => {
    const n = i + 1
    s.editChain(n, { add: 'pitch' })
    s.setStep(n, 1, { note: 60, velocity: 90, gate: 80 })
    s.setStep(n, 2, { note: 60, velocity: 90, gate: 80 })
    const row = maq.assignMaq(maq.emptyRow(), 'midi/' + n + '/pitch/semitones')
    row.low = -n
    row.high = n
    row.values[0] = 0
    row.values[1] = 127
    return row
  })
  s.setMaq16(p)
  docs.load(docs.save())
  for (let n = 1; n <= 8; n++) {
    assert.deepEqual(s.score(n).notes.map(note => note.note), [60 - n, 60 + n])
    assert.deepEqual(s.score(n).controls, [])
  }
})

test('A replacement track or MIDI processor never takes over a live mapping', t => {
  const docs = desk(t)
  const { project } = docs
  const s = project.sequence
  const n = project.addMidiTrack()
  const empty = s.chain(n)
  const p = pattern(s)
  s.editChain(n, { add: 'pitch' })
  p.rows[1] = maq.assignMaq(p.rows[1], 'midi/' + n + '/pitch/semitones')
  p.presets[1] = structuredClone(p.rows)
  s.setMaq16(p)
  const history = songHistory(t, docs)
  s.editChain(n, { remove: 'pitch' })
  assert.equal(s.maq16.rows[1].target, '')
  assert.equal(s.maq16.rows[0].target, p.rows[0].target)
  assert.deepEqual(s.maq16.presets, p.presets)
  assert.ok(history.undo())
  assert.deepEqual(s.maq16, p)
  s.setChain(n, empty)
  assert.equal(s.maq16.rows[1].target, '')
  s.editChain(n, { add: 'pitch' })
  s.setMaq16(p)
  project.removeMidiTrack(n)
  assert.equal(s.maq16.rows[1].target, '')
  assert.equal(project.addMidiTrack(), n)
  s.editChain(n, { add: 'pitch' })
  assert.equal(s.maq16.rows[1].target, '')
})

test('Deleting a rack slot clears only its live assignment, including across undo and replacement', t => {
  const docs = desk(t)
  const { project } = docs
  const [key, { id }] = [...bank.destinations].find(([, d]) => bank.devices[d.id].kind === 'effect')
  const rack = { [id]: { ...bank.fresh(id), on: true } }
  project.setConstellation(rack)
  const p = pattern(project.sequence)
  p.rows[1] = maq.assignMaq(p.rows[1], 'rack/' + key)
  p.presets[1] = structuredClone(p.rows)
  project.sequence.setMaq16(p)
  const history = songHistory(t, docs)
  project.setConstellation({})
  assert.equal(project.sequence.maq16.rows[1].target, '')
  assert.deepEqual(project.sequence.maq16.rows[0], p.rows[0])
  assert.deepEqual(project.sequence.maq16.presets, p.presets)
  assert.ok(history.undo())
  assert.deepEqual(project.sequence.maq16, p)
  assert.ok(project.constellation[id])
  project.setConstellation({})
  project.setConstellation(rack)
  assert.equal(project.sequence.maq16.rows[1].target, '')
  project.setConstellation({})
  project.sequence.setMaq16({ ...p, rows: p.presets[1] })
  history.look()
  project.setConstellation(rack)
  assert.ok(history.undo())
  assert.equal(project.constellation[id], undefined)
  assert.deepEqual(project.sequence.maq16, p)
})

test('Bypass retains the rack target, removing an instrument from its track releases it', t => {
  const docs = desk(t)
  const { project } = docs
  const [key, { id }] = [...bank.destinations].find(([, d]) =>
    bank.devices[d.id].kind === 'instrument' && bank.devices[d.id].midi)
  project.receiveConstellation(id, 1)
  const p = pattern(project.sequence)
  p.rows[1] = maq.assignMaq(p.rows[1], 'rack/' + key)
  project.sequence.setMaq16(p)
  const device = () => trackDevices(project, 1).find(d => d.entry.key === 'constellation:' + id)
  device().setBypassed(true)
  assert.equal(project.sequence.maq16.rows[1].target, 'rack/' + key)
  device().setBypassed(false)
  const history = songHistory(t, docs)
  device().remove()
  assert.equal(project.sequence.maq16.rows[1].target, '')
  assert.ok(history.undo())
  assert.deepEqual(project.sequence.maq16, p)
  assert.ok(device())
  device().remove()
  project.receiveConstellation(id, 1)
  assert.equal(project.sequence.maq16.rows[1].target, '')
})

test('Deleting a return releases its MAQ16 control and undo brings it back', t => {
  const docs = desk(t)
  const { project } = docs
  const s = project.sequence
  const p = pattern(s)
  p.rows[1] = maq.assignMaq(p.rows[1], 'audio' + project.returnChannel('A') + 'Pan')
  s.setMaq16(p)
  const history = songHistory(t, docs)
  project.removeReturn('A')
  assert.equal(s.maq16.rows[1].target, '')
  assert.ok(history.undo())
  assert.deepEqual(s.maq16, p)
})

test('Invalid row edits and duplicate mappings leave the saved song intact', t => {
  const docs = desk(t)
  const { sequence } = docs.project
  const p = pattern(sequence)
  sequence.setMaq16(p)
  const saved = docs.save()
  for (const edits of [
    { first: 0 }, { last: 17 }, { first: 4 }, { divider: 0 }, { mode: 6 }, { glide: 101 },
    { values: p.rows[0].values.slice(1) }, { values: Array(16).fill(128) },
    { target: 'tempo' }, { target: 'unknown' }, { target: 'midi/17/pitch/semitones' },
  ]) {
    const bad = structuredClone(p)
    Object.assign(bad.rows[0], edits)
    assert.throws(() => sequence.setMaq16(bad))
    assert.throws(() => docs.load(JSON.stringify({ ...JSON.parse(saved), maq16: bad })))
  }
  assert.throws(() => sequence.setMaq16({ ...p, rows: [p.rows[0], p.rows[0]] }))
  assert.equal(docs.save(), saved)
})

test('Scan selects a single column and releasing it follows the clock again', () => {
  const row = pattern().rows[0]
  row.scan = 2
  assert.equal(maq.maqStep(row, 23), 1)
  assert.equal(maq.mappedValue(row, 23), 100)
  row.scan = 0
  assert.equal(maq.maqStep(row, 23), 2)
})

test('The parameter and the MIDI processor agree at a swung step boundary', t => {
  const { project } = desk(t)
  const s = project.sequence
  s.clock(120, 16)
  project.tune({ audioSwing: 50 })
  s.editChain(1, { add: 'pitch' })
  s.setStep(1, 2, { note: 60, velocity: 90, gate: 80 })
  const p = pattern(s)
  p.rows[0].divider = 6
  p.rows[1] = { ...maq.assignMaq(p.rows[0], 'midi/1/pitch/semitones'), low: -12, high: 12 }
  s.setMaq16(p)
  assert.equal(project.frame(s.stepTime(1) - 0.001).audioWf33Bright, -100)
  assert.equal(project.frame(s.stepTime(1)).audioWf33Bright, 100)
  assert.equal(s.score(1).notes[0].note, 72)
})

test('The mounted MAQ16 lets either bank edit its own timing, values and mutes immediately', async t => {
  const { musicDesk } = await import('./midi/desk-page.mjs')
  const { window, desk, errors } = musicDesk(t)
  window.Element.prototype.checkVisibility ??= function () { return this.isConnected }
  desk.project.receive('Wf33', 1)
  await desk.launcher.open('maq16')
  await desk.shell.updateComplete
  const face = desk.shell.shadowRoot.querySelector('music-maq16')
  const ready = async () => {
    await face.updateComplete
    await Promise.all([...face.shadowRoot.querySelectorAll('music-modulation-row')].map(row => row.updateComplete))
    assert.deepEqual(errors.map(e => e.message), [])
  }
  await ready()
  const panel = face.shadowRoot
  const assertSharedTransport = () => {
    assert.doesNotMatch(panel.textContent, /(?:Play|Pause) song|\bBPM\b/i)
    assert.equal(panel.querySelector('.play, .tempo, .transport, water-orb'), null)
  }
  assertSharedTransport()
  const banks = () => [...panel.querySelectorAll('music-modulation-row')].map(row => row.shadowRoot)
  const control = (label, root = panel) => root.querySelector('[aria-label="' + label + '"]')
  const choose = (label, detail) => {
    const menu = [...panel.querySelectorAll('music-dropdown')].find(el => el.label === label)
    menu.dispatchEvent(new window.CustomEvent('drop-choose', { detail }))
  }
  assert.deepEqual(banks().map(bank => bank.querySelectorAll('panel-dial').length), [16, 16])
  choose('Row B parameter', 'audioWf33Bright')
  await ready()
  assert.equal(desk.sequence.maq16.enabled, true)
  choose('Row B direction', '2')
  await ready()
  choose('Row B rate', '2')
  await ready()
  const value = control('Row B step 3 value', banks()[1])
  value.value = '99'
  value.dispatchEvent(new window.Event('change'))
  await ready()
  control('Mute Row A step 5', banks()[0]).click()
  await ready()
  const [a, b] = desk.sequence.maq16.rows
  assert.equal(a.mutes, 16)
  assert.equal(a.values[2], 64)
  assert.equal(b.mutes, 0)
  assert.equal(b.mode, 2)
  assert.equal(b.divider, 12)
  assert.equal(b.values[2], 99)
  control('Add channel').click()
  await ready()
  assert.equal(banks().length, 1)
  control('Show A and B').click()
  await ready()
  assert.equal(control('Row B step 3 value', banks()[1]).value, '99')
  assert.equal(desk.sequence.maq16.rows.length, 3)
  control('More for row B').click()
  await ready()
  assert.ok(control('Row B Glide %'))
  desk.sequence.editChain(1, { add: 'pitch' })
  await ready()
  choose('Row B parameter', 'midi/1/pitch/semitones')
  await ready()
  assert.equal(control('Row B Glide %'), null)
  const [key, { id }] = [...bank.destinations].find(([, d]) =>
    bank.devices[d.id].kind === 'instrument' && bank.devices[d.id].midi)
  const listed = () => [...panel.querySelectorAll('music-dropdown')]
    .find(el => el.label === 'Row A parameter').read().some(row => row.id === 'rack/' + key)
  desk.project.receiveConstellation(id, 1)
  await ready()
  assert.ok(listed())
  const device = () => trackDevices(desk.project, 1).find(d => d.entry.key === 'constellation:' + id)
  device().setBypassed(true)
  await ready()
  assert.ok(listed())
  device().remove()
  await ready()
  assert.equal(listed(), false)
  assertSharedTransport()
  assert.equal(desk.transport.playing, false)
})

test('The original single-row preview restores its parameter only', t => {
  const docs = desk(t)
  const s = docs.project.sequence
  const legacy = { enabled: true, values: Array(16).fill(127), count: 5, grid: 2, direction: 1,
    target: 'audioWf33Bright', channel: 'all', cc: 74 }
  docs.load(JSON.stringify({ ...JSON.parse(docs.save()), maq16: legacy }))
  assert.equal(s.maq16.rows[0].last, 5)
  assert.equal(s.maq16.rows[0].divider, 12)
  assert.equal(docs.project.frame(0).audioWf33Bright, 100)
  assert.equal(s.messages().some(e => e.automation), false)
})
