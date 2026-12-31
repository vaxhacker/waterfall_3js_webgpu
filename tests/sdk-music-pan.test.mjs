import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MidiSampler, midiPan, MusicDocuments, MusicProject, MusicTransport, panGains, renderDevices, StepSequence } from './midi/workstation.mjs'

// Every instrument places its sound the way an audio strip does.
class MemoryBuffer {
  constructor({ length, numberOfChannels, sampleRate }) {
    Object.assign(this, { length, numberOfChannels, sampleRate, duration: length / sampleRate })
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }
  getChannelData(side) { return this.data[side] }
}
function memoryAudio(t) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
  globalThis.AudioBuffer = MemoryBuffer
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'AudioBuffer', saved)
    else delete globalThis.AudioBuffer
  })
}
// The Web Audio StereoPannerNode, written out from its specification.
function strip([l, r], pan) {
  const x = ((pan <= 0 ? pan + 1 : pan) * Math.PI) / 2
  return pan <= 0 ? [l + r * Math.cos(x), r * Math.sin(x)] : [l * Math.cos(x), r + l * Math.sin(x)]
}
const place = ([l, r], { left, right }) => [l * left[0] + r * right[0], l * left[1] + r * right[1]]
const near = (a, b, label) => {
  for (const side of [0, 1]) assert.ok(Math.abs(a[side] - b[side]) < 1e-6, label + ': ' + a + ' is not ' + b)
}
const peak = data => data.reduce((top, value) => Math.max(top, Math.abs(value)), 0)
const positions = [0, 32, 64, 96, 127]
const position = value => (value - 64) / (value < 64 ? 64 : 63)

test('the pan law matches the strips for left, right and stereo sounds, alone and in series', () => {
  assert.deepEqual(midiPan(64), { left: [1, 0], right: [0, 1] }, 'Center changes nothing at all')
  for (const input of [[1, 0], [0, 1], [0.125, 0.25]])
    for (const channel of positions) {
      const own = place(input, midiPan(channel))
      near(own, strip(input, position(channel)), 'MIDI pan ' + channel)
      for (const pan of [-1, 0, 1]) {
        const out = strip(own, pan)
        near(out, strip(strip(input, position(channel)), pan), 'then strip pan ' + pan)
        assert.ok(peak(out) > 0, 'Two pans never cancel a sound')
      }
    }
  assert.deepEqual(panGains(-9), panGains(-1))
})

function pads(t) {
  memoryAudio(t)
  const sampler = new MidiSampler()
  const sequence = new StepSequence()
  sequence.setStep(1, 1, { note: 60, velocity: 127 })
  sampler.route({ channel: 1, baseNote: 60 })
  const load = (left, right) => {
    const buffer = new MemoryBuffer({ length: 480, numberOfChannels: 2, sampleRate: 48000 })
    buffer.data[0].fill(left)
    buffer.data[1].fill(right)
    sampler.loadBuffer(1, buffer)
  }
  const at = pan => {
    sequence.setChannel(1, { volume: 127, expression: 127, pan })
    const { data } = sampler.render(sequence)
    return data.map(side => side[200])
  }
  return { load, at }
}

test('a sample recorded on one side moves across instead of going silent', t => {
  const { load, at } = pads(t)
  for (const [left, right] of [[0, 0.5], [0.5, 0], [0.125, 0.25]]) {
    load(left, right)
    const center = at(64)
    for (const pan of positions) near(at(pan), strip(center, position(pan)), left + '/' + right + ' at ' + pan)
  }
  load(1, 1)
  const loud = at(64)[0]
  near(at(127), [0, 2 * loud], 'A full-scale mono pad keeps its shape')
  load(0, 0.5)
  assert.ok(at(0)[0] > 0.1, 'Hard left still plays a sound from the right side')
})

test('WF-33 and rendered instruments follow the same law', t => {
  memoryAudio(t)
  const project = new MusicProject()
  t.after(() => project.close())
  const { sequence, receiver } = project
  project.addMidiTrack()
  sequence.setStep(1, 1, { note: 60, velocity: 110 })
  project.receive('Wf33', 1)
  const devices = new StepSequence()
  devices.setStep(1, 1, { note: 60, velocity: 110 })
  devices.editChain(1, { add: 'glassfin' })
  const song = { sequence: devices, receiver: { tuning: 440 } }
  const renders = {
    wf33: pan => (sequence.setChannel(1, { pan }), receiver.render().data),
    glassfin: pan => (devices.setChannel(1, { pan }), renderDevices(song, song, []).find(part => part.source === 'Synth').buffer.data),
  }
  for (const [name, render] of Object.entries(renders)) {
    const center = render(64)
    assert.ok(peak(center[0]) + peak(center[1]) > 0.01, name + ' plays')
    for (const pan of positions) {
      const out = render(pan)
      for (let i = 0; i < center[0].length; i += 97)
        near([out[0][i], out[1][i]], strip([center[0][i], center[1][i]], position(pan)), name + ' at ' + pan)
    }
  }
})

