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

test('a loud instrument stays below full scale when both its sides reach one speaker', t => {
  memoryAudio(t)
  const devices = new StepSequence()
  devices.clock(300, 24)
  devices.setStep(1, 1, { note: 60, velocity: 127 })
  devices.editChain(1, { add: 'phasewell' })
  const song = { sequence: devices, receiver: { tuning: 440 } }
  const at = pan => {
    devices.setChannel(1, { volume: 127, expression: 127, pan })
    return renderDevices(song, song, []).find(part => part.source === 'Synth').buffer.data.map(side => side.slice())
  }
  const center = at(64)
  assert.ok(peak(center[0]) + peak(center[1]) > 1.3, 'Both sides together are over full scale')
  for (const pan of [0, 100, 127]) {
    const out = at(pan)
    assert.ok(Math.max(...out.map(peak)) < 1, pan + ' reaches ' + Math.max(...out.map(peak)))
    for (let i = 0; i < center[0].length; i++) {
      const wanted = strip([center[0][i], center[1][i]], position(pan))
      // Only what comes near full scale is rounded off.
      if (Math.max(...wanted.map(Math.abs)) <= 0.94) near([out[0][i], out[1][i]], wanted, 'pan ' + pan)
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

test('the rendered rack hears movement inside a phrase and releases the route without changing its patch', t => {
  memoryAudio(t)
  const project = new MusicProject()
  t.after(() => project.close())
  project.addMidiTrack()
  const { sequence } = project
  sequence.clock(120, 4)
  sequence.setStep(1, 1, { note: 63, velocity: 100 })
  sequence.setStep(1, 3, { note: 63, velocity: 100 })
  sequence.editChain(1, { add: 'glassfin' })
  project.tune({ shapeA: 'Sine', rateA: 2, syncA: false, envelopeA: false, depthA: 100, phaseA: 0 })
  const render = () => renderDevices(project, project, [])[0].buffer.getChannelData(0)
  const before = sequence.chain(1)
  const dry = render()
  project.modRoutes = [{ uid: '1:chain:glassfin', key: 'light', bit: 1, amount: 0.6 }]
  const moving = render()
  assert.ok(moving.every(Number.isFinite))
  assert.ok(moving.some((x, i) => Math.abs(x - dry[i]) > 1e-5))
  assert.deepEqual(sequence.chain(1), before)
  project.modRoutes = []
  assert.deepEqual(render(), dry)
})

test('the matrix moves an individual sampler pad and pans the resulting signal', t => {
  memoryAudio(t)
  const project = new MusicProject()
  t.after(() => project.close())
  project.addMidiTrack()
  const { sampler, sequence } = project
  sequence.setChannel(1, { volume: 127, expression: 127, pan: 64 })
  sequence.setStep(1, 1, { note: 60, velocity: 127 })
  sampler.route({ channel: 1, baseNote: 60 })
  const buffer = new MemoryBuffer({ length: 480, numberOfChannels: 2, sampleRate: 48000 })
  buffer.data[0].fill(.5)
  sampler.loadBuffer(1, buffer)
  const initial = sampler.pad(1)
  const at = () => sampler.render(sequence).data.map(side => side[200])
  const [left] = at()
  assert.ok(left > 0)
  project.tune({ shapeB: 'Square', depthB: 100, phaseB: 0 })
  project.modRoutes = [
    { uid: '1:sampler', key: 'pad1.level', bit: 2, amount: -initial.level / 200 },
    { uid: '1:mixer', key: 'pan', bit: 2, amount: 1 },
  ]
  near(at(), [0, left / 2], 'half level on the right')
  assert.deepEqual(sampler.pad(1), initial)
})

test('WF-33 reads the EF endpoint for its own Studio controls and releases it after the render', t => {
  memoryAudio(t)
  const project = new MusicProject()
  t.after(() => project.close())
  const { sequence, receiver } = project
  project.addMidiTrack()
  sequence.clock(240, 4)
  sequence.setStep(1, 1, { note: 60, velocity: 110 })
  project.receive('Wf33', 1)
  project.route({ key: 'audioWf33', bit: 16, amount: -1 })
  const sound = () => peak(receiver.render(undefined, project.performance, true, .05).data[0])
  const base = sound()
  assert.ok(base > .001)
  assert.ok(project.sampleEnvelope(1, sound) < .001)
  assert.equal(sound(), base)
})
