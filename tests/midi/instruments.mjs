import assert from 'node:assert/strict'
import { test } from 'node:test'
import { StepSequence, Wf33Receiver, MidiSampler, MusicProject, MusicTransport, MusicDocuments, addDevice, trackDevices, renderDevices } from './workstation.mjs'

// Only planar storage is simulated. The instruments do all synthesis, mixing
// and timing, without opening a device or decoding an external recording.
class MemoryAudioBuffer {
  constructor({ length, sampleRate, numberOfChannels }) {
    this.length = length
    this.sampleRate = sampleRate
    this.numberOfChannels = numberOfChannels
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }
  getChannelData(channel) {
    return this.channels[channel]
  }
}

function installAudioBuffer(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
  Object.defineProperty(globalThis, 'AudioBuffer', { configurable: true, value: MemoryAudioBuffer })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'AudioBuffer', original)
    else delete globalThis.AudioBuffer
  })
}

function instrument(t) {
  installAudioBuffer(t)
  const score = new StepSequence()
  score.clock(150, 2) // 4,800 frames per sixteenth at 48 kHz.
  score.setTrack(3, { channel: 16 })
  score.setStep(3, 2, { note: 69, velocity: 100, gate: 80 })
  score.setChannel(16, { volume: 100, expression: 120 })
  const receiver = new Wf33Receiver(score)
  receiver.receive(16)
  return { score, receiver }
}

const stereo = buffer => [buffer.getChannelData(0), buffer.getChannelData(1)]
const silent = pcm => pcm.every(x => x === 0)

// Keep a failed render actionable in TAP without printing thousands of samples.
function sameSamples(actual, expected, side) {
  assert.equal(actual.length, expected.length, 'Channel ' + side + ' frame count')
  const frame = actual.findIndex((value, i) => !Number.isFinite(value) || value !== expected[i])
  if (frame !== -1)
    assert.fail(`Channel ${side}, frame ${frame} expected ${expected[frame]}, got ${actual[frame]}`)
}
function sameStereo(actual, expected) {
  for (const side of [0, 1]) sameSamples(actual[side], expected[side], side)
}

test('WF-33 renders only the selected MIDI channel at its scheduled onset', t => {
  const { score, receiver } = instrument(t)
  const reference = receiver.render()
  assert.equal(reference.sampleRate, 48000)
  assert.equal(reference.numberOfChannels, 2)
  for (const pcm of stereo(reference)) {
    assert.ok(pcm.every(Number.isFinite))
    assert.ok(silent(pcm.subarray(0, 4800)))
    assert.ok(!silent(pcm.subarray(4800, 4832)))
    assert.ok(pcm.subarray(4800, 8640).some(x => Math.abs(x) > 1e-5))
  }
  score.setStep(1, 1, { note: 48, velocity: 127 })
  score.setChannel(1, { program: 3, pan: 0 })
  sameStereo(stereo(receiver.render()), stereo(reference))
  receiver.receive(15)
  assert.ok(stereo(receiver.render()).every(silent))
  receiver.receive(16)
  score.setChannel(16, { mute: true })
  assert.ok(stereo(receiver.render()).every(silent))
})

test('WF-33 applies held volume, expression and pan to the PCM and restores the authored mix', t => {
  const { score, receiver } = instrument(t)
  const reference = stereo(receiver.render())
  const hold = values => score.hold(Object.entries(values).map(([field, value]) => ({ channel: 16, field, value })))
  for (const [ear, controls] of [{ pan: 0, expression: 60 }, { pan: 127, volume: 50 }].entries()) {
    hold(controls)
    const rendered = stereo(receiver.render())
    assert.ok(silent(rendered[1 - ear]))
    // Both sides move into the one that is left, at half level.
    for (const [i, value] of rendered[ear].entries())
      assert.ok(Math.abs(value - (reference[0][i] + reference[1][i]) / 2) < 1e-6, 'Frame ' + i)
  }
  hold({ expression: 0 })
  assert.ok(stereo(receiver.render()).every(silent))
  hold({})
  sameStereo(stereo(receiver.render()), reference)
})

test('WF-33 uses its authored sound for unsupported programs after a live program change', t => {
  const { score, receiver } = instrument(t)
  receiver.tune({ audioWf33Sound: 2 })
  const local = stereo(receiver.render())
  assert.ok(!local.every(silent))
  score.hold([{ channel: 16, field: 'program', value: 1 }])
  const changed = stereo(receiver.render())
  assert.ok(!changed.every(silent))
  assert.ok(changed.some((pcm, side) => pcm.some((value, i) => value !== local[side][i])))
  score.hold([{ channel: 16, field: 'program', value: 127 }])
  assert.equal(receiver.authoredSound, 2)
  sameStereo(stereo(receiver.render()), local)
})

function setup(t) {
  installAudioBuffer(t)
  const sequence = new StepSequence()
  sequence.clock(120, 1)
  sequence.setChannel(10, { volume: 127 })
  return { sequence, sampler: new MidiSampler() }
}

function sample(sampleRate, ...channels) {
  const data = new MemoryAudioBuffer({ sampleRate, length: channels[0].length, numberOfChannels: channels.length })
  for (const [side, values] of channels.entries()) data.getChannelData(side).set(values)
  return data
}

