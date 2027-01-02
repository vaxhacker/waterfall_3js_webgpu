import assert from 'node:assert/strict'
import { test } from 'node:test'
import { StepSequence, Wf33Receiver, MusicProject, MusicTransport, MusicDocuments, addDevice, trackDevices, renderDevices } from './workstation.mjs'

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

test('WF-33 applies held expression to the PCM and leaves volume and pan to the fader of its track', t => {
  const { score, receiver } = instrument(t)
  const reference = stereo(receiver.render())
  const hold = values => score.hold(Object.entries(values).map(([field, value]) => ({ channel: 16, field, value })))
  for (const controls of [{ pan: 0 }, { pan: 127, volume: 50 }, { volume: 0 }]) {
    hold(controls)
    sameStereo(stereo(receiver.render()), reference)
  }
  // The authored expression is 120, so this is half of it.
  hold({ expression: 60 })
  for (const [side, pcm] of stereo(receiver.render()).entries())
    for (const [i, value] of pcm.entries())
      assert.ok(Math.abs(value - reference[side][i] / 2) < 1e-6, 'Side ' + side + ' frame ' + i)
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
