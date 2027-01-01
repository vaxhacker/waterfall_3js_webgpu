import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getEventListeners } from 'node:events'
import { build } from 'esbuild'
import { deferred } from './deferred.mjs'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/controls/midi-input.ts'],
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { MidiInputs, midiSamples } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('Web MIDI preserves channel and key boundaries and separates pressure from note velocity', () => {
  for (let channel = 1; channel <= 16; channel++) {
    const read = (status, ...bytes) => midiSamples(99, Uint8Array.of(status + channel - 1, ...bytes))
    const sample = (name, level) => [{ source: `midi:99:${channel}:${name}`, level }]
    for (const key of [0, 127]) {
      assert.deepEqual(read(0x90, key, 1), sample('note' + key, 1 / 127))
      assert.deepEqual(read(0xa0, key, 63), sample('poly' + key, 63 / 127))
      assert.deepEqual(read(0xb0, key, 64), sample('cc' + key, 64 / 127))
      assert.deepEqual(read(0x80, key, 127), sample('note' + key, 0))
      assert.deepEqual(read(0x90, key, 0), sample('note' + key, 0))
    }
    assert.deepEqual(read(0xd0, 0), sample('pressure', 0))
    assert.deepEqual(read(0xd0, 127), sample('pressure', 1))
  }
})

test('pitch bend releases the opposite direction first and resolves both sides of center', () => {
  const wheel = (lsb, msb) => midiSamples(1, Uint8Array.of(0xef, lsb, msb))
  const down = level => ({ source: 'midi:1:16:bend-', level })
  const up = level => ({ source: 'midi:1:16:bend+', level })
  assert.deepEqual(wheel(0, 32), [up(0), down(0.5)])
  assert.deepEqual(wheel(127, 63), [up(0), down(1 / 8192)])
  assert.deepEqual(wheel(0, 64), [down(0), up(0)])
  assert.deepEqual(wheel(1, 64), [down(0), up(1 / 8191)])
  assert.deepEqual(wheel(127, 64), [down(0), up(127 / 8191)])
  assert.deepEqual(wheel(0, 65), [down(0), up(128 / 8191)])
})

test('program changes pulse on their own channel while clock, active sensing and SysEx stay silent', () => {
  for (const bytes of [[0xf8], [0xfe], [0xf0, 0x7d, 7, 100, 0xf7]])
    assert.deepEqual(midiSamples(99, Uint8Array.from(bytes)), [])
  assert.deepEqual(midiSamples(99, Uint8Array.of(0xcf, 127)), [
    { source: 'midi:99:16:program127', level: 1 },
    { source: 'midi:99:16:program127', level: 0 },
  ])
})

test('malformed packets cannot dispatch partial controls, releases or transport actions', () => {
  for (const port of [0, 100, 1.5, NaN, '1']) assert.deepEqual(midiSamples(port, [0xfa]), [])
  for (const status of [0x7f, 0x90 + 0.5, 0x190, '144', NaN, Infinity])
    assert.deepEqual(midiSamples(1, [status, 60, 127]), [])

  const packets = [
    [0x80, 60, 0], [0x90, 60, 127], [0xa0, 1, 2], [0xb0, 7, 100],
    [0xc0, 0], [0xd0, 127], [0xe0, 0, 64], [0xfa], [0xfb], [0xfc],
  ]
  for (const bytes of packets) {
    assert.ok(midiSamples(1, bytes).length > 0)
    assert.deepEqual(midiSamples(1, bytes.slice(0, -1)), [])
    assert.deepEqual(midiSamples(1, [...bytes, 0]), [])
    for (let i = 1; i < bytes.length; i++) {
      for (const invalid of [-1, 0.5, 128, 0xf8, '0', NaN, Infinity, undefined]) {
        const broken = [...bytes]
        broken[i] = invalid
        assert.deepEqual(midiSamples(1, broken), [], `packet ${bytes}, byte ${i} = ${invalid}`)
      }
    }
  }
})

function port(id) {
  return Object.assign(new EventTarget(), { id, state: 'connected' })
}

function access(...ports) {
  return Object.assign(new EventTarget(), { inputs: new Map(ports.map(p => [p.id, p])) })
}

function press(input, note) {
  const data = Uint8Array.of(0x90, note, 127)
  input.dispatchEvent(Object.assign(new Event('midimessage'), { data }))
}

function drain(midi) {
  const sources = []
  midi.drain(sample => sources.push(sample.source))
  return sources
}

test('stale MIDI permission callbacks cannot finish a newer request or disconnect its ports', async () => {
  const midi = new MidiInputs(() => {}, () => {})
  const grant = deferred(), denial = deferred(), current = deferred()
  const first = midi.connect(() => grant.promise)
  midi.disconnect()
  const second = midi.connect(async () => {
    await denial.promise
    throw Error('denied')
  })
  midi.disconnect()
  const third = midi.connect(() => current.promise)

  const stale = access(port('old'))
  grant.resolve(stale)
  await first
  assert.equal(getEventListeners(stale, 'statechange').length, 0)
  assert.equal(midi.requesting, true)
  assert.equal(midi.connected, false)
  let duplicates = 0
  await midi.connect(() => { duplicates++; return stale })
  assert.equal(duplicates, 0)

  const keys = port('keys')
  const live = access(keys)
  current.resolve(live)
  await third
  const status = midi.status
  denial.resolve()
  await second
  assert.equal(midi.status, status)
  assert.equal(midi.requesting, false)
  assert.equal(midi.connected, true)
  assert.equal(getEventListeners(live, 'statechange').length, 1)
  press(keys, 72)
  assert.deepEqual(drain(midi), ['midi:1:1:note72'])
  midi.disconnect()
  assert.equal(getEventListeners(live, 'statechange').length, 0)
  assert.equal(getEventListeners(keys, 'midimessage').length, 0)
})

