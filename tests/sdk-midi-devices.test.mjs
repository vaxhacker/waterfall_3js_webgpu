import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MidiInputs, MidiOutput, StepSequence, createMusicControllers } from './midi/workstation.mjs'
import './midi/instruments.mjs'
import './midi/routing.mjs'
import './midi/documents.mjs'

const wire = song => song.messages().map(event => event.bytes)

test('two MIDI ports hold separate mixer channels while an absolute edit changes the release value', () => {
  const song = new StepSequence()
  song.setChannel(1, { solo: true, volume: 24 })
  song.setChannel(16, { solo: true, volume: 81 })
  // The two Clips strips provide the dials required by the factory controller presets.
  const dial = ['Level', 0, 100, 1, '%']
  const mixer = {
    controls: { level: dial, pan: dial, audioEqLowCut: dial },
    tracks: [{ control() {} }, { control() {} }],
  }
  const { devices } = createMusicControllers(mixer, () => {}, song)
  devices.editBindings([
    { action: 'set', source: 'midi:1:4:cc74', target: '+@midi1.volume', amount: 100, mode: 'Hold' },
    { action: 'set', source: 'midi:2:4:cc74', target: '-@midi16.volume', amount: 100, mode: 'Hold' },
    { action: 'set', source: 'midi:1:4:cc7', target: '+@midi1.volume', amount: 100, mode: 'Absolute' },
  ])
  function frame(...packets) {
    for (const [port, cc, value] of packets) devices.midi.enqueue(port, [0xb3, cc, value])
    devices.pollMidi()
    devices.advanceHost(1 / 60)
    return wire(song).filter(([status, cc]) => (status >> 4) === 0xb && cc === 7)
  }
  const revision = song.version
  const held = [[0xb0, 7, 67], [0xbf, 7, 0]]
  assert.deepEqual(frame([1, 74, 43], [2, 74, 100]), held)
  assert.deepEqual(frame(), held)
  assert.equal(song.version, revision)
  assert.ok(song.performanceVersion > revision)
  assert.deepEqual(frame([1, 7, 94]), [[0xb0, 7, 127], [0xbf, 7, 0]])
  assert.equal(song.channel(1, false).volume, 94)
  assert.deepEqual(frame([2, 74, 0]), [[0xb0, 7, 127], [0xbf, 7, 81]])
  devices.midi.disconnect()
  assert.deepEqual(frame(), [[0xb0, 7, 94], [0xbf, 7, 81]])
  assert.equal(song.version, revision + 1)
})

test('remapping a solo track moves its note pair while program and held controls stay on their channels', () => {
  const song = new StepSequence()
  song.setChannel(2, { solo: true, program: 3, pan: 46 })
  song.setChannel(15, { solo: true, program: 7, expression: 40 })
  song.setTrack(8, { channel: 2, solo: true })
  song.setStep(8, 1, { note: 21, velocity: 85 })
  song.setStep(15, 1, { note: 105, velocity: 90 })
  song.hold([
    { channel: 2, field: 'pan', value: 0 },
    { channel: 15, field: 'program', value: 127 },
    { channel: 15, field: 'expression', value: 11 },
  ])
  const left = [[0xc1, 3], [0xb1, 7, 100], [0xb1, 10, 0], [0xb1, 11, 127]]
  const right = [[0xce, 127], [0xbe, 7, 100], [0xbe, 10, 64], [0xbe, 11, 11]]
  assert.deepEqual(wire(song), [...left, ...right, [0x91, 21, 85], [0x81, 21, 0]])
  song.setTrack(8, { channel: 15 })
  assert.deepEqual(wire(song), [...left, ...right, [0x9e, 21, 85], [0x8e, 21, 0]])
  song.setChannel(15, { mute: true })
  assert.deepEqual(wire(song), left)
  song.hold([])
  song.setChannel(15, { mute: false })
  assert.deepEqual(wire(song), [
    [0xc1, 3], [0xb1, 7, 100], [0xb1, 10, 46], [0xb1, 11, 127],
    [0xce, 7], [0xbe, 7, 100], [0xbe, 10, 64], [0xbe, 11, 40],
    [0x9e, 21, 85], [0x8e, 21, 0],
  ])
})

test('WaterfallMusic output loops back into WaterfallSim with independent releases on all 16 channels', async t => {
  const score = new StepSequence()
  score.clock(60, 1) // Hold every key beyond the first scheduling window.
  const channels = Array.from({ length: 16 }, (_, i) => i + 1)
  for (const n of channels) {
    score.setChannel(n, { program: 127 - n, volume: n, pan: 64, expression: 127 })
    score.setStep(n, 1, { note: 60, velocity: n, gate: 100 })
  }
  const input = new MidiInputs(assert.fail, assert.fail)
  const cable = {
    id: 'loopback', state: 'connected',
    async open() {}, async close() {},
    send(bytes) { input.enqueue(99, Uint8Array.from(bytes)) },
  }
  const output = new MidiOutput(score)
  t.after(() => output.disconnect())
  await output.connect(async () => Object.assign(new EventTarget(), { outputs: new Map([[cable.id, cable]]) }))
  await output.select(cable.id)
  for (const n of channels) output.arm(n, true)
  output.schedule({ origin: 0, start: 0, end: 1 }, 0)
  const take = () => {
    const samples = []
    input.drain(({ source, level }) => samples.push([source, level]))
    return samples
  }
  const key = (n, value) => [`midi:99:${n}:note60`, value / 127]
  assert.deepEqual(take(), [
    ...channels.flatMap(n => {
      const id = `midi:99:${n}:`
      return [
        [id + 'program' + (127 - n), 1], [id + 'program' + (127 - n), 0],
        [id + 'cc7', n / 127], [id + 'cc10', 64 / 127], [id + 'cc11', 1],
      ]
    }),
    ...channels.map(n => key(n, n)),
  ])
  output.arm(10, false)
  assert.deepEqual(take(), [key(10, 0)])
  output.stop()
  assert.deepEqual(take(), channels.filter(n => n !== 10).map(n => key(n, 0)))
  output.disconnect()
  assert.deepEqual(take(), [])
})