test('chromatic pitch and pad tuning combine before stereo resampling inside a reversed trim', t => {
  const { sequence, sampler } = setup(t)
  sampler.route({ keyPad: 2 })
  sampler.loadBuffer(2, sample(24000, [1, 0.5, 0, -0.5, 1], [-1, 0, 1, 0.5, -1]))
  sampler.edit(2, { start: 1, end: 4, reverse: true, root: 55, cents: -1200 })
  sequence.setStep(10, 1, { note: 67, velocity: 127 })
  // The octave cancels the tuning. The final half frame repeats the first
  // trimmed sample instead of interpolating with the discarded frame.
  const output = sampler.render(sequence)
  assert.equal(output.sampleRate, 48000)
  assert.deepEqual([...output.getChannelData(0).slice(0, 7)], [-0.5, -0.25, 0, 0.25, 0.5, 0.5, 0])
  assert.deepEqual([...output.getChannelData(1).slice(0, 7)], [0.5, 0.75, 1, 0.5, 0, 0, 0])

  sampler.edit(2, { cents: 0 })
  assert.deepEqual([...sampler.render(sequence).getChannelData(0).slice(0, 4)], [-0.5, 0, 0.5, 0])
})

test('sampler rounds absolute MIDI FX edges and isolates the top pad on channel 16', t => {
  const { sequence, sampler } = setup(t)
  sequence.clock(137, 2)
  sampler.route({ channel: 16, baseNote: 112 })
  sampler.loadBuffer(16, sample(48000, Array(32).fill(1)))
  sampler.edit(16, { gate: true, level: 50 })
  sequence.setStep(15, 1, { note: 127, velocity: 127 })
  sequence.setTrack(1, { channel: 16, transpose: 1, velocityScale: 50 })
  sequence.setStep(1, 2, { note: 126, velocity: 127, gate: 1 })
  sequence.setEffects(1, { offsetMs: 1, gateScale: 50 })
  sequence.setChannel(16, { pan: 127, volume: 90, expression: 80 })
  // At 137 BPM the offset attack is frame 5303.47 and release is 5329.75.
  // Rounding the gate duration separately would drop the last frame.
  const expected = new Float32Array(10511)
  const output = sampler.render(sequence)
  sameSamples(output.getChannelData(0), expected, 0)
  // A mono pad plays on both sides. Hard right adds them, as on a strip.
  expected.fill(Math.fround(0.5 * 64 * 90 * 80 / 127 ** 3) * 2, 5303, 5330)
  sameSamples(output.getChannelData(1), expected, 1)

  sampler.edit(16, { gate: false })
  expected.fill(expected[5303], 5330, 5335)
  sameSamples(sampler.render(sequence).getChannelData(1), expected, 1)
  sequence.hold([{ channel: 16, field: 'expression', value: 0 }])
  assert.equal(sampler.render(sequence), undefined)
  sequence.hold([])
  sameSamples(sampler.render(sequence).getChannelData(1), expected, 1)
})

test('overlapping pads clip only after cancellation, independent of track order', t => {
  const { sequence, sampler } = setup(t)
  sampler.loadBuffer(1, sample(48000, [0.75, -0.75, 0.75, -0.75]))
  sampler.loadBuffer(2, sample(48000, [-0.875, 0.875, 0, 0]))
  for (const notes of [[36, 36, 37], [37, 36, 36]]) {
    notes.forEach((note, i) => {
      sequence.setTrack(i + 1, { channel: 10 })
      sequence.setStep(i + 1, 1, { note, velocity: 127 })
    })
    const output = sampler.render(sequence)
    for (const side of [0, 1])
      assert.deepEqual([...output.getChannelData(side).slice(0, 5)], [0.625, -0.625, 1, -1, 0])
  }
})

test('two channel instruments remain audible independently, even after removing the original', t => {
  installAudioBuffer(t)
  function music() {
    const project = new MusicProject()
    const transport = new MusicTransport(project)
    t.after(() => { transport.close(); project.close() })
    return { project, docs: new MusicDocuments(project, transport) }
  }
  const { project, docs } = music()
  const n = project.addMidiTrack()
  addDevice(project, n, 'px')
  project.sequence.clock(120, 4)
  project.sequence.setStep(n, 1, { note: 60, velocity: 96 })
  const first = addDevice(project, n, 'chain:glassfin')
  const second = addDevice(project, n, 'chain:glassfin')
  const row = (id, p = project) => trackDevices(p, n).find(d => d.uid === id)
  const samples = p => renderDevices(p, p, [], false).find(part => part.channel === n).buffer.getChannelData(0)
  const sound = samples(project)
  assert.ok(sound.some(v => Math.abs(v) > 1e-5))
  row(second).setBypassed(true)
  const one = samples(project)
  assert.ok(one.some((v, i) => Math.abs(v - sound[i]) > 1e-5))
  row(second).setBypassed(false)
  row(first).remove()
  const next = music()
  next.docs.load(docs.save())
  assert.equal(row(second, next.project).bypassed, false)
  assert.ok(samples(next.project).every((v, i) => Math.abs(v - one[i]) < 1e-6))
  assert.ok(next.project.audioInputs().get(next.project.audioTo(n)).length)
})
