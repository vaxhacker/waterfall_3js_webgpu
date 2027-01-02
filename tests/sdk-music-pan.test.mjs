import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { test } from 'node:test'
import { channelFader, midiPan, MidiMixChange, MusicDocuments, MusicProject, MusicTransport, panGains, renderDevices, StepSequence } from './midi/workstation.mjs'

// Every track places its sound the way an audio strip does, in one fader after all
// of its instruments and effects.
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
/** Web Audio nodes that pass one left and one right sample on. A glide is read as
 * its target, and `moves` counts them. Time only moves with the test. */
function wires() {
  const ctx = { currentTime: 0, state: 'running', moves: 0, made: [] }
  const param = value => ({
    value,
    setTargetAtTime(next) { this.value = next; ctx.moves++ },
    setValueAtTime(next) { this.value = next },
    linearRampToValueAtTime(next) { this.value = next },
    cancelScheduledValues() {},
  })
  const node = (kind, pass, fields) => () => {
    const from = new Set()
    const own = {
      kind, context: ctx, to: new Set(), from, ...fields?.(),
      connect(next) {
        assert.equal(next.context, ctx, 'Web Audio refuses a node of another device')
        own.to.add(next)
        next.from.add(own)
        return next
      },
      disconnect(next) {
        for (const other of next ? [next] : [...own.to]) { own.to.delete(other); other.from.delete(own) }
      },
      /** What comes out, with `sent` as the samples that a test feeds to one node. */
      hear(sent) {
        const sum = [...(sent.get(own) ?? [0, 0])]
        for (const source of from) source.hear(sent).forEach((x, side) => { sum[side] += x })
        return pass(own, sum)
      },
    }
    ctx.made.push(own)
    return own
  }
  ctx.createGain = node('gain', ({ gain }, ears) => ears.map(x => x * gain.value), () => ({ gain: param(1) }))
  ctx.createStereoPanner = node('pan', ({ pan }, ears) => strip(ears, pan.value), () => ({ pan: param(0) }))
  ctx.createWaveShaper = node('guard', ({ curve }, ears) => ears.map(x => {
    const at = ((Math.max(-1, Math.min(1, x)) + 1) * (curve.length - 1)) / 2
    const i = Math.floor(at)
    return curve[i] + (at - i) * (curve[Math.ceil(at)] - curve[i])
  }))
  const strips = new Map()
  const mixer = { input: bus => strips.get(bus) ?? strips.set(bus, ctx.createGain()).get(bus) }
  const count = kind => ctx.made.filter(n => n.kind === kind).length
  return { ctx, mixer, count }
}
/** The timers of a page, which a fader needs to let go of the strip it has left. */
function page(t) {
  const { window } = globalThis
  globalThis.window = globalThis
  t.after(() => { if (window) globalThis.window = window; else delete globalThis.window })
  t.mock.timers.enable({ apis: ['setTimeout'] })
}
function desk(t) {
  const project = new MusicProject()
  t.after(() => project.close())
  project.addMidiTrack()
  return project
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

test('WF-33 and rendered instruments play without the volume and pan of their track', t => {
  memoryAudio(t)
  const project = desk(t)
  const { sequence, receiver } = project
  sequence.setStep(1, 1, { note: 60, velocity: 110 })
  project.receive('Wf33', 1)
  const devices = new StepSequence()
  devices.setStep(1, 1, { note: 60, velocity: 110 })
  devices.editChain(1, { add: 'glassfin' })
  const song = { sequence: devices, receiver: { tuning: 440 } }
  const renders = {
    wf33: mix => (sequence.setChannel(1, mix), receiver.render().data),
    glassfin: mix => (devices.setChannel(1, mix), renderDevices(song, song, []).find(part => part.source === 'Synth').buffer.data),
  }
  for (const [name, render] of Object.entries(renders)) {
    const plain = render({})
    assert.ok(peak(plain[0]) + peak(plain[1]) > 0.01, name + ' plays')
    for (const mix of [{ pan: 0 }, { pan: 127, volume: 0 }, { volume: 127 }])
      assert.deepEqual(render(mix), plain, name + ' with ' + JSON.stringify(mix))
  }
})

test('the fader of a track follows volume and pan at once and by the same law', t => {
  const project = desk(t)
  const { sequence } = project
  const { ctx, mixer, count } = wires()
  sequence.setChannel(1, { volume: 127 })
  project.routeAudio(1, 'Bells')
  const fader = channelFader(project, mixer, ctx, 1)
  const hear = ears => mixer.input('Bells').hear(new Map([[fader.input, ears]]))
  assert.deepEqual(hear([0.25, -0.5]), [0.25, -0.5], 'a track in the center changes no sample')
  assert.deepEqual([count('pan'), count('guard')], [0, 0], 'and needs no panner')
  const input = [0.125, 0.25]
  for (const volume of [127, 64, 0, 100])
    for (const pan of positions) {
      sequence.setChannel(1, { volume, pan })
      near(hear(input), strip(input, position(pan)).map(x => (x * volume) / 127), volume + ' at ' + pan)
    }
  assert.deepEqual([count('pan'), count('guard')], [1, 1], 'one panner serves every position')
  sequence.hold([{ channel: 1, field: 'volume', value: 127 }, { channel: 1, field: 'pan', value: 64 }])
  near(hear(input), input, 'a held controller')
  // Nothing else on the track starts a glide again.
  const { moves } = ctx
  sequence.setChannel(1, { expression: 40 })
  sequence.setStep(1, 1, { note: 60, velocity: 90 })
  sequence.setChannel(2, { volume: 3, pan: 3 })
  assert.equal(ctx.moves, moves)
  fader.close()
  sequence.hold([])
  assert.equal(ctx.moves, moves, 'a closed fader no longer listens')
  assert.deepEqual(hear(input), [0, 0])
})

test('a volume of zero is silent from the first sample and comes back with the fader', t => {
  const project = desk(t)
  const { ctx, mixer } = wires()
  project.sequence.setChannel(1, { volume: 0 })
  project.routeAudio(1, 'Bells')
  const fader = channelFader(project, mixer, ctx, 1)
  const hear = () => mixer.input('Bells').hear(new Map([[fader.input, [0.5, 0.5]]]))
  assert.deepEqual(hear(), [0, 0])
  assert.equal(ctx.moves, 0, 'an export would hear a glide')
  project.sequence.setChannel(1, { volume: 127 })
  assert.deepEqual(hear(), [0.5, 0.5])
  fader.close()
})

test('all players of a track share one fader until the last of them goes', t => {
  page(t)
  const project = desk(t)
  const first = wires(), second = wires()
  const { ctx } = first
  // The live mixer stays the same object when it opens another output device.
  let device = first
  const mixer = Object.defineProperties(project.audio, {
    context: { configurable: true, get: () => device?.ctx },
    input: { configurable: true, value: bus => device?.mixer.input(bus) },
  })
  project.sequence.setChannel(1, { volume: 127 })
  project.routeAudio(1, 'Bells')
  const [old, next] = [0, 1].map(() => channelFader(project, mixer, ctx, 1))
  assert.equal(next.input, old.input)
  const hear = fader => mixer.input('Bells').hear(new Map([[fader.input, [0.5, 0.25]]]))
  old.close()
  old.close()
  assert.deepEqual(hear(next), [0.5, 0.25], 'closing one twice takes nothing from the other')
  next.close()
  assert.deepEqual(hear(next), [0, 0])
  const later = channelFader(project, mixer, ctx, 1)
  assert.notEqual(later.input, old.input)
  assert.deepEqual(hear(later), [0.5, 0.25])
  // A recording keeps the old device open for a while. Nothing has an input meanwhile.
  device = undefined
  project.routeAudio(1, 'Drone')
  const bells = first.mixer.input('Bells')
  assert.deepEqual(bells.hear(new Map([[later.input, [0.5, 0.25]]])), [0, 0])
  device = second
  const moved = channelFader(project, mixer, second.ctx, 1)
  assert.equal(moved.input.context, second.ctx)
  project.routeAudio(1, 'Bells')
  assert.deepEqual(hear(moved), [0.5, 0.25])
  later.close()
  const again = channelFader(project, mixer, second.ctx, 1)
  assert.equal(again.input, moved.input, 'the last player of the old device leaves the new fader alone')
  again.close()
  moved.close()
})

test('a fader keeps the level of a removed track and lets go of a closed device by itself', t => {
  page(t)
  const project = desk(t)
  const { sequence } = project
  project.addMidiTrack()
  const { ctx, mixer } = wires()
  sequence.setChannel(2, { volume: 0, pan: 0 })
  project.routeAudio(2, 'Bells')
  const listening = () => getEventListeners(project, 'change').length
  const before = listening()
  const fader = channelFader(project, mixer, ctx, 2)
  const { moves } = ctx
  project.removeMidiTrack(2)
  sequence.setChannel(1, { volume: 20 })
  assert.equal(fader.input.gain.value, 0, 'what still sounds does not come up on its way out')
  assert.equal(ctx.moves, moves)
  ctx.state = 'closed'
  assert.equal(listening(), before + 1)
  sequence.setChannel(1, { volume: 21 })
  assert.equal(listening(), before)
  assert.ok([...fader.input.to].length === 0)
})

test('faders that move together in one batch are still only faders', t => {
  const project = desk(t)
  const { sequence } = project
  const events = []
  project.addEventListener('change', event => events.push(event))
  const versions = () => [sequence.renderVersion, sequence.noteVersion, sequence.previewVersion]
  const before = versions()
  project.batch(() => {
    sequence.setChannel(1, { volume: 20 })
    sequence.setChannel(1, { pan: 90 })
  })
  sequence.hold([{ channel: 1, field: 'volume', value: 5 }])
  sequence.releaseHolds()
  assert.equal(events.length, 3)
  assert.ok(events.every(event => event instanceof MidiMixChange))
  assert.deepEqual(versions(), before)
  let velocity = 80
  for (const order of [['mix', 'note'], ['note', 'mix']]) {
    events.length = 0
    project.batch(() => {
      for (const edit of order)
        if (edit === 'mix') sequence.setChannel(1, { volume: 30 + sequence.channel(1).volume })
        else sequence.setStep(1, 1, { note: 60, velocity: ++velocity })
    })
    assert.equal(events.length, 1)
    assert.ok(!(events[0] instanceof MidiMixChange), 'one note makes it an edit of the song')
  }
})

test('a loud instrument stays below full scale when both its sides reach one speaker', t => {
  const project = desk(t)
  const { ctx, mixer } = wires()
  project.sequence.setChannel(1, { volume: 127 })
  project.routeAudio(1, 'Bells')
  const target = mixer.input('Bells')
  const fader = channelFader(project, mixer, ctx, 1)
  // Every instrument has its own ceiling at 0.94 on each side.
  for (const pan of [0, 100, 127])
    for (const left of [-0.94, -0.5, 0, 0.5, 0.94])
      for (const right of [-0.94, -0.5, 0, 0.5, 0.94]) {
        project.sequence.setChannel(1, { pan })
        const out = target.hear(new Map([[fader.input, [left, right]]]))
        const wanted = strip([left, right], position(pan))
        assert.ok(peak(out) <= 1, pan + ' reaches ' + peak(out))
        // Only what comes near full scale is rounded off.
        if (peak(wanted) <= 0.94) near(out, wanted, 'pan ' + pan)
        else assert.ok(peak(out) > 0.94, 'and it is not turned down')
      }
  fader.close()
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
  // Both faders are open on the strip, and it gets the first track, the second and both.
  const image = song => {
    const { ctx, mixer } = wires()
    const parts = renderDevices(song, song, [])
    const faders = parts.map(({ channel }) => channelFader(song, mixer, ctx, channel))
    const hear = (...playing) => mixer.input(strips)
      .hear(new Map(playing.map(i => [faders[i].input, parts[i].buffer.data.map(peak)])))
      .map(x => Number(x.toFixed(9)))
    const heard = [hear(0), hear(1), hear(0, 1)]
    for (const fader of faders) fader.close()
    return heard
  }
  const before = image(project)
  assert.deepEqual(before.map(sides => sides.map(x => x > 0)), [[true, false], [false, true], [true, true]])
  const copy = new MusicProject()
  const player = new MusicTransport(copy)
  t.after(() => { player.close(); copy.close() })
  new MusicDocuments(copy, player).load(new MusicDocuments(project, transport).save())
  assert.deepEqual(image(copy), before)
})