test('two channels on one strip keep their own places, through a save as well', t => {
  memoryAudio(t)
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const { sequence } = project
  const strips = project.addAudioTrack()
  for (const [n, pan] of [[1, 0], [2, 127]]) {
    project.addMidiTrack()
    project.routeAudio(n, strips, false)
    sequence.setStep(n, 1, { note: 60, velocity: 110 })
    sequence.editChain(n, { add: 'glassfin' })
    sequence.setChannel(n, { pan })
  }
  const image = () => renderDevices(project, project, []).map(({ channel, buffer }) => [channel, ...buffer.data.map(peak)])
  const before = image()
  assert.deepEqual(before.map(([channel, left, right]) => [channel, left > 0, right > 0]), [[1, true, false], [2, false, true]])
  const docs = new MusicDocuments(project, transport)
  docs.load(docs.save())
  assert.deepEqual(image(), before)
})

// Songs up to 1.28 have sound version 0. There a pan only turned the opposite
// side down, so their mixes must not get louder when they are opened today.
test('songs from 1.28 and older keep their old balance', t => {
  memoryAudio(t)
  const project = new MusicProject()
  t.after(() => project.close())
  const { sequence, receiver, sampler } = project
  project.addMidiTrack()
  sequence.setStep(1, 1, { note: 60, velocity: 127 })
  sequence.editChain(1, { add: 'glassfin' })
  project.receive('Wf33', 1)
  const bank = new MidiSampler()
  bank.route({ channel: 1, baseNote: 60 })
  // One second, so that two steps overlap below.
  const loud = new MemoryBuffer({ length: 48000, numberOfChannels: 2, sampleRate: 48000 })
  for (const side of loud.data) side.fill(1)
  bank.loadBuffer(1, loud)
  const chord = new StepSequence()
  chord.setStep(1, 1, { note: 60, velocity: 127 })
  const renders = {
    wf33: version => receiver.render(undefined, undefined, false, version).data,
    sampler: version => bank.render(chord, version).data,
    glassfin: soundVersion =>
      renderDevices({ sequence, receiver, soundVersion }, project, []).find(part => part.source === 'Synth').buffer.data,
  }
  const place = pan => { for (const s of [sequence, chord]) s.setChannel(1, { volume: 127, expression: 127, pan }) }
  for (const [name, render] of Object.entries(renders)) {
    place(64)
    const center = render(0)
    assert.deepEqual(center, render(1), name + ' in the center is the same in every version')
    for (const pan of positions) {
      place(pan)
      const old = render(0)
      const kept = [Math.min(1, 1 - position(pan)), Math.min(1, 1 + position(pan))]
      for (let i = 0; i < center[0].length; i += 97)
        near([old[0][i], old[1][i]], [center[0][i] * kept[0], center[1][i] * kept[1]], name + ' at ' + pan)
      if (pan !== 64) assert.notDeepEqual(old, render(1), name + ' pans differently in a new song')
    }
  }
  // The sampler used to pan before it clipped. Two pads that only clip in the
  // center then kept their full sum on the side that was turned down.
  place(96)
  const [one] = renders.sampler(0)
  chord.setStep(1, 2, { note: 60, velocity: 127 })
  const [both] = renders.sampler(0)
  const at = Math.round(48000 * 30 / chord.tempo / 2) + 100
  assert.ok(Math.abs(both[at] - 2 * one[at]) < 1e-6 && both[at] > 0.9, 'Neither pad is clipped: ' + both[at])
})

test('an old song keeps its balance when it is opened, and a new song does not', t => {
  memoryAudio(t)
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  project.addMidiTrack()
  project.sequence.setStep(1, 1, { note: 60, velocity: 110 })
  project.sequence.editChain(1, { add: 'glassfin' })
  project.sequence.setChannel(1, { pan: 127 })
  const docs = new MusicDocuments(project, transport)
  const saved = JSON.parse(docs.save())
  const image = () => renderDevices(project, project, [])[0].buffer.data.map(peak)
  const today = image()
  delete saved.soundVersion
  docs.load(JSON.stringify(saved))
  assert.equal(project.soundVersion, 0)
  const old = image()
  assert.equal(old[0], 0, 'The left side is only turned down')
  assert.ok(old[1] < today[1], 'Nothing moves across to the right')
  docs.load(docs.save())
  assert.deepEqual(image(), old, 'Saving it again changes nothing')
})
