import assert from 'node:assert/strict'
import { test } from 'node:test'
import { StepSequence, createMusicControllers } from './midi/workstation.mjs'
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

/** Play the wire on a synth that keeps one voice per pitch. A release that
 * arrives after the next attack silences that attack. */
function sounding(events) {
  const held = new Map(), played = []
  for (const { seconds, bytes: [status, note] } of events) {
    const key = (status & 15) * 128 + note
    if (status >> 4 === 8) { if (held.has(key)) { held.get(key).end = seconds; held.delete(key) } }
    else if (status >> 4 === 9) {
      const hit = { key, seconds, end: Infinity }
      held.set(key, hit)
      played.push(hit)
    }
  }
  return played
}
const lost = song => sounding(song.messages()).filter(n => n.end - n.seconds < 1e-6)
const attacks = song => song.messages().filter(e => e.bytes[0] >> 4 === 9).map(e => e.seconds)

test('a repeated full-length note keeps its length behind a device at every tempo', () => {
  const song = new StepSequence()
  for (let n = 1; n <= 16; n++) song.setStep(1, n, { note: 60, velocity: 100, gate: 100 })
  for (let tempo = 30; tempo <= 300; tempo++) {
    song.clock(tempo, 16)
    const before = attacks(song)
    song.editChain(1, { add: 'lightlog' })
    assert.deepEqual(lost(song), [], tempo + ' BPM')
    const after = attacks(song)
    assert.equal(after.length, before.length)
    for (const [i, at] of after.entries()) assert.ok(Math.abs(at - before[i]) < 1e-12, 'no attack moves')
    song.setChain(1, new StepSequence().chain(1))
  }
})

test('merged routes release a shared pitch before every attack that takes it over', () => {
  // One source goes through a device and the other goes straight to the
  // strip, so their equal times differ in the last bit.
  for (let tempo = 40; tempo <= 240; tempo += 5) for (const delayMs of [0, 1, 16]) {
    const song = new StepSequence()
    song.clock(tempo, 16)
    song.setStep(1, 2, { note: 60, velocity: 100, gate: 100, delayMs })
    for (const n of [1, 2]) song.setStep(2, n, { note: 60, velocity: 100, gate: 100, delayMs })
    song.setRouting(1, { to: 2 })
    song.editChain(1, { add: 'lightlog' })
    const edges = song.messages().filter(e => e.voice !== undefined && (e.bytes[0] & 15) === 1)
    assert.deepEqual(edges.map(e => e.bytes[0] >> 4), [9, 8, 9, 9, 8, 8], tempo + ' BPM, ' + delayMs + ' ms')
  }
})

test('a release that already comes first, or belongs to another pitch, keeps its exact time', () => {
  const song = new StepSequence()
  song.setStep(1, 1, { note: 60, velocity: 100, gate: 50 })
  song.setStep(1, 2, { note: 60, velocity: 100, gate: 100 })
  song.setStep(1, 3, { note: 64, velocity: 100, gate: 100 })
  song.clock(120, 16)
  const plain = song.messages().filter(e => e.bytes[0] >> 4 === 8).map(e => e.seconds)
  assert.deepEqual(plain, [.0625, .25, .375])
})