test('MIDI input replacement keeps the port number and discards only the lost input’s events', async () => {
  const released = []
  const midi = new MidiInputs(source => released.push(source), () => {})
  const old = port('keys'), pads = port('pads')
  const live = access(old, pads)
  const sync = () => live.dispatchEvent(new Event('statechange'))
  await midi.connect(() => live)
  press(old, 60)
  press(pads, 60)
  assert.deepEqual(drain(midi), ['midi:1:1:note60', 'midi:2:1:note60'])

  press(old, 61)
  press(pads, 62)
  const replacement = port('keys')
  live.inputs.set('keys', replacement)
  sync()
  sync()
  assert.equal(getEventListeners(old, 'midimessage').length, 0)
  assert.deepEqual(released, ['midi:1:1:note60'])
  press(old, 63)
  press(replacement, 64)
  assert.deepEqual(drain(midi), ['midi:2:1:note62', 'midi:1:1:note64'])

  replacement.state = 'disconnected'
  sync()
  assert.deepEqual(released, ['midi:1:1:note60', 'midi:1:1:note64'])
  press(replacement, 65)
  assert.equal(midi.waiting, false)
  replacement.state = 'connected'
  sync()
  press(replacement, 66)
  assert.deepEqual(drain(midi), ['midi:1:1:note66'])
  midi.disconnect()
  assert.equal(getEventListeners(replacement, 'midimessage').length, 0)
  assert.equal(getEventListeners(pads, 'midimessage').length, 0)
})

function inputs() {
  const released = []
  const midi = new MidiInputs(id => released.push(id), () => {})
  midi.restore([1, 10].map(port => ({ id: String(port), port, icon: 'Keys', enabled: true })))
  return { midi, released }
}

for (const control of [120, 123]) {
  test(`CC ${control} releases notes and poly pressure only on its port and channel`, () => {
    const { midi, released } = inputs()
    midi.enqueue(1, [0x90, 60, 100])
    midi.enqueue(1, [0xa0, 60, 80])
    midi.enqueue(1, [0xb0, 64, 127])
    midi.enqueue(1, [0x99, 60, 100])
    midi.enqueue(10, [0x90, 60, 100])
    midi.enqueue(1, [0xb0, control, 0])
    midi.enqueue(1, [0xb0, control, 0])
    midi.enqueue(1, [0x90, 60, 70])
    midi.drain(() => {})
    assert.deepEqual(released.splice(0).sort(), ['midi:1:1:note60', 'midi:1:1:poly60'])
    midi.clear()
    assert.deepEqual(released.sort(), [
      'midi:10:1:note60', 'midi:1:10:note60', 'midi:1:1:cc64', 'midi:1:1:note60',
    ])
  })
}

test('disabling a port during dispatch drops its queued notes without replaying another port', () => {
  const { midi, released } = inputs()
  midi.enqueue(1, [0x90, 60, 100])
  midi.drain(() => {})
  midi.enqueue(10, [0x90, 60, 127])
  midi.enqueue(1, [0x90, 61, 127])
  midi.enqueue(1, [0x90, 62, 127])
  midi.enqueue(10, [0x80, 60, 0])

  const events = []
  const receive = ({ source, level }) => {
    events.push([source, level])
    if (source === 'midi:1:1:note61') midi.configure(1, 'Keys', false)
  }
  midi.drain(receive)
  midi.drain(receive)
  assert.deepEqual(events, [
    ['midi:10:1:note60', 1], ['midi:1:1:note61', 1], ['midi:10:1:note60', 0],
  ])
  midi.clear()
  assert.deepEqual(released.sort(), ['midi:1:1:note60', 'midi:1:1:note61'])
})

test('the 4096-sample limit admits a complete pulse or clears the queue and releases held inputs', () => {
  const { midi, released } = inputs()
  const fill = count => {
    for (let i = 0; i < count; i++) midi.enqueue(1, [0xb0, 74, 127])
    midi.enqueue(10, [0xc0, 5]) // Two samples, one packet.
  }
  fill(4094)
  const pulses = []
  midi.drain(({ source, level }) => {
    if (source === 'midi:10:1:program5') pulses.push(level)
  })
  assert.deepEqual(pulses, [1, 0])
  midi.enqueue(10, [0x9f, 127, 127])
  midi.drain(() => {})

  fill(4095)
  assert.equal(midi.waiting, false)
  assert.deepEqual(released.sort(), ['midi:10:16:note127', 'midi:1:1:cc74'])
  midi.enqueue(1, [0x90, 60, 127])
  const recovered = []
  midi.drain(sample => recovered.push(sample))
  assert.deepEqual(recovered, [{ source: 'midi:1:1:note60', level: 1 }])
})

test('clearing from a command drops the old frame and retains new input for the next frame', () => {
  const { midi, released } = inputs()
  midi.enqueue(1, [0x90, 60, 127])
  midi.enqueue(1, [0x90, 61, 127])
  const events = []
  midi.drain(({ source }) => {
    events.push(source)
    if (source !== 'midi:1:1:note60') return
    midi.clear()
    midi.enqueue(10, [0x90, 62, 127])
  })
  assert.deepEqual(events, ['midi:1:1:note60'])
  assert.deepEqual(released, ['midi:1:1:note60'])
  midi.drain(({ source }) => events.push(source))
  assert.deepEqual(events, ['midi:1:1:note60', 'midi:10:1:note62'])
})
