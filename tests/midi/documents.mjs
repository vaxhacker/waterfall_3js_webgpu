import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MusicProject, MusicTransport, MusicDocuments } from './workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return new MusicDocuments(project, transport)
}

test('song recall on a second desk reproduces swung unisons without live controller holds', t => {
  const source = desk(t)
  const { sequence } = source.project
  source.project.receive('Wf33', 16)
  source.project.receive('Drums', 16)
  source.project.tune({ audioSwing: 25 })
  sequence.clock(120, 2)
  sequence.setChannel(16, { solo: true, program: 2, volume: 91, pan: 63, expression: 87 })
  sequence.setTrack(1, { channel: 16, transpose: 12 })
  sequence.setStep(1, 2, { note: 48, velocity: 93, gate: 100 })
  sequence.setStep(16, 2, { note: 60, velocity: 77, gate: 100 })
  sequence.setEffects(16, { gateScale: 50 })
  const wire = sequence.messages()
  assert.deepEqual(wire.map(({ seconds, bytes }) => [seconds, ...bytes]), [
    [0, 0xcf, 2], [0, 0xbf, 7, 91], [0, 0xbf, 10, 63], [0, 0xbf, 11, 87],
    [0.15625, 0x9f, 60, 93], [0.15625, 0x9f, 60, 77],
    [0.203125, 0x8f, 60, 0], [0.25, 0x8f, 60, 0],
  ])
  sequence.hold([{ channel: 16, field: 'expression', value: 0 }])
  const saved = source.save()
  assert.equal(sequence.channel(16).expression, 0)

  const target = desk(t)
  target.project.sequence.hold([{ channel: 16, field: 'program', value: 1 }])
  target.load(saved)
  assert.equal(target.project.channel('Wf33'), 16)
  assert.equal(target.project.channel('Drums'), 16)
  assert.deepEqual(target.project.sequence.messages(), wire)
  assert.equal(target.save(), saved)
})

test('legacy songs reset missing MIDI racks and a swap restores the note filter', t => {
  const docs = desk(t)
  const { sequence } = docs.project
  sequence.setStep(16, 1, { note: 0, velocity: 1 })
  const original = sequence.messages()
  const legacy = JSON.parse(docs.save())
  // Missing effects are valid only for the original v1 file format.
  for (const track of legacy.tracks) delete track.effects
  assert.throws(() => docs.inspect(JSON.stringify(legacy)), /Invalid MIDI effects/)
  legacy.version = 1
  legacy.inputs.Wf33 = 1
  legacy.samplerChannel = 10
  for (const field of ['routing', 'legacySources', 'clipOutputs', 'stripFeeds', 'sendModes', 'submix'])
    delete legacy[field]
  sequence.setEffects(16, { lowNote: 1 })
  const filtered = sequence.messages()
  assert.equal(filtered.length, original.length - 2)
  docs.load(JSON.stringify(legacy))
  assert.deepEqual(sequence.messages(), original)
  docs.revert()
  assert.deepEqual(sequence.messages(), filtered)
})

test('late MIDI validation failures preserve held values, paused position and swap history', t => {
  const docs = desk(t)
  const { sequence } = docs.project
  const empty = docs.save()
  sequence.setStep(1, 1, { velocity: 91 })
  const song = docs.save()
  docs.load(empty)
  sequence.hold([{ channel: 16, field: 'volume', value: 23 }])
  docs.transport.seek(0.25)
  const state = docs.transport.describe()
  const version = sequence.performanceVersion
  let changes = 0
  for (const target of [docs, docs.project, sequence, docs.transport])
    target.addEventListener('change', () => changes++)

  for (const [corrupt, error] of [
    [track => { track.steps[23].note = 128 }, RangeError],
    [track => { Object.assign(track.effects, { bypass: true, lowNote: 65, highNote: 64 }) }, RangeError],
    [track => { delete track.effects.offsetMs }, /Incomplete or unexpected MIDI/],
  ]) {
    const bad = JSON.parse(song)
    corrupt(bad.tracks[15])
    const json = JSON.stringify(bad)
    assert.throws(() => docs.inspect(json), error)
    assert.throws(() => docs.load(json), error)
  }
  assert.equal(changes, 0)
  assert.equal(sequence.performanceVersion, version)
  assert.equal(sequence.channel(16).volume, 23)
  assert.deepEqual(docs.transport.describe(), state)
  assert.equal(docs.save(), empty)
  docs.revert()
  assert.equal(docs.save(), song)
})

test('loading a song stops held output without exporting or replacing the desk’s MIDI grants', async t => {
  const docs = desk(t)
  const { sequence } = docs.project
  const { midi } = docs.transport
  const empty = docs.save()
  sequence.clock(60)
  sequence.setStep(3, 1, { note: 61, velocity: 82, gate: 100 })
  const before = docs.save()
  const sent = []
  const port = {
    id: 'private-output', state: 'connected',
    async open() {}, async close() {},
    send(bytes) { sent.push([...bytes]) },
  }
  await midi.connect(async () => Object.assign(new EventTarget(), { outputs: new Map([[port.id, port]]) }))
  await midi.select(port.id)
  midi.arm(3, true)
  midi.schedule({ origin: 0, start: 0, end: 1 }, 0)
  assert.deepEqual(sent.at(-1), [0x92, 61, 82])
  sent.length = 0
  assert.equal(docs.save(), before)
  const injected = { ...JSON.parse(empty), midiOutput: { id: port.id, armed: [1, 16] } }
  assert.throws(() => docs.load(JSON.stringify(injected)), TypeError)
  assert.deepEqual(sent, [])
  docs.load(empty)
  assert.deepEqual(sent, [[0x82, 61, 0]])
  assert.equal(midi.selected, port.id)
  assert.deepEqual(midi.describe(), { connected: true, armed: [3] })
  const other = desk(t)
  other.load(before)
  assert.deepEqual(other.transport.midi.describe(), { connected: false, armed: [] })
})
